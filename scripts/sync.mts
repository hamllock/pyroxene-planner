import { access, mkdir, readdir, rm, writeFile } from "node:fs/promises";
import ExcelJS from "exceljs";
import type {
  AttackType,
  IncomeCategory,
  IncomeItem,
  PlannerData,
  RaidType,
  RankReward,
  Rebate,
  RefreshCost,
  Student,
  Week,
} from "../lib/types.ts";

const SHEET_ID = process.env.PLANNER_SHEET_ID ?? "1KZOPcoxPEP8opxs54x4dZn2ecifJZ2_d3kqvVgbSHvQ";
const SHEET_URL = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=xlsx`;
const SCHALE_STUDENTS_URL = "https://schaledb.com/data/en/students.min.json";
const OUTPUT = new URL("../data/planner.json", import.meta.url);
const IMAGES = new URL("../public/images/", import.meta.url);
const SCHALE_IMAGES = "https://schaledb.com/images";
const STATIC_ASSETS: Record<string, string> = {
  "pyroxene.webp": `${SCHALE_IMAGES}/item/icon/currency_icon_gem.webp`,
  "ticket.webp": `${SCHALE_IMAGES}/item/icon/item_icon_recruitticket_normal_1.webp`,
  "background.jpg": `${SCHALE_IMAGES}/background/BG_Trinity_Collection.jpg`,
  "raid-ta.webp": `${SCHALE_IMAGES}/item/icon/item_icon_raidcoin.webp`,
  "raid-ga.webp": `${SCHALE_IMAGES}/item/icon/item_icon_eliminateraidcoin.webp`,
  "raid-jfd.webp": `${SCHALE_IMAGES}/item/icon/item_icon_timeattackcoin.webp`,
};

type Cell = ExcelJS.Cell;
type Sheet = ExcelJS.Worksheet;

interface SchaleStudent {
  Id: number;
  Name: string;
  PathName: string;
  SearchTags: string[];
  BulletType: AttackType;
}

class SyncError extends Error {}

function fail(message: string): never {
  throw new SyncError(message);
}

function raw(cell: Cell): unknown {
  if (cell.isMerged && cell.master.address !== cell.address) return null;
  const value = cell.value as unknown;
  if (value && typeof value === "object" && !(value instanceof Date)) {
    const v = value as Record<string, unknown>;
    if ("result" in v) return v.result;
    if ("richText" in v) return (v.richText as { text: string }[]).map((r) => r.text).join("");
    if ("text" in v) return v.text;
    if ("error" in v) return null;
  }
  return value;
}

function text(cell: Cell): string {
  const value = raw(cell);
  if (value === null || value === undefined) return "";
  if (value instanceof Date) return isoDate(value);
  return String(value).trim();
}

function num(cell: Cell): number {
  const value = raw(cell);
  if (typeof value === "number") return value;
  const parsed = Number(String(value ?? "").replace(/[^0-9.-]/g, ""));
  return Number.isFinite(parsed) ? parsed : 0;
}

function date(cell: Cell): string | null {
  const value = raw(cell);
  return value instanceof Date ? isoDate(value) : null;
}

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function sheet(book: ExcelJS.Workbook, name: string): Sheet {
  return book.getWorksheet(name) ?? fail(`Missing tab "${name}"`);
}

function find(ws: Sheet, match: (value: string) => boolean, maxRow = 60): { row: number; col: number } {
  for (let r = 1; r <= Math.min(ws.rowCount, maxRow); r++) {
    const row = ws.getRow(r);
    for (let c = 1; c <= ws.columnCount; c++) {
      if (match(text(row.getCell(c)))) return { row: r, col: c };
    }
  }
  return fail(`Header not found in "${ws.name}": ${match.toString()}`);
}

const is = (label: string) => (value: string) => value.toLowerCase() === label.toLowerCase();
const startsWith = (label: string) => (value: string) => value.toLowerCase().startsWith(label.toLowerCase());

function normalize(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function buildStudentIndex(students: SchaleStudent[]) {
  const exact = new Map<string, SchaleStudent>();
  const tags = new Map<string, SchaleStudent>();
  const initials = new Map<string, SchaleStudent>();
  for (const s of students) {
    exact.set(normalize(s.Name), s);
    tags.set(normalize(s.PathName), s);
    for (const tag of s.SearchTags) if (!tags.has(normalize(tag))) tags.set(normalize(tag), s);
    const variant = s.Name.match(/^(.+?)\s*\((.+)\)$/);
    if (variant) {
      const base = normalize(variant[1]);
      const words = variant[2].split(/[\s-]+/).filter(Boolean);
      const keys = [words.map((w) => w[0]).join(""), words[0][0]].map((k) => normalize(k) + base);
      for (const key of keys) if (!initials.has(key)) initials.set(key, s);
    }
  }
  return (label: string): SchaleStudent | undefined => {
    const key = normalize(label);
    return exact.get(key) ?? tags.get(key) ?? initials.get(key);
  };
}

function parseRaidType(value: string): RaidType {
  const upper = value.toUpperCase();
  return upper === "TA" || upper === "GA" || upper === "JFD" || upper === "FRR" ? upper : "";
}

function parseIncome(book: ExcelJS.Workbook): Map<string, IncomeItem[]> {
  const ws = sheet(book, "Income Inputs");
  const sections: [IncomeCategory, string][] = [
    ["Bonus", "Bonus List"],
    ["Story", "Story"],
    ["Event", "Events"],
  ];
  const byBanner = new Map<string, IncomeItem[]>();
  for (const [category, title] of sections) {
    const anchor = find(ws, startsWith(title), 15);
    const header = ws.getRow(anchor.row + 1);
    if (!is("Banner")(text(header.getCell(anchor.col)))) fail(`Income Inputs "${title}" header moved`);
    for (let r = anchor.row + 2; r <= ws.rowCount; r++) {
      const row = ws.getRow(r);
      const banner = text(row.getCell(anchor.col));
      const amount = num(row.getCell(anchor.col + 1));
      if (!banner || amount <= 0) continue;
      const items = byBanner.get(banner) ?? [];
      items.push({ category, amount, description: text(row.getCell(anchor.col + 2)) });
      byBanner.set(banner, items);
    }
  }
  return byBanner;
}

type Resolver = (label: string) => SchaleStudent | undefined;

function parseWeeks(book: ExcelJS.Workbook, resolve: Resolver, unmatched: Set<string>) {
  const ws = sheet(book, "Pyroxene Planner");
  const start = find(ws, is("Start"), 5);
  const cols = {
    start: start.col,
    end: find(ws, is("End"), 5).col,
    days: find(ws, is("Day Count"), 3).col,
    maint: find(ws, is("Maint. Duration"), 3).col,
    banner: find(ws, is("Banner"), 3).col,
    raidType: find(ws, is("Raid Type"), 3).col,
    raid: find(ws, is("Raid"), 3).col,
  };
  const income = parseIncome(book);
  const weeks: Week[] = [];
  let previousBanner = "";
  for (let r = start.row + 1; r <= ws.rowCount; r++) {
    const row = ws.getRow(r);
    const from = date(row.getCell(cols.start));
    const to = date(row.getCell(cols.end));
    if (!from || !to) break;
    const banner = text(row.getCell(cols.banner));
    const others = text(row.getCell(cols.banner + 1));
    const labels = banner ? [banner, ...others.split(",").map((s) => s.trim()).filter(Boolean)] : [];
    const students: Student[] = labels.map((label) => {
      const match = resolve(label);
      if (!match) unmatched.add(label);
      return { label, id: match?.Id ?? null, name: match?.Name ?? label, type: match?.BulletType ?? null };
    });
    weeks.push({
      start: from,
      end: to,
      days: num(row.getCell(cols.days)),
      banner,
      continues: banner ? "" : previousBanner,
      students,
      raidType: parseRaidType(text(row.getCell(cols.raidType))),
      raid: text(row.getCell(cols.raid)),
      maintenanceHours: num(row.getCell(cols.maint)),
      items: banner ? income.get(banner) ?? [] : [],
    });
    previousBanner = students[0]?.name ?? "";
  }
  return { weeks, incomeBanners: [...income.keys()] };
}

function parseTable(ws: Sheet, header: string, labelOffset: number, valueOffset: number): { label: string; value: number }[] {
  const anchor = find(ws, is(header), 5);
  const rows: { label: string; value: number }[] = [];
  for (let r = anchor.row + 1; r <= anchor.row + 40; r++) {
    const row = ws.getRow(r);
    const label = text(row.getCell(anchor.col + labelOffset));
    if (!label) {
      if (rows.length) break;
      continue;
    }
    rows.push({ label, value: num(row.getCell(anchor.col + valueOffset)) });
  }
  return rows;
}

function parseRules(book: ExcelJS.Workbook): PlannerData["rules"] {
  const ws = sheet(book, "Misc");
  const pvpRanks: RankReward[] = parseTable(ws, "PVP", 0, 1)
    .filter((r) => r.label.startsWith("Tactical Challenge"))
    .map((r) => ({ label: r.label.replace(/^Tactical Challenge - Daily /, ""), pyro: r.value }));
  const raidRanks: RankReward[] = parseTable(ws, "Raid Rank", 0, 1)
    .filter((r) => r.label !== "-")
    .map((r) => ({ label: r.label, pyro: r.value }));
  const refreshCosts: RefreshCost[] = parseTable(ws, "No. of Pyro AP Refresh", 0, 1).map((r) => ({
    label: r.label === "-" ? "None" : r.label,
    cost: r.value,
  }));
  const rebateAnchor = find(ws, is("Pulls Spent"), 6);
  const rebates: Rebate[] = [];
  let previous = -1;
  for (let r = rebateAnchor.row + 1; r <= ws.rowCount; r++) {
    const row = ws.getRow(r);
    const pulls = num(row.getCell(rebateAnchor.col));
    if (!text(row.getCell(rebateAnchor.col))) break;
    const free = num(row.getCell(rebateAnchor.col + 1));
    if (free !== previous) rebates.push({ pulls, free });
    previous = free;
  }
  return { pvpRanks, raidRanks, refreshCosts, rebates };
}

function seasonNumber(raid: string): number | null {
  const match = raid.match(/^S(\d+)\b/);
  return match ? Number(match[1]) : null;
}

function inferRaidTypes(weeks: Week[]) {
  const known = weeks.flatMap((w) => {
    const season = seasonNumber(w.raid);
    return w.raidType && season !== null ? [{ type: w.raidType, season }] : [];
  });
  for (const week of weeks) {
    const season = seasonNumber(week.raid);
    if (week.raidType || season === null) continue;
    let best: { type: RaidType; distance: number } | null = null;
    for (const k of known) {
      const distance = Math.abs(k.season - season);
      if (distance > 0 && distance <= 3 && (!best || distance < best.distance)) best = { type: k.type, distance };
    }
    if (!best) continue;
    week.raidType = best.type;
    console.warn(`Raid type missing for "${week.raid}" (${week.start}), inferred ${best.type}`);
  }
}

function validate(data: PlannerData, incomeBanners: string[]) {
  const { weeks, rules } = data;
  if (weeks.length < 8) fail(`Only ${weeks.length} weeks parsed`);
  for (let i = 0; i < weeks.length; i++) {
    const w = weeks[i];
    if (w.days <= 0 || w.days > 31) fail(`Week ${w.start} has ${w.days} days`);
    if (i > 0 && w.start !== weeks[i - 1].end) fail(`Gap between ${weeks[i - 1].end} and ${w.start}`);
  }
  if (!weeks.some((w) => w.banner)) fail("No banners parsed");
  if (!weeks.some((w) => w.raidType)) fail("No raids parsed");
  if (!weeks.some((w) => w.items.length)) fail("No income items matched to banners");
  if (rules.pvpRanks.length < 5) fail("PvP rank table incomplete");
  if (rules.raidRanks.length < 3) fail("Raid rank table incomplete");
  if (rules.refreshCosts.length < 3) fail("Refresh cost table incomplete");
  if (rules.rebates.length < 3) fail("Rebate table incomplete");
  const banners = new Set(weeks.map((w) => w.banner));
  const orphaned = incomeBanners.filter((b) => !banners.has(b));
  if (orphaned.length) console.warn(`Income rows with no matching banner: ${orphaned.join(", ")}`);
}

async function download(url: string): Promise<ArrayBuffer> {
  const res = await fetch(url, { headers: { "user-agent": "pyroxene-planner-sync" } });
  if (!res.ok) fail(`${url} returned ${res.status}`);
  return res.arrayBuffer();
}

async function exists(url: URL): Promise<boolean> {
  try {
    await access(url);
    return true;
  } catch {
    return false;
  }
}

async function saveAsset(target: URL, source: string): Promise<boolean> {
  if (await exists(target)) return false;
  const res = await fetch(source, { headers: { "user-agent": "pyroxene-planner-sync" } });
  const type = res.headers.get("content-type") ?? "";
  if (!res.ok || !type.startsWith("image/")) fail(`${source} returned ${res.status} ${type}`);
  await writeFile(target, Buffer.from(await res.arrayBuffer()));
  return true;
}

async function syncAssets(weeks: Week[]) {
  const studentDir = new URL("students/", IMAGES);
  await mkdir(studentDir, { recursive: true });
  const ids = new Set(weeks.flatMap((w) => w.students.map((s) => s.id)).filter((id): id is number => id !== null));
  const jobs: [URL, string][] = [
    ...Object.entries(STATIC_ASSETS).map(([file, url]): [URL, string] => [new URL(file, IMAGES), url]),
    ...[...ids].map((id): [URL, string] => [new URL(`${id}.webp`, studentDir), `${SCHALE_IMAGES}/student/collection/${id}.webp`]),
  ];
  let downloaded = 0;
  for (const [target, source] of jobs) if (await saveAsset(target, source)) downloaded++;
  let removed = 0;
  for (const file of await readdir(studentDir)) {
    if (ids.has(Number(file.replace(/\.webp$/, "")))) continue;
    await rm(new URL(file, studentDir));
    removed++;
  }
  console.log(`Assets: ${downloaded} downloaded, ${removed} removed, ${jobs.length - downloaded} cached`);
}

async function main() {
  const [sheetBuffer, studentsBuffer] = await Promise.all([download(SHEET_URL), download(SCHALE_STUDENTS_URL)]);
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(sheetBuffer);
  const students = Object.values(JSON.parse(Buffer.from(studentsBuffer).toString("utf8")) as Record<string, SchaleStudent>);
  const resolve: Resolver = buildStudentIndex(students);
  const unmatched = new Set<string>();
  const { weeks, incomeBanners } = parseWeeks(book, resolve, unmatched);
  inferRaidTypes(weeks);
  const overview = sheet(book, "Overview");
  const updatedAnchor = find(overview, is("Last Update"), 5);
  const data: PlannerData = {
    source: {
      sheet: SHEET_ID,
      updated: date(overview.getRow(updatedAnchor.row).getCell(updatedAnchor.col + 1)) ?? "",
    },
    weeks,
    rules: parseRules(book),
  };
  validate(data, incomeBanners);
  await mkdir(new URL("../data/", import.meta.url), { recursive: true });
  await syncAssets(weeks);
  await writeFile(OUTPUT, JSON.stringify(data, null, 2) + "\n");
  console.log(`Synced ${weeks.length} weeks, sheet updated ${data.source.updated}`);
  if (unmatched.size) console.warn(`Unmatched student names: ${[...unmatched].join(", ")}`);
}

main().catch((error) => {
  console.error(error instanceof SyncError ? `Sync failed: ${error.message}` : error);
  process.exit(1);
});

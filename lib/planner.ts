import type { PlannerData, Rebate, Week } from "./types";
import {
  DAILY_MISSIONS,
  GA_TICKET_PULLS,
  HALF_MONTHLY_PACK,
  LOGIN_PER_DAY,
  MAINTENANCE_PER_HOUR,
  MONTHLY_PACK,
  PULL_COST,
  RAID_ACHIEVEMENTS,
  RAID_SCORE_REWARD,
  REBATE_CAP,
  WEEKLY_MISSIONS,
} from "./rules";

export interface Settings {
  pyroxene: number;
  tickets: number;
  dailyMissions: boolean;
  weeklyMissions: boolean;
  login: boolean;
  pvpRank: string;
  raidRank: string;
  refreshes: string;
  monthlyPack: boolean;
  halfMonthlyPack: boolean;
  rebate: boolean;
  horizon: number;
  goalWeek: string;
  goalPulls: number;
}

export interface WeekPlan {
  pulls: number;
  adjust: number;
}

export interface SavedState {
  settings: Settings;
  plans: Record<string, WeekPlan>;
}

export interface Line {
  label: string;
  amount: number;
}

export interface Row {
  week: Week;
  bannerWeek: Week | null;
  partial: boolean;
  income: number;
  lines: Line[];
  ticketsGained: number;
  plan: WeekPlan;
  free: number;
  ticketsUsed: number;
  pullSpend: number;
  refreshSpend: number;
  pyroxene: number;
  tickets: number;
  availablePulls: number;
}

export interface Projection {
  rows: Row[];
  goal: Goal | null;
}

export interface Goal {
  row: Row;
  pulls: number;
  shortfall: number;
}

export function defaultSettings(data: PlannerData): Settings {
  return {
    pyroxene: 0,
    tickets: 0,
    dailyMissions: true,
    weeklyMissions: true,
    login: true,
    pvpRank: data.rules.pvpRanks.find((r) => r.label.includes("501-1000"))?.label ?? data.rules.pvpRanks[0]?.label ?? "",
    raidRank: data.rules.raidRanks.find((r) => r.label === "Gold")?.label ?? data.rules.raidRanks[0]?.label ?? "",
    refreshes: data.rules.refreshCosts[0]?.label ?? "",
    monthlyPack: false,
    halfMonthlyPack: false,
    rebate: true,
    horizon: 26,
    goalWeek: "",
    goalPulls: 200,
  };
}

const DAY = 86_400_000;

function toTime(iso: string): number {
  return Date.parse(`${iso}T00:00:00Z`);
}

function daysBetween(from: string, to: string): number {
  return Math.round((toTime(to) - toTime(from)) / DAY);
}

function containsMonthStart(from: string, to: string): boolean {
  for (let t = toTime(from); t < toTime(to); t += DAY) {
    if (new Date(t).getUTCDate() === 1) return true;
  }
  return false;
}

export function rebateFor(pulls: number, rebates: Rebate[]): number {
  if (pulls >= REBATE_CAP.pulls) return REBATE_CAP.free;
  let free = 0;
  for (const r of rebates) if (pulls >= r.pulls) free = r.free;
  return free;
}

export function pvpPerDay(data: PlannerData, settings: Settings): number {
  return data.rules.pvpRanks.find((r) => r.label === settings.pvpRank)?.pyro ?? 0;
}

export function dailyRate(data: PlannerData, settings: Settings): number {
  return (
    (settings.dailyMissions ? DAILY_MISSIONS : 0) +
    (settings.login ? LOGIN_PER_DAY : 0) +
    pvpPerDay(data, settings) +
    (settings.monthlyPack ? MONTHLY_PACK.daily : 0) +
    (settings.halfMonthlyPack ? HALF_MONTHLY_PACK.daily : 0)
  );
}

export function weeklyBase(data: PlannerData, settings: Settings): number {
  return dailyRate(data, settings) * 7 + (settings.weeklyMissions ? WEEKLY_MISSIONS : 0);
}

export function project(data: PlannerData, state: SavedState, today: string): Projection {
  const { settings, plans } = state;
  const { rules } = data;
  const rankReward = rules.raidRanks.find((r) => r.label === settings.raidRank)?.pyro ?? 0;
  const refreshCost = rules.refreshCosts.find((r) => r.label === settings.refreshes)?.cost ?? 0;
  const perDay = dailyRate(data, settings);

  const firstIndex = data.weeks.findIndex((w) => w.end > today);
  const visible = firstIndex < 0 ? [] : data.weeks.slice(firstIndex);
  const limited = settings.horizon > 0 ? visible.slice(0, settings.horizon) : visible;

  let pyroxene = settings.pyroxene;
  let tickets = settings.tickets;
  const rows: Row[] = [];

  limited.forEach((week, i) => {
    const index = firstIndex + i;
    const previous = data.weeks[index - 1];
    const bannerWeek = week.banner ? week : week.continues && previous ? previous : null;
    const partial = week.start < today;
    const from = partial ? today : week.start;
    const days = daysBetween(from, week.end);
    const lines: Line[] = [];
    const add = (label: string, amount: number) => {
      if (amount) lines.push({ label, amount: Math.round(amount) });
    };

    add("Daily income", perDay * days);
    if (settings.weeklyMissions) add("Weekly missions", (WEEKLY_MISSIONS * days) / 7);
    if (containsMonthStart(from, week.end)) {
      if (settings.monthlyPack) add("Monthly pack", MONTHLY_PACK.instant);
      if (settings.halfMonthlyPack) add("Half-monthly pack", HALF_MONTHLY_PACK.instant);
    }
    if (!partial) add("Maintenance", week.maintenanceHours * MAINTENANCE_PER_HOUR);
    if (week.raidType === "TA" || week.raidType === "GA") add(`${week.raidType} score`, RAID_SCORE_REWARD);
    if (!partial && previous?.raidType === "TA") add(`TA ${settings.raidRank}`, rankReward);
    add("Raid achievements", RAID_ACHIEVEMENTS[week.raidType]);
    for (const item of week.items) add(item.description || item.category, item.amount);

    const income = lines.reduce((sum, l) => sum + l.amount, 0);
    const ticketsGained = week.raidType === "GA" ? GA_TICKET_PULLS : 0;
    const plan = plans[week.start] ?? { pulls: 0, adjust: 0 };

    pyroxene += income + plan.adjust;
    tickets += ticketsGained;
    const availablePulls = Math.floor(Math.max(0, pyroxene) / PULL_COST) + tickets;

    const free = settings.rebate ? rebateFor(plan.pulls, rules.rebates) : 0;
    const paid = Math.max(0, plan.pulls - free);
    const ticketsUsed = Math.min(tickets, paid);
    const pullSpend = (paid - ticketsUsed) * PULL_COST;
    const refreshSpend = refreshCost * days;

    tickets -= ticketsUsed;
    pyroxene -= pullSpend + refreshSpend;

    rows.push({
      week,
      bannerWeek,
      partial,
      income,
      lines,
      ticketsGained,
      plan,
      free,
      ticketsUsed,
      pullSpend,
      refreshSpend,
      pyroxene,
      tickets,
      availablePulls,
    });
  });

  const goalRow = rows.find((r) => r.week.start === settings.goalWeek);
  let goal: Goal | null = null;
  if (goalRow && settings.goalPulls > 0) {
    const needPaid = settings.goalPulls - (settings.rebate ? rebateFor(settings.goalPulls, rules.rebates) : 0);
    const before = goalRow.pyroxene + goalRow.pullSpend + goalRow.refreshSpend;
    const ticketsBefore = goalRow.tickets + goalRow.ticketsUsed;
    const shortfall = Math.max(0, (needPaid - ticketsBefore) * PULL_COST - Math.max(0, before));
    goal = { row: goalRow, pulls: settings.goalPulls, shortfall };
  }

  return { rows, goal };
}

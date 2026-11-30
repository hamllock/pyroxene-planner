"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import type { Row, WeekPlan } from "@/lib/planner";
import type { Student, Week } from "@/lib/types";
import { formatDay, formatNumber, formatSigned, studentIcon, studentPage } from "@/lib/format";
import { INCOME_POPOVER_ID, IncomePopover } from "./IncomePopover";
import { RaidIcon } from "./RaidIcon";

interface Props {
  rows: Row[];
  onPlan: (start: string, patch: Partial<WeekPlan>) => void;
}

function Students({ students }: { students: Student[] }) {
  return (
    <div className="students">
      {students.map((s) =>
        s.id ? (
          <a
            key={s.label}
            className={`student type-${(s.type ?? "none").toLowerCase()}`}
            href={studentPage(s.id)}
            target="_blank"
            rel="noreferrer"
            title={s.name}
          >
            <span className="student-frame">
              <Image src={studentIcon(s.id)} alt={s.name} width={48} height={48} unoptimized />
            </span>
          </a>
        ) : (
          <span key={s.label} className="student-text">
            {s.label}
          </span>
        ),
      )}
    </div>
  );
}

const RAID_NAMES = {
  TA: "Total Assault",
  GA: "Grand Assault",
  JFD: "Joint Firing Drill",
  FRR: "Final Restriction Release",
  "": "",
} as const;

function Raid({ row }: { row: Row }) {
  const { raidType, raid } = row.week;
  if (!raid && !raidType) return null;
  const name = raid.replace(/^S\d+\s*/, "");
  return (
    <div className="raid">
      {raidType && (
        <span className="raid-icon" role="img" aria-label={RAID_NAMES[raidType]} title={RAID_NAMES[raidType]}>
          <RaidIcon type={raidType} />
        </span>
      )}
      {name.toUpperCase() !== raidType && <span>{name}</span>}
    </div>
  );
}

function PlanInput({ value, onChange, label }: { value: number; onChange: (value: number) => void; label: string }) {
  return (
    <input
      className="cell-input"
      type="number"
      inputMode="numeric"
      aria-label={label}
      value={value === 0 ? "" : value}
      placeholder="0"
      onChange={(e) => onChange(Number(e.target.value) || 0)}
    />
  );
}

interface BannerCell {
  banner: Week;
  span: number;
}

function bannerCells(rows: Row[]): (BannerCell | null | "covered")[] {
  const cells: (BannerCell | null | "covered")[] = rows.map(() => null);
  for (let i = 0; i < rows.length; i++) {
    const banner = rows[i].bannerWeek;
    if (!banner) continue;
    let span = 0;
    let j = i;
    while (j < rows.length && rows[j].bannerWeek === banner) {
      span += 1;
      if (j > i) cells[j] = "covered";
      j++;
    }
    cells[i] = { banner, span };
    i = j - 1;
  }
  return cells;
}

function stripes(rows: Row[]): boolean[] {
  let odd = true;
  return rows.map((row, i) => {
    const sameGroup = i > 0 && row.bannerWeek !== null && row.bannerWeek === rows[i - 1].bannerWeek;
    if (!sameGroup) odd = !odd;
    return odd;
  });
}

export function Timeline({ rows, onPlan }: Props) {
  const [selected, setSelected] = useState<string | null>(null);
  const anchor = useRef<HTMLElement | null>(null);
  const [hover, setHover] = useState<{ row: string; banner: boolean } | null>(null);
  const cells = bannerCells(rows);
  const striped = stripes(rows);
  const groupOf = (row: Row) => row.bannerWeek?.start ?? row.week.start;
  const hoveredRow = hover ? rows.find((r) => r.week.start === hover.row) : undefined;
  const hoveredGroup = hoveredRow ? groupOf(hoveredRow) : null;

  return (
    <div className="table-wrap">
      <table className="timeline">
        <thead>
          <tr>
            <th>Week</th>
            <th>Banner</th>
            <th>Raid</th>
            <th className="num">Income</th>
            <th className="num">Pulls</th>
            <th className="num">Adjust</th>
            <th className="num">Spent</th>
            <th className="num">Pyroxene</th>
            <th className="num">Tickets</th>
            <th className="num">Can pull</th>
          </tr>
        </thead>
        <tbody onMouseLeave={() => setHover(null)}>
          {rows.map((row, i) => {
            const { week } = row;
            const cell = cells[i];
            const spent = row.pullSpend + row.refreshSpend;
            const highlighted = hover?.banner ? hoveredGroup === groupOf(row) : hover?.row === week.start;
            const rowClass = [
              cell === "covered" ? "continued" : "group-start",
              striped[i] ? "stripe" : "",
              highlighted ? "hover" : "",
            ].join(" ");
            return (
                <tr
                  key={week.start}
                  className={rowClass}
                  onMouseOver={(e) => {
                    const banner = (e.target as Element).closest("td.banner-cell") !== null;
                    if (hover?.row !== week.start || hover.banner !== banner) setHover({ row: week.start, banner });
                  }}
                >
                  <td className="week">
                    <span>{formatDay(week.start)}</span>
                    {row.partial && <span className="tag tag-now">Now</span>}
                  </td>
                  {cell === null && <td />}
                  {cell && cell !== "covered" && (
                    <td className={`banner-cell${hoveredGroup === groupOf(row) ? " hover" : ""}`} rowSpan={cell.span}>
                      <Students students={cell.banner.students} />
                    </td>
                  )}
                  <td>
                    <Raid row={row} />
                  </td>
                  <td className="num">
                    <button
                      type="button"
                      className="link"
                      popoverTarget={INCOME_POPOVER_ID}
                      onClick={(e) => {
                        e.preventDefault();
                        const popover = document.getElementById(INCOME_POPOVER_ID);
                        if (!popover) return;
                        const open = popover.matches(":popover-open");
                        if (open && selected === week.start) {
                          popover.hidePopover();
                          return;
                        }
                        anchor.current = e.currentTarget;
                        setSelected(week.start);
                        if (!open) popover.showPopover();
                      }}
                    >
                      {formatSigned(row.income)}
                    </button>
                  </td>
                  <td className="num">
                    <PlanInput label="Pulls" value={row.plan.pulls} onChange={(pulls) => onPlan(week.start, { pulls })} />
                  </td>
                  <td className="num">
                    <PlanInput label="Adjust" value={row.plan.adjust} onChange={(adjust) => onPlan(week.start, { adjust })} />
                  </td>
                  <td className="num muted">{spent ? `-${formatNumber(spent)}` : ""}</td>
                  <td className={`num strong${row.pyroxene < 0 ? " negative" : ""}`}>{formatNumber(row.pyroxene)}</td>
                  <td className="num">{row.tickets || ""}</td>
                  <td className="num">{formatNumber(row.availablePulls)}</td>
                </tr>
            );
          })}
        </tbody>
      </table>
      <IncomePopover row={rows.find((r) => r.week.start === selected) ?? null} anchor={anchor} />
    </div>
  );
}

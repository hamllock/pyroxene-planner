"use client";

import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import type { Row } from "@/lib/planner";
import { formatDay, formatNumber, formatSigned } from "@/lib/format";

export const INCOME_POPOVER_ID = "income-popover";

const GAP = 6;
const EDGE = 8;

function Lines({ row }: { row: Row }) {
  return (
    <ul className="lines">
      {row.lines.map((line, k) => (
        <li key={k}>
          <span>{line.label}</span>
          <span>{formatSigned(line.amount)}</span>
        </li>
      ))}
      {row.ticketsGained > 0 && (
        <li>
          <span>GA ticket</span>
          <span>+{row.ticketsGained} pulls</span>
        </li>
      )}
      {row.free > 0 && (
        <li>
          <span>Rebate</span>
          <span>{row.free} free pulls</span>
        </li>
      )}
      {row.ticketsUsed > 0 && (
        <li>
          <span>Tickets used</span>
          <span>{row.ticketsUsed}</span>
        </li>
      )}
      {row.refreshSpend > 0 && (
        <li>
          <span>AP refreshes</span>
          <span>-{formatNumber(row.refreshSpend)}</span>
        </li>
      )}
    </ul>
  );
}

export function IncomePopover({ row, anchor }: { row: Row | null; anchor: RefObject<HTMLElement | null> }) {
  const ref = useRef<HTMLDivElement>(null);

  const place = () => {
    const el = ref.current;
    const target = anchor.current;
    if (!el || !target || !el.matches(":popover-open")) return;
    const a = target.getBoundingClientRect();
    const { width, height } = el.getBoundingClientRect();
    const below = a.bottom + GAP;
    const top = below + height > window.innerHeight - EDGE ? Math.max(EDGE, a.top - GAP - height) : below;
    const left = Math.min(Math.max(EDGE, a.right - width), window.innerWidth - width - EDGE);
    el.style.top = `${top}px`;
    el.style.left = `${left}px`;
  };

  useLayoutEffect(place);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reposition = () => place();
    const onToggle = (event: Event) => {
      if ((event as ToggleEvent).newState === "open") {
        place();
        window.addEventListener("scroll", reposition, true);
        window.addEventListener("resize", reposition);
      } else {
        window.removeEventListener("scroll", reposition, true);
        window.removeEventListener("resize", reposition);
      }
    };
    el.addEventListener("toggle", onToggle);
    return () => {
      el.removeEventListener("toggle", onToggle);
      window.removeEventListener("scroll", reposition, true);
      window.removeEventListener("resize", reposition);
    };
  });

  return (
    <div ref={ref} id={INCOME_POPOVER_ID} popover="auto" className="popover" role="dialog" aria-label="Income breakdown">
      {row && (
        <>
          <div className="popover-header">
            <span>
              {formatDay(row.week.start)} – {formatDay(row.week.end)}
            </span>
            <strong>{formatSigned(row.income)}</strong>
          </div>
          <Lines row={row} />
        </>
      )}
    </div>
  );
}

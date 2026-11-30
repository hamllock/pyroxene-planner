"use client";

import { useMemo } from "react";
import type { PlannerData } from "@/lib/types";
import { defaultSettings, project, type SavedState, type Settings as PlannerSettings, type WeekPlan } from "@/lib/planner";
import { clearState, saveState, useSavedState, useToday } from "@/lib/store";
import { Settings } from "./Settings";
import { Timeline } from "./Timeline";

const HORIZONS = [
  { label: "3M", weeks: 13 },
  { label: "6M", weeks: 26 },
  { label: "1Y", weeks: 52 },
  { label: "All", weeks: 0 },
];

export function Planner({ data }: { data: PlannerData }) {
  const defaults = useMemo(() => defaultSettings(data), [data]);
  const state = useSavedState(defaults);
  const today = useToday();
  const projection = useMemo(() => (state && today ? project(data, state, today) : null), [data, state, today]);

  if (!state || !projection) return <div className="loading" />;

  const update = (next: SavedState) => saveState(next);
  const setSettings = (patch: Partial<PlannerSettings>) => update({ ...state, settings: { ...state.settings, ...patch } });
  const setPlan = (start: string, patch: Partial<WeekPlan>) => {
    const current = state.plans[start] ?? { pulls: 0, adjust: 0 };
    update({ ...state, plans: { ...state.plans, [start]: { ...current, ...patch } } });
  };

  return (
    <div className="layout">
      <Settings data={data} settings={state.settings} projection={projection} onChange={setSettings} />
      <div className="toolbar">
        <button type="button" className="btn btn-ghost" onClick={clearState}>
          Reset
        </button>
        <div className="btn-group" role="group" aria-label="Range">
          {HORIZONS.map((h) => (
            <button
              key={h.label}
              type="button"
              className={`btn${state.settings.horizon === h.weeks ? " active" : ""}`}
              onClick={() => setSettings({ horizon: h.weeks })}
            >
              {h.label}
            </button>
          ))}
        </div>
      </div>
      <Timeline rows={projection.rows} onPlan={setPlan} />
    </div>
  );
}

"use client";

import Image from "next/image";
import type { PlannerData } from "@/lib/types";
import { weeklyBase, type Projection, type Settings as PlannerSettings } from "@/lib/planner";
import { DAILY_MISSIONS, HALF_MONTHLY_PACK, LOGIN_PER_DAY, MONTHLY_PACK, PULL_COST, REBATE_CAP, WEEKLY_MISSIONS } from "@/lib/rules";
import { formatDay, formatNumber, PYROXENE_ICON, TICKET_ICON } from "@/lib/format";
import { Card, NumberField, SelectField, SwitchList, SwitchRow } from "./fields";

interface Props {
  data: PlannerData;
  settings: PlannerSettings;
  projection: Projection;
  onChange: (patch: Partial<PlannerSettings>) => void;
}

export function Settings({ data, settings, projection, onChange }: Props) {
  const { rules } = data;
  const bannerWeeks = projection.rows.filter((r) => r.week.banner);
  const goal = projection.goal;

  return (
    <div className="settings">
      <Card title="Standings">
        <NumberField
          label="Pyroxene"
          value={settings.pyroxene}
          min={0}
          icon={<Image src={PYROXENE_ICON} alt="" width={24} height={24} unoptimized />}
          onChange={(pyroxene) => onChange({ pyroxene })}
        />
        <NumberField
          label="Recruitment tickets"
          value={settings.tickets}
          min={0}
          icon={<Image src={TICKET_ICON} alt="" width={24} height={24} unoptimized />}
          onChange={(tickets) => onChange({ tickets })}
        />
      </Card>

      <Card title="Income">
        <SwitchList>
          <SwitchRow
            label="Daily missions"
            value={`${DAILY_MISSIONS}/day`}
            checked={settings.dailyMissions}
            onChange={(dailyMissions) => onChange({ dailyMissions })}
          />
          <SwitchRow
            label="Weekly missions"
            value={`${WEEKLY_MISSIONS}/week`}
            checked={settings.weeklyMissions}
            onChange={(weeklyMissions) => onChange({ weeklyMissions })}
          />
          <SwitchRow label="Login" value={`${LOGIN_PER_DAY}/day`} checked={settings.login} onChange={(login) => onChange({ login })} />
          <SwitchRow
            label="Monthly pack"
            value={`${MONTHLY_PACK.daily}/day + ${MONTHLY_PACK.instant}`}
            checked={settings.monthlyPack}
            onChange={(monthlyPack) => onChange({ monthlyPack })}
          />
          <SwitchRow
            label="Half-monthly pack"
            value={`${HALF_MONTHLY_PACK.daily}/day + ${HALF_MONTHLY_PACK.instant}`}
            checked={settings.halfMonthlyPack}
            onChange={(halfMonthlyPack) => onChange({ halfMonthlyPack })}
          />
        </SwitchList>
        <div className="total">
          <span>Base income per week</span>
          <strong>{formatNumber(weeklyBase(data, settings))}</strong>
        </div>
      </Card>

      <Card title="Ranks">
        <SelectField
          label="Tactical Challenge"
          value={settings.pvpRank}
          options={rules.pvpRanks.map((r) => ({ value: r.label, label: `${r.label.replace(/^Rank /, "")} · ${r.pyro}/day` }))}
          onChange={(pvpRank) => onChange({ pvpRank })}
        />
        <SelectField
          label="Total Assault"
          value={settings.raidRank}
          options={rules.raidRanks.map((r) => ({ value: r.label, label: `${r.label} · ${formatNumber(r.pyro)}` }))}
          onChange={(raidRank) => onChange({ raidRank })}
        />
      </Card>

      <Card title="Spending">
        <SelectField
          label="AP refreshes per day"
          value={settings.refreshes}
          options={rules.refreshCosts.map((r) => ({ value: r.label, label: r.cost ? `${r.label} · ${r.cost}/day` : r.label }))}
          onChange={(refreshes) => onChange({ refreshes })}
        />
        <SwitchList>
          <SwitchRow
            label="Pull rebates"
            checked={settings.rebate}
            onChange={(rebate) => onChange({ rebate })}
            hint={
              <>
                Pulling on a banner gives free pulls once you reach set totals on that banner (pulls → free pulls):
                <span className="hint-list">
                  {[...rules.rebates, REBATE_CAP].map((r) => (
                    <span key={r.pulls}>
                      {r.pulls} → {r.free}
                    </span>
                  ))}
                </span>
                When on, the pulls you plan on a banner count these, so they cost less pyroxene.
              </>
            }
          />
        </SwitchList>
      </Card>

      <Card title="Goal">
        <SelectField
          label="Banner"
          value={settings.goalWeek}
          options={[
            { value: "", label: "None" },
            ...bannerWeeks.map((r) => ({
              value: r.week.start,
              label: `${formatDay(r.week.start)} · ${r.week.students[0]?.name ?? r.week.banner}`,
            })),
          ]}
          onChange={(goalWeek) => onChange({ goalWeek })}
        />
        <NumberField label="Pulls" value={settings.goalPulls} min={0} onChange={(goalPulls) => onChange({ goalPulls })} />
        {goal && (
          <div className={`goal ${goal.shortfall > 0 ? "short" : "ready"}`}>
            {goal.shortfall > 0 ? (
              <>
                <strong>{formatNumber(goal.shortfall)}</strong> pyroxene short
                <span className="goal-pulls">{Math.ceil(goal.shortfall / PULL_COST)} pulls</span>
              </>
            ) : (
              <>
                <strong>Ready</strong> for {goal.pulls} pulls
              </>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}

export type RaidType = "TA" | "GA" | "JFD" | "FRR" | "";

export type IncomeCategory = "Bonus" | "Story" | "Event";

export interface IncomeItem {
  category: IncomeCategory;
  amount: number;
  description: string;
}

export type AttackType = "Explosion" | "Pierce" | "Mystic" | "Sonic" | "Chemical";

export interface Student {
  label: string;
  id: number | null;
  name: string;
  type: AttackType | null;
}

export interface Week {
  start: string;
  end: string;
  days: number;
  banner: string;
  continues: string;
  students: Student[];
  raidType: RaidType;
  raid: string;
  maintenanceHours: number;
  items: IncomeItem[];
}

export interface RankReward {
  label: string;
  pyro: number;
}

export interface RefreshCost {
  label: string;
  cost: number;
}

export interface Rebate {
  pulls: number;
  free: number;
}

export interface PlannerData {
  source: {
    sheet: string;
    updated: string;
  };
  weeks: Week[];
  rules: {
    pvpRanks: RankReward[];
    raidRanks: RankReward[];
    refreshCosts: RefreshCost[];
    rebates: Rebate[];
  };
}

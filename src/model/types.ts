export type SectionKey = 'goals' | 'annual' | 'priorities' | 'metrics' | 'owners';
export type Status = 'on_track' | 'at_risk' | 'off_track' | 'no_data';
export type LinkLevel = 'strong' | 'medium' | 'weak' | 'lead' | 'support' | 'informed';

export interface MetricValue {
  id: string;
  value: number;
  measuredOn: string;
  note?: string;
}

export interface Metric {
  unit: string;
  direction: 'higher_better' | 'lower_better';
  baseline: number;
  target: number;
  startDate: string;
  endDate: string;
  values: MetricValue[];
}

export interface Item {
  id: string;
  section: SectionKey;
  order: number;
  title: string;
  description?: string;
  dueDate?: string;
  statusOverride?: { value: Status; reason: string; at: string };
  metric?: Metric;
  ownerType?: 'user' | 'external';
}

export interface Link {
  a: string;
  b: string;
  level: LinkLevel;
}

export interface Matrix {
  items: Item[];
  links: Link[];
}

export interface SectionConfig {
  key: SectionKey;
  label: string;
  singular: string;
  prefix: string;
  max: number;
}

export const SECTIONS: Record<SectionKey, SectionConfig> = {
  goals: { key: 'goals', label: 'Long-term goals', singular: 'long-term goal', prefix: 'L', max: 3 },
  annual: { key: 'annual', label: 'Annual objectives', singular: 'annual objective', prefix: 'A', max: 5 },
  priorities: { key: 'priorities', label: 'Top-level priorities', singular: 'top-level priority', prefix: 'P', max: 8 },
  metrics: { key: 'metrics', label: 'Metrics to improve', singular: 'metric', prefix: 'M', max: 8 },
  owners: { key: 'owners', label: 'Owners', singular: 'owner', prefix: 'R', max: 8 },
};

/** Chain order used to canonicalise links (a = earlier section). */
export const SECTION_ORDER: SectionKey[] = ['goals', 'annual', 'priorities', 'metrics', 'owners'];

export const STATUS_LABEL: Record<Status, string> = {
  on_track: 'On track',
  at_risk: 'At risk',
  off_track: 'Off track',
  no_data: 'No data',
};

export const LEVEL_LABEL: Record<LinkLevel, string> = {
  strong: 'strong',
  medium: 'medium',
  weak: 'weak',
  lead: 'lead',
  support: 'support',
  informed: 'informed',
};

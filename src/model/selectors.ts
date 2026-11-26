import { SECTIONS, SECTION_ORDER } from './types';
import type { Item, Link, LinkLevel, Matrix, SectionKey } from './types';

export const GRID_LEVELS: LinkLevel[] = ['strong', 'medium', 'weak'];
export const OWNER_LEVELS: LinkLevel[] = ['lead', 'support', 'informed'];

const ALLOWED_PAIRS = new Set([
  'goals|annual',
  'annual|priorities',
  'priorities|metrics',
  'priorities|owners',
  'goals|metrics',
]);

export function allowedPair(s1: SectionKey, s2: SectionKey): boolean {
  const [x, y] = SECTION_ORDER.indexOf(s1) <= SECTION_ORDER.indexOf(s2) ? [s1, s2] : [s2, s1];
  return ALLOWED_PAIRS.has(`${x}|${y}`);
}

export function itemsBySection(matrix: Matrix, section: SectionKey): Item[] {
  return matrix.items.filter((i) => i.section === section).sort((a, b) => a.order - b.order);
}

export function itemById(matrix: Matrix, id: string): Item | undefined {
  return matrix.items.find((i) => i.id === id);
}

/** Positional label such as "P2" — derived from sorted order, never stored. */
export function positionalLabel(matrix: Matrix, id: string): string {
  const item = itemById(matrix, id);
  if (!item) return '?';
  const idx = itemsBySection(matrix, item.section).findIndex((i) => i.id === id);
  return `${SECTIONS[item.section].prefix}${idx + 1}`;
}

export function findLink(matrix: Matrix, x: string, y: string): Link | undefined {
  return matrix.links.find((l) => (l.a === x && l.b === y) || (l.a === y && l.b === x));
}

export function linksOf(matrix: Matrix, id: string): Link[] {
  return matrix.links.filter((l) => l.a === id || l.b === id);
}

export function otherEnd(link: Link, id: string): string {
  return link.a === id ? link.b : link.a;
}

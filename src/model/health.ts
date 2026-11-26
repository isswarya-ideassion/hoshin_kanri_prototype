import type { Matrix } from './types';
import { itemsBySection, linksOf, otherEnd, positionalLabel, itemById } from './selectors';

export interface HealthWarning {
  itemId: string;
  message: string;
}

export function healthWarnings(matrix: Matrix): HealthWarning[] {
  const out: HealthWarning[] = [];
  const label = (id: string) => `${positionalLabel(matrix, id)} “${itemById(matrix, id)?.title ?? ''}”`;
  const linkedTo = (id: string, section: string) =>
    linksOf(matrix, id).filter((l) => itemById(matrix, otherEnd(l, id))?.section === section);

  for (const a of itemsBySection(matrix, 'annual')) {
    if (linkedTo(a.id, 'priorities').length === 0) {
      out.push({ itemId: a.id, message: `${label(a.id)} has no priority` });
    }
  }
  for (const p of itemsBySection(matrix, 'priorities')) {
    if (linkedTo(p.id, 'metrics').length === 0) {
      out.push({ itemId: p.id, message: `${label(p.id)} has no metric` });
    }
    const leads = linkedTo(p.id, 'owners').filter((l) => l.level === 'lead').length;
    if (leads === 0) out.push({ itemId: p.id, message: `${label(p.id)} has no Lead` });
    if (leads > 1) out.push({ itemId: p.id, message: `${label(p.id)} has more than one Lead` });
  }
  for (const m of itemsBySection(matrix, 'metrics')) {
    if (linkedTo(m.id, 'priorities').length === 0) {
      out.push({ itemId: m.id, message: `${label(m.id)} is not linked to any priority` });
    }
  }
  return out;
}

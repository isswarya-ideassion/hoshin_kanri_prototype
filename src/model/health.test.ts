import { describe, expect, it } from 'vitest';
import { healthWarnings } from './health';
import { createSampleMatrix } from './sampleData';
import { matrixReducer } from './reducer';
import type { Matrix } from './types';

const messages = (m: Matrix) => healthWarnings(m).map((w) => w.message);
const cycle = (m: Matrix, x: string, y: string) => matrixReducer(m, { type: 'cycleLink', x, y });

describe('healthWarnings', () => {
  it('sample data only warns about A4 having no priority', () => {
    expect(messages(createSampleMatrix())).toEqual(['A4 “Launch in one new city” has no priority']);
  });

  it('warns about a priority with no metric, and a metric with no priority', () => {
    let m = createSampleMatrix();
    for (let i = 0; i < 3; i++) m = cycle(m, 'prio-4', 'metric-3'); // strong → medium → weak → blank
    expect(messages(m)).toContain('P4 “Barcode scanning at packing” has no metric');
    expect(messages(m)).toContain('M3 “Order error rate” is not linked to any priority');
  });

  it('warns about no Lead and about more than one Lead', () => {
    let m = createSampleMatrix();
    m = cycle(m, 'prio-1', 'owner-1'); // lead → support: P1 has no Lead
    expect(messages(m)).toContain('P1 “Open 6 dark stores” has no Lead');
    m = cycle(cycle(m, 'prio-1', 'owner-1'), 'prio-1', 'owner-1'); // informed → blank → ...
    m = cycle(m, 'prio-1', 'owner-1'); // blank → lead again
    m = cycle(m, 'prio-1', 'owner-2'); // second Lead
    expect(messages(m)).toContain('P1 “Open 6 dark stores” has more than one Lead');
  });
});

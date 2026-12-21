import test from 'node:test';
import assert from 'node:assert/strict';
import { groupLines, lineCurve } from './relationships.ts';
import type { SimLink, SimNode } from './types.ts';
import type { RelationshipType } from '../../types/graph.ts';

const node = (id: string, x: number, y: number) =>
  ({ id, x, y, radius: 20, data: {} }) as unknown as SimNode;
const link = (id: string, s: string, t: string, type: RelationshipType) =>
  ({ id, sourceId: s, targetId: t, data: { type, label: id } }) as unknown as SimLink;

test('two perspectives of one type share one line', () => {
  const lines = groupLines([link('a', 'A', 'B', 'family'), link('b', 'B', 'A', 'family')]);
  assert.equal(lines.length, 1);
  assert.equal(lines[0].links.length, 2);
});

test('different types stay on separate lines', () => {
  const lines = groupLines([link('a', 'A', 'B', 'family'), link('b', 'B', 'A', 'romantic')]);
  assert.equal(lines.length, 2);
});

test('a private connection stays selectable alongside a public one of the same type', () => {
  const extra = link('b', 'A', 'B', 'family');
  extra.data.private = true;
  assert.equal(groupLines([link('a', 'A', 'B', 'family'), extra]).length, 2);
});

test('reversing a relationship preserves its curve', () => {
  const A = node('A', 0, 0);
  const B = node('B', 300, 100);
  const world = new Map([['A', A], ['B', B]]);
  // Line geometry as drawn: endpoints come from the line's first record.
  const drawn = (links: SimLink[]) =>
    groupLines(links).map(({ links: l, bend }) =>
      lineCurve(world.get(l[0].sourceId)!, world.get(l[0].targetId)!, bend).pointAt(0.5));
  const before = drawn([link('a', 'A', 'B', 'family'), link('b', 'A', 'B', 'romantic')]);
  const after = drawn([link('a', 'A', 'B', 'family'), link('b', 'B', 'A', 'romantic')]);
  assert.equal(before.length, 2);
  for (let i = 0; i < 2; i++) {
    assert.ok(Math.abs(before[i].x - after[i].x) < 1e-9);
    assert.ok(Math.abs(before[i].y - after[i].y) < 1e-9);
  }
  assert.notDeepEqual(before[0], before[1]);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { clusteredLayout } from './layout.ts';
import type { CharacterNode } from '../../types/graph.ts';

const chars = ['a', 'b', 'c'].map(
  (id) => ({ id, name: id, universe: 'birdcage', group: '', tags: [] }) as unknown as CharacterNode
);

test('portrait rotation swaps positions and ellipse radii', () => {
  const land = clusteredLayout(chars, [], new Map(), false);
  const port = clusteredLayout(chars, [], new Map(), true);
  for (const c of chars) {
    const l = land.positions.get(c.id)!;
    const p = port.positions.get(c.id)!;
    assert.equal(p.x, l.y);
    assert.equal(p.y, l.x);
  }
  const lb = land.badges[0];
  const pb = port.badges[0];
  assert.deepEqual([pb.x, pb.y, pb.rx, pb.ry], [lb.y, lb.x, lb.ry, lb.rx]);
});

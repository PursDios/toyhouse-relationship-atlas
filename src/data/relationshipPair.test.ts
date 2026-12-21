import { test } from 'node:test';
import assert from 'node:assert/strict';
import { orderPairEdges } from './relationshipPair.ts';
import type { RelationshipEdge } from '../types/graph.ts';

const e = (id: string, source: string, target: string) =>
  ({ id, source, target, type: 'friendship', label: '', description: '' }) as unknown as RelationshipEdge;

test('selected perspective comes first, unrelated pairs excluded', () => {
  const all = [e('x', 'a', 'c'), e('ab', 'a', 'b'), e('ba', 'b', 'a'), e('ab2', 'a', 'b')];
  assert.deepEqual(orderPairEdges(all, all[2]).map((r) => r.id), ['ba', 'ab', 'ab2']);
  assert.deepEqual(orderPairEdges(all, all[1]).map((r) => r.id), ['ab', 'ba', 'ab2']);
});

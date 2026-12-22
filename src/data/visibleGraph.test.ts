import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { computeVisibleGraph } from './visibleGraph.ts';
import type { VisibleGraphFilters } from './visibleGraph.ts';
import { RELATIONSHIP_ORDER } from './constants.ts';

const dataset = JSON.parse(
  readFileSync(new URL('./graphData.json', import.meta.url), 'utf8')
);
const all = new Set(RELATIONSHIP_ORDER);
const defaults: VisibleGraphFilters = {
  owner: 'all', universe: 'all', district: 'all', external: true, solo: true,
};

test('default filters show 101 characters and 93 relationships', () => {
  const g = computeVisibleGraph(dataset, defaults, all, null);
  assert.equal(g.visibleCharacters.length, 101);
  assert.equal(g.visibleRelationships.length, 93);
});

test('private links filter independently of their public type in overview and focus', () => {
  const [a, b, c] = dataset.characters;
  const shared = { ...dataset.relationships[0], source: a.id, target: b.id };
  const hidden = { ...shared, id: 'private-test', target: c.id, private: true };
  const sample = { characters: [a, b, c], relationships: [shared, hidden] };
  for (const focus of [null, a.id]) {
    const options = { ...defaults, solo: false };
    const normal = computeVisibleGraph(sample, options, all, focus);
    assert.deepEqual(normal.visibleRelationships, [shared]);
    assert.deepEqual(normal.visibleCharacters, [a, b]);
    const privateOnly = computeVisibleGraph(sample, options, new Set(['private']), focus);
    assert.deepEqual(privateOnly.visibleRelationships, [hidden]);
    assert.deepEqual(privateOnly.visibleCharacters, [a, c]);
  }
});

test('owner filter keeps owned characters and externals linked to them', () => {
  const g = computeVisibleGraph(dataset, { ...defaults, owner: 'bamitzevil' }, all, null);
  const ids = new Set(g.visibleCharacters.map((c: any) => c.id));
  assert.ok(g.visibleCharacters.length < 101);
  assert.ok(g.visibleCharacters.every((c: any) => c.owner === 'bamitzevil' || c.external));
  assert.ok(g.visibleRelationships.every((r: any) => ids.has(r.source) && ids.has(r.target)));
});

test('focus shows the character and its direct neighbours only', () => {
  const focus = dataset.relationships[0].source;
  const g = computeVisibleGraph(dataset, defaults, all, focus);
  const ids = new Set(g.visibleCharacters.map((c: any) => c.id));
  assert.ok(ids.has(focus));
  const neighbours = new Set([focus]);
  for (const r of dataset.relationships) {
    if (r.source === focus) neighbours.add(r.target);
    if (r.target === focus) neighbours.add(r.source);
  }
  assert.deepEqual([...ids].sort(), [...neighbours].sort());
});

test('hiding solo characters drops unconnected nodes', () => {
  const g = computeVisibleGraph(dataset, { ...defaults, solo: false }, all, null);
  assert.ok(g.visibleCharacters.length <= 101);
  const linked = new Set(g.visibleRelationships.flatMap((r: any) => [r.source, r.target]));
  assert.ok(g.visibleCharacters.every((c: any) => linked.has(c.id)));
});

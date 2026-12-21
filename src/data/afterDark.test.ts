import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seal, unseal, validateLayer, withPrivateLayer } from './afterDark.ts';
import type { GraphDataset, RelationshipEdge } from '../types/graph.ts';

const graph = {
  characters: [{ id: 'a' }, { id: 'b' }],
  relationships: [{ id: 'existing' }],
} as GraphDataset;
const entry: RelationshipEdge = {
  id: 'new', source: 'a', target: 'b', type: 'complicated',
  directed: true, label: 'Test label', description: 'Test detail',
};
const layer = { relationships: [entry], lore: { a: 'Test note' } };

test('fresh salts and IVs, authenticated decryption and wrong passphrase rejection', async () => {
  const password = crypto.randomUUID();
  const a = await seal(layer, password);
  const b = await seal(layer, password);
  assert.notEqual(a.salt, b.salt);
  assert.notEqual(a.iv, b.iv);
  assert.notEqual(a.ciphertext, b.ciphertext);
  assert.deepEqual(await unseal(a, password), layer);
  await assert.rejects(unseal(a, crypto.randomUUID()));
  const changed = (a.ciphertext.startsWith('A') ? 'B' : 'A') + a.ciphertext.slice(1);
  await assert.rejects(unseal({ ...a, ciphertext: changed }, password));
  await assert.rejects(seal(layer, 'short'));
});

test('an unlocked graph never modifies the public source', () => {
  const original = structuredClone(graph);
  const combined = withPrivateLayer(graph, layer);
  assert.equal(combined.relationships[1].private, true);
  assert.equal(combined.characters[0].privateLore, layer.lore.a);
  assert.deepEqual(original, graph);
});

test('reject invalid references and collisions before publishing a private layer', () => {
  for (const change of [{ target: 'missing' }, { target: 'a' }, { id: 'existing' }, { hearts: 8 }]) {
    assert.throws(() => validateLayer({ relationships: [{ ...entry, ...change }] }, graph));
  }
  assert.throws(() => validateLayer({ relationships: [entry, entry] }, graph));
  assert.throws(() => validateLayer({ relationships: [], lore: { missing: 'note' } }, graph));
});

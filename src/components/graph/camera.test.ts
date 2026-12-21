import test from 'node:test';
import assert from 'node:assert/strict';
import { pickFitNodes, shouldFitLayout } from './camera.ts';

const ids = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `n${i}` }));

test('entering focus fits the focused set, not the stale full node list', () => {
  const stale = ids(99); // previous render's nodes
  const view = new Set(ids(6).map((n) => n.id));
  assert.equal(pickFitNodes(stale, view).length, 6);
});

test('exiting focus fits all nodes, not the stale focused six', () => {
  const view = new Set(ids(99).map((n) => n.id));
  assert.equal(pickFitNodes(ids(99), view).length, 99);
  assert.equal(pickFitNodes(ids(6), view).length, 6); // only what the layout holds
});

test('a focus change refits once; ticks and filter tweaks do not', () => {
  assert.equal(shouldFitLayout({ layoutSwitched: false, hasAutoFit: true, focusChanged: true }), true);
  assert.equal(shouldFitLayout({ layoutSwitched: false, hasAutoFit: true, focusChanged: false }), false);
  assert.equal(shouldFitLayout({ layoutSwitched: false, hasAutoFit: false, focusChanged: false }), true);
});

import {
  dossierCoversPoint, exceedsDragThreshold, isStaleRequest, layoutMatchesView,
} from './camera.ts';

test('a request is stale once the epoch moved', () => {
  assert.equal(isStaleRequest(3, 3), false);
  assert.equal(isStaleRequest(3, 4), true);
});

test('layoutMatchesView needs exactly the requested ids', () => {
  const view = new Set(['a', 'b']);
  assert.equal(layoutMatchesView([{ id: 'a' }, { id: 'b' }], view), true);
  assert.equal(layoutMatchesView([{ id: 'a' }, { id: 'b' }, { id: 'c' }], view), false);
  assert.equal(layoutMatchesView([{ id: 'a' }, { id: 'c' }], view), false);
});

test('dossier coverage uses the desktop side panel and mobile sheet', () => {
  assert.equal(dossierCoversPoint(400, 400, 1440, 900), false);
  assert.equal(dossierCoversPoint(1200, 400, 1440, 900), true);
  assert.equal(dossierCoversPoint(200, 100, 1440, 900), true);
  assert.equal(dossierCoversPoint(200, 300, 390, 840), true);
  assert.equal(dossierCoversPoint(200, 150, 390, 840), false);
});

test('drag threshold is 4px', () => {
  assert.equal(exceedsDragThreshold(3, 2), false);
  assert.equal(exceedsDragThreshold(3, 3), true);
});

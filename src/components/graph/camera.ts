// Fit only nodes that belong to the requested view. A render's node list can lag
// the view (e.g. all 99 nodes while only six are requested), so never fit it blindly.
export function pickFitNodes<N extends { id: string }>(
  nodes: readonly N[],
  viewIds: ReadonlySet<string>
): N[] {
  return nodes.filter((n) => viewIds.has(n.id));
}

// Refit once when a layout is rebuilt for a new view: first layout, layout mode
// or orientation switch, or a focus change. Never on ticks, drags or filter tweaks.
export function shouldFitLayout(opts: {
  layoutSwitched: boolean;
  hasAutoFit: boolean;
  focusChanged: boolean;
}): boolean {
  return opts.layoutSwitched || !opts.hasAutoFit || opts.focusChanged;
}

// A pending automatic or delayed camera move yields once the epoch has moved on
// (newer request, selection, or manual pan/zoom).
export function isStaleRequest(requestEpoch: number, currentEpoch: number): boolean {
  return requestEpoch !== currentEpoch;
}

// True once the rendered nodes are exactly the requested view's characters.
export function layoutMatchesView(
  nodes: readonly { id: string }[],
  viewIds: ReadonlySet<string>
): boolean {
  return nodes.length === viewIds.size && nodes.every((n) => viewIds.has(n.id));
}

// Screen-space check: would the opening dossier (right panel, or bottom sheet on
// phones) or the top bar cover a node at this screen position?
export function dossierCoversPoint(x: number, y: number, width: number, height: number): boolean {
  const mobile = width < 640;
  return x < 85 || x > width - (mobile ? 85 : 465) ||
    y < 132 || y > (mobile ? height * 0.33 - 70 : height - 116);
}

// Pointer movement under this many pixels is a click, not a drag.
export const DRAG_THRESHOLD_PX = 4;
export function exceedsDragThreshold(dx: number, dy: number): boolean {
  return Math.hypot(dx, dy) > DRAG_THRESHOLD_PX;
}

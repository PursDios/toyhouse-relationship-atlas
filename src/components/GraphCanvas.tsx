import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Focus, Maximize2, Minus, Plus, RotateCcw } from 'lucide-react';
import { UNIVERSES } from '../data/constants';
import type {
  CharacterNode,
  LayoutMode,
  RelationshipEdge,
  UniverseId,
} from '../types/graph';
import { getHighlights, groupLines } from './graph/relationships';
import { coversSelection, getSelectionLayout, placeAnnotations } from './graph/annotations';
import { isStaleRequest, layoutMatchesView, pickFitNodes } from './graph/camera';
import {
  AnnotationLayer, ClusterIslands, EdgeCurves, NamePillLayer, PortraitLayer, SelectionRing,
  computeEdges, type NameLabel,
} from './graph/GraphLayers';
import { useGraphCamera } from './graph/useGraphCamera';
import { useGraphLayout } from './graph/useGraphLayout';
import { useNodeDrag, type DragState } from './graph/useNodeDrag';
import type { PosCache, SimNode } from './graph/types';

export interface CameraRequest {
  type: 'fit' | 'focus-node' | 'zoom-in' | 'zoom-out' | 'reset';
  nodeId?: string;
  nonce: number;
}

interface GraphCanvasProps {
  characters: CharacterNode[];
  relationships: RelationshipEdge[];
  layoutMode: LayoutMode;
  showLabels: boolean;
  selectedCharacterId: string | null;
  selectedEdgeId: string | null;
  focusCharacterId: string | null;
  cameraRequest: CameraRequest | null;
  onSelectCharacter: (id: string | null) => void;
  onSelectEdge: (id: string | null) => void;
  onResetLayout: () => void;
}

const PORTRAIT_QUERY = '(orientation: portrait)';

export const GraphCanvas: React.FC<GraphCanvasProps> = ({
  characters,
  relationships,
  layoutMode,
  showLabels,
  selectedCharacterId,
  selectedEdgeId,
  focusCharacterId,
  cameraRequest,
  onSelectCharacter,
  onSelectEdge,
  onResetLayout,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const posCacheRef = useRef<PosCache>(new Map());
  const dragStateRef = useRef<DragState | null>(null);

  const [portrait, setPortrait] = useState(() => window.matchMedia(PORTRAIT_QUERY).matches);
  useEffect(() => {
    const mq = window.matchMedia(PORTRAIT_QUERY);
    const onChange = () => setPortrait(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [hoveredEdgeId, setHoveredEdgeId] = useState<string | null>(null);

  const degreeMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of characters) map.set(c.id, 0);
    for (const r of relationships) {
      map.set(r.source, (map.get(r.source) ?? 0) + 1);
      map.set(r.target, (map.get(r.target) ?? 0) + 1);
    }
    return map;
  }, [characters, relationships]);
  const viewIds = useMemo(() => new Set(characters.map((c) => c.id)), [characters]);

  const camera = useGraphCamera({ containerRef, svgRef, posCacheRef, dragStateRef });
  const { zoomK, epochRef, scheduleFit, fitNodes, interrupt } = camera;
  const layout = useGraphLayout({
    characters, relationships, layoutMode, portrait, degreeMap, focusCharacterId,
    posCacheRef, scheduleFit,
  });
  const { renderNodes, renderLinks, clusterBadges, latestNodesRef } = layout;

  useEffect(() => {
    if (selectedEdgeId) interrupt();
  }, [selectedEdgeId, interrupt]);

  // Closing the sheet frees most of a phone's screen. Refit the circle once,
  // without tying the camera to simulation ticks, dragging or hovering.
  const hasDossier = Boolean(selectedCharacterId || selectedEdgeId);
  const hadDossier = useRef(hasDossier);
  useEffect(() => {
    const closed = hadDossier.current && !hasDossier;
    hadDossier.current = hasDossier;
    if (!focusCharacterId) return;
    const refit = () => scheduleFit(latestNodesRef.current, viewIds, 240);
    if (closed) refit();
    window.addEventListener('resize', refit);
    return () => window.removeEventListener('resize', refit);
  }, [focusCharacterId, hasDossier, latestNodesRef, viewIds, scheduleFit]);

  // Fit/centre requests wait for the layout of the requested view, then yield to
  // anything newer (another request, a selection, or a manual pan/zoom).
  const pendingRef = useRef<{ request: CameraRequest; epoch: number } | null>(null);
  useEffect(() => {
    if (!cameraRequest) return;
    const epoch = interrupt();
    if (cameraRequest.type === 'zoom-in') camera.zoomBy(1.3, 240);
    else if (cameraRequest.type === 'zoom-out') camera.zoomBy(1 / 1.3, 240);
    else if (cameraRequest.type === 'reset') {
      const nodes = layout.resetLayout();
      if (nodes) scheduleFit(nodes, viewIds, 420);
      // Force reset is a visible settle with no ready signal; the epoch guards the delay.
      else setTimeout(() => {
        if (!isStaleRequest(epoch, epochRef.current)) fitNodes(layout.simRef.current?.nodes() ?? [], 450);
      }, 260);
    } else pendingRef.current = { request: cameraRequest, epoch };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cameraRequest]);

  useEffect(() => {
    const pending = pendingRef.current;
    if (!pending) return;
    const { request } = pending;
    const dead = isStaleRequest(pending.epoch, epochRef.current) ||
      (request.type === 'focus-node' && !(request.nodeId && viewIds.has(request.nodeId)));
    if (dead) {
      pendingRef.current = null;
    } else if (layoutMatchesView(renderNodes, viewIds)) {
      pendingRef.current = null;
      // Next frame: same-id nodes may still hold the previous layout's positions (layout switch).
      if (request.type === 'fit') requestAnimationFrame(() => {
        if (!isStaleRequest(pending.epoch, epochRef.current)) fitNodes(pickFitNodes(layout.latestNodesRef.current, viewIds), 420);
      });
      else if (request.nodeId) camera.centreOnNode(request.nodeId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cameraRequest, renderNodes, viewIds]);

  const selectPortrait = useCallback((id: string) => {
    interrupt();
    onSelectCharacter(id);
    camera.revealNode(id);
  }, [onSelectCharacter, interrupt, camera.revealNode]);

  const { isDragging, onNodePointerDown, onPointerMove, onPointerUp } = useNodeDrag({
    svgRef, dragStateRef, lastTransformRef: camera.lastTransformRef,
    moveNode: layout.moveNode, endDrag: layout.endDrag, onClickNode: selectPortrait,
  });

  const lines = useMemo(() => groupLines(renderLinks), [renderLinks]);
  const activeNodeId = hoveredNodeId ?? selectedCharacterId;
  const activeEdgeId = hoveredEdgeId ?? selectedEdgeId;

  const { highlightedNodes, highlightedEdges } = useMemo(
    () => getHighlights(renderLinks, activeNodeId, activeEdgeId),
    [activeNodeId, activeEdgeId, renderLinks]
  );

  const hasSpotlight = Boolean(activeNodeId || activeEdgeId);
  const nodeLookup = useMemo(() => {
    const map = new Map<string, SimNode>();
    for (const n of renderNodes) map.set(n.id, n);
    return map;
  }, [renderNodes]);

  const computedEdges = computeEdges({
    lines, nodeLookup, highlightedEdges, selectedEdgeId, selectedCharacterId,
    hoveredEdgeId, hasSpotlight, layoutMode,
  });

  const selectedNode = selectedCharacterId ? nodeLookup.get(selectedCharacterId) : null;
  const sel = getSelectionLayout(selectedNode, zoomK, computedEdges, showLabels);
  const badgeRadius = Math.min(13, Math.max(8, zoomK * 17));
  const labelScale = Math.min(Math.max(1, 0.9 / zoomK), 6);
  const badgeScale = Math.min(Math.max(1, 0.75 / zoomK), 2.6);

  // Reserve the same name boxes used by the portrait layer.
  const nameScale = zoomK >= 0.8 ? 1 : labelScale;
  const namePills = renderNodes.flatMap((node): NameLabel[] => {
    const char = node.data;
    const isHovered = hoveredNodeId === node.id;
    const isHighlighted = highlightedNodes.has(node.id);
    const showName = zoomK >= 0.8 || isHovered || focusCharacterId === node.id ||
      (hasSpotlight && isHighlighted) || (char.isMain && !hasSpotlight && zoomK >= 0.3);
    if (!showName || selectedCharacterId === node.id) return [];
    const displayName = char.shortName ?? char.name;
    const pillW = Math.max(displayName.length * 6.5 + 20, 58);
    const labelY = node.y + node.radius + 16 * nameScale;
    if (coversSelection(sel, node.x, labelY, pillW * nameScale / 2, 10 * nameScale)) return [];
    // A fitted circle can be very compact above the mobile dossier. Keep
    // neighbouring portraits clear, but still reveal any name on hover/focus.
    if (focusCharacterId && !isHovered && renderNodes.some(other =>
      other !== node &&
      Math.abs(node.x - other.x) < pillW * nameScale / 2 + other.radius &&
      Math.abs(labelY - other.y) < 10 * nameScale + other.radius
    )) return [];
    return [{ node, char, isHovered, isHighlighted, displayName, pillW, labelY }];
  });

  const annotations = placeAnnotations({
    edges: computedEdges, sel, zoomK, showLabels, nodes: renderNodes,
    namePills, nameScale, clusterBadges, badgeScale,
  });
  const annotationScale = showLabels ? Math.min(Math.max(1, 0.65 / zoomK), 5) : 1 / zoomK;

  const triggerLocalZoom = (mode: 'fit' | 'in' | 'out') => {
    interrupt();
    if (mode === 'fit') fitNodes(pickFitNodes(renderNodes, viewIds), 400);
    if (mode === 'in') camera.zoomBy(1.3, 220);
    if (mode === 'out') camera.zoomBy(1 / 1.3, 220);
  };

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full overflow-hidden atlas-canvas-bg select-none"
    >
      <svg
        ref={svgRef}
        className={`h-full w-full touch-none ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        onWheelCapture={interrupt}
        onPointerDownCapture={interrupt}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onClick={(e) => {
          if (
            e.target === svgRef.current ||
            (e.target as Element).getAttribute('data-bg') === 'true'
          ) {
            onSelectCharacter(null);
            onSelectEdge(null);
          }
        }}
      >
        <defs>
          {Object.keys(UNIVERSES).map((uId) => {
            const u = UNIVERSES[uId as UniverseId];
            return (
              <radialGradient key={uId} id={`glow-${uId}`}>
                <stop offset="0%" stopColor={u.color} stopOpacity="0.45" />
                <stop offset="60%" stopColor={u.color} stopOpacity="0.12" />
                <stop offset="100%" stopColor={u.color} stopOpacity="0" />
              </radialGradient>
            );
          })}

          {renderNodes.map((n) => (
            <clipPath key={`clip-${n.id}`} id={`clip-${n.id}`}>
              <circle cx="0" cy="0" r={n.radius - 2.5} />
            </clipPath>
          ))}
        </defs>

        <g transform={camera.transformStr}>
          {layoutMode === 'clustered' && <ClusterIslands badges={clusterBadges} badgeScale={badgeScale} />}
          <EdgeCurves edges={computedEdges} zoomK={zoomK} onHoverEdge={setHoveredEdgeId} onSelectEdge={onSelectEdge} />
          <PortraitLayer
            nodes={renderNodes}
            selectedCharacterId={selectedCharacterId}
            hoveredNodeId={hoveredNodeId}
            focusCharacterId={focusCharacterId}
            highlightedNodes={highlightedNodes}
            hasSpotlight={hasSpotlight}
            onPointerDown={onNodePointerDown}
            onHoverNode={setHoveredNodeId}
            onActivate={selectPortrait}
          />
          <NamePillLayer pills={namePills} nameScale={nameScale} hasSpotlight={hasSpotlight} />
          <AnnotationLayer
            annotations={annotations}
            showLabels={showLabels}
            annotationScale={annotationScale}
            badgeRadius={badgeRadius}
            selectedEdgeId={selectedEdgeId}
            hoveredEdgeId={hoveredEdgeId}
            onHoverEdge={setHoveredEdgeId}
            onSelectEdge={onSelectEdge}
          />
          {selectedNode && <SelectionRing node={selectedNode} zoomK={zoomK} sel={sel} />}
        </g>
      </svg>

      {/* Empty filter state */}
      {renderNodes.length === 0 && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="glass-panel rounded-2xl px-6 py-5 text-center">
            <p className="font-display text-sm tracking-widest text-slate-200 uppercase">
              No characters match these filters
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Try clearing the filters or selecting a different universe.
            </p>
          </div>
        </div>
      )}

      {/* Bottom-right camera controls */}
      <div
        className={`fixed bottom-[calc(var(--legend-height)+10px)] right-4 z-20 flex flex-col gap-1.5 transition-[right] ${
          selectedCharacterId || selectedEdgeId ? 'sm:right-[410px]' : ''
        }`}
      >
        <div className="glass-panel flex flex-col overflow-hidden rounded-xl shadow-xl">
          <button
            type="button"
            onClick={() => triggerLocalZoom('in')}
            title="Zoom in"
            className="flex h-9 w-9 items-center justify-center text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            <Plus className="h-4 w-4" />
          </button>
          <div className="h-px bg-white/10" />
          <button
            type="button"
            onClick={() => triggerLocalZoom('out')}
            title="Zoom out"
            className="flex h-9 w-9 items-center justify-center text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            <Minus className="h-4 w-4" />
          </button>
          <div className="h-px bg-white/10" />
          <button
            type="button"
            onClick={() => triggerLocalZoom('fit')}
            title="Fit view"
            className="flex h-9 w-9 items-center justify-center text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            <Maximize2 className="h-4 w-4" />
          </button>
          <div className="h-px bg-white/10" />
          <button
            type="button"
            onClick={onResetLayout}
            title="Reset layout & clear pinned nodes"
            className="flex h-9 w-9 items-center justify-center text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          {selectedCharacterId && (
            <>
              <div className="h-px bg-white/10" />
              <button
                type="button"
                onClick={() => {
                  interrupt();
                  camera.centreOnNode(selectedCharacterId);
                }}
                title="Center on selected character"
                className="flex h-9 w-9 items-center justify-center text-amber-300 transition hover:bg-amber-400/15 hover:text-amber-200"
              >
                <Focus className="h-4 w-4" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

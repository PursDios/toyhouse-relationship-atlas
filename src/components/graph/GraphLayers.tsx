import React, { useState } from 'react';
import { Moon } from 'lucide-react';
import { LINE_STYLE } from '../Icons';
import { RELATIONSHIP_TYPES, UNIVERSES, getInitials } from '../../data/constants';
import type { LayoutMode, RelationshipType } from '../../types/graph';
import { getClusterKey } from './clusters';
import { lineCurve } from './relationships';
import type { SelectionLayout } from './annotations';
import type { ClusterBadge, SimLink, SimNode } from './types';

export interface ComputedEdge {
  link: SimLink;
  perspectives: SimLink[];
  color: string;
  Icon: (typeof LINE_STYLE)[RelationshipType]['icon'];
  title: string;
  isSelected: boolean;
  isHovered: boolean;
  isHighlighted: boolean;
  opacity: number;
  connected: boolean;
  geom: ReturnType<typeof lineCurve>;
}
export type PlacedEdge = ComputedEdge & { x: number; y: number };

export interface NameLabel {
  node: SimNode;
  char: SimNode['data'];
  isHovered: boolean;
  isHighlighted: boolean;
  displayName: string;
  pillW: number;
  labelY: number;
}

// One drawn line per pair and relationship type, with its display state.
export function computeEdges(args: {
  lines: { links: SimLink[]; bend: number }[];
  nodeLookup: Map<string, SimNode>;
  highlightedEdges: Set<string>;
  selectedEdgeId: string | null;
  selectedCharacterId: string | null;
  hoveredEdgeId: string | null;
  hasSpotlight: boolean;
  layoutMode: LayoutMode;
}): ComputedEdge[] {
  const {
    lines, nodeLookup, highlightedEdges, selectedEdgeId, selectedCharacterId,
    hoveredEdgeId, hasSpotlight, layoutMode,
  } = args;
  return lines.flatMap(({ links, bend }) => {
    const link = links.find(l => l.id === selectedEdgeId) ??
      links.find(l => l.sourceId === selectedCharacterId) ?? links[0];
    // Keep the curve fixed when a click changes which perspective opens first.
    const s = nodeLookup.get(links[0].sourceId);
    const t = nodeLookup.get(links[0].targetId);
    if (!s || !t) return [];
    const isHighlighted = links.some(l => highlightedEdges.has(l.id));
    const isSelected = link.id === selectedEdgeId;
    const isHovered = links.some(l => l.id === hoveredEdgeId);
    const sameCluster = layoutMode !== 'clustered' || getClusterKey(s.data) === getClusterKey(t.data);
    const opacity = isHighlighted ? 1 : hasSpotlight
      ? (sameCluster ? 0.34 : 0.14)
      : link.data.private ? 0.98 : (sameCluster ? 0.8 : 0.23);
    const type = link.data.type;
    const { color, icon: Icon } = link.data.private ? { color: 'var(--private-link)', icon: Moon } : LINE_STYLE[type];
    const description = links.map(l => l.data.label).join(' / ');
    const title = `${link.data.private ? 'Private · ' : ''}${RELATIONSHIP_TYPES[type].label}: ${s.data.name} & ${t.data.name} — ${description}`;
    return [{
      link, perspectives: links, color, Icon, title, isSelected, isHovered, isHighlighted, opacity,
      connected: link.sourceId === selectedCharacterId || link.targetId === selectedCharacterId,
      geom: lineCurve(s, t, bend),
    }];
  });
}

// Layers below are listed in paint order, bottom to top.

export const ClusterIslands: React.FC<{ badges: ClusterBadge[]; badgeScale: number }> = ({ badges, badgeScale }) => (
  <g className="pointer-events-none">
    {badges.map((b) => (
      <g key={b.key} transform={`translate(${b.x}, ${b.y})`}>
        <ellipse
          className="cluster-boundary"
          rx={b.rx}
          ry={b.ry}
          fill={b.color}
          fillOpacity="0.035"
          stroke={b.color}
          strokeOpacity="0.22"
          strokeWidth="1.4"
          strokeDasharray="7 7"
        />
        <g transform={`translate(0, ${-b.ry - 8}) scale(${badgeScale})`}>
          <text
            y={b.sublabel ? -14 : 0}
            textAnchor="middle"
            fill={b.color}
            fillOpacity="0.92"
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: '13.5px',
              letterSpacing: '0.16em',
              fontWeight: 700,
            }}
          >
            {b.label.toUpperCase()}
          </text>
          {b.sublabel && (
            <text
              y={0}
              textAnchor="middle"
              fill="#94a3b8"
              fillOpacity="0.65"
              style={{ fontSize: '10px', letterSpacing: '0.12em' }}
            >
              {b.sublabel.toUpperCase()}
            </text>
          )}
        </g>
      </g>
    ))}
  </g>
);

// One soft curve per pair and relationship type.
export const EdgeCurves: React.FC<{
  edges: ComputedEdge[];
  zoomK: number;
  onHoverEdge: (id: string | null) => void;
  onSelectEdge: (id: string) => void;
}> = ({ edges, zoomK, onHoverEdge, onSelectEdge }) => (
  <g>
    {edges.map(({ link, color, title, geom, isHighlighted, isSelected, isHovered, opacity }) => (
      <g key={link.id} style={{ opacity, transition: 'opacity 180ms ease' }}>
        {link.data.private && (
          <path d={geom.path} fill="none" stroke="#39050e" strokeWidth="5"
            vectorEffect="non-scaling-stroke" pointerEvents="none" />
        )}
        <path
          d={geom.path}
          fill="none"
          stroke={color}
          vectorEffect="non-scaling-stroke"
          strokeWidth={link.data.private ? (isSelected || isHovered ? 3.6 : 2.7)
            : isSelected || isHovered ? 2.4 : isHighlighted ? 1.9 : Math.min(1.55, zoomK * 1.8 + 0.3)}
          strokeDasharray={link.data.private ? '11 4' : RELATIONSHIP_TYPES[link.data.type].strokeDasharray ? '5 5' : undefined}
          strokeLinecap="round"
          className="pointer-events-none"
        />
        <path
          d={geom.path}
          fill="none"
          stroke="transparent"
          strokeWidth={Math.min(16, 24 * zoomK)}
          vectorEffect="non-scaling-stroke"
          className="cursor-pointer"
          onMouseEnter={() => onHoverEdge(link.id)}
          onMouseLeave={() => onHoverEdge(null)}
          onClick={() => onSelectEdge(link.id)}
        >
          <title>{title}</title>
        </path>
      </g>
    ))}
  </g>
);

export const PortraitLayer: React.FC<{
  nodes: SimNode[];
  selectedCharacterId: string | null;
  hoveredNodeId: string | null;
  focusCharacterId: string | null;
  highlightedNodes: Set<string>;
  hasSpotlight: boolean;
  onPointerDown: (e: React.PointerEvent<SVGGElement>, node: SimNode) => void;
  onHoverNode: (id: string | null) => void;
  onActivate: (id: string) => void;
}> = ({
  nodes, selectedCharacterId, hoveredNodeId, focusCharacterId, highlightedNodes, hasSpotlight,
  onPointerDown, onHoverNode, onActivate,
}) => {
  const [brokenAvatars, setBrokenAvatars] = useState<Set<string>>(() => new Set());
  return (
    <g>
      {nodes.map((node) => {
        const char = node.data;
        const uMeta = UNIVERSES[char.universe];
        const isSelected = selectedCharacterId === node.id;
        const isHovered = hoveredNodeId === node.id;
        const isFocused = focusCharacterId === node.id;
        const isHighlighted = highlightedNodes.has(node.id);
        const opacity = hasSpotlight && !isSelected && !isHighlighted ? 0.14 : 1;
        const initials = getInitials(char.name);
        const hasAvatar = Boolean(char.avatar && !brokenAvatars.has(node.id));

        return (
          <g
            key={node.id}
            data-node="true"
            transform={`translate(${node.x.toFixed(1)}, ${node.y.toFixed(1)})`}
            style={{ opacity, transition: 'opacity 180ms ease' }}
            className="cursor-pointer outline-none"
            tabIndex={0}
            role="button"
            aria-label={`${char.name}, ${uMeta.label}`}
            onPointerDown={(e) => onPointerDown(e, node)}
            onMouseEnter={() => onHoverNode(node.id)}
            onMouseLeave={() => onHoverNode(null)}
            onFocus={() => onHoverNode(node.id)}
            onBlur={() => onHoverNode(null)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onActivate(node.id);
              }
            }}
          >
            {(isSelected || isHovered || isFocused || char.isMain) && (
              <circle
                r={node.radius + (isSelected || isHovered || isFocused ? 22 : 13)}
                fill={`url(#glow-${char.universe})`}
                className="pointer-events-none"
              />
            )}

            {char.external && (
              <circle
                r={node.radius + 4.5}
                fill="none"
                stroke={uMeta.color}
                strokeOpacity="0.62"
                strokeWidth="1.25"
                strokeDasharray="3.5 3.5"
                className="pointer-events-none"
              />
            )}

            <circle
              r={node.radius}
              fill="#111626"
              stroke={isSelected ? '#f2cd91' : isFocused ? '#ffffff' : uMeta.color}
              strokeWidth={isSelected || isFocused ? 3.2 : isHovered || char.isMain ? 2.6 : 1.85}
              strokeOpacity={isSelected || isHovered || char.isMain ? 1 : 0.88}
            />

            <circle
              r={node.radius - 2.5}
              fill={uMeta.color}
              fillOpacity={char.external ? 0.16 : 0.24}
            />
            {!hasAvatar && (
              <text
                y={node.radius > 32 ? 6 : node.radius > 24 ? 5 : 4}
                textAnchor="middle"
                fill="#f8fafc"
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: node.radius > 32 ? '16px' : node.radius > 24 ? '13px' : '10px',
                  fontWeight: 700,
                  letterSpacing: '0.06em',
                }}
              >
                {initials}
              </text>
            )}

            {hasAvatar && (
              <image
                href={char.avatar}
                x={-(node.radius - 2.5)}
                y={-(node.radius - 2.5)}
                width={(node.radius - 2.5) * 2}
                height={(node.radius - 2.5) * 2}
                preserveAspectRatio="xMidYMid slice"
                clipPath={`url(#clip-${node.id})`}
                onError={() => {
                  setBrokenAvatars((prev) => {
                    if (prev.has(node.id)) return prev;
                    const next = new Set(prev);
                    next.add(node.id);
                    return next;
                  });
                }}
              />
            )}

            {node.fx != null && node.fy != null && (
              <circle
                cx={node.radius * 0.72}
                cy={-node.radius * 0.72}
                r={4.5}
                fill="#fbbf24"
                stroke="#090b12"
                strokeWidth={1.5}
              />
            )}
          </g>
        );
      })}
    </g>
  );
};

// Name pills sit above every node so neighbours never cover them.
export const NamePillLayer: React.FC<{
  pills: NameLabel[];
  nameScale: number;
  hasSpotlight: boolean;
}> = ({ pills, nameScale, hasSpotlight }) => (
  <g className="pointer-events-none">
    {pills.map(({ node, char, isHovered, isHighlighted, displayName, pillW }) => {
      const uMeta = UNIVERSES[char.universe];
      return (
        <g
          key={`name-${node.id}`}
          transform={`translate(${node.x.toFixed(1)}, ${node.y.toFixed(1)})`}
          style={{ opacity: hasSpotlight && !isHighlighted ? 0.14 : 1 }}
        >
          <g
            transform={`translate(0, ${node.radius + 16 * nameScale}) scale(${nameScale})`}
            className="pointer-events-none"
          >
            <rect
              x={-pillW / 2}
              y={-10}
              width={pillW}
              height={20}
              rx={10}
              fill="#080c17"
              fillOpacity={isHovered ? 0.96 : 0.9}
              stroke={isHovered ? uMeta.color : 'rgba(148,163,184,0.24)'}
              strokeWidth={0.95}
            />
            <text
              y={3.8}
              textAnchor="middle"
              fill={isHovered ? '#ffffff' : char.external ? '#cbd5e1' : '#f1f5f9'}
              style={{
                fontSize: node.radius >= 34 ? '11.5px' : '10.5px',
                fontWeight: char.isMain ? 600 : 500,
              }}
            >
              {displayName}
            </text>
          </g>
        </g>
      );
    })}
  </g>
);

// Clickable symbols stay a readable size as the map zooms.
export const AnnotationLayer: React.FC<{
  annotations: PlacedEdge[];
  showLabels: boolean;
  annotationScale: number;
  badgeRadius: number;
  selectedEdgeId: string | null;
  hoveredEdgeId: string | null;
  onHoverEdge: (id: string | null) => void;
  onSelectEdge: (id: string) => void;
}> = ({
  annotations, showLabels, annotationScale, badgeRadius, selectedEdgeId, hoveredEdgeId,
  onHoverEdge, onSelectEdge,
}) => (
  <g>
    {annotations.map(({ link, color, Icon, title, x, y, isHighlighted, opacity }) => {
      const active = selectedEdgeId === link.id || hoveredEdgeId === link.id;
      const text = link.data.label.length > 28 ? link.data.label.slice(0, 26) + '…' : link.data.label;
      const width = Math.max(48, text.length * 6.4 + 20);
      return (
        <g
          key={link.id}
          transform={`translate(${x},${y}) scale(${annotationScale})`}
          className="cursor-pointer"
          opacity={isHighlighted ? 1 : showLabels || link.data.private ? opacity : 0.75}
          role="button"
          aria-label={title}
          tabIndex={0}
          onMouseEnter={() => onHoverEdge(link.id)}
          onMouseLeave={() => onHoverEdge(null)}
          onClick={() => onSelectEdge(link.id)}
          onKeyDown={e => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelectEdge(link.id);
            }
          }}
        >
          <title>{title}</title>
          {showLabels ? (
            <>
              <rect x={-width / 2} y={-10.5} width={width} height={21} rx={10.5}
                fill={link.data.private ? '#30060e' : '#080c17'} stroke={color} strokeOpacity={active || link.data.private ? 1 : 0.55} />
              <text y={3.8} textAnchor="middle" fill="#f1f5f9" fontSize="10.5" fontWeight="600">
                {text}
              </text>
            </>
          ) : (
            <>
              <circle r={badgeRadius} stroke={color} strokeOpacity={active || link.data.private ? 1 : 0.7}
                fill={active ? color : link.data.private ? '#620715' : '#111625'} />
              <Icon x={-badgeRadius * 0.6} y={-badgeRadius * 0.6} size={badgeRadius * 1.2}
                color={link.data.private ? '#fff1e9' : active ? '#090b12' : color} strokeWidth={1.8} pointerEvents="none" />
            </>
          )}
        </g>
      );
    })}
  </g>
);

export const SelectionRing: React.FC<{
  node: SimNode;
  zoomK: number;
  sel: SelectionLayout;
}> = ({ node, zoomK, sel }) => {
  const { selectedNameY, selectedRadius, ringRadius } = sel;
  return (
    <g className="pointer-events-none" aria-hidden="true"
      transform={`translate(${node.x},${node.y}) scale(${1 / zoomK})`}>
      <circle r={selectedRadius + 3} stroke="#f2cd91" fill="none" />
      <circle r={ringRadius} stroke="#f2cd91" strokeOpacity={0.7} fill="none" />
      {Array.from({ length: 8 }, (_, i) => (
        <path key={i} d="M0 -3.5 3 0 0 3.5 -3 0Z" fill="#f2cd91"
          transform={`rotate(${i * 45}) translate(0,${-ringRadius})`} />
      ))}
      <text textAnchor="middle" dominantBaseline="central" y={selectedNameY}
        fill="#ffdcab" stroke="#090b12" strokeWidth={5} strokeLinejoin="round" paintOrder="stroke"
        style={{ fontFamily: 'Georgia, serif', fontSize: zoomK < 0.65 ? 14 : 19 }}>
        {node.data.name}
      </text>
    </g>
  );
};

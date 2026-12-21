import type { SimulationLinkDatum, SimulationNodeDatum } from 'd3-force';
import type { CharacterNode, RelationshipEdge } from '../../types/graph.ts';

export interface SimNode extends SimulationNodeDatum {
  id: string;
  data: CharacterNode;
  radius: number;
  x: number;
  y: number;
  fx?: number | null;
  fy?: number | null;
}

export interface SimLink extends SimulationLinkDatum<SimNode> {
  id: string;
  data: RelationshipEdge;
  sourceId: string;
  targetId: string;
}

// Cluster badges are the cluster specs, copied into the layout result.
export interface ClusterSpec {
  key: string;
  label: string;
  sublabel?: string;
  x: number;
  y: number;
  rx: number;
  ry: number;
  color: string;
}
export type ClusterBadge = ClusterSpec;

export type PosCache = Map<string, { x: number; y: number; fx?: number | null; fy?: number | null }>;

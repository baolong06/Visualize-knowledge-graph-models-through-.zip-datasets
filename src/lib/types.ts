// Graph data types
export interface GraphNode {
  id: string;
  label?: string;
  type?: string;
  group?: number;
  weight?: number;
  description?: string;
  color?: string;
  val?: number;
  x?: number;
  y?: number;
  z?: number;
  fx?: number | null;
  fy?: number | null;
  fz?: number | null;
}

export interface GraphLink {
  source: string | GraphNode;
  target: string | GraphNode;
  label?: string;
  relation?: string;
  weight?: number;
  color?: string;
}

export interface GraphData {
  nodes: GraphNode[];
  links: GraphLink[];
}

// Upload state
export type UploadStatus =
  | 'idle'
  | 'dragging'
  | 'parsing'
  | 'building'   // NLP pipeline is constructing the graph
  | 'success'
  | 'error';

export interface ParseResult {
  data: GraphData;
  nodeCount: number;
  edgeCount: number;
  fileCount: number;
  duration: number;
}

// Panel state
export type ActivePanel = 'upload' | 'search' | 'info' | 'settings' | 'build';

// ── NLP build progress ──────────────────────────────────
export type BuildPhase =
  | 'reading'
  | 'extracting'
  | 'linking'
  | 'clustering'
  | 'done'
  | 'error';

export interface BuildProgress {
  phase: BuildPhase;
  docIndex: number;
  docTotal: number;
  docName: string;
  sentenceIndex: number;
  sentenceTotal: number;
  entityCount: number;
  linkCount: number;
  message: string;
  recentEntities: string[];
  recentRelations: string[];
  graph: GraphData;
}

// Color palette for node groups
export const NODE_COLORS = [
  '#10b981', // emerald - accent
  '#3b82f6', // blue
  '#f59e0b', // amber
  '#ec4899', // pink
  '#8b5cf6', // violet
  '#06b6d4', // cyan
  '#f97316', // orange
  '#84cc16', // lime
];

export function getNodeColor(group: number = 0): string {
  return NODE_COLORS[group % NODE_COLORS.length];
}

import JSZip from 'jszip';
import Papa from 'papaparse';
import { GraphData, GraphNode, GraphLink, NODE_COLORS } from './types';

// ─── CSV Parser ────────────────────────────────────────────
function parseCSV(text: string): Partial<GraphData> {
  const result = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: true,
    dynamicTyping: false,
  });

  const data = result.data;
  const headers = result.meta.fields ?? [];
  const nodes: GraphNode[] = [];
  const links: GraphLink[] = [];
  const nodeSet = new Set<string>();

  // Detect edge file (has source/target or from/to columns)
  const sourceCol = headers.find((h: string) =>
    ['source', 'from', 'src', 'head'].includes(h.toLowerCase())
  );
  const targetCol = headers.find((h: string) =>
    ['target', 'to', 'dst', 'tail'].includes(h.toLowerCase())
  );
  const labelCol = headers.find((h: string) =>
    ['label', 'relation', 'rel', 'type', 'edge'].includes(h.toLowerCase())
  );
  const weightCol = headers.find((h: string) =>
    ['weight', 'score', 'strength'].includes(h.toLowerCase())
  );

  if (sourceCol && targetCol) {
    // Edge CSV
    data.forEach((row: Record<string, string>) => {
      const src = row[sourceCol]?.trim();
      const tgt = row[targetCol]?.trim();
      if (!src || !tgt) return;

      if (!nodeSet.has(src)) {
        nodeSet.add(src);
        nodes.push({ id: src, label: src, val: 5 });
      }
      if (!nodeSet.has(tgt)) {
        nodeSet.add(tgt);
        nodes.push({ id: tgt, label: tgt, val: 5 });
      }

      const rawWeight = weightCol ? parseFloat(row[weightCol]) : undefined;
      links.push({
        source: src,
        target: tgt,
        label: labelCol ? row[labelCol] : undefined,
        weight: rawWeight !== undefined && !isNaN(rawWeight) ? rawWeight : undefined,
      });
    });
  } else if (headers.includes('id') || headers.includes('name')) {
    // Node CSV
    const idCol = headers.includes('id') ? 'id' : 'name';
    const typeCol = headers.find((h: string) =>
      ['type', 'group', 'category', 'class'].includes(h.toLowerCase())
    );
    const descCol = headers.find((h: string) =>
      ['description', 'desc', 'info', 'label'].includes(h.toLowerCase())
    );

    const typeColorMap = new Map<string, number>();
    let colorIdx = 0;

    data.forEach((row: Record<string, string>) => {
      const id = row[idCol]?.trim();
      if (!id) return;

      const type = typeCol ? row[typeCol]?.trim() : undefined;
      if (type && !typeColorMap.has(type)) {
        typeColorMap.set(type, colorIdx++);
      }
      const group = type ? (typeColorMap.get(type) ?? 0) : 0;

      nodes.push({
        id,
        label: id,
        type,
        group,
        description: descCol ? row[descCol] : undefined,
        val: 5,
        color: NODE_COLORS[group % NODE_COLORS.length],
      });
    });
  } else {
    // Generic: treat each row as a unique node
    data.slice(0, 500).forEach((row: Record<string, string>, i: number) => {
      const id = `row_${i}`;
      const label = Object.values(row).join(' | ').slice(0, 40);
      nodes.push({ id, label, val: 4 });
    });
  }

  return { nodes, links };
}

// ─── JSON Parser ──────────────────────────────────────────
function parseJSON(text: string): Partial<GraphData> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const raw: any = JSON.parse(text);

  // Standard format: { nodes: [], links: [] } or { nodes: [], edges: [] }
  if (raw.nodes && (raw.links ?? raw.edges)) {
    const links: GraphLink[] = (raw.links ?? raw.edges).map(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (e: any): GraphLink => ({
        source: String(e.source ?? e.from ?? e.src ?? ''),
        target: String(e.target ?? e.to ?? e.dst ?? ''),
        label: typeof e.label === 'string' ? e.label
             : typeof e.relation === 'string' ? e.relation
             : typeof e.rel === 'string' ? e.rel
             : undefined,
        weight: typeof e.weight === 'number' ? e.weight : undefined,
      })
    );

    const nodes: GraphNode[] = raw.nodes.map(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (n: any, i: number): GraphNode => {
        const group = typeof n.group === 'number' ? n.group : 0;
        const weight = typeof n.weight === 'number' ? n.weight : undefined;
        return {
          id: String(n.id ?? n.name ?? i),
          label: String(n.label ?? n.name ?? n.id ?? i),
          type: typeof n.type === 'string' ? n.type : undefined,
          group,
          weight,
          description: typeof n.description === 'string' ? n.description : undefined,
          val: weight ? Math.max(3, Math.min(15, weight)) : 5,
          color: NODE_COLORS[group % NODE_COLORS.length],
        };
      }
    );

    return { nodes, links };
  }

  // RDF/Triplet list: [{ head, relation, tail }]
  if (Array.isArray(raw) && raw.length > 0 && raw[0]?.head) {
    const nodeSet = new Map<string, GraphNode>();
    const links: GraphLink[] = [];

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    raw.forEach((triple: any) => {
      const h = String(triple.head ?? '');
      const t = String(triple.tail ?? triple.object ?? '');
      if (!h || !t) return;
      if (!nodeSet.has(h)) nodeSet.set(h, { id: h, label: h, val: 5 });
      if (!nodeSet.has(t)) nodeSet.set(t, { id: t, label: t, val: 5 });
      links.push({
        source: h,
        target: t,
        label: typeof triple.relation === 'string' ? triple.relation
             : typeof triple.rel === 'string' ? triple.rel
             : undefined,
      });
    });

    return { nodes: Array.from(nodeSet.values()), links };
  }

  return { nodes: [], links: [] };
}

// ─── Triplet TXT Parser ──────────────────────────────────
function parseTripletText(text: string): Partial<GraphData> {
  const lines = text.split('\n').filter((l) => l.trim() && !l.startsWith('#'));
  const nodeSet = new Map<string, GraphNode>();
  const links: GraphLink[] = [];

  lines.forEach((line) => {
    const parts = line.trim().split(/\s+/);
    if (parts.length < 2) return;

    const h = parts[0].replace(/_/g, ' ');
    const rel = parts.length >= 3 ? parts[1].replace(/_/g, ' ') : 'related_to';
    const t = parts.length >= 3 ? parts[2].replace(/_/g, ' ') : parts[1].replace(/_/g, ' ');

    if (!nodeSet.has(h)) nodeSet.set(h, { id: h, label: h, val: 5 });
    if (!nodeSet.has(t)) nodeSet.set(t, { id: t, label: t, val: 5 });
    links.push({ source: h, target: t, label: rel });
  });

  return { nodes: Array.from(nodeSet.values()), links };
}

// ─── Extract raw text files from ZIP (for NLP mode) ──────
export interface RawTextFile {
  name: string;
  content: string;
}

export async function extractTextFilesFromZip(file: File): Promise<RawTextFile[]> {
  const zip = await JSZip.loadAsync(file);
  const results: RawTextFile[] = [];

  const TEXT_EXTS = new Set([
    '.txt', '.md', '.text', '.rst',
    '.csv', '.tsv', '.json',
    '.html', '.htm', '.xml',
    '.dat',  // KG benchmark datasets: FB15k, WN18RR, Freebase, etc.
  ]);

  const entries = Object.entries(zip.files).filter(
    ([, entry]) => !entry.dir && !entry.name.startsWith('__MACOSX')
  );

  for (const [name, entry] of entries) {
    const ext = '.' + (name.split('.').pop() ?? '').toLowerCase();
    if (!TEXT_EXTS.has(ext)) continue;

    try {
      let content = await entry.async('text');

      // Strip HTML/XML tags
      if (ext === '.html' || ext === '.htm' || ext === '.xml') {
        content = content.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
      }

      if (content.trim().length > 50) {
        results.push({
          name: name.split('/').pop() ?? name,
          content: content.slice(0, 200_000),
        });
      }
    } catch {
      // Skip unreadable files silently
    }
  }

  return results;
}

// ─── Main ZIP Parser ──────────────────────────────────────
export async function parseZipFile(file: File): Promise<GraphData> {
  const zip = await JSZip.loadAsync(file);
  const allNodes: GraphNode[] = [];
  const allLinks: GraphLink[] = [];
  const nodeSet = new Set<string>();

  const entries = Object.entries(zip.files).filter(
    ([, entry]) => !entry.dir && !entry.name.startsWith('__MACOSX')
  );

  for (const [name, entry] of entries) {
    const lName = name.toLowerCase();
    let partial: Partial<GraphData> = {};

    try {
      if (lName.endsWith('.csv')) {
        const text = await entry.async('text');
        partial = parseCSV(text);
      } else if (lName.endsWith('.json') || lName.endsWith('.jsonl')) {
        const text = await entry.async('text');
        partial = parseJSON(text);
      } else if (
        lName.endsWith('.txt') ||
        lName.endsWith('.tsv') ||
        lName.endsWith('.dat')  // KG benchmark datasets (FB15k, WN18RR, etc.)
      ) {
        const text = await entry.async('text');
        partial = parseTripletText(text);
      }
    } catch {
      // Skip unparseable files silently
      continue;
    }

    // Merge nodes (deduplicate by id)
    for (const n of partial.nodes ?? []) {
      if (!nodeSet.has(n.id)) {
        nodeSet.add(n.id);
        allNodes.push(n);
      }
    }

    // Merge links
    for (const l of partial.links ?? []) {
      allLinks.push(l);
    }
  }

  // Deduplicate links by source→target key
  const linkKeySet = new Set<string>();
  const dedupLinks = allLinks.filter((l) => {
    const key = `${String(l.source)}__${String(l.target)}`;
    if (linkKeySet.has(key)) return false;
    linkKeySet.add(key);
    return true;
  });

  // Assign colors by type group if not already set
  const typeGroupMap = new Map<string, number>();
  let groupIdx = 0;
  for (const n of allNodes) {
    if (!n.color) {
      if (n.type && !typeGroupMap.has(n.type)) {
        typeGroupMap.set(n.type, groupIdx++);
      }
      const g = n.type ? (typeGroupMap.get(n.type) ?? 0) : 0;
      n.group = g;
      n.color = NODE_COLORS[g % NODE_COLORS.length];
    }
  }

  // Cap for WebGL performance
  return {
    nodes: allNodes.slice(0, 2000),
    links: dedupLinks.slice(0, 5000),
  };
}

// ─── Demo data for initial render ─────────────────────────
export function getDemoGraphData(): GraphData {
  const nodes: GraphNode[] = [
    { id: 'Machine Learning',     label: 'Machine Learning',     group: 0, val: 12, color: '#10b981' },
    { id: 'Neural Network',       label: 'Neural Network',       group: 0, val: 10, color: '#10b981' },
    { id: 'Deep Learning',        label: 'Deep Learning',        group: 0, val: 9,  color: '#10b981' },
    { id: 'Transformer',          label: 'Transformer',          group: 1, val: 8,  color: '#3b82f6' },
    { id: 'BERT',                 label: 'BERT',                 group: 1, val: 6,  color: '#3b82f6' },
    { id: 'GPT',                  label: 'GPT',                  group: 1, val: 7,  color: '#3b82f6' },
    { id: 'Attention',            label: 'Attention Mechanism',  group: 1, val: 7,  color: '#3b82f6' },
    { id: 'NLP',                  label: 'NLP',                  group: 2, val: 8,  color: '#f59e0b' },
    { id: 'Computer Vision',      label: 'Computer Vision',      group: 2, val: 8,  color: '#f59e0b' },
    { id: 'Reinforcement Learning', label: 'Reinforcement Learning', group: 2, val: 7, color: '#f59e0b' },
    { id: 'CNN',                  label: 'CNN',                  group: 3, val: 6,  color: '#ec4899' },
    { id: 'RNN',                  label: 'RNN',                  group: 3, val: 5,  color: '#ec4899' },
    { id: 'LSTM',                 label: 'LSTM',                 group: 3, val: 5,  color: '#ec4899' },
    { id: 'ResNet',               label: 'ResNet',               group: 3, val: 5,  color: '#ec4899' },
    { id: 'Backpropagation',      label: 'Backpropagation',      group: 4, val: 6,  color: '#8b5cf6' },
    { id: 'Gradient Descent',     label: 'Gradient Descent',     group: 4, val: 6,  color: '#8b5cf6' },
    { id: 'Optimization',         label: 'Optimization',         group: 4, val: 5,  color: '#8b5cf6' },
    { id: 'Python',               label: 'Python',               group: 5, val: 7,  color: '#06b6d4' },
    { id: 'TensorFlow',           label: 'TensorFlow',           group: 5, val: 6,  color: '#06b6d4' },
    { id: 'PyTorch',              label: 'PyTorch',              group: 5, val: 6,  color: '#06b6d4' },
  ];

  const links: GraphLink[] = [
    { source: 'Machine Learning',     target: 'Neural Network',       label: 'includes' },
    { source: 'Neural Network',       target: 'Deep Learning',        label: 'evolved_to' },
    { source: 'Deep Learning',        target: 'Transformer',          label: 'uses' },
    { source: 'Deep Learning',        target: 'CNN',                  label: 'uses' },
    { source: 'Deep Learning',        target: 'RNN',                  label: 'uses' },
    { source: 'Transformer',          target: 'BERT',                 label: 'spawned' },
    { source: 'Transformer',          target: 'GPT',                  label: 'spawned' },
    { source: 'Transformer',          target: 'Attention',            label: 'built_on' },
    { source: 'Machine Learning',     target: 'NLP',                  label: 'powers' },
    { source: 'Machine Learning',     target: 'Computer Vision',      label: 'powers' },
    { source: 'Machine Learning',     target: 'Reinforcement Learning', label: 'includes' },
    { source: 'CNN',                  target: 'Computer Vision',      label: 'drives' },
    { source: 'CNN',                  target: 'ResNet',               label: 'variant' },
    { source: 'RNN',                  target: 'LSTM',                 label: 'improved_by' },
    { source: 'Neural Network',       target: 'Backpropagation',      label: 'trained_via' },
    { source: 'Backpropagation',      target: 'Gradient Descent',     label: 'uses' },
    { source: 'Gradient Descent',     target: 'Optimization',         label: 'is_a' },
    { source: 'Machine Learning',     target: 'Python',               label: 'implemented_in' },
    { source: 'Python',               target: 'TensorFlow',           label: 'library' },
    { source: 'Python',               target: 'PyTorch',              label: 'library' },
    { source: 'Deep Learning',        target: 'TensorFlow',           label: 'implemented_in' },
    { source: 'Deep Learning',        target: 'PyTorch',              label: 'implemented_in' },
    { source: 'NLP',                  target: 'BERT',                 label: 'benchmark' },
    { source: 'NLP',                  target: 'GPT',                  label: 'benchmark' },
  ];

  return { nodes, links };
}

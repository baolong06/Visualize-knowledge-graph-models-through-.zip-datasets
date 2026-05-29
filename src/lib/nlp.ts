/**
 * NeuroGraph NLP Engine
 * Builds a knowledge graph from raw text files via:
 *   1. Entity Extraction (capitalized phrases, acronyms, quoted terms)
 *   2. Relation Extraction (verb-pattern + co-occurrence)
 *   3. TF-IDF importance ranking (prune noise)
 *   4. Streaming progress callbacks for real-time 3D rendering
 */

import { GraphData, GraphNode, GraphLink, BuildProgress, BuildPhase } from './types';

// ── Stopwords ─────────────────────────────────────────────
const STOP = new Set([
  'the','a','an','is','are','was','were','be','been','being',
  'have','has','had','do','does','did','will','would','could',
  'should','may','might','shall','can','cannot','and','or','but',
  'nor','for','yet','so','at','by','in','of','on','to','up','as',
  'it','its','this','that','these','those','with','from','into',
  'during','before','after','above','below','between','through',
  'not','no','so','very','also','than','then','when','there',
  'here','where','which','who','what','how','why','all','each',
  'both','few','more','most','other','some','such','only','same',
  'too','just','if','else','while','until','unless','although',
  'since','though','because','therefore','however','moreover',
  'furthermore','thus','hence','about','any','even','like','new',
  'one','two','three','four','five','six','seven','eight','nine',
  'ten','first','second','third','last','next','many','much',
  'own','good','great','large','small','high','low','long','old',
]);

// ── Entity type classification ─────────────────────────────
const ORG_SIGNAL = /\b(Inc\.?|Corp\.?|Ltd\.?|LLC|LLP|University|Institute|Foundation|Organization|Association|Group|Company|Technologies|Systems|Solutions|Labs?|Research|Center|Centre|Hospital|School|College|Department|Ministry|Committee|Council|Agency|Bureau|Office|Service|Authority|Board|Commission|Corporation|Enterprise|Venture)\b/;
const LOC_SIGNAL = /\b(City|Country|State|Province|Region|District|Street|Avenue|Road|Mountain|River|Ocean|Sea|Lake|Island|Kingdom|Republic|Federation|Nation|Capital|Territory|County|Borough|Municipality)\b/;
const PERSON_LIKE = /^[A-Z][a-z]{2,}\s+[A-Z][a-z]{2,}(\s+[A-Z][a-z]{2,})?$/;
const ACRONYM = /^[A-Z]{2,8}$/;
const TECH_SIGNAL = /^[A-Z][a-z]+[A-Z]|[a-z]+\d|^\d+[A-Za-z]|\.js$|\.py$|\.ts$/;

interface EntityMeta {
  type: string;
  color: string;
  group: number;
}

function classifyEntity(term: string): EntityMeta {
  if (PERSON_LIKE.test(term)) return { type: 'Person',       color: '#3b82f6', group: 0 };
  if (ORG_SIGNAL.test(term))  return { type: 'Organization', color: '#10b981', group: 1 };
  if (LOC_SIGNAL.test(term))  return { type: 'Location',     color: '#f59e0b', group: 2 };
  if (ACRONYM.test(term))     return { type: 'Acronym',      color: '#06b6d4', group: 3 };
  if (TECH_SIGNAL.test(term)) return { type: 'Technical',    color: '#a855f7', group: 4 };
  return                              { type: 'Concept',      color: '#f472b6', group: 5 };
}

// ── Sentence splitting ─────────────────────────────────────
function splitSentences(text: string): string[] {
  return text
    .replace(/\r\n?/g, '\n')
    .replace(/([.!?])\s+(?=[A-Z])/g, '$1\n')
    .replace(/\n{2,}/g, '\n')
    .split('\n')
    .map(s => s.trim())
    .filter(s => s.length > 15 && s.split(' ').length > 3);
}

// ── Entity extraction per sentence ────────────────────────
function extractEntities(sentence: string): string[] {
  const found: string[] = [];

  // Pattern 1: Multi-word capitalized phrases (Named Entities)
  const multiCap = sentence.match(/\b[A-Z][a-zA-Z]{2,}(?:\s+[A-Z][a-zA-Z]{2,})+/g) ?? [];
  found.push(...multiCap);

  // Pattern 2: Single capitalized words (not first word of sentence)
  const words = sentence.split(/\s+/);
  for (let i = 1; i < words.length; i++) {
    const w = words[i].replace(/[^a-zA-Z]/g, '');
    if (
      w.length > 3 &&
      /^[A-Z]/.test(w) &&
      !STOP.has(w.toLowerCase()) &&
      !found.some(f => f.includes(w))
    ) {
      found.push(w);
    }
  }

  // Pattern 3: Quoted terms
  const quoted = [...sentence.matchAll(/"([^"]{3,40})"|'([^']{3,40})'/g)]
    .map(m => (m[1] || m[2]).trim())
    .filter(t => t.length > 2);
  found.push(...quoted);

  // Pattern 4: ACRONYMS
  const acros = sentence.match(/\b[A-Z]{2,8}\b/g) ?? [];
  found.push(...acros.filter(a => !STOP.has(a)));

  return [...new Set(found)]
    .filter(e => e.length > 2 && !STOP.has(e.toLowerCase()))
    .slice(0, 7); // cap per sentence to avoid noise
}

// ── Relation extraction from sentence context ─────────────
function extractRelation(sentence: string, e1: string, e2: string): string {
  const lower = sentence.toLowerCase();
  const i1 = lower.indexOf(e1.toLowerCase());
  const i2 = lower.indexOf(e2.toLowerCase());
  if (i1 === -1 || i2 === -1) return 'co-occurs';

  const between = lower.slice(
    Math.min(i1, i2) + (i1 < i2 ? e1.length : e2.length),
    Math.max(i1, i2)
  ).trim();

  if (/\bis\b|\bare\b|\bwas\b|\bwere\b/.test(between)) return 'is-a';
  if (/\bcontains?\b|\bincludes?\b|\bcomprises?\b|\bconsists? of\b/.test(between)) return 'contains';
  if (/\buses?\b|\butilizes?\b|\bemploys?\b|\bapplies?\b/.test(between)) return 'uses';
  if (/\brelated to\b|\bconnected to\b|\blinked to\b|\bassociated with\b/.test(between)) return 'related-to';
  if (/\bfounded by\b|\bcreated by\b|\bdeveloped by\b|\bbuilt by\b/.test(between)) return 'created-by';
  if (/\bpart of\b|\bsubset of\b|\btype of\b|\bkind of\b/.test(between)) return 'part-of';
  if (/\bhas\b|\bhave\b|\bpossess\b/.test(between)) return 'has';
  if (/\bleads?\b|\bmanages?\b|\bdirects?\b/.test(between)) return 'leads';
  if (/\bworks?\s+with\b|\bcollaborates?\b/.test(between)) return 'works-with';
  return 'co-occurs';
}

// ── TF-IDF term frequency ─────────────────────────────────
function buildTermFreq(files: { content: string }[]): Map<string, number> {
  const tf = new Map<string, number>();
  for (const f of files) {
    const words = f.content.split(/\W+/).filter(w => w.length > 3 && !STOP.has(w.toLowerCase()));
    for (const w of words) {
      const key = w.toLowerCase();
      tf.set(key, (tf.get(key) ?? 0) + 1);
    }
  }
  return tf;
}

// ── Yield control to browser (non-blocking) ───────────────
function yieldControl(ms = 0): Promise<void> {
  return new Promise(r => setTimeout(r, ms));
}

// Safe async callback — never synchronous with React scheduler
function safeCallback(fn: () => void) {
  Promise.resolve().then(fn);
}

// ── Detect if ZIP content is already structured ───────────
export function isStructuredData(files: { name: string; content: string }[]): boolean {
  for (const f of files) {
    const ext = f.name.split('.').pop()?.toLowerCase();
    if (ext === 'csv') {
      const header = f.content.split('\n')[0]?.toLowerCase() ?? '';
      if (
        (header.includes('source') && header.includes('target')) ||
        (header.includes('head') && header.includes('tail')) ||
        (header.includes('node1') && header.includes('node2')) ||
        (header.includes('from') && header.includes('to'))
      ) return true;
    }
    if (ext === 'json') {
      try {
        const d = JSON.parse(f.content);
        if ((Array.isArray(d.nodes) || Array.isArray(d.vertices)) &&
            (Array.isArray(d.links) || Array.isArray(d.edges))) return true;
        if (Array.isArray(d) && d[0]?.head && d[0]?.tail) return true;
      } catch { /* */ }
    }
    if (ext === 'txt' || ext === 'tsv' || ext === 'dat') {
      const lines = f.content.split('\n').filter(l => l.trim());
      if (lines[0]) {
        const cols = lines[0].split('\t');
        if (cols.length >= 3 && !STOP.has(cols[0].toLowerCase())) return true;
        // Also detect space-separated triplets (some .dat formats)
        const spaceCols = lines[0].trim().split(/\s+/);
        if (cols.length < 3 && spaceCols.length >= 3 && ext === 'dat') return true;
      }
    }
  }
  return false;
}

// ── Main: build knowledge graph from raw text ─────────────
export async function buildKnowledgeGraphFromText(
  files: { name: string; content: string }[],
  onProgress: (p: BuildProgress) => void,
  signal?: AbortSignal
): Promise<GraphData> {
  const nodeMap = new Map<string, GraphNode>();
  const linkMap = new Map<string, GraphLink>();
  const recentEntities: string[] = [];
  const recentRelations: string[] = [];

  function emit(
    phase: BuildPhase,
    message: string,
    docIndex = 0,
    docName = '',
    sentenceIndex = 0,
    sentenceTotal = 0
  ) {
    const payload: BuildProgress = {
      phase,
      docIndex,
      docTotal: files.length,
      docName,
      sentenceIndex,
      sentenceTotal,
      entityCount: nodeMap.size,
      linkCount: linkMap.size,
      message,
      recentEntities: recentEntities.slice(-8),
      recentRelations: recentRelations.slice(-6),
      graph: {
        nodes: Array.from(nodeMap.values()),
        links: Array.from(linkMap.values()),
      },
    };
    // Use safeCallback so React setState never runs synchronously inside rendering
    safeCallback(() => onProgress(payload));
  }

  // ── Phase 0: Read & compute TF-IDF ─────────────────────
  emit('reading', 'Computing term frequencies…');
  await yieldControl();
  if (signal?.aborted) return { nodes: [], links: [] };

  const termFreq = buildTermFreq(files);

  // Threshold: only keep terms that appear ≥ 2 times (prune noise)
  // (very short corpora: threshold = 1)
  const minFreq = files.length > 2 ? 2 : 1;

  // ── Phase 1: Extract entities & build graph ─────────────
  for (let di = 0; di < files.length; di++) {
    if (signal?.aborted) break;

    const file = files[di];
    const sentences = splitSentences(file.content);

    emit('extracting', `Analyzing "${file.name}"…`, di, file.name, 0, sentences.length);
    await yieldControl();

    for (let si = 0; si < sentences.length; si++) {
      if (signal?.aborted) break;

      const sentence = sentences[si];
      const rawEntities = extractEntities(sentence);

      // Filter by term frequency (importance gate)
      const entities = rawEntities.filter(e => {
        const freq = termFreq.get(e.toLowerCase()) ?? 0;
        return freq >= minFreq || ACRONYM.test(e) || PERSON_LIKE.test(e);
      });

      // Add / update nodes
      const sentenceNodeIds: string[] = [];
      for (const entity of entities) {
        const id = entity.toLowerCase().replace(/[^a-z0-9]/g, '_').replace(/_+/g, '_');
        if (!nodeMap.has(id)) {
          const meta = classifyEntity(entity);
          const freq = termFreq.get(entity.toLowerCase()) ?? 1;
          nodeMap.set(id, {
            id,
            label: entity,
            type: meta.type,
            color: meta.color,
            group: meta.group,
            val: Math.max(3, Math.min(16, freq * 1.5)),
          });
          recentEntities.push(entity);
          if (recentEntities.length > 30) recentEntities.shift();
        } else {
          // Boost importance on repeated occurrence
          const node = nodeMap.get(id)!;
          node.val = Math.min(16, (node.val ?? 3) + 0.3);
        }
        sentenceNodeIds.push(id);
      }

      // Add co-occurrence links within sentence window
      for (let i = 0; i < sentenceNodeIds.length; i++) {
        for (let j = i + 1; j < sentenceNodeIds.length; j++) {
          const src = sentenceNodeIds[i];
          const tgt = sentenceNodeIds[j];
          const key = src < tgt ? `${src}∥${tgt}` : `${tgt}∥${src}`;

          if (!linkMap.has(key)) {
            const srcLabel = nodeMap.get(src)?.label ?? src;
            const tgtLabel = nodeMap.get(tgt)?.label ?? tgt;
            const relation = extractRelation(sentence, srcLabel, tgtLabel);
            linkMap.set(key, {
              source: src,
              target: tgt,
              relation,
              label: relation,
              weight: 1,
            });
            recentRelations.push(`${srcLabel} → ${relation} → ${tgtLabel}`);
            if (recentRelations.length > 20) recentRelations.shift();
          } else {
            // Increase weight on repeated co-occurrence
            const link = linkMap.get(key)!;
            link.weight = Math.min(5, (link.weight ?? 1) + 0.5);
          }
        }
      }

      // Emit snapshot every 5 sentences for real-time update
      if (si % 5 === 0) {
        emit('linking', `${file.name}: sentence ${si + 1}/${sentences.length}`, di, file.name, si, sentences.length);
        await yieldControl();
      }
    }

    emit('linking', `Finished "${file.name}" — ${nodeMap.size} entities`, di, file.name, sentences.length, sentences.length);
    await yieldControl(16); // give browser a full frame
  }

  if (signal?.aborted) return { nodes: [], links: [] };

  // ── Phase 2: Prune weak / isolated nodes ──────────────
  emit('clustering', 'Pruning isolated nodes…');
  await yieldControl();

  // Build degree map
  const degree = new Map<string, number>();
  for (const link of linkMap.values()) {
    const src = link.source as string;
    const tgt = link.target as string;
    degree.set(src, (degree.get(src) ?? 0) + 1);
    degree.set(tgt, (degree.get(tgt) ?? 0) + 1);
  }

  // Remove nodes with 0 degree (disconnected, likely noise)
  // only if we have > 20 nodes (keep small graphs intact)
  if (nodeMap.size > 20) {
    for (const [id] of nodeMap) {
      if ((degree.get(id) ?? 0) === 0) {
        nodeMap.delete(id);
      }
    }
  }

  // ── Phase 3: Connected-component cluster coloring ─────
  emit('clustering', 'Clustering communities…');
  await yieldControl();

  const adj = new Map<string, Set<string>>();
  for (const link of linkMap.values()) {
    const s = link.source as string;
    const t = link.target as string;
    if (!adj.has(s)) adj.set(s, new Set());
    if (!adj.has(t)) adj.set(t, new Set());
    adj.get(s)!.add(t);
    adj.get(t)!.add(s);
  }

  const visited = new Set<string>();
  let cluster = 0;
  const clusterColors = [
    '#10b981','#3b82f6','#f59e0b','#ec4899',
    '#8b5cf6','#06b6d4','#f97316','#84cc16',
  ];

  for (const node of nodeMap.values()) {
    if (visited.has(node.id)) continue;
    const queue = [node.id];
    const color = clusterColors[cluster % clusterColors.length];
    while (queue.length > 0) {
      const curr = queue.shift()!;
      if (visited.has(curr)) continue;
      visited.add(curr);
      const currNode = nodeMap.get(curr);
      if (currNode) {
        // Only override color if entity type is 'Concept' (generic)
        if (currNode.type === 'Concept') {
          currNode.color = color;
          currNode.group = cluster % clusterColors.length;
        }
      }
      for (const neighbor of (adj.get(curr) ?? [])) {
        if (!visited.has(neighbor)) queue.push(neighbor);
      }
    }
    cluster++;
  }

  await yieldControl();

  const finalGraph: GraphData = {
    nodes: Array.from(nodeMap.values()),
    links: Array.from(linkMap.values()),
  };

  emit('done', `✓ Built ${nodeMap.size} entities, ${linkMap.size} relationships`);

  return finalGraph;
}

'use client';

import { useEffect, useRef, useCallback, useState, memo } from 'react';
import { GraphData, GraphNode, GraphLink } from '@/lib/types';

interface Graph3DProps {
  data: GraphData;
  onNodeClick?: (node: GraphNode) => void;
  highlightNodeId?: string | null;
}

// ─── Singleton script loader ───────────────────────────────
let scriptPromise: Promise<void> | null = null;

function ensureScript(): Promise<void> {
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise<void>((resolve, reject) => {
    if (typeof window === 'undefined') { reject(new Error('SSR')); return; }
    if (document.getElementById('fg3d')) { resolve(); return; }
    const s = document.createElement('script');
    s.id = 'fg3d';
    s.src = '/3d-force-graph.min.js';
    s.onload = () => resolve();
    s.onerror = () => { scriptPromise = null; reject(new Error('Script load failed')); };
    document.head.appendChild(s);
  });
  return scriptPromise;
}

// ─── Get ForceGraph3D from window (with eval fallback) ─────
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function getForceGraph(): Promise<any> {
  await ensureScript();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let FG = (window as any).ForceGraph3D;
  if (FG) return FG;

  // Turbopack sets module/exports on window, making the UMD bundle
  // think it's in CommonJS. We re-execute it with a clean sandbox.
  const text = await fetch('/3d-force-graph.min.js').then(r => r.text());
  const sandbox = `(function(global){
    var module={exports:{}},exports=module.exports,define=undefined;
    ${text}
    if(typeof ForceGraph3D!=="undefined") global.__FG3D__=ForceGraph3D;
    else if(typeof module.exports==="function") global.__FG3D__=module.exports;
  })(window);`;
  // eslint-disable-next-line no-new-func
  new Function(sandbox)();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  FG = (window as any).__FG3D__;
  return FG ?? null;
}

// ─── Fully isolated client component ──────────────────────
const Graph3D = memo(function Graph3D({ data, onNodeClick, highlightNodeId }: Graph3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const graphRef = useRef<any>(null);
  const [ready, setReady] = useState(false);

  const onClick = useCallback(
    (node: object) => onNodeClick?.(node as GraphNode),
    [onNodeClick]
  );

  useEffect(() => {
    if (!mountRef.current) return;
    let alive = true;

    getForceGraph().then((FG) => {
      if (!alive || !mountRef.current || !FG) {
        if (!FG) console.error('[NeuroGraph] Could not load ForceGraph3D');
        return;
      }

      // Destroy previous graph
      if (graphRef.current) {
        try { graphRef.current._destructor?.(); } catch { /* */ }
        graphRef.current = null;
        mountRef.current.innerHTML = '';
      }

      const el = mountRef.current!;
      const Graph = FG()(el);

      // ── Visual config ──────────────────────────────────
      Graph
        .width(el.clientWidth)
        .height(el.clientHeight)
        .backgroundColor('#09090b')
        // Physics
        .d3AlphaDecay(0.02)
        .d3VelocityDecay(0.3)
        // Nodes — colored glowing spheres
        .nodeColor((n: GraphNode) => n.color ?? '#10b981')
        .nodeVal((n: GraphNode) => n.val ?? 5)
        .nodeOpacity(0.9)
        .nodeResolution(16)
        .nodeLabel((n: GraphNode) =>
          `<div style="background:#18181b;color:#f4f4f5;border:1px solid #3f3f46;border-radius:8px;padding:5px 10px;font-family:Outfit,sans-serif;font-size:11px;font-weight:500;pointer-events:none;box-shadow:0 4px 12px rgba(0,0,0,0.4)">${n.label ?? n.id}</div>`
        )
        // Links — synapse / axon style
        .linkWidth((l: GraphLink) => Math.max(0.2, (l.weight ?? 1) * 0.3))
        .linkOpacity(0.3)
        .linkColor(() => '#3b82f6')
        .linkDirectionalParticles(3)
        .linkDirectionalParticleWidth(1.5)
        .linkDirectionalParticleSpeed(0.004)
        .linkDirectionalParticleColor(() => '#10b981')
        // Interaction
        .onNodeClick(onClick)
        .onNodeHover((n: GraphNode | null) => {
          el.style.cursor = n ? 'pointer' : 'grab';
        });

      // Camera
      Graph.cameraPosition?.({ x: 0, y: 0, z: 280 });

      // Load data
      Graph.graphData(data);

      // Resize observer — hardware-accelerated only
      const ro = new ResizeObserver(() => {
        if (!mountRef.current || !graphRef.current) return;
        graphRef.current
          .width(mountRef.current.clientWidth)
          .height(mountRef.current.clientHeight);
      });
      ro.observe(el);

      graphRef.current = Graph;
      setReady(true);

      return () => ro.disconnect();
    }).catch(console.error);

    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync data updates
  useEffect(() => {
    if (graphRef.current && ready) {
      graphRef.current.graphData(data);
    }
  }, [data, ready]);

  // Camera focus on selected node
  useEffect(() => {
    if (!graphRef.current || !ready || !highlightNodeId) return;
    const n = data.nodes.find(n => n.id === highlightNodeId);
    if (n && n.x !== undefined && n.y !== undefined) {
      graphRef.current.cameraPosition?.(
        { x: n.x, y: n.y, z: (n.z ?? 0) + 100 },
        n,
        1000
      );
    }
  }, [highlightNodeId, data.nodes, ready]);

  return (
    <div
      ref={mountRef}
      className="w-full h-full"
      id="graph-3d-canvas"
      aria-label="3D knowledge graph visualization"
    />
  );
});

export default Graph3D;

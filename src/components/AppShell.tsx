'use client';

import { useState, useCallback, useRef } from 'react';
import dynamic from 'next/dynamic';
import { motion, AnimatePresence } from 'framer-motion';
import {
  GraphData, GraphNode, UploadStatus, ActivePanel,
  ParseResult, BuildProgress,
} from '@/lib/types';
import { parseZipFile, extractTextFilesFromZip } from '@/lib/parser';
import { isStructuredData, buildKnowledgeGraphFromText } from '@/lib/nlp';
import Navbar from '@/components/Navbar';
import UploadPanel from '@/components/UploadPanel';
import SearchPanel from '@/components/SearchPanel';
import NodeInfoPanel from '@/components/NodeInfoPanel';
import BuildProgressPanel from '@/components/BuildProgressPanel';
import { getDemoGraphData } from '@/lib/parser';

// Dynamic import — WebGL is browser-only
const Graph3D = dynamic(() => import('@/components/Graph3D'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="relative w-16 h-16">
          <div className="absolute inset-0 rounded-full border-2 border-emerald-500/20 animate-ping" />
          <div className="absolute inset-2 rounded-full border-2 border-emerald-500/40 animate-ping [animation-delay:150ms]" />
          <div className="absolute inset-4 rounded-full border-2 border-emerald-500/60 animate-ping [animation-delay:300ms]" />
          <div className="absolute inset-6 rounded-full bg-emerald-500/30" />
        </div>
        <p className="text-xs text-zinc-600 font-stat">Initializing WebGL…</p>
      </div>
    </div>
  ),
});

// ── Build status overlay on 3D canvas ─────────────────────
function BuildOverlay({ progress }: { progress: BuildProgress | null }) {
  if (!progress || progress.phase === 'done') return null;
  return (
    <div className="absolute top-4 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-1.5">
      <div className="glass-panel px-4 py-2 rounded-full border border-emerald-500/30 flex items-center gap-2.5">
        <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
        <span className="text-xs font-medium text-zinc-300">
          Building knowledge graph…
        </span>
        <span className="font-stat text-xs text-emerald-400">
          {progress.entityCount} entities
        </span>
        <span className="text-zinc-700">·</span>
        <span className="font-stat text-xs text-blue-400">
          {progress.linkCount} links
        </span>
      </div>
      {/* Mini progress bar under overlay */}
      <div className="w-48 h-0.5 bg-zinc-800 rounded-full overflow-hidden">
        <motion.div
          className="h-full bg-emerald-500 rounded-full"
          animate={{
            width: progress.docTotal > 0
              ? `${Math.round(((progress.docIndex + (progress.sentenceTotal > 0 ? progress.sentenceIndex / progress.sentenceTotal : 0)) / progress.docTotal) * 100)}%`
              : '40%',
          }}
          transition={{ ease: 'easeOut', duration: 0.3 }}
        />
      </div>
    </div>
  );
}

export default function AppShell() {
  const [graphData, setGraphData] = useState<GraphData>(() => getDemoGraphData());
  const [uploadStatus, setUploadStatus] = useState<UploadStatus>('idle');
  const [parseResult, setParseResult] = useState<Partial<ParseResult>>({});
  const [errorMsg, setErrorMsg] = useState<string | undefined>();
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [highlightNodeId, setHighlightNodeId] = useState<string | null>(null);
  const [activePanel, setActivePanel] = useState<ActivePanel | null>('upload');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [buildProgress, setBuildProgress] = useState<BuildProgress | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const lastGraphUpdateRef = useRef(0); // throttle graph state updates

  // ── Handlers ─────────────────────────────────────────────
  const handlePanelToggle = useCallback((panel: ActivePanel) => {
    setActivePanel(prev => prev === panel ? null : panel);
  }, []);

  const handleFullscreenToggle = useCallback(() => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  }, []);

  const handleCancelBuild = useCallback(() => {
    abortRef.current?.abort();
    setUploadStatus('idle');
    setBuildProgress(null);
  }, []);

  const handleFileSelect = useCallback(async (file: File) => {
    setUploadStatus('parsing');
    setErrorMsg(undefined);
    setBuildProgress(null);

    abortRef.current?.abort();
    abortRef.current = new AbortController();
    const signal = abortRef.current.signal;

    const t0 = performance.now();

    try {
      const textFiles = await extractTextFilesFromZip(file);

      if (textFiles.length === 0) {
        const data = await parseZipFile(file);
        if (data.nodes.length === 0) {
          setUploadStatus('error');
          setErrorMsg('No readable data found in this ZIP.');
          return;
        }
        finishWithData(data, 1, t0);
        return;
      }

      if (isStructuredData(textFiles)) {
        const data = await parseZipFile(file);
        if (data.nodes.length === 0) {
          setUploadStatus('error');
          setErrorMsg('No graph data found. Try a different format.');
          return;
        }
        finishWithData(data, textFiles.length, t0);
        return;
      }

      // ── NLP Build Mode ────────────────────────────────
      setUploadStatus('building');
      setActivePanel('build');

      // Stable throttle refs — survive re-renders
      const progressRef = { current: null as BuildProgress | null };
      const graphDirty  = { current: false };
      let rafId = 0;

      // Flush to React state at most once per animation frame
      const flushToReact = () => {
        if (progressRef.current) {
          const snap = progressRef.current;
          setBuildProgress({ ...snap });
          if (graphDirty.current) {
            graphDirty.current = false;
            setGraphData({ nodes: [...snap.graph.nodes], links: [...snap.graph.links] });
          }
        }
        rafId = 0;
      };

      const onProgress = (p: BuildProgress) => {
        if (signal.aborted) return;
        progressRef.current = p;

        const now = Date.now();
        if (now - lastGraphUpdateRef.current > 250) {
          lastGraphUpdateRef.current = now;
          graphDirty.current = true;
        }

        // Schedule one RAF flush — skip if already pending
        if (rafId === 0) {
          rafId = requestAnimationFrame(flushToReact);
        }
      };

      const finalGraph = await buildKnowledgeGraphFromText(textFiles, onProgress, signal);

      // Ensure final flush
      if (rafId) { cancelAnimationFrame(rafId); }

      if (signal.aborted) return;

      if (finalGraph.nodes.length === 0) {
        setUploadStatus('error');
        setErrorMsg('Could not extract meaningful entities from the text.');
        setActivePanel('upload');
        return;
      }

      const duration = Math.round(performance.now() - t0);
      setGraphData(finalGraph);
      setParseResult({
        data: finalGraph,
        nodeCount: finalGraph.nodes.length,
        edgeCount: finalGraph.links.length,
        fileCount: textFiles.length,
        duration,
      });
      setUploadStatus('success');
      setSelectedNode(null);
      setHighlightNodeId(null);
      // Stay on build panel so user can review the completed stats
      // (they can dismiss by clicking another panel)
    } catch (err) {
      if ((err as Error).name === 'AbortError') return;
      console.error('[NeuroGraph] Build error:', err);
      setUploadStatus('error');
      setErrorMsg('Failed to process ZIP. Check file format.');
      setActivePanel('upload');
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function finishWithData(data: GraphData, fileCount: number, t0: number) {
    const duration = Math.round(performance.now() - t0);
    setGraphData(data);
    setParseResult({
      data,
      nodeCount: data.nodes.length,
      edgeCount: data.links.length,
      fileCount,
      duration,
    });
    setUploadStatus('success');
    setSelectedNode(null);
    setHighlightNodeId(null);
    setActivePanel('upload');
  }

  const handleNodeClick = useCallback((node: GraphNode) => {
    setSelectedNode(node);
    setHighlightNodeId(node.id);
    setActivePanel('info');
  }, []);

  const handleNodeSelect = useCallback((nodeId: string) => {
    const node = graphData.nodes.find(n => n.id === nodeId);
    if (node) {
      setSelectedNode(node);
      setHighlightNodeId(nodeId);
      setActivePanel('info');
    }
  }, [graphData.nodes]);

  // ── Sidebar content map ───────────────────────────────────
  const sidebarContent: Record<string, React.ReactNode> = {
    upload: (
      <UploadPanel
        status={uploadStatus}
        onFileSelect={handleFileSelect}
        fileCount={parseResult.fileCount}
        nodeCount={parseResult.nodeCount}
        edgeCount={parseResult.edgeCount}
        duration={parseResult.duration}
        errorMsg={errorMsg}
      />
    ),
    search: (
      <SearchPanel
        nodes={graphData.nodes}
        onNodeSelect={handleNodeSelect}
        selectedNodeId={highlightNodeId}
      />
    ),
    info: (
      <NodeInfoPanel
        node={selectedNode}
        graphData={graphData}
      />
    ),
    settings: <SettingsPanel />,
    build: buildProgress ? (
      <BuildProgressPanel
        progress={buildProgress}
        onCancel={handleCancelBuild}
      />
    ) : null,
  };

  return (
    <div ref={containerRef} className="flex flex-col min-h-[100dvh] bg-[#09090b]">
      <Navbar
        activePanel={activePanel}
        onPanelToggle={handlePanelToggle}
        isFullscreen={isFullscreen}
        onFullscreenToggle={handleFullscreenToggle}
        nodeCount={graphData.nodes.length}
        edgeCount={graphData.links.length}
      />

      {/* Main layout */}
      <main className="flex pt-14" style={{ height: 'calc(100dvh - 2rem)' }}>
        {/* 3D Graph canvas */}
        <div className="flex-1 relative overflow-hidden">
          {/* Real-time build overlay on canvas */}
          {uploadStatus === 'building' && <BuildOverlay progress={buildProgress} />}

          {/* Demo badge — only when no data loaded yet */}
          {uploadStatus === 'idle' && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 z-10 px-3 py-1.5 rounded-full glass-panel border border-zinc-700/50 text-xs text-zinc-400 font-medium flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-amber-400 pulse-dot" />
              Demo dataset — Upload your own ZIP to explore
            </div>
          )}

          <Graph3D
            data={graphData}
            onNodeClick={handleNodeClick}
            highlightNodeId={highlightNodeId}
          />

          {/* Bottom legend */}
          <div className="absolute bottom-4 left-4 flex items-center gap-3 z-10">
            <div className="glass-panel px-3 py-2 rounded-xl flex items-center gap-3 flex-wrap">
              {Array.from(new Set(graphData.nodes.map(n => n.group)))
                .slice(0, 6)
                .map(group => {
                  const sample = graphData.nodes.find(n => n.group === group);
                  if (!sample) return null;
                  return (
                    <div key={group} className="flex items-center gap-1.5">
                      <div
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: sample.color ?? '#10b981' }}
                      />
                      <span className="text-xs text-zinc-500">
                        {sample.type ?? `Group ${group}`}
                      </span>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>

        {/* Side panel */}
        <AnimatePresence initial={false}>
          {activePanel && sidebarContent[activePanel] && (
            <motion.aside
              key="sidebar"
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 300, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 320, damping: 38 }}
              className="shrink-0 overflow-hidden border-l border-zinc-800/60 bg-[#0f0f11]"
              style={{ height: '100%' }}
              aria-label="Side panel"
            >
              <div className="w-[300px] h-full overflow-y-auto p-4">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activePanel}
                    initial={{ opacity: 0, x: 12 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -12 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 40 }}
                    className="h-full"
                  >
                    {sidebarContent[activePanel]}
                  </motion.div>
                </AnimatePresence>
              </div>
            </motion.aside>
          )}
        </AnimatePresence>
      </main>

      {/* Kinetic marquee footer */}
      <footer className="h-8 border-t border-zinc-900 overflow-hidden flex items-center bg-[#09090b]">
        <div className="marquee-track">
          {[...Array(4)].map((_, i) => (
            <span key={i} className="flex items-center gap-6 px-6 text-xs text-zinc-700 whitespace-nowrap">
              <span>NeuroGraph 3D</span>
              <span className="text-zinc-800">·</span>
              <span>Entity Extraction</span>
              <span className="text-zinc-800">·</span>
              <span>Relation Mining</span>
              <span className="text-zinc-800">·</span>
              <span>Knowledge Graph</span>
              <span className="text-zinc-800">·</span>
              <span>Neural Visualization</span>
              <span className="text-zinc-800">·</span>
              <span>Three.js WebGL</span>
              <span className="text-zinc-800">·</span>
              <span>Force-Directed 3D</span>
              <span className="text-zinc-800">·</span>
            </span>
          ))}
        </div>
      </footer>
    </div>
  );
}

// ── Settings panel (inline) ────────────────────────────────
function SettingsPanel() {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-sm font-semibold text-zinc-100 tracking-tight">Settings</h2>
        <p className="text-xs text-zinc-500 mt-0.5">Visualization controls</p>
      </div>

      {[
        { label: 'Node Size Scale', defaultVal: 1.0, min: 0.5, max: 3.0, step: 0.1 },
        { label: 'Link Opacity',    defaultVal: 0.25, min: 0.0, max: 1.0, step: 0.05 },
        { label: 'Particle Speed',  defaultVal: 0.004, min: 0.001, max: 0.02, step: 0.001 },
      ].map(({ label, defaultVal, min, max, step }) => (
        <div key={label} className="flex flex-col gap-1.5">
          <div className="flex justify-between">
            <label className="text-xs text-zinc-400">{label}</label>
            <span className="font-stat text-xs text-zinc-600">{defaultVal}</span>
          </div>
          <input
            type="range" min={min} max={max} step={step} defaultValue={defaultVal}
            id={`setting-${label.replace(/\s+/g, '-').toLowerCase()}`}
            className="w-full h-1 rounded-full appearance-none bg-zinc-800 accent-emerald-400 cursor-pointer"
            aria-label={label}
          />
        </div>
      ))}

      <div className="border-t border-zinc-800 pt-4">
        <p className="text-xs text-zinc-600 mb-3 font-medium uppercase tracking-wider">Graph Controls</p>
        <div className="flex flex-col gap-1.5 text-xs text-zinc-600">
          {[['Rotate', 'Drag'], ['Pan', 'Right-drag'], ['Zoom', 'Scroll'], ['Select node', 'Click']].map(([a, b]) => (
            <div key={a} className="flex justify-between">
              <span>{a}</span><span className="font-stat">{b}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

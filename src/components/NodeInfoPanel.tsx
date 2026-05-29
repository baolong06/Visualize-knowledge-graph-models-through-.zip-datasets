'use client';

import { memo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Graph, Link, Tag, Info } from '@phosphor-icons/react';
import { GraphNode, GraphData } from '@/lib/types';

interface NodeInfoPanelProps {
  node: GraphNode | null;
  graphData: GraphData;
}

const NodeInfoPanel = memo(function NodeInfoPanel({ node, graphData }: NodeInfoPanelProps) {
  const connectedLinks = node
    ? graphData.links.filter((l) => {
        const srcId = typeof l.source === 'string' ? l.source : l.source.id;
        const tgtId = typeof l.target === 'string' ? l.target : l.target.id;
        return srcId === node.id || tgtId === node.id;
      })
    : [];

  const connectedNodes = node
    ? Array.from(
        new Set(
          connectedLinks.flatMap((l) => {
            const srcId = typeof l.source === 'string' ? l.source : l.source.id;
            const tgtId = typeof l.target === 'string' ? l.target : l.target.id;
            return [srcId, tgtId].filter((id) => id !== node.id);
          })
        )
      )
        .slice(0, 8)
        .map((id) => graphData.nodes.find((n) => n.id === id))
        .filter(Boolean) as GraphNode[]
    : [];

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-sm font-semibold text-zinc-100 tracking-tight">
          Node Info
        </h2>
        <p className="text-xs text-zinc-500 mt-0.5">Click a node to inspect</p>
      </div>

      <AnimatePresence mode="wait">
        {!node ? (
          <motion.div
            key="empty"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center gap-3 py-8"
          >
            <div className="w-10 h-10 rounded-full bg-zinc-900 flex items-center justify-center">
              <Graph size={18} className="text-zinc-600" />
            </div>
            <p className="text-xs text-zinc-600 text-center">
              Select any node in the graph
              <br />
              to see its details
            </p>
          </motion.div>
        ) : (
          <motion.div
            key={node.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="flex flex-col gap-4"
          >
            {/* Node header */}
            <div className="flex items-start gap-3">
              <div
                className="w-8 h-8 rounded-full shrink-0 mt-0.5"
                style={{
                  backgroundColor: node.color ?? '#10b981',
                  boxShadow: `0 0 12px ${node.color ?? '#10b981'}40`,
                }}
              />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-zinc-100 leading-tight break-words">
                  {node.label ?? node.id}
                </p>
                {node.type && (
                  <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-md bg-zinc-900 border border-zinc-800 text-xs text-zinc-400">
                    <Tag size={10} />
                    {node.type}
                  </span>
                )}
              </div>
            </div>

            {/* Properties */}
            <div className="flex flex-col gap-1.5">
              {[
                { label: 'ID', value: node.id },
                { label: 'Weight', value: node.val?.toString() ?? '—', mono: true },
                { label: 'Connections', value: connectedLinks.length.toString(), mono: true },
                ...(node.description ? [{ label: 'Description', value: node.description }] : []),
              ].map(({ label, value, mono }) => (
                <div key={label} className="flex items-start gap-2 py-1.5 border-b border-zinc-900 last:border-0">
                  <span className="text-xs text-zinc-600 w-24 shrink-0">{label}</span>
                  <span className={`text-xs text-zinc-300 break-all flex-1 ${mono ? 'font-stat' : ''}`}>
                    {value}
                  </span>
                </div>
              ))}
            </div>

            {/* Connected nodes */}
            {connectedNodes.length > 0 && (
              <div>
                <div className="flex items-center gap-1.5 mb-2">
                  <Link size={12} className="text-zinc-600" />
                  <p className="text-xs text-zinc-600 font-medium uppercase tracking-wider">
                    Connected ({connectedLinks.length})
                  </p>
                </div>
                <div className="flex flex-col gap-1">
                  {connectedNodes.map((n) => (
                    <div
                      key={n.id}
                      className="flex items-center gap-2 px-2 py-1 rounded-md bg-zinc-900"
                    >
                      <div
                        className="w-1.5 h-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: n.color ?? '#10b981' }}
                      />
                      <span className="text-xs text-zinc-400 truncate">{n.label ?? n.id}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Relation labels */}
            {connectedLinks.some((l) => l.label) && (
              <div>
                <div className="flex items-center gap-1.5 mb-2">
                  <Info size={12} className="text-zinc-600" />
                  <p className="text-xs text-zinc-600 font-medium uppercase tracking-wider">
                    Relation Types
                  </p>
                </div>
                <div className="flex flex-wrap gap-1">
                  {Array.from(
                    new Set(connectedLinks.map((l) => l.label).filter(Boolean))
                  ).map((lbl) => (
                    <span
                      key={lbl}
                      className="px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-400"
                    >
                      {lbl}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});

export default NodeInfoPanel;

'use client';

import { useState, useCallback, memo } from 'react';
import { motion } from 'framer-motion';
import { MagnifyingGlass, X } from '@phosphor-icons/react';
import { GraphNode } from '@/lib/types';

interface SearchPanelProps {
  nodes: GraphNode[];
  onNodeSelect: (nodeId: string) => void;
  selectedNodeId?: string | null;
}

const SearchPanel = memo(function SearchPanel({
  nodes,
  onNodeSelect,
  selectedNodeId,
}: SearchPanelProps) {
  const [query, setQuery] = useState('');

  const filtered = query.trim()
    ? nodes
        .filter(
          (n) =>
            n.label?.toLowerCase().includes(query.toLowerCase()) ||
            n.id.toLowerCase().includes(query.toLowerCase()) ||
            n.type?.toLowerCase().includes(query.toLowerCase())
        )
        .slice(0, 20)
    : [];

  const handleClear = useCallback(() => {
    setQuery('');
  }, []);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-sm font-semibold text-zinc-100 tracking-tight">
          Search Nodes
        </h2>
        <p className="text-xs text-zinc-500 mt-0.5">
          {nodes.length.toLocaleString()} nodes in graph
        </p>
      </div>

      {/* Search input */}
      <div className="relative">
        <MagnifyingGlass
          size={14}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none"
        />
        <input
          id="node-search-input"
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by label or type&hellip;"
          className="w-full bg-zinc-900 border border-zinc-800 rounded-lg pl-8 pr-8 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/20 transition-all duration-200"
          aria-label="Search graph nodes"
        />
        {query && (
          <button
            onClick={handleClear}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 transition-colors"
            aria-label="Clear search"
            id="clear-search-btn"
          >
            <X size={12} />
          </button>
        )}
      </div>

      {/* Results */}
      <div className="flex flex-col gap-1 max-h-[300px] overflow-y-auto -mr-1 pr-1">
        {query.trim() && filtered.length === 0 && (
          <p className="text-xs text-zinc-600 text-center py-4">
            No nodes match &ldquo;{query}&rdquo;
          </p>
        )}
        {filtered.map((node, i) => (
          <motion.button
            key={node.id}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.03 }}
            onClick={() => onNodeSelect(node.id)}
            id={`node-result-${node.id.replace(/\s+/g, '-')}`}
            className={`w-full text-left px-3 py-2 rounded-lg transition-all duration-200 group ${
              selectedNodeId === node.id
                ? 'bg-emerald-500/10 border border-emerald-500/20'
                : 'hover:bg-zinc-900 border border-transparent'
            }`}
          >
            <div className="flex items-center gap-2">
              <div
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: node.color ?? '#10b981' }}
              />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-zinc-200 truncate">
                  {node.label ?? node.id}
                </p>
                {node.type && (
                  <p className="text-xs text-zinc-600 truncate">{node.type}</p>
                )}
              </div>
              {node.val && (
                <span className="font-stat text-xs text-zinc-600 shrink-0">
                  {node.val}
                </span>
              )}
            </div>
          </motion.button>
        ))}
      </div>

      {/* Quick filter by type */}
      {nodes.length > 0 && (
        <div className="border-t border-zinc-800 pt-3">
          <p className="text-xs text-zinc-600 mb-2 font-medium uppercase tracking-wider">
            Node Types
          </p>
          <div className="flex flex-wrap gap-1">
            {Array.from(new Set(nodes.map((n) => n.type).filter(Boolean))).slice(0, 8).map((type) => (
              <button
                key={type}
                id={`filter-type-${type?.replace(/\s+/g, '-')}`}
                onClick={() => setQuery(type!)}
                className="px-2 py-0.5 rounded-md bg-zinc-900 border border-zinc-800 text-xs text-zinc-400 hover:border-zinc-700 hover:text-zinc-200 transition-all duration-200"
              >
                {type}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
});

export default SearchPanel;

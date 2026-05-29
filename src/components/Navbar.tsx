'use client';

import { memo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Brain,
  CloudArrowUp,
  MagnifyingGlass,
  Graph,
  Gear,
  ArrowsOut,
  ArrowsIn,
} from '@phosphor-icons/react';
import { ActivePanel } from '@/lib/types';

interface NavbarProps {
  activePanel: ActivePanel | null;
  onPanelToggle: (panel: ActivePanel) => void;
  isFullscreen: boolean;
  onFullscreenToggle: () => void;
  nodeCount: number;
  edgeCount: number;
}

const navItems: { id: ActivePanel; Icon: React.ElementType; label: string }[] = [
  { id: 'upload', Icon: CloudArrowUp, label: 'Upload' },
  { id: 'search', Icon: MagnifyingGlass, label: 'Search' },
  { id: 'info', Icon: Graph, label: 'Node Info' },
  { id: 'build', Icon: Brain, label: 'Build Progress' },
  { id: 'settings', Icon: Gear, label: 'Settings' },
];

const Navbar = memo(function Navbar({
  activePanel,
  onPanelToggle,
  isFullscreen,
  onFullscreenToggle,
  nodeCount,
  edgeCount,
}: NavbarProps) {
  return (
    <header className="fixed top-0 left-0 right-0 z-40 h-14 glass-panel border-b border-zinc-800/80">
      <div className="max-w-[1400px] mx-auto h-full flex items-center justify-between px-4">
        {/* Brand */}
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
            <Brain size={14} weight="fill" className="text-emerald-400" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-sm font-semibold text-zinc-100 tracking-tight">
              NeuroGraph
            </span>
            <span className="text-xs text-zinc-600 hidden sm:inline">
              3D Knowledge Visualizer
            </span>
          </div>
        </div>

        {/* Center stats */}
        {nodeCount > 0 && (
          <AnimatePresence>
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              className="hidden md:flex items-center gap-3 px-4 py-1.5 rounded-full bg-zinc-900 border border-zinc-800"
            >
              <div className="flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 pulse-dot" />
                <span className="font-stat text-xs text-zinc-300">
                  {nodeCount.toLocaleString()}
                </span>
                <span className="text-xs text-zinc-600">nodes</span>
              </div>
              <div className="w-px h-3 bg-zinc-800" />
              <div className="flex items-center gap-1.5">
                <span className="font-stat text-xs text-zinc-300">
                  {edgeCount.toLocaleString()}
                </span>
                <span className="text-xs text-zinc-600">edges</span>
              </div>
            </motion.div>
          </AnimatePresence>
        )}

        {/* Navigation */}
        <div className="flex items-center gap-1">
          {navItems.map(({ id, Icon, label }) => (
            <button
              key={id}
              id={`nav-${id}`}
              onClick={() => onPanelToggle(id)}
              aria-label={label}
              aria-pressed={activePanel === id}
              className={`relative w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-200 ${
                activePanel === id
                  ? 'bg-emerald-500/10 text-emerald-400'
                  : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800'
              }`}
            >
              <Icon size={15} />
              {activePanel === id && (
                <motion.div
                  layoutId="nav-indicator"
                  className="absolute inset-0 rounded-lg bg-emerald-500/10 border border-emerald-500/20"
                  transition={{ type: 'spring', stiffness: 400, damping: 40 }}
                />
              )}
            </button>
          ))}

          <div className="w-px h-5 bg-zinc-800 mx-1" />

          <button
            id="fullscreen-toggle"
            onClick={onFullscreenToggle}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800 transition-all duration-200"
          >
            {isFullscreen ? <ArrowsIn size={15} /> : <ArrowsOut size={15} />}
          </button>
        </div>
      </div>
    </header>
  );
});

export default Navbar;

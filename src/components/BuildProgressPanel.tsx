'use client';

import { memo, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BuildProgress, BuildPhase } from '@/lib/types';
import {
  Brain,
  TreeStructure,
  Sparkle,
  CheckCircle,
  CircleNotch,
  ArrowsClockwise,
} from '@phosphor-icons/react';

interface BuildProgressPanelProps {
  progress: BuildProgress;
  onCancel?: () => void;
}

// Phase metadata
const PHASE_META: Record<BuildPhase, { label: string; Icon: React.ComponentType<{ size?: number; className?: string }> }> = {
  reading:    { label: 'Reading files',       Icon: ArrowsClockwise },
  extracting: { label: 'Extracting entities', Icon: Brain },
  linking:    { label: 'Building relations',  Icon: TreeStructure },
  clustering: { label: 'Clustering',          Icon: Sparkle },
  done:       { label: 'Complete',            Icon: CheckCircle },
  error:      { label: 'Error',               Icon: CheckCircle },
};

const PHASES: BuildPhase[] = ['reading', 'extracting', 'linking', 'clustering', 'done'];

// Monospace log line
function LogLine({ text, accent }: { text: string; accent?: 'entity' | 'relation' | 'info' }) {
  const color =
    accent === 'entity'   ? 'text-emerald-400' :
    accent === 'relation' ? 'text-blue-400'    :
                            'text-zinc-500';
  return (
    <motion.div
      initial={{ opacity: 0, x: -6 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.2 }}
      className={`font-stat text-[10px] leading-4 truncate ${color}`}
    >
      {text}
    </motion.div>
  );
}

const BuildProgressPanel = memo(function BuildProgressPanel({
  progress,
  onCancel,
}: BuildProgressPanelProps) {
  const logRef = useRef<HTMLDivElement>(null);
  const { phase, docIndex, docTotal, docName, sentenceIndex, sentenceTotal,
          entityCount, linkCount, message, recentEntities, recentRelations } = progress;

  const isDone  = phase === 'done';
  const isError = phase === 'error';
  const { label, Icon } = PHASE_META[phase];

  // Sentence-level progress (0–1)
  const sentPct = sentenceTotal > 0 ? sentenceIndex / sentenceTotal : 0;
  // Overall progress
  const overallPct = docTotal > 0
    ? ((docIndex + sentPct) / docTotal)
    : (isDone ? 1 : 0);

  // Auto-scroll log
  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [recentEntities, recentRelations]);

  return (
    <div className="flex flex-col gap-4 h-full">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-0.5">
          <Brain size={15} className="text-emerald-400" />
          <h2 className="text-sm font-semibold text-zinc-100 tracking-tight">
            Building Knowledge Graph
          </h2>
        </div>
        <p className="text-xs text-zinc-500">
          NLP entity & relation extraction from raw text
        </p>
      </div>

      {/* Phase stepper */}
      <div className="flex items-center gap-1">
        {PHASES.slice(0, -1).map((p, i) => {
          const phaseIdx = PHASES.indexOf(phase);
          const isActive = p === phase;
          const isDonePhase = PHASES.indexOf(p) < phaseIdx;
          return (
            <div key={p} className="flex items-center gap-1 flex-1">
              <div
                className={`flex-1 h-0.5 rounded-full transition-all duration-500 ${
                  isDonePhase ? 'bg-emerald-500' :
                  isActive    ? 'bg-emerald-500/50 animate-pulse' :
                                'bg-zinc-800'
                }`}
              />
              {i < 3 && (
                <div className={`w-1.5 h-1.5 rounded-full shrink-0 transition-all duration-300 ${
                  isDonePhase ? 'bg-emerald-500' :
                  isActive    ? 'bg-emerald-400 animate-pulse' :
                                'bg-zinc-700'
                }`} />
              )}
            </div>
          );
        })}
      </div>

      {/* Current phase + spinner */}
      <div className="glass-panel rounded-xl p-3 flex items-center gap-3">
        <div className={`shrink-0 ${isDone ? 'text-emerald-400' : isError ? 'text-red-400' : 'text-emerald-400'}`}>
          {isDone || isError ? (
            <Icon size={18} />
          ) : (
            <motion.div animate={{ rotate: 360 }} transition={{ duration: 1.2, repeat: Infinity, ease: 'linear' }}>
              <CircleNotch size={18} />
            </motion.div>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-xs font-medium text-zinc-200 truncate">{label}</div>
          <div className="text-[10px] text-zinc-500 truncate font-stat mt-0.5">
            {message}
          </div>
        </div>
      </div>

      {/* Overall progress bar */}
      <div className="space-y-1">
        <div className="flex justify-between items-center">
          <span className="text-[10px] text-zinc-600 font-stat uppercase tracking-wider">Progress</span>
          <span className="text-[10px] font-stat text-zinc-400">
            {Math.round(overallPct * 100)}%
          </span>
        </div>
        <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-gradient-to-r from-emerald-600 to-emerald-400 rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${overallPct * 100}%` }}
            transition={{ ease: 'easeOut', duration: 0.3 }}
          />
        </div>
        {docName && (
          <div className="text-[10px] text-zinc-600 font-stat truncate">
            {docIndex + 1}/{docTotal} — {docName}
          </div>
        )}
      </div>

      {/* Live stats */}
      <div className="grid grid-cols-2 gap-2">
        {[
          { label: 'Entities', val: entityCount, color: 'text-emerald-400' },
          { label: 'Relations', val: linkCount,  color: 'text-blue-400' },
        ].map(({ label: l, val, color }) => (
          <div key={l} className="glass-panel rounded-xl p-3 text-center">
            <AnimatePresence mode="popLayout">
              <motion.div
                key={val}
                initial={{ y: -8, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 8, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className={`text-2xl font-bold font-stat ${color}`}
              >
                {val}
              </motion.div>
            </AnimatePresence>
            <div className="text-[10px] text-zinc-600 mt-0.5 uppercase tracking-wide">{l}</div>
          </div>
        ))}
      </div>

      {/* Discovery log — entities */}
      <div className="flex-1 flex flex-col gap-2 min-h-0 overflow-hidden">
        <p className="text-[10px] text-zinc-600 font-stat uppercase tracking-wider shrink-0">
          Entity discovery log
        </p>
        <div
          ref={logRef}
          className="flex-1 bg-[#0a0a0c] border border-zinc-800/50 rounded-lg p-2 overflow-y-auto space-y-0.5"
          style={{ minHeight: 80, maxHeight: 120 }}
        >
          <AnimatePresence initial={false}>
            {recentEntities.map((e, i) => (
              <LogLine key={`${e}-${i}`} text={`+ ${e}`} accent="entity" />
            ))}
          </AnimatePresence>
        </div>

        {/* Relations log */}
        {recentRelations.length > 0 && (
          <>
            <p className="text-[10px] text-zinc-600 font-stat uppercase tracking-wider shrink-0">
              Relation log
            </p>
            <div
              className="bg-[#0a0a0c] border border-zinc-800/50 rounded-lg p-2 overflow-y-auto space-y-0.5"
              style={{ maxHeight: 80 }}
            >
              <AnimatePresence initial={false}>
                {recentRelations.map((r, i) => (
                  <LogLine key={`${r}-${i}`} text={r} accent="relation" />
                ))}
              </AnimatePresence>
            </div>
          </>
        )}
      </div>

      {/* Cancel button */}
      {!isDone && !isError && onCancel && (
        <button
          onClick={onCancel}
          className="w-full py-2 rounded-lg text-xs text-zinc-500 border border-zinc-800 hover:border-red-500/40 hover:text-red-400 transition-colors"
        >
          Cancel build
        </button>
      )}

      {/* Done message */}
      {isDone && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="py-2.5 px-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-xs text-emerald-400 text-center"
        >
          ✓ Knowledge graph built successfully
        </motion.div>
      )}
    </div>
  );
});

export default BuildProgressPanel;

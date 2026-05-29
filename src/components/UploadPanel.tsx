'use client';

import { useRef, useCallback, useState, memo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { UploadSimple, FileCsv, FileCode, FileText, CheckCircle, XCircle, CircleNotch } from '@phosphor-icons/react';
import { UploadStatus } from '@/lib/types';

interface UploadPanelProps {
  status: UploadStatus;
  onFileSelect: (file: File) => void;
  fileCount?: number;
  nodeCount?: number;
  edgeCount?: number;
  duration?: number;
  errorMsg?: string;
}

const UploadPanel = memo(function UploadPanel({
  status,
  onFileSelect,
  fileCount,
  nodeCount,
  edgeCount,
  duration,
  errorMsg,
}: UploadPanelProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      if (file && file.name.endsWith('.zip')) {
        onFileSelect(file);
      }
    },
    [onFileSelect]
  );

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) onFileSelect(file);
    },
    [onFileSelect]
  );

  return (
    <div className="flex flex-col gap-5">
      {/* Title */}
      <div>
        <h2 className="text-sm font-semibold text-zinc-100 tracking-tight">
          Upload Dataset
        </h2>
        <p className="text-xs text-zinc-500 mt-0.5">
          ZIP containing CSV, JSON, or triplet TXT
        </p>
      </div>

      {/* Drop zone */}
      <motion.div
        className={`upload-zone rounded-xl p-6 flex flex-col items-center gap-3 cursor-pointer select-none ${
          isDragging ? 'drag-over' : ''
        }`}
        whileHover={{ scale: 1.01 }}
        whileTap={{ scale: 0.99 }}
        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        id="upload-dropzone"
        role="button"
        aria-label="Upload ZIP file"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".zip"
          className="hidden"
          onChange={handleFileChange}
          id="file-input"
          aria-label="Choose ZIP file"
        />

        <AnimatePresence mode="wait">
          {status === 'idle' || status === 'dragging' ? (
            <motion.div
              key="idle"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              className="flex flex-col items-center gap-2"
            >
              <div className="w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center">
                <UploadSimple size={18} weight="regular" className="text-zinc-400" />
              </div>
              <p className="text-xs text-zinc-400 text-center">
                Drop your <span className="text-zinc-200">.zip</span> file here
                <br />
                <span className="text-zinc-600">or click to browse</span>
              </p>
            </motion.div>
          ) : status === 'parsing' ? (
            <motion.div
              key="parsing"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              className="flex flex-col items-center gap-2"
            >
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
              >
                <CircleNotch size={20} className="text-emerald-400" />
              </motion.div>
              <p className="text-xs text-zinc-400">Parsing dataset&hellip;</p>
            </motion.div>
          ) : status === 'success' ? (
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="flex flex-col items-center gap-2"
            >
              <CheckCircle size={20} weight="fill" className="text-emerald-400" />
              <p className="text-xs text-emerald-400 font-medium">Loaded successfully</p>
            </motion.div>
          ) : (
            <motion.div
              key="error"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="flex flex-col items-center gap-2"
            >
              <XCircle size={20} weight="fill" className="text-red-400" />
              <p className="text-xs text-red-400 text-center">{errorMsg ?? 'Parse error. Try another file.'}</p>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Parse result stats */}
      <AnimatePresence>
        {status === 'success' && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: 'Nodes', value: nodeCount?.toLocaleString() ?? '—' },
                { label: 'Edges', value: edgeCount?.toLocaleString() ?? '—' },
                { label: 'Files', value: fileCount?.toString() ?? '—' },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="bg-zinc-900 rounded-lg p-2.5 text-center border border-zinc-800"
                >
                  <p className="font-stat text-sm font-medium text-emerald-400">
                    {stat.value}
                  </p>
                  <p className="text-xs text-zinc-600 mt-0.5">{stat.label}</p>
                </div>
              ))}
            </div>
            {duration && (
              <p className="text-xs text-zinc-600 text-center mt-2">
                Parsed in <span className="font-stat">{duration}ms</span>
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Supported formats */}
      <div className="border-t border-zinc-800 pt-4">
        <p className="text-xs text-zinc-600 mb-2 font-medium uppercase tracking-wider">
          Supported Formats
        </p>
        <div className="flex flex-col gap-1.5">
          {[
            { Icon: FileCsv, label: 'CSV', desc: 'source, target, relation cols' },
            { Icon: FileCode, label: 'JSON', desc: 'nodes + links / triplets' },
            { Icon: FileText, label: 'TXT / TSV', desc: 'head relation tail lines' },
          ].map(({ Icon, label, desc }) => (
            <div key={label} className="flex items-center gap-2 btn-hover-fill rounded-md px-2 py-1.5">
              <Icon size={14} className="text-zinc-500 shrink-0" />
              <span className="text-xs text-zinc-400">
                <span className="text-zinc-200 font-medium">{label}</span>
                {' — '}
                <span className="text-zinc-600">{desc}</span>
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
});

export default UploadPanel;

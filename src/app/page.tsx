"use client";

import React, { useState, Suspense } from 'react';
import dynamic from 'next/dynamic';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Play, Trash2, Leaf, ArrowRight, Loader2, Sparkles, Link as LinkIcon, FileText, Moon, Sun } from 'lucide-react';
import { RichInput } from '@/components/RichInput';
import { ResultViewer } from '@/components/ResultViewer';

// Dynamic import for WebGL background (no SSR)
const ZenBackground = dynamic(() => import('@/components/ZenBackground'), {
  ssr: false,
  loading: () => <div className="fixed inset-0 -z-10 bg-gradient-to-br from-[#faf8f5] to-[#e8e0d5]" />
});

interface BlogSlot {
  id: string;
  title: string;
  content: string;
  link?: string;
  status: "idle" | "processing" | "success" | "error";
  result?: { final: string; changes: any[] };
  error?: string;
}

export default function Home() {
  const [context, setContext] = useState({ brandName: "", clientWebsite: "" });
  const [staging, setStaging] = useState({ title: "", link: "", content: "" });
  const [queue, setQueue] = useState<BlogSlot[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);

  const addToQueue = () => {
    if (!staging.content.trim()) return;

    setQueue([...queue, {
      id: Date.now().toString(),
      title: staging.title || `Untitled #${queue.length + 1}`,
      content: staging.content,
      link: staging.link,
      status: 'idle'
    }]);

    setStaging({ title: "", link: "", content: "" });
  };

  const removeFromQueue = (id: string) => {
    setQueue(queue.filter(b => b.id !== id));
  };

  const handleProcess = async () => {
    if (!context.brandName || !context.clientWebsite) {
      alert("Please enter Brand Name & Website first.");
      return;
    }
    if (queue.length === 0) return;

    setIsProcessing(true);
    setQueue(prev => prev.map(b => b.status === 'idle' ? { ...b, status: 'processing' } : b));

    try {
      const pending = queue.filter(b => b.status === 'idle' || b.status === 'error');
      const res = await fetch('/api/batch-process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          brandName: context.brandName,
          clientWebsite: context.clientWebsite,
          blogs: pending.map(b => ({ id: b.id, content: b.content }))
        })
      });
      const data = await res.json();
      if (data.results) {
        setQueue(prev => prev.map(b => {
          const r = data.results.find((res: any) => res.id === b.id);
          return r ? { ...b, status: r.status, result: r.status === 'success' ? { final: r.final, changes: r.changes } : undefined, error: r.error } : b;
        }));
      }
    } catch (e) { console.error(e); }
    finally { setIsProcessing(false); }
  };

  return (
    <>
      {/* Animated WebGL Background */}
      <Suspense fallback={null}>
        <ZenBackground />
      </Suspense>

      <main className="min-h-screen flex flex-col font-sans text-[#3d3d3d] selection:bg-[#4a7c59]/20 selection:text-[#4a7c59]">

        {/* Header */}
        <header className="glass sticky top-0 z-50 border-b border-white/20">
          <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 bg-gradient-to-br from-[#4a7c59] to-[#3d6b4a] rounded-2xl flex items-center justify-center text-white shadow-lg shadow-[#4a7c59]/20 animate-pulse-glow">
                <Leaf className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-lg font-bold tracking-tight gradient-text">Senior Editor</h1>
                <p className="text-[10px] text-[#6b8f71] font-medium uppercase tracking-wider">AI Content Suite</p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <span className="hidden md:flex items-center gap-2 text-xs font-medium text-[#8b5a2b]/60 bg-[#8b5a2b]/5 px-3 py-1.5 rounded-full">
                <FileText className="w-3 h-3" />
                {queue.length} in queue
              </span>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <div className="flex-1 max-w-7xl mx-auto w-full p-6 md:p-10 pb-32">

          {/* Hero Section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="text-center mb-12"
          >
            <h2 className="text-4xl md:text-5xl font-bold tracking-tight text-[#3d3d3d] mb-3 text-balance">
              Polish your content with <span className="gradient-text">AI precision</span>
            </h2>
            <p className="text-lg text-[#6b8f71] max-w-xl mx-auto font-serif italic">
              Upload up to 15 blog posts. We'll refine, fact-check, and align them with your brand.
            </p>
          </motion.div>

          {/* Context Bar */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="card-zen p-6 mb-10"
          >
            <div className="flex flex-col md:flex-row gap-6">
              <div className="flex-1">
                <label className="label-zen">Brand Name</label>
                <input
                  className="input-zen"
                  placeholder="e.g. Acme Corp"
                  value={context.brandName}
                  onChange={e => setContext({ ...context, brandName: e.target.value })}
                />
              </div>
              <div className="flex-1">
                <label className="label-zen">Client Website</label>
                <input
                  className="input-zen"
                  placeholder="https://client.com"
                  value={context.clientWebsite}
                  onChange={e => setContext({ ...context, clientWebsite: e.target.value })}
                />
              </div>
            </div>
          </motion.div>

          {/* 2-Column Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

            {/* Left: Input Form */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
              className="lg:col-span-5 lg:sticky lg:top-28"
            >
              <div className="card-zen overflow-hidden">
                <div className="px-6 py-4 border-b border-[#4a7c59]/5 bg-gradient-to-r from-[#4a7c59]/5 to-transparent flex justify-between items-center">
                  <h3 className="font-bold text-[#4a7c59]">Add Content</h3>
                  <span className="tag-zen tag-success">Step 1</span>
                </div>

                <div className="p-6 flex flex-col gap-5">
                  <div>
                    <label className="label-zen">Title (Optional)</label>
                    <input
                      className="input-zen"
                      placeholder="My Awesome Blog Post"
                      value={staging.title}
                      onChange={e => setStaging({ ...staging, title: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="label-zen">Google Doc Link (Reference)</label>
                    <div className="relative">
                      <LinkIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6b8f71]/50" />
                      <input
                        className="input-zen pl-11"
                        placeholder="https://docs.google.com/..."
                        value={staging.link}
                        onChange={e => setStaging({ ...staging, link: e.target.value })}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="label-zen">Content (Required)</label>
                    <div className="input-zen !p-0 overflow-hidden min-h-[220px] focus-within:border-[#4a7c59] focus-within:shadow-[0_0_0_3px_rgba(74,124,89,0.12)]">
                      <RichInput
                        value={staging.content}
                        onChange={v => setStaging({ ...staging, content: v })}
                        placeholder="Paste your content here. Links & formatting preserved..."
                        className="p-4 min-h-[220px] text-base leading-relaxed"
                      />
                    </div>
                    <p className="flex items-center gap-1 mt-2 text-xs text-[#6b8f71]/70">
                      <LinkIcon className="w-3 h-3" /> Hyperlinks are preserved when you paste here
                    </p>
                  </div>

                  <button
                    onClick={addToQueue}
                    disabled={!staging.content.trim()}
                    className="btn-zen btn-primary w-full mt-2 disabled:opacity-40 disabled:cursor-not-allowed disabled:transform-none"
                  >
                    <Plus className="w-5 h-5" /> Add to Queue
                  </button>
                </div>
              </div>
            </motion.div>

            {/* Right: Review Queue */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 }}
              className="lg:col-span-7 flex flex-col gap-6"
            >
              <div className="flex justify-between items-center">
                <h3 className="font-bold text-xl text-[#3d3d3d] flex items-center gap-3">
                  Review Queue
                  <span className="bg-[#4a7c59]/10 text-[#4a7c59] px-3 py-1 rounded-full text-sm font-bold">{queue.length}/15</span>
                </h3>
                {queue.length > 0 && (
                  <button onClick={() => setQueue([])} className="btn-zen btn-ghost text-red-400 hover:text-red-500 text-sm py-2">
                    Clear All
                  </button>
                )}
              </div>

              {queue.length === 0 ? (
                <div className="card-zen h-[350px] flex flex-col items-center justify-center text-[#6b8f71]/50">
                  <div className="w-16 h-16 rounded-full bg-[#4a7c59]/5 flex items-center justify-center mb-4">
                    <Sparkles className="w-8 h-8 opacity-30" />
                  </div>
                  <p className="font-medium text-lg">Your queue is empty</p>
                  <p className="text-sm mt-1 opacity-60">Added content will appear here</p>
                </div>
              ) : (
                <div className="space-y-4">
                  <AnimatePresence>
                    {queue.map((item, idx) => (
                      <motion.div
                        key={item.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: -20, height: 0 }}
                        className="card-zen p-5"
                      >
                        <div className="flex justify-between items-start mb-3">
                          <div className="flex items-center gap-3">
                            <span className="w-7 h-7 rounded-full bg-[#4a7c59]/10 text-[#4a7c59] flex items-center justify-center text-xs font-bold">
                              {idx + 1}
                            </span>
                            <div>
                              <h4 className="font-bold text-[#3d3d3d]">{item.title}</h4>
                              <p className="text-xs text-[#8b5a2b]/50 truncate max-w-[200px]">{item.link || "No link"}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {item.status === 'processing' && <span className="tag-zen tag-processing animate-pulse">Processing...</span>}
                            {item.status === 'success' && <span className="tag-zen tag-success">✓ Ready</span>}
                            {item.status === 'error' && <span className="tag-zen tag-error">Error</span>}
                            {item.status === 'idle' && <span className="tag-zen tag-warning">Pending</span>}

                            <button onClick={() => removeFromQueue(item.id)} className="ml-2 text-[#3d3d3d]/20 hover:text-red-400 transition-colors p-1">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        <p className="text-sm text-[#3d3d3d]/50 line-clamp-2 mb-3 pl-10 border-l-2 border-[#4a7c59]/10">
                          {item.content.replace(/<[^>]*>?/gm, "").substring(0, 150)}...
                        </p>

                        {item.status === 'success' && (
                          <div className="mt-4 pt-4 border-t border-[#4a7c59]/5">
                            <ResultViewer id={item.id} status={item.status} final={item.result?.final} changes={item.result?.changes} error={item.error} />
                          </div>
                        )}
                      </motion.div>
                    ))}
                  </AnimatePresence>

                  {/* Process Button */}
                  <div className="pt-4">
                    <button
                      onClick={handleProcess}
                      disabled={isProcessing || queue.length === 0}
                      className="btn-zen btn-accent w-full text-lg py-4 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {isProcessing ? (
                        <>
                          <Loader2 className="w-5 h-5 animate-spin" />
                          Processing Queue...
                        </>
                      ) : (
                        <>
                          <Play className="w-5 h-5 fill-current" />
                          Start Batch Review
                          <ArrowRight className="w-5 h-5" />
                        </>
                      )}
                    </button>
                    <p className="text-center text-xs text-[#6b8f71]/50 mt-3">
                      Each article takes ~2-3 minutes • Results appear above
                    </p>
                  </div>
                </div>
              )}
            </motion.div>

          </div>
        </div>

        {/* Footer */}
        <footer className="border-t border-[#4a7c59]/5 py-6 mt-auto">
          <div className="max-w-7xl mx-auto px-6 flex justify-between items-center text-xs text-[#6b8f71]/50">
            <span>© 2026 Senior Editor AI</span>
            <span className="flex items-center gap-1">
              <Leaf className="w-3 h-3" /> Built with care
            </span>
          </div>
        </footer>

      </main>
    </>
  );
}

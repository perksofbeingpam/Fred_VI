"use client";

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Play, Trash2, Leaf, ArrowRight, Loader2, Sparkles, Link as LinkIcon, FileText, Menu, X } from 'lucide-react';
import { RichInput } from '@/components/RichInput';
import { ResultViewer } from '@/components/ResultViewer';
import ZenBackground from '@/components/ZenBackground';
import ErrorLogViewer from '@/components/ErrorLogViewer';

interface BlogSlot {
  id: string;
  title: string;
  content: string;
  brandName: string;
  clientWebsite: string;
  link?: string;
  status: "idle" | "processing" | "success" | "error";
  result?: { final: string; changes: any[] };
  error?: string;
}

const QUEUE_STORAGE_KEY = "senior-editor-ai-queue-v1";

export default function Home() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authData, setAuthData] = useState({ username: "", password: "" });
  const [authError, setAuthError] = useState("");

  const [staging, setStaging] = useState({
    title: "",
    link: "",
    content: "",
    brandName: "",
    clientWebsite: "",
  });
  const [queue, setQueue] = useState<BlogSlot[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [mobileTab, setMobileTab] = useState<"add" | "queue">("add");

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (authData.username === "pacosta" && authData.password === "nikathesungod001") {
      setIsAuthenticated(true);
      setAuthError("");
    } else {
      setAuthError("Invalid credentials. Please try again.");
    }
  };

  useEffect(() => {
    // Only restore queue if authenticated (optional, but good for cleanliness)
    if (!isAuthenticated) return;
    try {
      const raw = localStorage.getItem(QUEUE_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return;

      const restored: BlogSlot[] = parsed.map((item: any) => ({
        id: String(item.id ?? Date.now()),
        title: String(item.title ?? "Untitled"),
        content: String(item.content ?? ""),
        brandName: String(item.brandName ?? ""),
        clientWebsite: String(item.clientWebsite ?? ""),
        link: item.link ? String(item.link) : "",
        // If user refreshed mid-run, never restore as "processing"
        status: item.status === "success" || item.status === "error" ? item.status : "idle",
        result: item.result,
        error: item.error ? String(item.error) : undefined,
      }));

      setQueue(restored);
    } catch (error) {
      console.warn("Failed to restore queue from localStorage:", error);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) return;
    try {
      localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(queue));
    } catch (error) {
      console.warn("Failed to save queue to localStorage:", error);
    }
  }, [queue, isAuthenticated]);

  const addToQueue = () => {
    if (!staging.content.trim() || !staging.brandName.trim() || !staging.clientWebsite.trim()) return;

    setQueue([...queue, {
      id: Date.now().toString(),
      title: staging.title || `Untitled #${queue.length + 1}`,
      content: staging.content,
      brandName: staging.brandName.trim(),
      clientWebsite: staging.clientWebsite.trim(),
      link: staging.link,
      status: 'idle'
    }]);

    setStaging(prev => ({ ...prev, title: "", link: "", content: "" }));
    // Switch to queue on mobile after adding
    setMobileTab("queue");
  };

  const removeFromQueue = (id: string) => {
    setQueue(queue.filter(b => b.id !== id));
  };

  const handleProcess = async () => {
    if (queue.length === 0) return;

    setIsProcessing(true);
    setQueue(prev => prev.map(b => b.status === 'idle' ? { ...b, status: 'processing' } : b));

    try {
      const pending = queue.filter(b => b.status === 'idle' || b.status === 'error');
      const res = await fetch('/api/batch-process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          blogs: pending.map(b => ({
            id: b.id,
            content: b.content,
            brandName: b.brandName,
            clientWebsite: b.clientWebsite,
          }))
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

  if (!isAuthenticated) {
    return (
      <>
        <ZenBackground />
        <div className="min-h-screen flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="card-zen p-8 w-full max-w-md"
          >
            <div className="flex flex-col items-center mb-8">
              <div className="w-14 h-14 bg-gradient-to-br from-[#4a7c59] to-[#3d6b4a] rounded-2xl flex items-center justify-center text-white shadow-xl mb-4">
                <Leaf className="w-8 h-8" />
              </div>
              <h1 className="text-2xl font-bold gradient-text">Senior Editor AI</h1>
              <p className="text-xs text-[#6b8f71] font-medium uppercase tracking-widest mt-1">Private Access</p>
            </div>

            <form onSubmit={handleLogin} className="space-y-6">
              <div>
                <label className="label-zen">Username</label>
                <input
                  type="text"
                  className="input-zen"
                  placeholder="pacosta"
                  value={authData.username}
                  onChange={e => setAuthData({ ...authData, username: e.target.value })}
                  required
                />
              </div>

              <div>
                <label className="label-zen">Password</label>
                <input
                  type="password"
                  className="input-zen"
                  placeholder="••••••••"
                  value={authData.password}
                  onChange={e => setAuthData({ ...authData, password: e.target.value })}
                  required
                />
              </div>

              {authError && (
                <p className="text-xs text-red-500 font-medium bg-red-50 p-2 rounded-lg border border-red-100 italic">
                  {authError}
                </p>
              )}

              <button type="submit" className="btn-zen btn-primary w-full text-base py-4">
                Login <ArrowRight className="w-4 h-4 ml-1" />
              </button>
            </form>

            <p className="text-center text-[10px] text-[#6b8f71]/50 mt-8">
              Authorized Personnel Only • IP Logged
            </p>
          </motion.div>
        </div>
      </>
    );
  }

  return (
    <>
      {/* Animated Canvas Background */}
      <ZenBackground />

      {/* Debug Console */}
      <ErrorLogViewer />

      <main className="min-h-screen flex flex-col font-sans text-[#3d3d3d] selection:bg-[#4a7c59]/20 selection:text-[#4a7c59]">

        {/* Header - Mobile Optimized */}
        <header className="glass sticky top-0 z-50 border-b border-white/20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="w-9 h-9 sm:w-11 sm:h-11 bg-gradient-to-br from-[#4a7c59] to-[#3d6b4a] rounded-xl sm:rounded-2xl flex items-center justify-center text-white shadow-lg shadow-[#4a7c59]/20">
                <Leaf className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <div>
                <h1 className="text-base sm:text-lg font-bold tracking-tight gradient-text">Senior Editor</h1>
                <p className="text-[9px] sm:text-[10px] text-[#6b8f71] font-medium uppercase tracking-wider hidden sm:block">AI Content Suite</p>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-4">
              <span className="flex items-center gap-1.5 text-[10px] sm:text-xs font-medium text-[#8b5a2b]/60 bg-[#8b5a2b]/5 px-2 sm:px-3 py-1 sm:py-1.5 rounded-full">
                <FileText className="w-3 h-3" />
                <span className="hidden xs:inline">{queue.length} in queue</span>
                <span className="xs:hidden">{queue.length}</span>
              </span>
              <button
                onClick={() => setIsAuthenticated(false)}
                className="text-[10px] sm:text-xs font-bold text-[#6b8f71] hover:text-[#4a7c59] transition-colors"
              >
                Logout
              </button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <div className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-10 py-6 sm:py-10 pb-24 sm:pb-32">

          {/* Hero Section - Responsive */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="text-center mb-8 sm:mb-12 bg-white/60 backdrop-blur-md rounded-3xl py-8 sm:py-10 px-4 border border-white/50 shadow-sm mx-auto max-w-4xl"
          >
            <h2 className="text-2xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#1a1a1a] mb-2 sm:mb-3 text-balance px-2">
              Polish content with <span className="gradient-text">AI precision</span>
            </h2>
            <p className="text-sm sm:text-lg text-[#2f4f35] max-w-xl mx-auto font-serif italic px-4 font-medium">
              Upload up to 15 posts. We'll refine and fact-check them.
            </p>
          </motion.div>

          {/* Mobile Tab Switcher */}
          <div className="lg:hidden flex mb-6 bg-white/50 backdrop-blur-sm rounded-2xl p-1 border border-[#4a7c59]/10">
            <button
              onClick={() => setMobileTab("add")}
              className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all ${mobileTab === 'add' ? 'bg-white text-[#4a7c59] shadow-sm' : 'text-[#6b8f71]'}`}
            >
              <Plus className="w-4 h-4 inline mr-1" /> Add Content
            </button>
            <button
              onClick={() => setMobileTab("queue")}
              className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all relative ${mobileTab === 'queue' ? 'bg-white text-[#4a7c59] shadow-sm' : 'text-[#6b8f71]'}`}
            >
              Queue
              {queue.length > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-[#7c6a9c] text-white text-[10px] rounded-full flex items-center justify-center font-bold">
                  {queue.length}
                </span>
              )}
            </button>
          </div>

          {/* 2-Column Layout - Desktop | Tab Layout - Mobile */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">

            {/* Left: Input Form */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
              className={`lg:col-span-5 lg:sticky lg:top-28 ${mobileTab !== 'add' ? 'hidden lg:block' : ''}`}
            >
              <div className="card-zen overflow-hidden">
                <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-[#4a7c59]/5 bg-gradient-to-r from-[#4a7c59]/5 to-transparent flex justify-between items-center">
                  <h3 className="font-bold text-[#4a7c59] text-sm sm:text-base">Add Content</h3>
                  <span className="tag-zen tag-success text-[10px]">Step 1</span>
                </div>

                <div className="p-4 sm:p-6 flex flex-col gap-4 sm:gap-5">
                  <div>
                    <label className="label-zen">Title (Optional)</label>
                    <input
                      className="input-zen text-sm"
                      placeholder="My Awesome Blog Post"
                      value={staging.title}
                      onChange={e => setStaging({ ...staging, title: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="label-zen">Google Doc Link</label>
                    <div className="relative">
                      <LinkIcon className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6b8f71]/50" />
                      <input
                        className="input-zen pl-10 sm:pl-11 text-sm"
                        placeholder="https://docs.google.com/..."
                        value={staging.link}
                        onChange={e => setStaging({ ...staging, link: e.target.value })}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="label-zen">Brand Name</label>
                    <input
                      className="input-zen text-sm"
                      placeholder="e.g. Acme Corp"
                      value={staging.brandName}
                      onChange={e => setStaging({ ...staging, brandName: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="label-zen">Client Website</label>
                    <input
                      className="input-zen text-sm"
                      placeholder="https://client.com"
                      value={staging.clientWebsite}
                      onChange={e => setStaging({ ...staging, clientWebsite: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="label-zen">Content (Required)</label>
                    <div className="input-zen !p-0 overflow-hidden min-h-[180px] sm:min-h-[220px] focus-within:border-[#4a7c59] focus-within:shadow-[0_0_0_3px_rgba(74,124,89,0.12)]">
                      <RichInput
                        value={staging.content}
                        onChange={v => setStaging({ ...staging, content: v })}
                        placeholder="Paste your content here..."
                        className="p-3 sm:p-4 min-h-[180px] sm:min-h-[220px] text-sm sm:text-base leading-relaxed"
                      />
                    </div>
                    <p className="flex items-center gap-1 mt-2 text-[10px] sm:text-xs text-[#6b8f71]/70">
                      <LinkIcon className="w-3 h-3" /> Links preserved when you paste
                    </p>
                  </div>

                  <button
                    onClick={addToQueue}
                    disabled={!staging.content.trim() || !staging.brandName.trim() || !staging.clientWebsite.trim()}
                    className="btn-zen btn-primary w-full mt-2 disabled:opacity-40 disabled:cursor-not-allowed disabled:transform-none text-sm sm:text-base py-3 sm:py-4"
                  >
                    <Plus className="w-4 h-4 sm:w-5 sm:h-5" /> Add to Queue
                  </button>
                </div>
              </div>
            </motion.div>

            {/* Right: Review Queue */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 }}
              className={`lg:col-span-7 flex flex-col gap-4 sm:gap-6 ${mobileTab !== 'queue' ? 'hidden lg:flex' : ''}`}
            >
              <div className="flex justify-between items-center">
                <h3 className="font-bold text-lg sm:text-xl text-[#3d3d3d] flex items-center gap-2 sm:gap-3">
                  Review Queue
                  <span className="bg-[#4a7c59]/10 text-[#4a7c59] px-2 sm:px-3 py-0.5 sm:py-1 rounded-full text-xs sm:text-sm font-bold">{queue.length}/15</span>
                </h3>
                {queue.length > 0 && (
                  <button onClick={() => setQueue([])} className="text-red-400 hover:text-red-500 text-xs sm:text-sm font-medium">
                    Clear
                  </button>
                )}
              </div>

              {queue.length === 0 ? (
                <div className="card-zen h-[250px] sm:h-[350px] flex flex-col items-center justify-center text-[#6b8f71]/50">
                  <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-[#4a7c59]/5 flex items-center justify-center mb-3 sm:mb-4">
                    <Sparkles className="w-6 h-6 sm:w-8 sm:h-8 opacity-30" />
                  </div>
                  <p className="font-medium text-base sm:text-lg">Queue is empty</p>
                  <p className="text-xs sm:text-sm mt-1 opacity-60">Add content to get started</p>
                  <button
                    onClick={() => setMobileTab("add")}
                    className="lg:hidden mt-4 btn-zen btn-secondary text-sm"
                  >
                    <Plus className="w-4 h-4" /> Add Content
                  </button>
                </div>
              ) : (
                <div className="space-y-3 sm:space-y-4">
                  <AnimatePresence>
                    {queue.map((item, idx) => (
                      <motion.div
                        key={item.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: -20, height: 0 }}
                        className="card-zen p-4 sm:p-5"
                      >
                        <div className="flex justify-between items-start mb-2 sm:mb-3">
                          <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
                            <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-[#4a7c59]/10 text-[#4a7c59] flex items-center justify-center text-[10px] sm:text-xs font-bold flex-shrink-0">
                              {idx + 1}
                            </span>
                            <div className="min-w-0 flex-1">
                              <h4 className="font-bold text-sm sm:text-base text-[#3d3d3d] truncate">{item.title}</h4>
                              <p className="text-[10px] sm:text-xs text-[#8b5a2b]/50 truncate">{item.link || "No link"}</p>
                              <p className="text-[10px] sm:text-xs text-[#4a7c59]/70 truncate">
                                {item.brandName} • {item.clientWebsite}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0 ml-2">
                            {item.status === 'processing' && <span className="tag-zen tag-processing animate-pulse text-[9px] sm:text-[10px]">Processing...</span>}
                            {item.status === 'success' && <span className="tag-zen tag-success text-[9px] sm:text-[10px]">✓ Ready</span>}
                            {item.status === 'error' && <span className="tag-zen tag-error text-[9px] sm:text-[10px]">Error</span>}
                            {item.status === 'idle' && <span className="tag-zen tag-warning text-[9px] sm:text-[10px]">Pending</span>}

                            <button onClick={() => removeFromQueue(item.id)} className="text-[#3d3d3d]/20 hover:text-red-400 transition-colors p-1">
                              <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                            </button>
                          </div>
                        </div>

                        <p className="text-xs sm:text-sm text-[#3d3d3d]/50 line-clamp-2 pl-8 sm:pl-10 border-l-2 border-[#4a7c59]/10">
                          {item.content.replace(/<[^>]*>?/gm, "").substring(0, 100)}...
                        </p>

                        {item.status === 'success' && (
                          <div className="mt-3 sm:mt-4 pt-3 sm:pt-4 border-t border-[#4a7c59]/5">
                            <ResultViewer id={item.id} status={item.status} final={item.result?.final} changes={item.result?.changes} error={item.error} />
                          </div>
                        )}
                      </motion.div>
                    ))}
                  </AnimatePresence>

                  {/* Process Button */}
                  <div className="pt-3 sm:pt-4">
                    <button
                      onClick={handleProcess}
                      disabled={isProcessing || queue.length === 0}
                      className="btn-zen btn-accent w-full text-sm sm:text-lg py-3 sm:py-4 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {isProcessing ? (
                        <>
                          <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin" />
                          Processing...
                        </>
                      ) : (
                        <>
                          <Play className="w-4 h-4 sm:w-5 sm:h-5 fill-current" />
                          Start Batch Review
                          <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5" />
                        </>
                      )}
                    </button>
                    <p className="text-center text-[10px] sm:text-xs text-[#6b8f71]/50 mt-2 sm:mt-3">
                      ~2-3 min per article
                    </p>
                  </div>
                </div>
              )}
            </motion.div>

          </div>
        </div>

        {/* Footer - Minimal on Mobile */}
        <footer className="border-t border-[#4a7c59]/5 py-4 sm:py-6 mt-auto">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 flex justify-between items-center text-[10px] sm:text-xs text-[#6b8f71]/50">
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


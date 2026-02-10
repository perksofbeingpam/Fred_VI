"use client";

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bug, X, ChevronDown, ChevronUp, AlertCircle, CheckCircle, Clock } from 'lucide-react';

interface LogEntry {
    id: string;
    timestamp: string;
    type: 'info' | 'success' | 'warning' | 'error';
    message: string;
    details?: string;
}

export default function ErrorLogViewer() {
    const [isOpen, setIsOpen] = useState(false);
    const [logs, setLogs] = useState<LogEntry[]>([]);

    // Capture console logs (monkey patch)
    useEffect(() => {
        const originalConsoleLog = console.log;
        const originalConsoleError = console.error;
        const originalConsoleWarn = console.warn;

        const addLog = (type: LogEntry['type'], message: string, ...args: any[]) => {
            const details = args.map((a: any) =>
                typeof a === 'object' ? JSON.stringify(a, null, 2) : String(a)
            ).join(' ');

            setLogs(prev => [{
                id: Math.random().toString(36).substring(7),
                timestamp: new Date().toLocaleTimeString(),
                type,
                message,
                details: details !== '{}' && details !== '' ? details : undefined
            }, ...prev].slice(0, 50)); // Keep last 50 logs
        };

        console.log = (...args) => {
            originalConsoleLog(...args);
            // Filter out boring logs
            const msg = args[0]?.toString() || "";
            if (msg.includes('Processing') || msg.includes('Agent') || msg.includes('Blog')) {
                addLog('info', msg, ...args.slice(1));
            }
        };

        console.error = (...args) => {
            originalConsoleError(...args);
            addLog('error', args[0]?.toString() || "Error", ...args.slice(1));
        };

        console.warn = (...args) => {
            originalConsoleWarn(...args);
            addLog('warning', args[0]?.toString() || "Warning", ...args.slice(1));
        }

        return () => {
            console.log = originalConsoleLog;
            console.error = originalConsoleError;
            console.warn = originalConsoleWarn;
        };
    }, []);

    return (
        <>
            {/* Floating Toggle Button */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="fixed bottom-4 right-4 z-50 bg-[#3d3d3d] text-white p-3 rounded-full shadow-lg hover:bg-black transition-colors flex items-center gap-2"
            >
                <Bug className="w-5 h-5" />
                {logs.filter(l => l.type === 'error').length > 0 && (
                    <span className="bg-red-500 text-white text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center absolute -top-1 -right-1">
                        {logs.filter(l => l.type === 'error').length}
                    </span>
                )}
            </button>

            {/* Log Panel */}
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 20, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 20, scale: 0.95 }}
                        className="fixed bottom-20 right-4 z-40 w-full max-w-lg bg-[#1a1a1a] border border-white/10 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[500px]"
                    >
                        <div className="p-4 border-b border-white/10 flex justify-between items-center bg-[#252525]">
                            <h3 className="text-white font-bold flex items-center gap-2">
                                <Bug className="w-4 h-4 text-green-400" />
                                Debug Console
                            </h3>
                            <div className="flex gap-2">
                                <button
                                    onClick={() => setLogs([])}
                                    className="text-white/50 hover:text-white text-xs px-2 py-1 rounded bg-white/5"
                                >
                                    Clear
                                </button>
                                <button onClick={() => setIsOpen(false)} className="text-white/50 hover:text-white">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                        </div>

                        <div className="flex-1 overflow-y-auto p-4 space-y-3 scrollbar-thin scrollbar-thumb-white/20">
                            {logs.length === 0 ? (
                                <p className="text-white/30 text-center py-10 text-sm">No logs yet...</p>
                            ) : (
                                logs.map(log => (
                                    <div key={log.id} className="text-xs font-mono bg-black/30 rounded p-2 border-l-2 border-transparent hover:bg-black/50 transition-colors" style={{
                                        borderLeftColor: log.type === 'error' ? '#ef4444' : log.type === 'warning' ? '#f59e0b' : log.type === 'success' ? '#10b981' : '#3b82f6'
                                    }}>
                                        <div className="flex justify-between text-white/40 mb-1">
                                            <span>{log.timestamp}</span>
                                            <span className="uppercase font-bold" style={{
                                                color: log.type === 'error' ? '#ef4444' : log.type === 'warning' ? '#f59e0b' : log.type === 'success' ? '#10b981' : '#3b82f6'
                                            }}>{log.type}</span>
                                        </div>
                                        <div className="text-white/90 break-words">{log.message}</div>
                                        {log.details && (
                                            <pre className="mt-2 p-2 bg-black/50 rounded overflow-x-auto text-white/60">
                                                {log.details}
                                            </pre>
                                        )}
                                    </div>
                                ))
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
}

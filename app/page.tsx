'use client';

import React, { useState, useEffect, useRef } from 'react';
import FileUpload from '@/components/FileUpload';
import TranscriptionCard from '@/components/TranscriptionResult';
import { ApiKeyModal } from '@/components/ApiKeyModal';
import { useApiKey } from '@/components/ApiKeyProvider';
import { FileData, TranscriptionItem, UploadStatus } from '@/types';
import { transcribeMedia } from '@/lib/geminiService';
import { TaskQueue } from '@/lib/taskQueue';
import { FileAudio as FileAudioIcon, Key as KeyIcon } from 'lucide-react';

const LARGE_FILE_THRESHOLD = 20 * 1024 * 1024; // 20MB

export default function Home() {
  const [items, setItems] = useState<TranscriptionItem[]>([]);
  const [showKeyModal, setShowKeyModal] = useState(false);
  const { apiKey, hasApiKey } = useApiKey();
  const queueRef = useRef(new TaskQueue(3));

  // Show key modal on first load if no key
  useEffect(() => {
    if (!hasApiKey) {
      setShowKeyModal(true);
    }
  }, [hasApiKey]);

  // Cleanup effect for object URLs
  useEffect(() => {
    return () => {
      items.forEach(item => {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
      });
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const processItem = async (item: TranscriptionItem) => {
    // Transition from QUEUED to PROCESSING (or UPLOADING for large)
    const isLargeFile = item.file.size > LARGE_FILE_THRESHOLD;

    setItems(prev =>
      prev.map(i => i.id === item.id
        ? { ...i, status: isLargeFile ? UploadStatus.UPLOADING : UploadStatus.PROCESSING }
        : i
      )
    );

    try {
      const text = await transcribeMedia({
        file: item.file,
        base64Data: item.base64,
        mimeType: item.mimeType,
        apiKey: apiKey!,
        isLargeFile,
        onChunk: (chunkText: string) => {
          setItems(prev =>
            prev.map(i => i.id === item.id
              ? { ...i, status: UploadStatus.PROCESSING, transcription: chunkText }
              : i
            )
          );
        },
        onUploadProgress: (progress: number) => {
          setItems(prev =>
            prev.map(i => i.id === item.id
              ? { ...i, status: UploadStatus.UPLOADING, uploadProgress: progress }
              : i
            )
          );
        },
      });

      setItems(prev =>
        prev.map(i => i.id === item.id
          ? { ...i, status: UploadStatus.COMPLETED, transcription: text }
          : i
        )
      );
    } catch (error: any) {
      console.error(`Error transcribing ${item.file.name}:`, error);
      setItems(prev =>
        prev.map(i => i.id === item.id
          ? { ...i, status: UploadStatus.ERROR, errorMessage: error.message || 'Failed to transcribe.' }
          : i
        )
      );
    }
  };

  const handleFilesSelected = (newFiles: FileData[]) => {
    if (!hasApiKey) {
      setShowKeyModal(true);
      return;
    }

    const newItems: TranscriptionItem[] = newFiles.map(f => ({
      ...f,
      status: UploadStatus.QUEUED,
      transcription: undefined,
      errorMessage: undefined,
    }));

    setItems(prev => [...newItems, ...prev]);

    // Enqueue each item into the concurrency-limited task queue
    newItems.forEach(item => {
      queueRef.current.enqueue(item.id, () => processItem(item));
    });
  };

  const handleRemove = (id: string) => {
    setItems(prev => {
      const itemToRemove = prev.find(i => i.id === id);
      if (itemToRemove?.previewUrl) {
        URL.revokeObjectURL(itemToRemove.previewUrl);
      }
      return prev.filter(i => i.id !== id);
    });
  };

  const handleRetry = (item: TranscriptionItem) => {
    setItems(prev =>
      prev.map(i => i.id === item.id
        ? { ...i, status: UploadStatus.QUEUED, errorMessage: undefined }
        : i
      )
    );
    queueRef.current.enqueue(item.id, () => processItem(item));
  };

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-200 selection:bg-indigo-500/30">

      {/* API Key Modal */}
      {showKeyModal && (
        <ApiKeyModal onClose={() => setShowKeyModal(false)} />
      )}

      {/* Navbar */}
      <nav className="border-b border-slate-800 bg-[#0f172a]/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="bg-indigo-500 p-2 rounded-lg">
                <FileAudioIcon className="w-6 h-6 text-white" />
              </div>
              <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-cyan-400">
                Vocal Scribe
              </span>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-xs font-medium px-3 py-1 rounded-full bg-slate-800 border border-slate-700 text-slate-400 hidden sm:block">
                Powered by Gemini
              </div>
              <button
                id="api-key-button"
                onClick={() => setShowKeyModal(true)}
                className={`p-2 rounded-lg transition-all duration-200 ${
                  hasApiKey
                    ? 'text-emerald-400 hover:bg-emerald-500/10'
                    : 'text-amber-400 hover:bg-amber-500/10 animate-pulse'
                }`}
                title={hasApiKey ? 'Manage API Key' : 'Set API Key'}
              >
                <KeyIcon className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col items-center">

        {/* Hero Header */}
        <div className="text-center mb-10 max-w-3xl">
          <h1 className="text-3xl md:text-5xl font-bold text-white mb-4 tracking-tight">
            Batch Audio Transcription
          </h1>
          <p className="text-lg text-slate-400 leading-relaxed">
            Upload multiple audio or video files at once. We&apos;ll transcribe them in parallel using Gemini AI.
          </p>
        </div>

        {/* Upload Area */}
        <FileUpload onFilesSelected={handleFilesSelected} disabled={!hasApiKey} />

        {/* Results List */}
        <div className="w-full max-w-4xl space-y-6">
          {items.length > 0 && (
            <div className="flex items-center justify-between mb-4 px-2">
              <h2 className="text-slate-400 text-sm font-medium uppercase tracking-wider">
                Results ({items.length})
              </h2>
              {items.some(i => i.status === UploadStatus.COMPLETED) && (
                <button
                  id="clear-all-button"
                  onClick={() => setItems([])}
                  className="text-xs text-slate-500 hover:text-slate-300 transition-colors"
                >
                  Clear All
                </button>
              )}
            </div>
          )}

          {items.map(item => (
            <TranscriptionCard
              key={item.id}
              item={item}
              onRemove={handleRemove}
              onRetry={handleRetry}
            />
          ))}
        </div>

      </main>

      {/* Footer */}
      <footer className="mt-auto py-8 text-center text-slate-600 text-sm border-t border-slate-800/50">
        <p>&copy; {new Date().getFullYear()} Vocal Scribe. Built with Next.js &amp; Gemini API.</p>
      </footer>
    </div>
  );
}

'use client';

import React, { useState, useEffect, useRef } from 'react';
import FileUpload from '@/components/FileUpload';
import TranscriptionCard from '@/components/TranscriptionResult';
import { ApiKeyModal } from '@/components/ApiKeyModal';
import { useApiKey } from '@/components/ApiKeyProvider';
import { FileData, TranscriptionItem, UploadStatus } from '@/types';
import { transcribeMedia } from '@/lib/geminiService';
import { TaskQueue } from '@/lib/taskQueue';
import Link from 'next/link';
import { Logo } from '@/components/Logo';
import { Key as KeyIcon } from 'lucide-react';

export default function Home() {
  const [items, setItems] = useState<TranscriptionItem[]>([]);
  const [showKeyModal, setShowKeyModal] = useState(false);
  const { apiKeys, hasApiKey, getNextApiKey } = useApiKey();
  const queueRef = useRef(new TaskQueue(3));

  // Show key modal on first load if no key
  useEffect(() => {
    if (!hasApiKey) {
      setShowKeyModal(true);
    }
  }, [hasApiKey]);

  // Scale queue concurrency with key count so round-robin can fan out
  useEffect(() => {
    const concurrency = Math.max(3, apiKeys.length);
    queueRef.current.setConcurrency(concurrency);
  }, [apiKeys.length]);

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
    const apiKey = getNextApiKey();
    if (!apiKey) {
      setItems(prev =>
        prev.map(i => i.id === item.id
          ? { ...i, status: UploadStatus.ERROR, errorMessage: 'No API key available.' }
          : i
        )
      );
      return;
    }

    // All files upload directly to Gemini first (avoids Vercel payload limits)
    setItems(prev =>
      prev.map(i => i.id === item.id
        ? { ...i, status: UploadStatus.UPLOADING, uploadProgress: 0 }
        : i
      )
    );

    try {
      const text = await transcribeMedia({
        file: item.file,
        mimeType: item.mimeType,
        apiKey,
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
              ? {
                  ...i,
                  status: progress >= 100 ? UploadStatus.PROCESSING : UploadStatus.UPLOADING,
                  uploadProgress: progress,
                }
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
    <div className="min-h-dvh flex flex-col bg-background text-foreground selection:bg-neutral-200">

      {showKeyModal && (
        <ApiKeyModal onClose={() => setShowKeyModal(false)} />
      )}

      <nav className="sticky top-0 z-40 h-14 border-b border-border bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-3xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <Logo />
            <span className="text-sm font-semibold tracking-tight text-foreground">
              Vocal Scribe
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/why"
              className="text-xs text-muted transition-colors hover:text-foreground"
            >
              Why Vocal Scribe
            </Link>
            <span className="hidden text-xs text-muted sm:inline">
              {apiKeys.length > 1 ? `${apiKeys.length} keys` : 'Gemini'}
            </span>
            <button
              id="api-key-button"
              onClick={() => setShowKeyModal(true)}
              className={`relative flex h-8 w-8 items-center justify-center rounded-md border border-border bg-surface transition-colors active:scale-[0.98] ${
                hasApiKey
                  ? 'text-foreground hover:bg-surface-hover'
                  : 'text-amber-700 hover:bg-amber-50'
              }`}
              title={hasApiKey ? `Manage API keys (${apiKeys.length})` : 'Set API Key'}
            >
              <KeyIcon className="h-3.5 w-3.5" strokeWidth={1.75} />
              {apiKeys.length > 1 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-sm bg-foreground px-1 text-[10px] font-medium leading-none text-accent-fg">
                  {apiKeys.length}
                </span>
              )}
            </button>
          </div>
        </div>
      </nav>

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-12 sm:px-6 sm:py-16">
        <header className="mb-10 max-w-xl">
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Batch audio transcription
          </h1>
          <p className="mt-3 max-w-[48ch] text-base leading-relaxed text-muted">
            Drop audio or video files. We transcribe them in parallel with Gemini.
            Free, with your own keys.{' '}
            <Link href="/why" className="text-foreground underline underline-offset-4 hover:opacity-70">
              See why
            </Link>
          </p>
        </header>

        <FileUpload onFilesSelected={handleFilesSelected} disabled={!hasApiKey} />

        <div className="w-full space-y-3">
          {items.length > 0 && (
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-sm font-medium text-foreground">
                Results
                <span className="ml-1.5 font-normal text-muted">{items.length}</span>
              </h2>
              {items.some(i => i.status === UploadStatus.COMPLETED) && (
                <button
                  id="clear-all-button"
                  onClick={() => setItems([])}
                  className="text-xs text-muted transition-colors hover:text-foreground"
                >
                  Clear all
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

      <footer className="border-t border-border py-6 text-center text-xs text-muted">
        <p>&copy; {new Date().getFullYear()} Vocal Scribe</p>
      </footer>
    </div>
  );
}

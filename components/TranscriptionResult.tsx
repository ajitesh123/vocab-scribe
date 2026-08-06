'use client';

import React, { useState } from 'react';
import { CopyIcon, CheckIcon, RefreshIcon, TrashIcon, LoadingSpinner, ClockIcon, UploadCloudIcon } from './Icons';
import { TranscriptionItem, UploadStatus } from '../types';

interface TranscriptionCardProps {
  item: TranscriptionItem;
  onRemove: (id: string) => void;
  onRetry: (item: TranscriptionItem) => void;
}

const statusLabel: Record<UploadStatus, string> = {
  [UploadStatus.IDLE]: 'Idle',
  [UploadStatus.QUEUED]: 'Queued',
  [UploadStatus.UPLOADING]: 'Uploading',
  [UploadStatus.PROCESSING]: 'Transcribing',
  [UploadStatus.COMPLETED]: 'Done',
  [UploadStatus.ERROR]: 'Error',
};

const TranscriptionCard: React.FC<TranscriptionCardProps> = ({ item, onRemove, onRetry }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!item.transcription) return;
    try {
      await navigator.clipboard.writeText(item.transcription);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  const statusTone = () => {
    switch (item.status) {
      case UploadStatus.COMPLETED:
        return 'bg-emerald-500';
      case UploadStatus.ERROR:
        return 'bg-red-500';
      case UploadStatus.PROCESSING:
        return 'bg-amber-500';
      case UploadStatus.UPLOADING:
        return 'bg-sky-500';
      case UploadStatus.QUEUED:
      default:
        return 'bg-neutral-400';
    }
  };

  const isBusy =
    item.status === UploadStatus.PROCESSING || item.status === UploadStatus.UPLOADING;

  return (
    <div className="animate-fade-in-up w-full">
      <div className="overflow-hidden rounded-lg border border-border bg-surface">
        <div className="flex items-center justify-between gap-4 border-b border-border px-4 py-3">
          <div className="flex min-w-0 items-center">
            <span
              className={`mr-2.5 h-1.5 w-1.5 flex-shrink-0 rounded-full ${statusTone()} ${
                isBusy ? 'animate-pulse' : ''
              }`}
              aria-hidden
            />
            <div className="min-w-0">
              <h3
                className="truncate text-sm font-medium text-foreground"
                title={item.file.name}
              >
                {item.file.name}
              </h3>
              <p className="mt-0.5 text-xs text-muted">
                {statusLabel[item.status]}
                <span className="mx-1.5 text-border-strong">/</span>
                {(item.file.size / (1024 * 1024)).toFixed(1)} MB
              </p>
            </div>
          </div>

          <div className="flex flex-shrink-0 items-center gap-1">
            {item.status === UploadStatus.COMPLETED && (
              <button
                onClick={handleCopy}
                className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors active:scale-[0.98] ${
                  copied
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'text-muted hover:bg-surface-hover hover:text-foreground'
                }`}
                title="Copy text"
              >
                {copied ? <CheckIcon className="h-3.5 w-3.5" /> : <CopyIcon className="h-3.5 w-3.5" />}
              </button>
            )}

            <button
              onClick={() => onRemove(item.id)}
              className="flex h-8 w-8 items-center justify-center rounded-md text-muted transition-colors hover:bg-red-50 hover:text-red-600 active:scale-[0.98]"
              title="Remove"
            >
              <TrashIcon className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div>
          {item.status === UploadStatus.QUEUED && (
            <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
              <ClockIcon className="mb-2.5 h-5 w-5 text-muted" />
              <p className="text-sm font-medium text-foreground">Queued for transcription</p>
              <p className="mt-1 text-sm text-muted">Waiting for an available slot</p>
            </div>
          )}

          {item.status === UploadStatus.UPLOADING && (
            <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
              <UploadCloudIcon className="mb-2.5 h-5 w-5 text-muted" />
              <p className="text-sm font-medium text-foreground">Uploading to Gemini</p>
              <div className="mt-4 h-1 w-48 overflow-hidden rounded-full bg-neutral-100">
                <div
                  className="h-full bg-foreground transition-all duration-300"
                  style={{ width: `${item.uploadProgress || 10}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-muted">
                {item.uploadProgress ? `${item.uploadProgress}%` : 'Starting upload'}
              </p>
            </div>
          )}

          {item.status === UploadStatus.PROCESSING && !item.transcription && (
            <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
              <LoadingSpinner className="mb-2.5 h-5 w-5 animate-spin text-foreground" />
              <p className="text-sm font-medium text-foreground">Transcribing</p>
              <p className="mt-1 text-sm text-muted">Streaming response from Gemini</p>
            </div>
          )}

          {item.status === UploadStatus.PROCESSING && item.transcription && (
            <div className="scrollbar-thin relative max-h-[500px] overflow-y-auto px-4 py-4 font-mono text-sm leading-relaxed whitespace-pre-wrap text-neutral-700">
              {item.transcription}
              <span className="ml-1 inline-block h-3.5 w-1.5 animate-pulse bg-foreground align-middle" />
            </div>
          )}

          {item.status === UploadStatus.ERROR && (
            <div className="px-4 py-5">
              <p className="mb-3 text-sm text-red-700">
                {item.errorMessage || 'An unexpected error occurred.'}
              </p>
              <button
                onClick={() => onRetry(item)}
                className="inline-flex items-center rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-surface-hover active:scale-[0.98]"
              >
                <RefreshIcon className="mr-1.5 h-3 w-3" />
                Retry
              </button>
            </div>
          )}

          {item.status === UploadStatus.COMPLETED && (
            <div className="scrollbar-thin max-h-[500px] overflow-y-auto px-4 py-4 font-mono text-sm leading-relaxed whitespace-pre-wrap text-neutral-700">
              {item.transcription}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TranscriptionCard;

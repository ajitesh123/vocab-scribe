'use client';

import React, { useState } from 'react';
import { CopyIcon, CheckIcon, RefreshIcon, TrashIcon, LoadingSpinner, ClockIcon, UploadCloudIcon } from './Icons';
import { TranscriptionItem, UploadStatus } from '../types';

interface TranscriptionCardProps {
  item: TranscriptionItem;
  onRemove: (id: string) => void;
  onRetry: (item: TranscriptionItem) => void;
}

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

  const getStatusColor = () => {
    switch (item.status) {
      case UploadStatus.COMPLETED: return 'bg-indigo-500';
      case UploadStatus.ERROR: return 'bg-red-500';
      case UploadStatus.PROCESSING: return 'bg-amber-500';
      case UploadStatus.UPLOADING: return 'bg-blue-500';
      case UploadStatus.QUEUED: return 'bg-slate-500';
      default: return 'bg-slate-500';
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto mb-6 animate-fade-in-up">
      <div className="bg-slate-800 rounded-xl border border-slate-700 shadow-lg overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-700 bg-slate-900/30 flex justify-between items-center gap-4">
          <div className="flex items-center min-w-0">
            <span className={`w-2.5 h-2.5 rounded-full mr-3 ${getStatusColor()} ${item.status === UploadStatus.PROCESSING || item.status === UploadStatus.UPLOADING ? 'animate-pulse' : ''}`}></span>
            <h3 className="text-sm md:text-base font-medium text-slate-200 truncate max-w-[200px] md:max-w-md" title={item.file.name}>
              {item.file.name}
            </h3>
            <span className="ml-3 text-xs text-slate-500">
              ({(item.file.size / (1024 * 1024)).toFixed(1)} MB)
            </span>
          </div>
          
          <div className="flex items-center space-x-2 flex-shrink-0">
            {item.status === UploadStatus.COMPLETED && (
              <button
                onClick={handleCopy}
                className={`p-2 rounded-lg transition-all duration-200 flex items-center
                  ${copied 
                    ? 'text-green-400 bg-green-500/10' 
                    : 'text-slate-400 hover:text-white hover:bg-slate-700'
                  }`}
                title="Copy Text"
              >
                {copied ? <CheckIcon className="w-5 h-5" /> : <CopyIcon className="w-5 h-5" />}
              </button>
            )}
            
            <button
              onClick={() => onRemove(item.id)}
              className="p-2 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
              title="Remove"
            >
              <TrashIcon className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-0">
          {/* QUEUED STATE */}
          {item.status === UploadStatus.QUEUED && (
            <div className="p-8 flex flex-col items-center justify-center text-center">
              <ClockIcon className="w-8 h-8 text-slate-500 mb-3 animate-pulse" />
              <p className="text-slate-300 font-medium">Queued for transcription</p>
              <p className="text-slate-500 text-sm mt-1">Waiting for an available queue slot...</p>
            </div>
          )}

          {/* UPLOADING STATE (Large files) */}
          {item.status === UploadStatus.UPLOADING && (
            <div className="p-8 flex flex-col items-center justify-center text-center">
              <UploadCloudIcon className="w-8 h-8 text-blue-400 mb-3 animate-bounce" />
              <p className="text-slate-300 font-medium">Uploading large media to Gemini API...</p>
              <div className="w-64 bg-slate-700 h-2 rounded-full mt-4 overflow-hidden">
                <div 
                  className="bg-gradient-to-r from-blue-500 to-indigo-500 h-full transition-all duration-300"
                  style={{ width: `${item.uploadProgress || 10}%` }}
                />
              </div>
              <p className="text-slate-500 text-xs mt-2">{item.uploadProgress ? `${item.uploadProgress}% uploaded` : 'Processing upload...'}</p>
            </div>
          )}

          {/* PROCESSING (no text yet) */}
          {item.status === UploadStatus.PROCESSING && !item.transcription && (
            <div className="p-8 flex flex-col items-center justify-center text-center">
              <LoadingSpinner className="w-8 h-8 text-indigo-500 mb-3" />
              <p className="text-slate-300 font-medium">Transcribing...</p>
              <p className="text-slate-500 text-sm mt-1">Streaming live response from Gemini.</p>
            </div>
          )}

          {/* PROCESSING (with text streaming) */}
          {item.status === UploadStatus.PROCESSING && item.transcription && (
            <div className="p-6 max-h-[500px] overflow-y-auto scrollbar-thin text-slate-300 leading-relaxed whitespace-pre-wrap font-mono text-sm relative">
              {item.transcription}
              <span className="inline-block ml-2 w-2 h-4 bg-indigo-400 animate-pulse"></span>
            </div>
          )}

          {/* ERROR STATE */}
          {item.status === UploadStatus.ERROR && (
            <div className="p-6 bg-red-500/5">
              <p className="text-red-400 text-sm mb-3">{item.errorMessage || 'An unexpected error occurred.'}</p>
              <button 
                onClick={() => onRetry(item)}
                className="flex items-center text-xs font-semibold text-slate-300 hover:text-white bg-slate-700 hover:bg-slate-600 px-3 py-2 rounded-md transition-colors"
              >
                <RefreshIcon className="w-3 h-3 mr-2" />
                Retry
              </button>
            </div>
          )}

          {/* COMPLETED STATE */}
          {item.status === UploadStatus.COMPLETED && (
            <div className="p-6 max-h-[500px] overflow-y-auto scrollbar-thin text-slate-300 leading-relaxed whitespace-pre-wrap font-mono text-sm">
              {item.transcription}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TranscriptionCard;

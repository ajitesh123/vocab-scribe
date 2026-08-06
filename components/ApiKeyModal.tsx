'use client';

import React, { useState, useEffect } from 'react';
import { useApiKey } from './ApiKeyProvider';
import { Key, Eye, EyeOff, Check, X, ExternalLink, ShieldCheck, Plus, Trash2 } from 'lucide-react';

interface ApiKeyModalProps {
  onClose: () => void;
}

function maskKey(key: string): string {
  if (key.length <= 10) return '••••••••';
  return `${key.slice(0, 6)}••••${key.slice(-4)}`;
}

function parseKeysInput(raw: string): string[] {
  return raw
    .split(/[\n,]+/)
    .map((k) => k.trim())
    .filter(Boolean);
}

export const ApiKeyModal: React.FC<ApiKeyModalProps> = ({ onClose }) => {
  const { apiKeys, addApiKeys, removeApiKey, clearApiKeys, hasApiKey } = useApiKey();
  const [inputKey, setInputKey] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseKeysInput(inputKey);
    if (parsed.length === 0) {
      setError('Paste one or more Gemini API keys (one per line).');
      return;
    }
    addApiKeys(parsed);
    setInputKey('');
    setError(null);
  };

  const handleClear = () => {
    clearApiKeys();
    setInputKey('');
  };

  return (
    <div className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div
        className="fixed inset-0"
        onClick={onClose}
      />
      <div className="animate-slide-in relative z-10 w-full max-w-md rounded-lg border border-border bg-surface p-5 shadow-xl shadow-neutral-900/10">

        <div className="mb-4 flex items-center justify-between border-b border-border pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-md border border-border bg-background text-foreground">
              <Key className="h-4 w-4" strokeWidth={1.75} />
            </div>
            <div>
              <h3 className="text-sm font-semibold tracking-tight text-foreground">Gemini API keys</h3>
              <p className="text-xs text-muted">
                {apiKeys.length === 0
                  ? 'Required for transcription'
                  : `${apiKeys.length} key${apiKeys.length === 1 ? '' : 's'} · round-robin in parallel`}
              </p>
            </div>
          </div>
          <button
            id="close-api-key-modal"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-hover hover:text-foreground active:scale-[0.98]"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <div className="mb-4 flex items-start gap-2 rounded-md border border-border bg-background px-3 py-2.5 text-xs leading-relaxed text-muted">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-foreground" strokeWidth={1.75} />
          <span>
            Stored only in <strong className="font-medium text-foreground">sessionStorage</strong> and cleared when the tab closes. Multiple keys are rotated round-robin across parallel jobs.
          </span>
        </div>

        {apiKeys.length > 0 && (
          <ul className="mb-4 max-h-40 space-y-1.5 overflow-y-auto scrollbar-thin">
            {apiKeys.map((key) => (
              <li
                key={key}
                className="flex items-center justify-between gap-2 rounded-md border border-border bg-background px-3 py-2"
              >
                <code className="truncate font-mono text-xs text-foreground">
                  {showPassword ? key : maskKey(key)}
                </code>
                <button
                  type="button"
                  onClick={() => removeApiKey(key)}
                  className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:bg-red-50 hover:text-red-700"
                  title="Remove key"
                  aria-label="Remove key"
                >
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              </li>
            ))}
          </ul>
        )}

        <form onSubmit={handleAdd} className="space-y-4">
          <div className="flex flex-col gap-2">
            <label htmlFor="api-key-input" className="text-xs font-medium text-foreground">
              Add key{apiKeys.length > 0 ? 's' : ''}
            </label>
            <div className="relative">
              <textarea
                id="api-key-input"
                value={inputKey}
                onChange={(e) => {
                  setInputKey(e.target.value);
                  setError(null);
                }}
                placeholder={"AIzaSy...\nAIzaSy..."}
                rows={apiKeys.length === 0 ? 3 : 2}
                className="w-full resize-y rounded-md border border-border bg-background px-3 py-2 pr-10 font-mono text-sm text-foreground placeholder:text-neutral-400 outline-none transition-colors focus:border-foreground focus:ring-1 focus:ring-foreground"
                autoFocus
                spellCheck={false}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-2.5 top-2.5 text-muted transition-colors hover:text-foreground"
                title={showPassword ? 'Hide keys' : 'Show keys'}
              >
                {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
            </div>
            <p className="text-[11px] text-muted">One per line or comma-separated. Duplicates are ignored.</p>
            {error && <p className="text-xs text-red-600">{error}</p>}
          </div>

          <div className="flex items-center justify-between pt-1">
            <a
              href="https://aistudio.google.com/app/apikey"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs text-muted transition-colors hover:text-foreground"
            >
              Get a Gemini key
              <ExternalLink className="h-3 w-3" />
            </a>

            <div className="flex items-center gap-2">
              {hasApiKey && (
                <button
                  type="button"
                  onClick={handleClear}
                  className="rounded-md border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 transition-colors hover:bg-red-50 active:scale-[0.98]"
                >
                  Clear all
                </button>
              )}
              <button
                id="save-api-key-button"
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-md bg-foreground px-3.5 py-1.5 text-xs font-medium text-accent-fg transition-opacity hover:opacity-90 active:scale-[0.98]"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                Add
              </button>
              {hasApiKey && (
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-3.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-surface-hover active:scale-[0.98]"
                >
                  <Check className="h-3.5 w-3.5" strokeWidth={2} />
                  Done
                </button>
              )}
            </div>
          </div>
        </form>

      </div>
    </div>
  );
};

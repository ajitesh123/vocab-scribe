'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

interface ApiKeyContextType {
  apiKeys: string[];
  /** @deprecated Prefer apiKeys; kept for convenience as the first key */
  apiKey: string | null;
  hasApiKey: boolean;
  setApiKeys: (keys: string[]) => void;
  addApiKeys: (keys: string[]) => void;
  removeApiKey: (key: string) => void;
  clearApiKeys: () => void;
  /** Atomically returns the next key in round-robin order */
  getNextApiKey: () => string | null;
}

const ApiKeyContext = createContext<ApiKeyContextType>({
  apiKeys: [],
  apiKey: null,
  hasApiKey: false,
  setApiKeys: () => {},
  addApiKeys: () => {},
  removeApiKey: () => {},
  clearApiKeys: () => {},
  getNextApiKey: () => null,
});

const STORAGE_KEY = 'gemini_api_keys';
const LEGACY_STORAGE_KEY = 'gemini_api_key';

function normalizeKeys(keys: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of keys) {
    const key = raw.trim();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    result.push(key);
  }
  return result;
}

function loadStoredKeys(): string[] {
  try {
    const stored = sessionStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) {
        return normalizeKeys(parsed.filter((k): k is string => typeof k === 'string'));
      }
    }

    // Migrate single-key format from earlier versions
    const legacy = sessionStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacy?.trim()) {
      const keys = [legacy.trim()];
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(keys));
      sessionStorage.removeItem(LEGACY_STORAGE_KEY);
      return keys;
    }
  } catch (e) {
    console.error('Failed to read API keys from sessionStorage:', e);
  }
  return [];
}

function persistKeys(keys: string[]) {
  try {
    if (keys.length === 0) {
      sessionStorage.removeItem(STORAGE_KEY);
      sessionStorage.removeItem(LEGACY_STORAGE_KEY);
    } else {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(keys));
    }
  } catch (e) {
    console.error('Failed to save API keys to sessionStorage:', e);
  }
}

export const ApiKeyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [apiKeys, setApiKeysState] = useState<string[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const keysRef = useRef<string[]>([]);
  const rrIndexRef = useRef(0);

  useEffect(() => {
    const keys = loadStoredKeys();
    keysRef.current = keys;
    setApiKeysState(keys);
    setIsLoaded(true);
  }, []);

  const setApiKeys = useCallback((keys: string[]) => {
    const normalized = normalizeKeys(keys);
    keysRef.current = normalized;
    rrIndexRef.current = 0;
    persistKeys(normalized);
    setApiKeysState(normalized);
  }, []);

  const addApiKeys = useCallback((keys: string[]) => {
    const normalized = normalizeKeys([...keysRef.current, ...keys]);
    keysRef.current = normalized;
    persistKeys(normalized);
    setApiKeysState(normalized);
  }, []);

  const removeApiKey = useCallback((key: string) => {
    const normalized = keysRef.current.filter((k) => k !== key);
    keysRef.current = normalized;
    if (rrIndexRef.current >= normalized.length) {
      rrIndexRef.current = 0;
    }
    persistKeys(normalized);
    setApiKeysState(normalized);
  }, []);

  const clearApiKeys = useCallback(() => {
    keysRef.current = [];
    rrIndexRef.current = 0;
    persistKeys([]);
    setApiKeysState([]);
  }, []);

  const getNextApiKey = useCallback((): string | null => {
    const keys = keysRef.current;
    if (keys.length === 0) return null;
    const key = keys[rrIndexRef.current % keys.length];
    rrIndexRef.current = (rrIndexRef.current + 1) % keys.length;
    return key;
  }, []);

  if (!isLoaded) {
    return null; // Avoid hydration mismatch
  }

  return (
    <ApiKeyContext.Provider
      value={{
        apiKeys,
        apiKey: apiKeys[0] ?? null,
        hasApiKey: apiKeys.length > 0,
        setApiKeys,
        addApiKeys,
        removeApiKey,
        clearApiKeys,
        getNextApiKey,
      }}
    >
      {children}
    </ApiKeyContext.Provider>
  );
};

export const useApiKey = () => useContext(ApiKeyContext);

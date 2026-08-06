'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';

interface ApiKeyContextType {
  apiKey: string | null;
  hasApiKey: boolean;
  setApiKey: (key: string) => void;
  clearApiKey: () => void;
}

const ApiKeyContext = createContext<ApiKeyContextType>({
  apiKey: null,
  hasApiKey: false,
  setApiKey: () => {},
  clearApiKey: () => {},
});

const STORAGE_KEY = 'gemini_api_key';

export const ApiKeyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [apiKey, setApiKeyState] = useState<string | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    try {
      const storedKey = sessionStorage.getItem(STORAGE_KEY);
      if (storedKey) {
        setApiKeyState(storedKey);
      }
    } catch (e) {
      console.error('Failed to read API key from sessionStorage:', e);
    } finally {
      setIsLoaded(true);
    }
  }, []);

  const setApiKey = (key: string) => {
    try {
      sessionStorage.setItem(STORAGE_KEY, key);
      setApiKeyState(key);
    } catch (e) {
      console.error('Failed to save API key to sessionStorage:', e);
    }
  };

  const clearApiKey = () => {
    try {
      sessionStorage.removeItem(STORAGE_KEY);
      setApiKeyState(null);
    } catch (e) {
      console.error('Failed to clear API key from sessionStorage:', e);
    }
  };

  if (!isLoaded) {
    return null; // Avoid hydration mismatch
  }

  return (
    <ApiKeyContext.Provider value={{ apiKey, hasApiKey: Boolean(apiKey), setApiKey, clearApiKey }}>
      {children}
    </ApiKeyContext.Provider>
  );
};

export const useApiKey = () => useContext(ApiKeyContext);

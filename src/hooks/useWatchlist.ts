import { useState, useEffect, useCallback } from 'react';

export interface WatchlistItem {
  coinId: string;
  symbol: string;
  name: string;
  addedAt: string;
}

const STORAGE_KEY = 'crypto-watchlist';

export const useWatchlist = () => {
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  });

  // Persist to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(watchlist));
  }, [watchlist]);

  const addToWatchlist = useCallback((coinId: string, symbol: string, name: string) => {
    setWatchlist(prev => {
      if (prev.some(item => item.coinId === coinId)) {
        return prev; // Already in watchlist
      }
      return [...prev, {
        coinId,
        symbol,
        name,
        addedAt: new Date().toISOString(),
      }];
    });
  }, []);

  const removeFromWatchlist = useCallback((coinId: string) => {
    setWatchlist(prev => prev.filter(item => item.coinId !== coinId));
  }, []);

  const isInWatchlist = useCallback((coinId: string) => {
    return watchlist.some(item => item.coinId === coinId);
  }, [watchlist]);

  const clearWatchlist = useCallback(() => {
    setWatchlist([]);
  }, []);

  return {
    watchlist,
    addToWatchlist,
    removeFromWatchlist,
    isInWatchlist,
    clearWatchlist,
  };
};

import { useState, useEffect, useCallback } from 'react';

export interface PortfolioSnapshot {
  timestamp: string;
  totalValue: number;
  totalCostBasis: number;
  holdings: {
    coinId: string;
    symbol: string;
    value: number;
  }[];
}

const STORAGE_KEY = 'crypto-portfolio-history';
const MAX_SNAPSHOTS = 365; // Keep up to 1 year of daily snapshots
const SNAPSHOT_INTERVAL_MS = 60 * 60 * 1000; // 1 hour minimum between snapshots

export const usePortfolioHistory = () => {
  const [history, setHistory] = useState<PortfolioSnapshot[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  });

  // Persist history to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  }, [history]);

  const addSnapshot = useCallback((
    totalValue: number,
    totalCostBasis: number,
    holdings: { coinId: string; symbol: string; value: number }[]
  ) => {
    // Skip if no holdings
    if (holdings.length === 0 || totalValue === 0) return;

    setHistory(prev => {
      const now = new Date();
      const lastSnapshot = prev[prev.length - 1];
      
      // Check if enough time has passed since last snapshot
      if (lastSnapshot) {
        const lastTime = new Date(lastSnapshot.timestamp).getTime();
        if (now.getTime() - lastTime < SNAPSHOT_INTERVAL_MS) {
          // Update the last snapshot instead of creating a new one
          const updated = [...prev];
          updated[updated.length - 1] = {
            timestamp: now.toISOString(),
            totalValue,
            totalCostBasis,
            holdings,
          };
          return updated;
        }
      }

      const newSnapshot: PortfolioSnapshot = {
        timestamp: now.toISOString(),
        totalValue,
        totalCostBasis,
        holdings,
      };

      // Keep only the most recent snapshots
      const updated = [...prev, newSnapshot];
      if (updated.length > MAX_SNAPSHOTS) {
        return updated.slice(-MAX_SNAPSHOTS);
      }
      return updated;
    });
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
  }, []);

  // Get history for a specific time range
  const getHistoryForRange = useCallback((days: number) => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);
    
    return history.filter(snapshot => 
      new Date(snapshot.timestamp) >= cutoff
    );
  }, [history]);

  // Calculate performance metrics
  const getPerformanceMetrics = useCallback((days: number) => {
    const rangeHistory = getHistoryForRange(days);
    if (rangeHistory.length < 2) {
      return {
        startValue: 0,
        endValue: 0,
        change: 0,
        changePercent: 0,
        highValue: 0,
        lowValue: 0,
      };
    }

    const startValue = rangeHistory[0].totalValue;
    const endValue = rangeHistory[rangeHistory.length - 1].totalValue;
    const change = endValue - startValue;
    const changePercent = startValue > 0 ? (change / startValue) * 100 : 0;
    const values = rangeHistory.map(s => s.totalValue);
    const highValue = Math.max(...values);
    const lowValue = Math.min(...values);

    return {
      startValue,
      endValue,
      change,
      changePercent,
      highValue,
      lowValue,
    };
  }, [getHistoryForRange]);

  return {
    history,
    addSnapshot,
    clearHistory,
    getHistoryForRange,
    getPerformanceMetrics,
  };
};

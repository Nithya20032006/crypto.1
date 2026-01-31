import { useState, useEffect, useRef, useCallback } from 'react';
import { toast } from 'sonner';

export interface PriceAlert {
  id: string;
  coinId: string;
  coinName: string;
  coinSymbol: string;
  threshold: number;
  direction: 'above' | 'below';
  triggered: boolean;
  createdAt: string;
}

const STORAGE_KEY = 'crypto-price-alerts';

// Browser notification helper
const sendBrowserNotification = (title: string, body: string) => {
  if (!('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  try {
    const notification = new Notification(title, {
      body,
      icon: '/favicon.ico',
      badge: '/favicon.ico',
      tag: 'price-alert-' + Date.now(),
      requireInteraction: true,
    });

    notification.onclick = () => {
      window.focus();
      notification.close();
    };
  } catch (error) {
    console.error('Error sending browser notification:', error);
  }
};

// Callback type for sound alerts
export type SoundAlertCallback = (direction: 'above' | 'below') => void;

export const usePriceAlerts = (onSoundAlert?: SoundAlertCallback) => {
  const [alerts, setAlerts] = useState<PriceAlert[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  });
  
  const onSoundAlertRef = useRef(onSoundAlert);
  
  // Keep ref updated
  useEffect(() => {
    onSoundAlertRef.current = onSoundAlert;
  }, [onSoundAlert]);
  
  const previousPrices = useRef<Map<string, number>>(new Map());

  // Persist alerts to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(alerts));
  }, [alerts]);

  const addAlert = useCallback((
    coinId: string,
    coinName: string,
    coinSymbol: string,
    threshold: number,
    direction: 'above' | 'below'
  ) => {
    const newAlert: PriceAlert = {
      id: crypto.randomUUID(),
      coinId,
      coinName,
      coinSymbol,
      threshold,
      direction,
      triggered: false,
      createdAt: new Date().toISOString(),
    };

    setAlerts(prev => [...prev, newAlert]);
    toast.success(
      `Alert set for ${coinSymbol} ${direction} $${threshold.toLocaleString()}`
    );
    return newAlert;
  }, []);

  const removeAlert = useCallback((id: string) => {
    setAlerts(prev => prev.filter(alert => alert.id !== id));
  }, []);

  const clearTriggeredAlerts = useCallback(() => {
    setAlerts(prev => prev.filter(alert => !alert.triggered));
  }, []);

  const checkAlerts = useCallback((prices: Map<string, { current_price: number }>) => {
    setAlerts(prevAlerts => {
      let hasChanges = false;
      
      const updatedAlerts = prevAlerts.map(alert => {
        if (alert.triggered) return alert;

        const currentPriceData = prices.get(alert.coinId);
        if (!currentPriceData) return alert;

        const currentPrice = currentPriceData.current_price;
        const prevPrice = previousPrices.current.get(alert.coinId);

        if (prevPrice === undefined) {
          previousPrices.current.set(alert.coinId, currentPrice);
          return alert;
        }

        const crossedAbove = alert.direction === 'above' &&
          prevPrice < alert.threshold && currentPrice >= alert.threshold;
        const crossedBelow = alert.direction === 'below' &&
          prevPrice > alert.threshold && currentPrice <= alert.threshold;

        if (crossedAbove || crossedBelow) {
          hasChanges = true;
          
          const notificationTitle = `🚨 ${alert.coinSymbol} Alert Triggered!`;
          const notificationBody = `${alert.coinName} ${alert.direction === 'above' ? 'rose above' : 'fell below'} $${alert.threshold.toLocaleString()}! Current: $${currentPrice.toLocaleString()}`;
          
          // Send browser notification (works in background)
          sendBrowserNotification(notificationTitle, notificationBody);
          
          // Play sound alert if callback provided
          if (onSoundAlertRef.current) {
            onSoundAlertRef.current(alert.direction);
          }
          
          // Also show toast for in-app feedback
          toast.success(notificationTitle, {
            description: notificationBody,
            duration: 10000,
          });
          return { ...alert, triggered: true };
        }

        return alert;
      });

      // Update previous prices
      prices.forEach((data, coinId) => {
        previousPrices.current.set(coinId, data.current_price);
      });

      return hasChanges ? updatedAlerts : prevAlerts;
    });
  }, []);

  const getAlertsForCoin = useCallback((coinId: string) => {
    return alerts.filter(alert => alert.coinId === coinId);
  }, [alerts]);

  const activeAlerts = alerts.filter(a => !a.triggered);
  const triggeredAlerts = alerts.filter(a => a.triggered);

  return {
    alerts,
    activeAlerts,
    triggeredAlerts,
    addAlert,
    removeAlert,
    clearTriggeredAlerts,
    checkAlerts,
    getAlertsForCoin,
  };
};

import { useState, useEffect, useCallback, useRef } from 'react';

const STORAGE_KEY = 'crypto-sound-alerts-enabled';

// Create alert sounds using Web Audio API
const createAlertSound = (audioContext: AudioContext, type: 'up' | 'down'): void => {
  const oscillator = audioContext.createOscillator();
  const gainNode = audioContext.createGain();
  
  oscillator.connect(gainNode);
  gainNode.connect(audioContext.destination);
  
  const now = audioContext.currentTime;
  
  if (type === 'up') {
    // Rising tone for price going up
    oscillator.frequency.setValueAtTime(400, now);
    oscillator.frequency.linearRampToValueAtTime(800, now + 0.15);
    oscillator.frequency.linearRampToValueAtTime(1000, now + 0.3);
  } else {
    // Falling tone for price going down
    oscillator.frequency.setValueAtTime(800, now);
    oscillator.frequency.linearRampToValueAtTime(400, now + 0.15);
    oscillator.frequency.linearRampToValueAtTime(300, now + 0.3);
  }
  
  oscillator.type = 'sine';
  
  // Volume envelope
  gainNode.gain.setValueAtTime(0.3, now);
  gainNode.gain.linearRampToValueAtTime(0.5, now + 0.05);
  gainNode.gain.linearRampToValueAtTime(0, now + 0.4);
  
  oscillator.start(now);
  oscillator.stop(now + 0.4);
};

export const useSoundAlerts = () => {
  const [isEnabled, setIsEnabled] = useState<boolean>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : false;
  });
  
  const audioContextRef = useRef<AudioContext | null>(null);
  const isInitializedRef = useRef(false);

  // Persist setting to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(isEnabled));
  }, [isEnabled]);

  // Initialize AudioContext on user interaction (required by browsers)
  const initializeAudio = useCallback(() => {
    if (isInitializedRef.current) return;
    
    try {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      isInitializedRef.current = true;
    } catch (error) {
      console.error('Failed to initialize AudioContext:', error);
    }
  }, []);

  const playAlertSound = useCallback((direction: 'above' | 'below') => {
    if (!isEnabled) return;
    
    // Initialize on first use
    if (!audioContextRef.current) {
      initializeAudio();
    }
    
    const ctx = audioContextRef.current;
    if (!ctx) return;
    
    // Resume context if suspended (browser policy)
    if (ctx.state === 'suspended') {
      ctx.resume().then(() => {
        createAlertSound(ctx, direction === 'above' ? 'up' : 'down');
      });
    } else {
      createAlertSound(ctx, direction === 'above' ? 'up' : 'down');
    }
  }, [isEnabled, initializeAudio]);

  const playTestSound = useCallback((type: 'up' | 'down' = 'up') => {
    // Initialize on test
    if (!audioContextRef.current) {
      initializeAudio();
    }
    
    const ctx = audioContextRef.current;
    if (!ctx) return false;
    
    if (ctx.state === 'suspended') {
      ctx.resume().then(() => {
        createAlertSound(ctx, type);
      });
    } else {
      createAlertSound(ctx, type);
    }
    
    return true;
  }, [initializeAudio]);

  const toggleEnabled = useCallback(() => {
    setIsEnabled(prev => {
      const newValue = !prev;
      // Initialize audio on enable
      if (newValue && !audioContextRef.current) {
        initializeAudio();
      }
      return newValue;
    });
  }, [initializeAudio]);

  const enable = useCallback(() => {
    setIsEnabled(true);
    if (!audioContextRef.current) {
      initializeAudio();
    }
  }, [initializeAudio]);

  const disable = useCallback(() => {
    setIsEnabled(false);
  }, []);

  return {
    isEnabled,
    toggleEnabled,
    enable,
    disable,
    playAlertSound,
    playTestSound,
  };
};

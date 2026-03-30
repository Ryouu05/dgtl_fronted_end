import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import Toast from '@/components/Toast';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

interface ToastOptions {
  type?: ToastType;
  duration?: number;
}

interface ToastContextValue {
  show: (message: string, options?: ToastOptions) => void;
  close: () => void;
  clear: () => void;
}

interface ToastState {
  message: string;
  type: ToastType;
  duration: number;
  show: boolean;
}

const DEFAULT_DURATION = 3000;

const initialToastState: ToastState = {
  message: '',
  type: 'info',
  duration: DEFAULT_DURATION,
  show: false,
};

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export const ToastProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [toast, setToast] = useState<ToastState>(initialToastState);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const close = useCallback(() => {
    clearTimer();
    setToast((prev) => ({ ...prev, show: false }));
  }, [clearTimer]);

  const clear = useCallback(() => {
    clearTimer();
    setToast(initialToastState);
  }, [clearTimer]);

  const show = useCallback(
    (message: string, options?: ToastOptions) => {
      const type = options?.type ?? 'info';
      const duration = options?.duration ?? DEFAULT_DURATION;

      clearTimer();
      setToast({
        message,
        type,
        duration,
        show: true,
      });

      if (duration > 0) {
        timerRef.current = setTimeout(() => {
          close();
        }, duration);
      }
    },
    [clearTimer, close],
  );

  useEffect(() => {
    return () => {
      clearTimer();
    };
  }, [clearTimer]);

  const value = useMemo(
    () => ({
      show,
      close,
      clear,
    }),
    [show, close, clear],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <Toast
        message={toast.message}
        type={toast.type}
        show={toast.show}
        duration={toast.duration}
        onClose={close}
      />
    </ToastContext.Provider>
  );
};

export const useToastContext = (): ToastContextValue => {
  const context = useContext(ToastContext);
  if (context === undefined) {
    throw new Error('useToastContext must be used within a ToastProvider');
  }
  return context;
};

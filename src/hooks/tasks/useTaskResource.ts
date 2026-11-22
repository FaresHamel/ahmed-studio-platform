'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { useAuthStore } from '@/store/auth.store';

export function taskError(error: unknown): string {
  if (axios.isAxiosError<{message?: string | string[]}>(error)) {
    const message = error.response?.data?.message;
    if (Array.isArray(message)) return message.join(' ');
    if (typeof message === 'string') return message;
  }
  return error instanceof Error && !axios.isAxiosError(error) ? error.message : 'The request failed. Please try again.';
}

// Keep loader stable with useCallback. This hook is for the current admin screens.
export function useTaskResource<T>(resourceKey: string, loader: (signal: AbortSignal) => Promise<T>) {
  const accountId = useAuthStore((state) => state.user?.id);
  const initialized = useAuthStore((state) => state.isInitialized);
  const admin = useAuthStore((state) => Boolean(state.user?.roles.includes('admin')));
  const allowed = initialized && admin;
  const key = JSON.stringify([resourceKey, accountId]);
  const [state, setState] = useState<{key: string; data?: T; error?: string; fetching: boolean} | null>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const version = useRef(0);

  const refresh = useCallback(async (): Promise<boolean> => {
    if (!allowed) return false;
    controllerRef.current?.abort();
    const controller = new AbortController();
    const request = ++version.current;
    controllerRef.current = controller;
    const current = () => {
      const auth = useAuthStore.getState();
      return !controller.signal.aborted && version.current === request && auth.isInitialized &&
        auth.user?.id === accountId && Boolean(auth.user?.roles.includes('admin'));
    };
    setState((old) => ({key, data: old?.key === key ? old.data : undefined, fetching: true}));
    try {
      const data = await loader(controller.signal);
      if (!current()) return false;
      setState({key, data, fetching: false});
      return true;
    } catch (error) {
      if (current()) setState((old) => ({key, data: old?.key === key ? old.data : undefined, error: taskError(error), fetching: false}));
      return false;
    }
  }, [accountId, allowed, key, loader]);

  useEffect(() => {
    if (!allowed) return;
    void refresh();
    return () => { controllerRef.current?.abort(); version.current++; };
  }, [allowed, refresh]);

  const current = allowed && state?.key === key ? state : null;
  return {data: current?.data, error: current?.error, loading: allowed && (!current || (current.fetching && !current.data)),
    refreshing: Boolean(current?.fetching), initialized, allowed, accountId, refresh};
}

import { create } from 'zustand';

export type ToastTone = 'default' | 'success' | 'destructive';

export interface ToastAction {
  label: string;
  onPress: () => void;
}

interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
  /** Optional single action ("Deshacer"); the toast then stays a little longer and takes taps. */
  action?: ToastAction;
}

interface ToastState {
  toast: ToastItem | null;
  show: (message: string, tone?: ToastTone, action?: ToastAction) => number;
  dismiss: () => void;
}

let nextId = 1;

/** How long a toast with an action stays up — callers deferring work behind "Deshacer" wait this long. */
export const ACTION_TOAST_MS = 4500;

/**
 * One toast at a time, imperative API so it can be called from mutation
 * callbacks/anywhere without hook constraints (AGENTS.md §114 — elegant,
 * non-intrusive feedback instead of a modal for every success).
 */
export const useToastStore = create<ToastState>((set) => ({
  toast: null,
  show: (message, tone = 'default', action) => {
    const id = nextId++;
    set({ toast: { id, message, tone, action } });
    return id;
  },
  dismiss: () => set({ toast: null }),
}));

export function showToast(message: string, tone: ToastTone = 'default', action?: ToastAction): number {
  return useToastStore.getState().show(message, tone, action);
}

/** Hides the toast only if it is still the one with this id. */
export function dismissToast(id: number) {
  const { toast, dismiss } = useToastStore.getState();
  if (toast?.id === id) dismiss();
}

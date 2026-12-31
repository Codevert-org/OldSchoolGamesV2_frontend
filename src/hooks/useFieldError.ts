import { useState } from 'react';

export type FieldErrorState = { text: string; phase: 'visible' | 'exiting' } | null;

export function useFieldError() {
  const [error, setError] = useState<FieldErrorState>(null);
  const show = (text: string) => setError({ text, phase: 'visible' });
  const dismiss = () => setError((prev) => prev ? { ...prev, phase: 'exiting' } : null);
  const clear = () => setError(null);
  return { error, show, dismiss, clear };
}

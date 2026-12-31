import { useRef, useState, type ChangeEvent } from 'react';
import { checkPseudoAvailable } from '../services/users.service';
import { createPseudoChecker, PSEUDO_MIN_LENGTH } from '../utils/validation';
import { useFieldError } from './useFieldError';

type PseudoStatus = 'idle' | 'checking' | 'available' | 'taken';

/** Saisie d'un pseudo et vérification de sa disponibilité ; le pseudo actuel reste toujours valide. */
export function usePseudoField(currentPseudo = '') {
  const [pseudo, setPseudo] = useState(currentPseudo);
  const [status, setStatus] = useState<PseudoStatus>('idle');
  const { error, show, dismiss, clear } = useFieldError();
  const checker = useRef(createPseudoChecker(checkPseudoAvailable));

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setPseudo(value);
    setStatus('idle');
    dismiss();
    if (value === currentPseudo || value.length < PSEUDO_MIN_LENGTH) return;
    setStatus('checking');
    checker.current(value, (available) => {
      setStatus(available ? 'available' : 'taken');
      if (!available) show('Pseudo déjà utilisé');
    });
  };

  return {
    pseudo,
    status,
    error,
    clearError: clear,
    handleChange,
    isValid: pseudo.length > 0 && (pseudo === currentPseudo || status === 'available'),
    reset: () => setStatus('idle'),
  };
}

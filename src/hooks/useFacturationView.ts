import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

import { useFacturation } from './useFacturation.ts';

export function useFacturationView() {
  const navigate = useNavigate();
  const facturation = useFacturation();
  const navigateBack = useCallback((): void => {
    void navigate('/commercial');
  }, [navigate]);
  const navigateHistory = useCallback((): void => { void navigate('/commercial/facturation/historique'); }, [navigate]);
  return { facturation, navigateBack, navigateHistory };
}

export type FacturationViewModel = ReturnType<typeof useFacturationView>;

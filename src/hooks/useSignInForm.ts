import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { getFirstAllowedPath, handleAuthError } from '../utils/scripts/index.ts';
import { useUserContext } from './useUserContext.ts';

export function useSignInForm() {
  const navigate = useNavigate();
  const { isLoading, login, user } = useUserContext();
  const [identifiant, setIdentifiant] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { if (user) void navigate(getFirstAllowedPath(user)); }, [navigate, user]);
  const submit = useCallback(async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (isLoading) return;
    setError('');
    try { await login({ identifiant, password, rememberMe }); } catch (loginError) { setError(handleAuthError(loginError)); }
  }, [identifiant, isLoading, login, password, rememberMe]);
  return { error, identifiant, isLoading, password, rememberMe, setIdentifiant, setPassword, setRememberMe, submit };
}

export type SignInFormViewModel = ReturnType<typeof useSignInForm>;

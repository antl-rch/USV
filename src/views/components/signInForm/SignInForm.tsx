import './authForm.scss';

import { useState, type ReactElement } from 'react';
import { FiEye, FiEyeOff } from 'react-icons/fi';
import antlLogo from '../../../assets/antlLogo.png';
import type { SignInFormViewModel } from '../../../hooks/index.ts';
import { Button } from '../button/index.ts';

interface SignInFormProps { viewModel: SignInFormViewModel; }

export default function SignInForm({ viewModel }: SignInFormProps): ReactElement {
  const [passwordVisible, setPasswordVisible] = useState(false);

  return (
    <form id="authForm" onSubmit={viewModel.submit}>
      <figure className="authForm__logo"><img src={antlLogo} alt="ANTL" /></figure>
      <h2>Se connecter</h2>
      <div className="inputContainer">
        <label htmlFor="identifiant">Identifiant ou e-mail</label>
        <input
          id="identifiant"
          type="text"
          value={viewModel.identifiant}
          autoComplete="username"
          onChange={(event) => viewModel.setIdentifiant(event.target.value)}
        />
      </div>
      <div className="inputContainer">
        <label htmlFor="password">Mot de passe</label>
        <div className="authForm__passwordField">
          <input
            id="password"
            type={passwordVisible ? 'text' : 'password'}
            value={viewModel.password}
            autoComplete="current-password"
            onChange={(event) => viewModel.setPassword(event.target.value)}
          />
          <button
            className="authForm__passwordToggle"
            type="button"
            aria-label={passwordVisible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
            aria-controls="password"
            onClick={() => setPasswordVisible((visible) => !visible)}
          >
            {passwordVisible ? <FiEyeOff aria-hidden="true" /> : <FiEye aria-hidden="true" />}
          </button>
        </div>
      </div>
      <label className="authForm__rememberMe">
        <input
          type="checkbox"
          checked={viewModel.rememberMe}
          onChange={(event) => viewModel.setRememberMe(event.target.checked)}
        />
        Rester connecté
      </label>
      {viewModel.error && <div className="errorMessage">{viewModel.error}</div>}
      <div className="buttonContainer">
        <Button style="seaGreen" type="submit" disabled={viewModel.isLoading}>
          {viewModel.isLoading ? 'Connexion...' : 'Connexion'}
        </Button>
      </div>
    </form>
  );
}

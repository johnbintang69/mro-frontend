import { RECAPTCHA_SITE_KEY } from '../services/env';
import React, { useState } from 'react';
import { X, Eye, EyeOff } from 'lucide-react';
import { DEPARTMENTS, type Department } from '../services/mroApi';
import '../components/LoginFloatingInput.css';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onAuth: (dept: Department, email: string) => void;
  t: {
    loginTitle: string;
    emailPlaceholder: string;
    passwordPlaceholder: string;
    signin: string;
    demoMode: string;
    demoHint: string;
    recaptcha: string;
    invalidEmail: string;
    invalidPassword: string;
  };
  theme: 'light' | 'dark';
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open, onClose, onAuth, t, theme
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [demoDept, setDemoDept] = useState<Department>('IT');
  const [emailError, setEmailError] = useState(false);
  const [pwdError, setPwdError] = useState(false);

  if (!open) return null;

  const handleSignin = () => {
    const emailOk = /^\S+@\S+\.\S+$/.test(email);
    const pwdOk = password.length >= 1;
    setEmailError(!emailOk);
    setPwdError(!pwdOk);
    if (emailOk && pwdOk) {
      onAuth(demoDept, email);
    }
  };

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSignin();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto" data-theme={theme}>
      <div className="fixed inset-0" style={{ backgroundColor: 'rgba(0,0,0,0.4)' }} onClick={onClose} />
      <div className="relative w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden rounded-2xl border shadow-2xl z-10"
           style={{ backgroundColor: 'var(--color-bg-card)', borderColor: 'var(--color-border)', color: 'var(--color-text-primary)' }}>
        <div className="shrink-0 flex items-center justify-between gap-2 px-6 py-4 border-b" style={{ borderColor: 'var(--color-border)' }}>
          <h2 className="text-xl font-bold">{t.loginTitle}</h2>
          <button type="button" onClick={onClose} className="p-1 rounded-lg hover:opacity-70"
                  style={{ color: 'var(--color-text-secondary)' }}><X size={20} /></button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">

        <div className="mro-login-input-group">
          <input type="email" placeholder=" "
                 value={email} onChange={e => setEmail(e.target.value)}
                 onKeyDown={handleKey}
                 className="mro-login-input"
                 style={emailError ? { borderColor: '#ef4444' } : undefined} />
          <label className="mro-login-label">{t.emailPlaceholder}</label>
        </div>
        {emailError && <div className="text-[10px] text-red-600 -mt-2">{t.invalidEmail}</div>}

        <div className="mro-login-input-group">
          <div className="relative">
            <input type={showPwd ? 'text' : 'password'} placeholder=" "
                   value={password} onChange={e => setPassword(e.target.value)}
                   onKeyDown={handleKey}
                   style={{ paddingRight: '2.75rem', ...(pwdError ? { borderColor: '#ef4444' } : {}) }}
                   className="mro-login-input" />
            <label className="mro-login-label">{t.passwordPlaceholder}</label>
            <button type="button" onClick={() => setShowPwd(!showPwd)} className="absolute right-3 top-1/2 -translate-y-1/2"
                    style={{ color: 'var(--color-text-secondary)' }}>{showPwd ? <EyeOff size={16} /> : <Eye size={16} />}</button>
          </div>
          {pwdError && <div className="text-[10px] text-red-600 mt-0.5">{t.invalidPassword}</div>}
        </div>

        <select value={demoDept} onChange={e => setDemoDept(e.target.value as Department)}
                className="w-full rounded-2xl px-3 py-3 border text-sm outline-none focus:ring-2 focus:ring-blue-500"
                style={{ borderColor: 'var(--color-border)', backgroundColor: 'var(--color-bg-card)', color: 'var(--color-text-primary)' }}>
          <option value="IT">{t.demoMode} (IT)</option>
          {DEPARTMENTS.filter(d => d !== 'ADMIN ONLY').map(d => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>

        <div className="text-center text-[10px]" style={{ color: 'var(--color-text-secondary)' }}>
          {t.recaptcha} — <span className="font-mono text-[8px]">{RECAPTCHA_SITE_KEY}</span>
        </div>
        </div>
        <div className="shrink-0 flex justify-end px-6 py-4 border-t" style={{ borderColor: 'var(--color-border)', backgroundColor: 'var(--color-bg-card)' }}>
          <button type="button" onClick={handleSignin}
                  className="w-full rounded-xl px-4 py-2.5 text-white text-sm font-bold transition-all hover:opacity-90 shadow-sm"
                  style={{ backgroundColor: '#0284C7' }}>{t.signin}</button>
        </div>
      </div>
    </div>
  );
};

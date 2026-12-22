import React, { useState } from 'react';
import { X, Eye, EyeOff } from 'lucide-react';
import { DEPARTMENTS, type Department } from '../services/mroApi';
import { CustomSelect } from '../components/CustomSelect';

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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto glass-modal-backdrop" data-theme={theme}>
      <div className="fixed inset-0 glass-modal-backdrop" onClick={onClose} />
      <div className="relative w-full max-w-sm max-h-[90vh] flex flex-col overflow-hidden rounded-2xl border shadow-2xl z-10 glass-modal"
           style={{ color: 'var(--color-text-primary)' }}>
        <div className="shrink-0 flex items-center justify-between gap-2 px-6 py-4 border-b border-slate-200/60 dark:border-white/10">
          <h2 className="text-xl font-bold">{t.loginTitle}</h2>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-200/60 dark:text-neutral-400 dark:hover:text-white dark:hover:bg-white/10 transition-colors cursor-pointer"><X size={20} /></button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">

        <div>
          <label className="block text-[10px] font-bold uppercase mb-1.5 text-slate-700 dark:text-slate-200">{t.emailPlaceholder}</label>
          <input type="email" placeholder="name@company.com"
                 value={email} onChange={e => setEmail(e.target.value)}
                 onKeyDown={handleKey}
                 className="glass-input w-full rounded-xl px-3 py-2.5 border text-sm outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-500 transition-colors"
                 style={{ color: 'var(--color-text-primary)', ...(emailError ? { borderColor: '#ef4444' } : {}) }} />
          {emailError && <div className="text-[10px] text-red-600 mt-1">{t.invalidEmail}</div>}
        </div>

        <div>
          <label className="block text-[10px] font-bold uppercase mb-1.5 text-slate-700 dark:text-slate-200">{t.passwordPlaceholder}</label>
          <div className="relative">
            <input type={showPwd ? 'text' : 'password'} placeholder="••••••••"
                   value={password} onChange={e => setPassword(e.target.value)}
                   onKeyDown={handleKey}
                   className="glass-input w-full rounded-xl px-3 py-2.5 pr-10 border text-sm outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-500 transition-colors"
                   style={{ color: 'var(--color-text-primary)', ...(pwdError ? { borderColor: '#ef4444' } : {}) }} />
            <button type="button" onClick={() => setShowPwd(!showPwd)} className="absolute right-3 top-1/2 -translate-y-1/2"
                    style={{ color: 'var(--color-text-secondary)' }}>{showPwd ? <EyeOff size={16} /> : <Eye size={16} />}</button>
          </div>
          {pwdError && <div className="text-[10px] text-red-600 mt-1">{t.invalidPassword}</div>}
        </div>

        <div>
          <label className="block text-[10px] font-bold uppercase mb-1.5 text-slate-700 dark:text-slate-200">{t.demoMode}</label>
          <CustomSelect
            value={demoDept}
            onChange={val => setDemoDept(val as Department)}
            options={[
              { value: 'IT', label: `${t.demoMode} (IT)` },
              ...DEPARTMENTS.filter(d => d !== 'ADMIN ONLY').map(d => ({ value: d, label: d }))]}
            placeholder={`${t.demoMode} (IT)`}
            triggerClassName="!rounded-xl !px-3 !py-2.5 !text-sm"
          />
        </div>

        <div className="text-center text-[10px]" style={{ color: 'var(--color-text-secondary)' }}>
          {t.recaptcha}
        </div>
        </div>
        <div className="shrink-0 flex justify-end px-6 py-4 border-t border-slate-200/60 dark:border-white/10 bg-transparent">
          <button type="button" onClick={handleSignin}
                            className="w-full rounded-xl px-4 py-2.5 text-white text-sm font-bold transition-colors bg-sky-600 hover:bg-sky-700 disabled:opacity-50 disabled:cursor-not-allowed">{t.signin}</button>
        </div>
      </div>
    </div>
  );
};

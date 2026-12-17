/* Reusable enterprise confirm modal — themed (Light/Dark), ID/EN/CN, Esc-to-close */
import React, { useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';

export interface ConfirmDetail {
  label: string;
  value: string;
}

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description?: string;
  details?: ConfirmDetail[];
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  isDarkMode: boolean;
  danger?: boolean;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  open,
  title,
  description,
  details = [],
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
  isDarkMode,
  danger = true,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200"
         onMouseDown={(e) => { if (e.target === e.currentTarget) onCancel(); }}>
      <div className={`rounded-2xl shadow-2xl max-w-md w-full border overflow-hidden animate-in zoom-in-95 duration-200 ${
        isDarkMode ? 'bg-neutral-900 border-neutral-800 text-neutral-100' : 'bg-white border-slate-200 text-slate-900'
      }`}>
        <div className="p-6">
          <div className="flex items-start gap-4">
            <div className={`shrink-0 w-11 h-11 rounded-full flex items-center justify-center ${
              danger ? 'bg-red-500/10 text-red-500' : 'bg-blue-500/10 text-blue-500'
            }`}>
              <AlertTriangle size={22} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold leading-tight">{title}</h3>
                <button type="button" onClick={onCancel}
                        className={`shrink-0 p-1 rounded-lg transition-colors ${
                          isDarkMode ? 'hover:bg-neutral-800 text-neutral-400' : 'hover:bg-slate-100 text-slate-400'
                        }`} aria-label="Close">
                  <X size={17} />
                </button>
              </div>
              {description && (
                <p className={`text-xs mt-1 leading-relaxed ${isDarkMode ? 'text-neutral-400' : 'text-slate-500'}`}>
                  {description}
                </p>
              )}
            </div>
          </div>

          {details.length > 0 && (
            <div className={`mt-4 rounded-lg border p-3 space-y-1.5 ${
              isDarkMode ? 'bg-neutral-800/70 border-neutral-700' : 'bg-slate-50 border-slate-200'
            }`}>
              {details.map((d, i) => (
                <div key={i} className="flex items-start justify-between gap-4 text-xs">
                  <span className={`shrink-0 font-semibold ${isDarkMode ? 'text-neutral-400' : 'text-slate-500'}`}>{d.label}</span>
                  <span className="font-bold text-right break-all">{d.value}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className={`flex items-center justify-end gap-2 px-6 py-4 border-t ${
          isDarkMode ? 'border-neutral-800 bg-neutral-900' : 'border-slate-200 bg-slate-50'
        }`}>
          <button type="button" onClick={onCancel}
                  className={`px-4 py-2 rounded-lg text-xs font-bold border transition-colors ${
                    isDarkMode
                      ? 'bg-neutral-800 border-neutral-700 text-neutral-200 hover:bg-neutral-700'
                      : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                  }`}>
            {cancelLabel}
          </button>
          <button type="button" onClick={onConfirm}
                  className="px-5 py-2 rounded-lg text-xs font-bold text-white bg-red-600 hover:bg-red-700 transition-colors shadow-sm">
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

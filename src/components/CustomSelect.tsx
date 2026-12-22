import React, { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Check } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

interface CustomSelectProps {
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  triggerClassName?: string;
  triggerStyle?: React.CSSProperties;
  disabled?: boolean;
  ariaLabel?: string;
}

const POPUP_MAX_HEIGHT = 240;
const GAP = 4;
const EDGE = 8;

export const CustomSelect: React.FC<CustomSelectProps> = ({
  options,
  value,
  onChange,
  placeholder = 'Select...',
  className = '',
  triggerClassName = '',
  triggerStyle,
  disabled = false,
  ariaLabel,
}) => {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0, width: 0, openUp: false });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);

  const computePosition = () => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom - EDGE;
    const spaceAbove = rect.top - EDGE;
    const estimated = Math.min(POPUP_MAX_HEIGHT, Math.max(options.length * 36 + 8, 40));
    const openUp = spaceBelow < estimated && spaceAbove > spaceBelow;
    const height = openUp ? Math.min(estimated, spaceAbove) : Math.min(estimated, spaceBelow);
    const top = openUp ? rect.top - height - GAP : rect.bottom + GAP;
    const width = Math.max(rect.width, 160);
    const left = Math.min(Math.max(EDGE, rect.left), Math.max(EDGE, window.innerWidth - width - EDGE));
    setPos({ top, left, width, openUp });
  };

  useLayoutEffect(() => {
    if (open) computePosition();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (triggerRef.current?.contains(t)) return;
      if (popupRef.current?.contains(t)) return;
      setOpen(false);
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const handleScroll = (e: Event) => {
      const t = e.target as Node | null;
      if (t && popupRef.current?.contains(t)) return;
      setOpen(false);
    };
    const handleResize = () => setOpen(false);

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKey);
    window.addEventListener('scroll', handleScroll, true);
    window.addEventListener('resize', handleResize);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKey);
      window.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('resize', handleResize);
    };
  }, [open]);

  const selected = options.find((o) => o.value === value);

  const handlePick = (opt: SelectOption) => {
    if (opt.disabled) return;
    onChange(opt.value);
    setOpen(false);
    triggerRef.current?.focus();
  };

  return (
    <div className={`relative w-full ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => !disabled && setOpen((v) => !v)}
        style={triggerStyle}
        className={`glass-input w-full rounded-lg px-3 py-2 border text-xs text-left flex items-center justify-between gap-2 cursor-pointer
          focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500
          disabled:opacity-50 disabled:cursor-not-allowed ${triggerClassName}`}
      >
        <span className={`truncate ${selected ? '' : 'opacity-60'}`}>{selected ? selected.label : placeholder}</span>
        <ChevronDown size={14} className={`shrink-0 transition-transform duration-150 ${open ? 'rotate-180' : ''}`} />
      </button>

      {open &&
        createPortal(
          <div
            ref={popupRef}
            role="listbox"
            className="fixed z-[80] rounded-xl p-1 border bg-white/95 border-slate-200/90 shadow-2xl shadow-slate-900/15 backdrop-blur-xl
              dark:bg-[#111e35]/95 dark:border-sky-400/25 dark:shadow-2xl dark:shadow-black/60"
            style={{
              top: pos.top,
              left: pos.left,
              width: pos.width,
              maxHeight: POPUP_MAX_HEIGHT,
              overflowY: 'auto',
            }}
          >
            {options.map((opt) => {
              const isSelected = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  disabled={opt.disabled}
                  onClick={() => handlePick(opt)}
                  className={`w-full flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm text-left transition-colors cursor-pointer
                    ${isSelected
                      ? 'bg-sky-500/15 text-sky-700 font-semibold dark:bg-sky-500/25 dark:text-sky-200'
                      : 'text-slate-700 hover:bg-sky-500/10 dark:text-slate-200 dark:hover:bg-white/10'}
                    ${opt.disabled ? 'opacity-40 cursor-not-allowed' : ''}`}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && <Check size={13} className="shrink-0 opacity-80" />}
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </div>
  );
};
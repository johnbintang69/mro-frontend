import React, { useState, useRef, useEffect } from 'react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';

interface CustomDatePickerProps {
  value: string; // ISO date string YYYY-MM-DD
  onChange: (value: string) => void;
  className?: string;
  theme?: 'light' | 'dark';
}

export const CustomDatePicker: React.FC<CustomDatePickerProps> = ({ value, onChange, className, theme = 'light' }) => {
  const [open, setOpen] = useState(false);
  const [viewDate, setViewDate] = useState<Date>(() => {
    return value ? new Date(value) : new Date();
  });
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Format YYYY-MM-DD to DD/MM/YYYY
  const formatDisplay = (iso: string): string => {
    if (!iso) return '';
    const parts = iso.split('-');
    if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
    return iso;
  };

  const selectedDate = value ? new Date(value) : null;
  const isDark = theme === 'dark';

  const monthName = viewDate.toLocaleString('en-US', { month: 'long' });
  const year = viewDate.getFullYear();

  const daysInMonth = new Date(year, viewDate.getMonth() + 1, 0).getDate();
  const firstDayOfMonth = new Date(year, viewDate.getMonth(), 1).getDay(); // 0=Sun
  const days: number[] = [];
  for (let d = 1; d <= daysInMonth; d++) days.push(d);

  const padDays = (firstDayOfMonth === 0 ? 6 : firstDayOfMonth - 1); // Start grid on Monday? No: header is Su Mo Tu We Th Fr Sa so Sunday first
  const padArray = Array.from({ length: firstDayOfMonth }, (_, i) => i);

  const todayStr = new Date().toISOString().split('T')[0];

  const handlePrevMonth = () => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1));
  const handleNextMonth = () => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1));
  const handlePrevYear = () => setViewDate(new Date(viewDate.getFullYear() - 1, viewDate.getMonth(), 1));
  const handleNextYear = () => setViewDate(new Date(viewDate.getFullYear() + 1, viewDate.getMonth(), 1));

  const handleSelectDay = (day: number) => {
    const d = new Date(viewDate.getFullYear(), viewDate.getMonth(), day);
    const iso = d.toISOString().split('T')[0];
    onChange(iso);
    setOpen(false);
  };

  const handleClear = () => {
    onChange('');
    setOpen(false);
  };

  const handleToday = () => {
    const now = new Date();
    onChange(now.toISOString().split('T')[0]);
    setOpen(false);
  };

  // Classes
  const iconCls = isDark ? 'text-neutral-300 hover:text-white' : 'text-slate-500 hover:text-slate-800';
  const popupBg = isDark ? 'bg-neutral-900 border-neutral-800 text-neutral-200' : 'bg-white border-slate-200 text-slate-800';
  const dayCellCls = isDark ? 'border-neutral-800 hover:bg-neutral-800' : 'border-slate-200 hover:bg-slate-100';

  return (
    <div className={`relative ${className}`} ref={wrapperRef}>
      <div className="relative flex items-center">
        <input
          type="text"
          readOnly
          value={formatDisplay(value)}
          placeholder="DD/MM/YYYY"
          onClick={() => setOpen(!open)}
          className="w-full rounded-lg px-3 py-2 border text-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 bg-[var(--color-bg-page)] text-[var(--color-text-primary)] cursor-pointer"
          style={{ borderColor: 'var(--color-border)' }}
        />
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className={`absolute right-2.5 p-0.5 ${iconCls}`}
        >
          <Calendar size={15} />
        </button>
      </div>

      {open && (
        <div className={`absolute top-full left-0 mt-1 z-[60] w-72 rounded-xl border shadow-xl p-3 ${popupBg}`}>
          {/* Month & Year Navigation */}
          <div className="flex items-center justify-between mb-3 gap-2">
            <div className="flex items-center gap-1">
              <button type="button" onClick={handlePrevMonth} className="p-1 rounded hover:bg-neutral-500/10">
                <ChevronLeft size={15} />
              </button>
              <span className="text-xs font-bold uppercase tracking-wide w-20 text-center">{monthName}</span>
              <button type="button" onClick={handleNextMonth} className="p-1 rounded hover:bg-neutral-500/10">
                <ChevronRight size={15} />
              </button>
            </div>
            <div className="flex items-center gap-1">
              <button type="button" onClick={handlePrevYear} className="p-1 rounded hover:bg-neutral-500/10">
                <ChevronLeft size={15} />
              </button>
              <span className="text-xs font-bold font-mono w-12 text-center">{year}</span>
              <button type="button" onClick={handleNextYear} className="p-1 rounded hover:bg-neutral-500/10">
                <ChevronRight size={15} />
              </button>
            </div>
          </div>

          {/* Day Names */}
          <div className="grid grid-cols-7 text-center text-[10px] font-bold uppercase tracking-wider mb-1 opacity-70">
            <span>Su</span><span>Mo</span><span>Tu</span><span>We</span><span>Th</span><span>Fr</span><span>Sa</span>
          </div>

          {/* Days Grid with Thin Dividers */}
          <div className="grid grid-cols-7 border-t border-l border-transparent">
            {padArray.map((_, i) => (
              <div key={`pad-${i}`} className={`h-8 border-r border-b ${dayCellCls} opacity-30`} />
            ))}
            {days.map((d) => {
              const dDateStr = new Date(viewDate.getFullYear(), viewDate.getMonth(), d).toISOString().split('T')[0];
              const isSelected = selectedDate && dDateStr === selectedDate.toISOString().split('T')[0];
              const isToday = dDateStr === todayStr;

              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => handleSelectDay(d)}
                  className={`h-8 border-r border-b text-[11px] font-medium transition-colors ${dayCellCls} ${
                    isSelected
                      ? isDark ? 'bg-[#1e4068] text-white border-[#1e4068]' : 'bg-[#2563eb] text-white border-[#2563eb]'
                      : isToday
                        ? isDark ? 'ring-1 ring-blue-400 ring-inset font-bold text-blue-300' : 'ring-1 ring-blue-500 ring-inset font-bold text-blue-700'
                        : ''
                  }`}
                >
                  {d}
                </button>
              );
            })}
          </div>

          {/* Bottom Buttons */}
          <div className="flex items-center gap-2 mt-3 pt-3 border-t border-neutral-500/20">
            <button
              type="button"
              onClick={handleClear}
              className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold border transition-colors ${dayCellCls}`}
            >
              Clear
            </button>
            <button
              type="button"
              onClick={handleToday}
              className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold transition-colors ${isDark ? 'bg-blue-600 text-white hover:bg-blue-500' : 'bg-blue-500 text-white hover:bg-blue-600'}`}
            >
              Today
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
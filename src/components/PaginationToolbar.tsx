import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { CustomSelect } from './CustomSelect';

interface PaginationToolbarProps {
  startRow: number;
  endRow: number;
  total: number;
  currentPage: number;
  totalPages: number;
  pageSize: number;
  pageSizeOptions: number[];
  onPageSizeChange: (size: number) => void;
  onPrev: () => void;
  onNext: () => void;
  /** Label for "Records/Data/Menampilkan" prefix on the left (e.g. "Data", "Records") */
  recordsLabel: string;
  /** Label for "of/dari" */
  ofLabel: string;
  /** Label for "Page/Halaman" */
  pageLabel: string;
  /** Label for "Show/Tampilkan" */
  showLabel: string;
  /** Label for "rows/baris/Baris" */
  rowsLabel: string;
}

export const PaginationToolbar: React.FC<PaginationToolbarProps> = ({
  startRow,
  endRow,
  total,
  currentPage,
  totalPages,
  pageSize,
  pageSizeOptions,
  onPageSizeChange,
  onPrev,
  onNext,
  recordsLabel,
  ofLabel,
  pageLabel,
  showLabel,
  rowsLabel,
}) => {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-transparent border-b border-slate-200/60 dark:border-white/10">
      <div className="text-[11px] font-mono">
        {recordsLabel}: <span className="font-bold text-blue-600 dark:text-blue-400">{startRow} - {endRow}</span> {ofLabel} {total}
        <span className="mx-2">|</span>
        {pageLabel} <span className="font-bold text-blue-600 dark:text-blue-400">{currentPage}</span> {ofLabel} {totalPages}
      </div>
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5 text-[10px] font-semibold">
          <span>{showLabel}</span>
          <CustomSelect
            options={pageSizeOptions.map((s) => ({ value: String(s), label: String(s) }))}
            value={String(pageSize)}
            onChange={(val) => onPageSizeChange(Number(val))}
            className="!w-auto"
            triggerClassName="!px-2.5 !py-1 !w-auto"
          />
          <span>{rowsLabel}</span>
        </div>
        <div className="flex items-center border rounded overflow-hidden border-slate-300/60 dark:border-white/15">
          <button
            onClick={onPrev}
            disabled={currentPage <= 1}
            className="glass-btn-secondary px-2 py-1.5 disabled:opacity-30 transition-colors border-r border-slate-300/60 dark:border-white/15"
          >
            <ChevronLeft size={14} />
          </button>
          <div className="px-3 py-1.5 text-[11px] font-bold bg-transparent">
            {currentPage} / {totalPages}
          </div>
          <button
            onClick={onNext}
            disabled={currentPage >= totalPages}
            className="glass-btn-secondary px-2 py-1.5 disabled:opacity-30 transition-colors border-l border-slate-300/60 dark:border-white/15"
          >
            <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
};

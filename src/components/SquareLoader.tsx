import React from 'react';
import './SquareLoader.css';

/*
 * From Uiverse.io by elijahgummer - @url:`https://uiverse.io/elijahgummer/sour-earwig-21`
 * MIT License, Copyright (c) elijahgummer (Elijah W Gummer)
 * Adapted to React (Blue Accent) for MRO Frontend
 */

interface SquareLoaderProps {
  label?: string;
}

const SquareLoader: React.FC<SquareLoaderProps> = ({ label }) => {
  return (
    <div className="flex flex-col items-center justify-center gap-3">
      <div className="mro-square-loader" aria-label={label || 'Loading...'}>
        <div className="mro-square-loader__box" aria-hidden="true">
          <svg viewBox="0 0 50 50" width="50" height="50" fill="none" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round">
            <rect x="5" y="5" width="40" height="40" rx="2" />
          </svg>
        </div>
      </div>
      {label && <span className="text-[11px] font-bold uppercase tracking-widest text-blue-600 animate-pulse">{label}</span>}
    </div>
  );
};

export { SquareLoader };
export type { SquareLoaderProps };

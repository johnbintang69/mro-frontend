import React from 'react';
import { SquareLoader } from './SquareLoader';

interface TableLoadingRowProps {
  colSpan: number;
  label?: string;
}

export const TableLoadingRow: React.FC<TableLoadingRowProps> = ({ colSpan, label }) => {
  return (
    <tr>
      <td colSpan={colSpan} className="px-4 py-16 text-center">
        <div className="flex flex-col items-center justify-center gap-3">
          <SquareLoader label={label || 'Loading...'} />
        </div>
      </td>
    </tr>
  );
};

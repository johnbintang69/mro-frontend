import React, { useEffect, useMemo, useState } from 'react';
import { ClipboardList, Package, Boxes, Layers } from 'lucide-react';
import { mroApi, type MroRecord } from '../services/mroApi';

interface DashboardSummaryProps {
  lang: 'ID' | 'EN' | 'CN';
  theme: 'light' | 'dark';
  mroRecords: MroRecord[];
}

const DASH_LABELS = {
  ID: {
    totalTx: 'Total Transaksi',
    totalQty: 'Total Kuantitas Keluar',
    totalItems: 'Total Jenis Item',
    totalCats: 'Total Kategori',
  },
  EN: {
    totalTx: 'Total Transactions',
    totalQty: 'Total Issued Quantity',
    totalItems: 'Total Item Types',
    totalCats: 'Total Categories',
  },
  CN: {
    totalTx: '总交易数',
    totalQty: '总出库数量',
    totalItems: '物料种类数',
    totalCats: '总类别数',
  },
} as const;

export const DashboardSummary: React.FC<DashboardSummaryProps> = ({ lang, theme, mroRecords }) => {
  const isDarkMode = theme === 'dark';
  const [masterItems, setMasterItems] = useState<Record<string, any>>(() => mroApi.getMasterItems());
  useEffect(() => {
    const refresh = () => setMasterItems(mroApi.getMasterItems());
    const onStorage = (e: StorageEvent) => { if (e.key === 'mro-master-items-v13') refresh(); };
    window.addEventListener('mro-master-updated', refresh);
    window.addEventListener('mro-master-items-updated', refresh);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('mro-master-updated', refresh);
      window.removeEventListener('mro-master-items-updated', refresh);
      window.removeEventListener('storage', onStorage);
    };
  }, []);
  const t = DASH_LABELS[lang];

  const totalTx = mroRecords.length;
  const totalQty = mroRecords.reduce((sum, r) => sum + (Number(r.qty) || 0), 0);
  const uniqueItems = new Set(mroRecords.map(r => r.itemNo)).size;
  const uniqueCats = new Set(
    mroRecords.map(r => masterItems[r.itemNo]?.category).filter((c): c is string => Boolean(c))
  ).size;

  const cardCls = 'rounded-xl p-5 border shadow-sm flex items-center gap-4';
  const iconCls = 'p-3 rounded-lg flex-shrink-0';

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <div className={cardCls} style={{ backgroundColor: 'var(--color-bg-card)', borderColor: 'var(--color-border)' }}>
        <div className={`${iconCls} ${isDarkMode ? 'bg-blue-500/10 text-blue-400' : 'bg-blue-50 text-blue-600'}`}>
          <ClipboardList size={24} />
        </div>
        <div>
          <div className="text-[10px] font-bold uppercase tracking-wider opacity-60">{t.totalTx}</div>
          <div className="text-2xl font-bold">{totalTx}</div>
        </div>
      </div>

      <div className={cardCls} style={{ backgroundColor: 'var(--color-bg-card)', borderColor: 'var(--color-border)' }}>
        <div className={`${iconCls} ${isDarkMode ? 'bg-emerald-500/10 text-emerald-400' : 'bg-emerald-50 text-emerald-600'}`}>
          <Package size={24} />
        </div>
        <div>
          <div className="text-[10px] font-bold uppercase tracking-wider opacity-60">{t.totalQty}</div>
          <div className="text-2xl font-bold">{totalQty.toLocaleString()}</div>
        </div>
      </div>

      <div className={cardCls} style={{ backgroundColor: 'var(--color-bg-card)', borderColor: 'var(--color-border)' }}>
        <div className={`${iconCls} ${isDarkMode ? 'bg-amber-500/10 text-amber-400' : 'bg-amber-50 text-amber-600'}`}>
          <Boxes size={24} />
        </div>
        <div>
          <div className="text-[10px] font-bold uppercase tracking-wider opacity-60">{t.totalItems}</div>
          <div className="text-2xl font-bold">{uniqueItems}</div>
        </div>
      </div>

      <div className={cardCls} style={{ backgroundColor: 'var(--color-bg-card)', borderColor: 'var(--color-border)' }}>
        <div className={`${iconCls} ${isDarkMode ? 'bg-purple-500/10 text-purple-400' : 'bg-purple-50 text-purple-600'}`}>
          <Layers size={24} />
        </div>
        <div>
          <div className="text-[10px] font-bold uppercase tracking-wider opacity-60">{t.totalCats}</div>
          <div className="text-2xl font-bold">{uniqueCats}</div>
        </div>
      </div>
    </div>
  );
};

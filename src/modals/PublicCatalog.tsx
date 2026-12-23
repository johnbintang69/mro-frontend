import React, { useEffect, useMemo, useState } from 'react';
import { History, SearchX } from 'lucide-react';
import { PaginationToolbar } from '../components/PaginationToolbar';
import { SquareLoader } from '../components/SquareLoader';
import { mroApi } from '../services/mroApi';

interface PublicCatalogProps {
  lang: 'ID' | 'EN' | 'CN';
  theme: 'light' | 'dark';
  mroRecords: import('../services/mroApi').MroRecord[];
}

type LotFilter = boolean;

const LABELS = {
  ID: {
      title: 'Daftar Master Item MRO',
      subtitle: 'Tampilan publik (read-only) master data item MRO',
      itemNo: 'Material No / Item No',
      itemNoPh: 'Cari material no, nama EN, atau nama CN...',
      colNo: 'No',
      colItemNo: 'Item No',
      colDescription: 'Description (CN / EN)',
      colUom: 'Unit of Measure',
      colLotControl: 'LOT Control',
      reset: 'Reset',
      lotOn: 'LOT Control: AKTIF',
      lotOff: 'LOT Control: SEMUA',
      show: 'Tampilkan',
      rows: 'Baris',
      page: 'Halaman',
      of: 'dari',
      records: 'Menampilkan',
      noData: 'Belum ada pencarian.',
      noDataHint: 'Ketik kata kunci di atas atau pilih LOT Control untuk mencari item.',
      noResults: 'Item tidak ditemukan.',
      noResultsHint: 'Coba ubah kata kunci atau toggle LOT Control.',
    },
    EN: {
      title: 'MRO Master Item Catalog',
      subtitle: 'Public read-only view of MRO master items',
      itemNo: 'Material No / Item No',
      itemNoPh: 'Search material no, EN name, or CN name...',
      colNo: 'No',
      colItemNo: 'Item No',
      colDescription: 'Description (CN / EN)',
      colUom: 'Unit of Measure',
      colLotControl: 'LOT Control',
      reset: 'Reset',
      lotOn: 'LOT Control: ON',
      lotOff: 'LOT Control: ALL',
      show: 'Show',
      rows: 'Rows',
      page: 'Page',
      of: 'of',
      records: 'Showing',
      noData: 'No search yet.',
      noDataHint: 'Type a keyword above or select LOT Control to look up items.',
      noResults: 'Item not found.',
      noResultsHint: 'Try changing the keyword or LOT Control toggle.',
    },
    CN: {
      title: 'MRO 物料主数据目录',
      subtitle: 'MRO 物料主数据公开只读视图',
      itemNo: '物料编号 / Item No',
      itemNoPh: '搜索物料编号、英文名或中文名...',
      colNo: '序号',
      colItemNo: '物料编号',
      colDescription: '描述 (中文 / 英文)',
      colUom: '单位',
      colLotControl: '批次控制',
      reset: '重置',
      lotOn: '批次管理: ON',
      lotOff: '批次管理: 全部',
      show: '显示',
      rows: '行',
      page: '页',
      of: '共',
      records: '显示',
      noData: '尚未搜索。',
      noDataHint: '请在上方输入关键词或选择批次管理以查询物料。',
      noResults: '未找到物料。',
      noResultsHint: '请尝试更改关键词或批次管理筛选。',
    },
  } as const;

export const PublicCatalog: React.FC<PublicCatalogProps> = ({ lang, theme, mroRecords }) => {
  const isDarkMode = theme === 'dark';
  const [pageSize, setPageSize] = useState(25);
  const [currentPage, setCurrentPage] = useState(1);
  const [keyword, setKeyword] = useState('');
  const [lotFilter, setLotFilter] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState(false);
  const [masterItems, setMasterItems] = useState<Record<string, any>>(() => mroApi.getMasterItems());
  const [localRecords, setLocalRecords] = useState(mroRecords);

  useEffect(() => { setLocalRecords(mroRecords); }, [mroRecords]);

  useEffect(() => {
    const refresh = () => {
      const latest = mroApi.getMasterItems();
      setMasterItems(latest);
      setLocalRecords(prev => prev.map(r => mroApi && typeof (mroApi as any).enrichRecordWithMaster === 'function'
        ? (mroApi as any).enrichRecordWithMaster(r, latest)
        : r));
      mroApi.listRecords().then(recs => setLocalRecords(recs)).catch(() => {});
    };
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

  const t = LABELS[lang];

  const triggerLoading = () => {
    setIsLoading(true);
    setTimeout(() => setIsLoading(false), 350);
  };

  const isActiveQuery = keyword.trim() !== '' || lotFilter;

  // Live filter: keyword matches Item No / EN / CN description AND LOT Control toggle (AND logic)
  const filteredItems = useMemo(() => {
    if (!isActiveQuery) return [];
    const q = keyword.trim().toLowerCase();
    return Object.entries(masterItems)
      .filter(([code, item]) => {
        const keywordOk = !q
          || code.toLowerCase().includes(q)
          || (item.itemNo || '').toLowerCase().includes(q)
          || (item.nameEN || item.nameID || '').toLowerCase().includes(q)
          || (item.nameCN || '').toLowerCase().includes(q);
        const lotControlled = item.lotControlled === true || item.lotControl === true;
        const lotOk = !lotFilter || lotControlled;
        return keywordOk && lotOk;
      })
      .map(([code, item]) => ({ code, item }));
  }, [masterItems, keyword, lotFilter, isActiveQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / pageSize));
  const startRow = filteredItems.length === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endRow = Math.min(currentPage * pageSize, filteredItems.length);
  const pagedItems = filteredItems.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const handleReset = () => {
    setKeyword('');
    setLotFilter(false);
    setCurrentPage(1);
    triggerLoading();
  };

  return (
    <div className="space-y-4">
      {/* Search & Filter Card */}
      <div className="glass-surface rounded-xl p-5 border relative z-30" style={{ borderColor: 'var(--color-border)' }}>
        <h2 className="text-base font-bold mb-1">{t.title}</h2>
        <p className="text-[11px] mb-4" style={{ color: 'var(--color-text-secondary)' }}>{t.subtitle}</p>

        <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-2 mt-4">
          <input
            type="text"
            placeholder={t.itemNoPh}
            value={keyword}
            onChange={e => { setKeyword(e.target.value); setCurrentPage(1); }}
            className="glass-input flex-1 min-w-0 rounded-lg px-3 py-2 text-xs border focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-blue-500"
          />

          {/* LOT Control pill toggle */}
          <div className="inline-flex items-stretch shrink-0 self-start lg:self-auto">
            <button
              type="button"
              onClick={() => { setLotFilter(!lotFilter); setCurrentPage(1); }}
              className={`inline-flex items-center justify-center gap-2 h-9 px-3 rounded-lg border transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-blue-500 ${
                lotFilter
                  ? 'bg-blue-50/90 dark:bg-blue-500/20 border border-blue-300/80 dark:border-blue-400/50 text-blue-700 dark:text-blue-200'
                  : 'bg-white/60 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-600/50 text-slate-600 dark:text-slate-500'
              }`}
              title={lotFilter ? 'Turn OFF' : 'Turn ON'}
            >
              <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${lotFilter ? 'bg-blue-700 dark:bg-blue-400' : 'bg-slate-300 dark:bg-slate-500'}`}></span>
              <span className="text-xs font-bold whitespace-nowrap">{lotFilter ? t.lotOn : t.lotOff}</span>
            </button>
          </div>

          <button
            onClick={handleReset}
            className="glass-btn-secondary inline-flex items-center justify-center gap-1.5 px-3 h-9 rounded-lg border transition-colors shrink-0"
            title={t.reset}
          >
            <History size={16} /> {t.reset}
          </button>
        </div>
      </div>

      {/* Table Card — Toolbar Pagination + Tabel dalam 1 container glass */}
      <div className="glass-surface rounded-2xl overflow-hidden relative z-10" style={{ borderColor: 'var(--color-border)' }}>
        {/* Pagination Bar (Top) */}
        <PaginationToolbar
          startRow={startRow}
          endRow={endRow}
          total={filteredItems.length}
          currentPage={currentPage}
          totalPages={totalPages}
          pageSize={pageSize}
          pageSizeOptions={[10, 25, 50, 100]}
          onPageSizeChange={(size) => { setPageSize(size); setCurrentPage(1); triggerLoading(); }}
          onPrev={() => setCurrentPage(Math.max(1, currentPage - 1))}
          onNext={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
          recordsLabel={t.records}
          ofLabel={t.of}
          pageLabel={t.page}
          showLabel={t.show}
          rowsLabel={t.rows}
        />

        <div className="relative overflow-auto max-h-[68vh] table-scrollbar">
          {isLoading && (
            <div className={`absolute inset-0 z-40 flex items-center justify-center backdrop-blur-[1px] ${isDarkMode ? 'bg-slate-900/60' : 'bg-white/75'}`}>
              <SquareLoader label={lang === 'ID' ? 'Memuat data...' : lang === 'CN' ? '加载数据中...' : 'Loading data...'} />
            </div>
          )}
          <table className="w-full text-xs border-separate border-spacing-0 min-w-[900px]">
            <thead className="text-[11px] font-bold uppercase tracking-wider">
              <tr>
                <th className="sticky top-0 left-0 z-30 px-4 py-3.5 text-center whitespace-nowrap glass-table-head border-b border-slate-300 dark:border-neutral-700">{t.colNo}</th>
                <th className="sticky top-0 z-20 px-4 py-3.5 text-left whitespace-nowrap glass-table-head border-b border-slate-300 dark:border-neutral-700">{t.colItemNo}</th>
                <th className="sticky top-0 z-20 px-4 py-3.5 text-left min-w-[300px] glass-table-head border-b border-slate-300 dark:border-neutral-700">{t.colDescription}</th>
                <th className="sticky top-0 z-20 px-4 py-3.5 text-center whitespace-nowrap glass-table-head border-b border-slate-300 dark:border-neutral-700">{t.colUom}</th>
                <th className="sticky top-0 z-20 px-4 py-3.5 text-center whitespace-nowrap glass-table-head border-b border-slate-300 dark:border-neutral-700">{t.colLotControl}</th>
              </tr>
            </thead>
            <tbody className="[&>tr>td]:border-b [&>tr>td]:border-slate-200 dark:[&>tr>td]:border-neutral-800">
              {!isActiveQuery ? (
                <tr>
                  <td colSpan={5} className="px-4 py-12">
                    <div className="flex flex-col items-center justify-center gap-2 text-center">
                      <div className="w-12 h-12 rounded-full bg-slate-100/70 glass-pill border border-slate-200/70 dark:border-white/15 flex items-center justify-center text-slate-400 dark:text-neutral-500">
                        <SearchX size={22} />
                      </div>
                      <span className="text-sm font-medium text-slate-700 dark:text-neutral-200">{t.noData}</span>
                      <span className="text-xs text-slate-500 dark:text-neutral-400">{t.noDataHint}</span>
                    </div>
                  </td>
                </tr>
              ) : filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-12">
                    <div className="flex flex-col items-center justify-center gap-2 text-center">
                      <div className="w-12 h-12 rounded-full bg-slate-100/70 glass-pill border border-slate-200/70 dark:border-white/15 flex items-center justify-center text-slate-400 dark:text-neutral-500">
                        <SearchX size={22} />
                      </div>
                      <span className="text-sm font-medium text-slate-700 dark:text-neutral-200">{t.noResults}</span>
                      <span className="text-xs text-slate-500 dark:text-neutral-400">{t.noResultsHint}</span>
                      <button onClick={handleReset} className="glass-btn-secondary mt-2 inline-flex items-center gap-1.5 px-3 h-8 rounded-lg text-xs font-semibold border border-slate-300 dark:border-neutral-700 transition-colors">
                        <History size={13} /> {t.reset}
                      </button>
                    </div>
                  </td>
                </tr>
              ) : pagedItems.map(({ code, item }, i) => {
                const lotControlled = item.lotControlled === true || item.lotControl === true;
                const lotBadge = lotControlled ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 border border-emerald-300/50 dark:border-emerald-700/50">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Yes
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300 border border-rose-300/50 dark:border-rose-700/50">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500" /> No
                  </span>
                );

                return (
                  <tr key={code} className="hover:bg-white/45 dark:hover:bg-white/[0.07] transition-colors">
                    <td className="sticky left-0 z-10 px-4 py-3.5 text-center whitespace-nowrap align-middle font-mono bg-transparent" style={{ color: 'var(--color-text-secondary)' }}>
                      {startRow + i}
                    </td>
                    <td className="px-4 py-3.5 text-left whitespace-nowrap align-middle font-mono font-bold" style={{ color: 'var(--color-text-link)' }}>
                      {code}
                    </td>
                    <td className="px-4 py-3.5 text-left min-w-[300px] align-middle">
                      <div className="font-medium" style={{ color: 'var(--color-text-primary)' }}>
                        [EN] {item.nameEN || item.nameID || code}
                      </div>
                      <div className="text-[10px]" style={{ color: 'var(--color-text-secondary)' }}>
                        [CN] {item.nameCN || '— [CN] belum diisi —'}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-center align-middle font-mono font-semibold" style={{ color: 'var(--color-text-secondary)' }}>
                      {(() => {
                        const cn = item.cn_uom || '';
                        const en = item.en_uom || item.uom || '';
                        if (cn && en) return `${cn} / ${en}`;
                        return cn || en || '—';
                      })()}
                    </td>
                    <td className="px-4 py-3.5 text-center align-middle">{lotBadge}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
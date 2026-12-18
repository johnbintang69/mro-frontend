import React, { useEffect, useMemo, useState } from 'react';
import { Search, ChevronLeft, ChevronRight, History } from 'lucide-react';
import { SquareLoader } from '../components/SquareLoader';
import { mroApi, resolveItemName } from '../services/mroApi';
import { ITEM_CATEGORY_LABELS } from '../data/itemCategoryReference';
import { DashboardSummary } from '../components/DashboardSummary';
import { CustomDatePicker } from '../components/CustomDatePicker';

interface PublicCatalogProps {
  lang: 'ID' | 'EN' | 'CN';
  theme: 'light' | 'dark';
  mroRecords: import('../services/mroApi').MroRecord[];
}

const LABELS = {
  ID: {
    title: 'Daftar Transaksi Pengeluaran MRO',
    subtitle: 'Tampilan publik (read-only) data pengeluaran MRO',
    fromDate: 'Dari Tanggal',
    toDate: 'Sampai Tanggal',
    issuedNo: 'No. Pengeluaran',
    issuedNoPh: 'Cari no. pengeluaran (mis. ISS-...)',
    itemNo: 'Kode Barang',
    itemNoPh: 'Cari kode barang...',
    category: 'Kategori Barang',
    all: 'Semua',
    btnFind: 'Cari',
    reset: 'Reset',
    no: 'No',
    colIssuedNo: 'No. Pengeluaran',
    colIssuedDate: 'Tgl. Pengeluaran',
    colItemNo: 'Kode Barang',
    colItemName: 'Nama Barang',
    colCategory: 'Kategori Barang',
    colUom: 'Satuan',
    colQty: 'Jumlah',
    found: 'transaksi ditemukan',
    show: 'Tampilkan',
    rows: 'Baris',
    go: 'hal',
    of: 'dari',
    records: 'Menampilkan',
    noData: 'Tidak ada data transaksi.',
  },
  EN: {
    title: 'MRO Expenditure Transaction List',
    subtitle: 'Public read-only view of MRO expenditure transactions',
    fromDate: 'From Date',
    toDate: 'To Date',
    issuedNo: 'Issued No.',
    issuedNoPh: 'Search issued no. (e.g. ISS-...)',
    itemNo: 'Item No.',
    itemNoPh: 'Search item code...',
    category: 'Item Category',
    all: 'All',
    btnFind: 'Find',
    reset: 'Reset',
    no: 'No',
    colIssuedNo: 'Issued no.',
    colIssuedDate: 'Issued date',
    colItemNo: 'Item no.',
    colItemName: 'Item name',
    colCategory: 'Item category',
    colUom: 'Unit of measure',
    colQty: 'Quantity',
    found: 'transactions found',
    show: 'Show',
    rows: 'rows',
    go: 'page',
    of: 'of',
    records: 'Showing',
    noData: 'No transaction data.',
  },
  CN: {
    title: 'MRO 出库交易清单',
    subtitle: 'MRO 出库交易公开只读视图',
    fromDate: '起始日期',
    toDate: '结束日期',
    issuedNo: '出库单号',
    issuedNoPh: '搜索出库单号 (例: ISS-...)',
    itemNo: '物料代码',
    itemNoPh: '搜索物料代码...',
    category: '物料类别',
    all: '全部',
    btnFind: '查询',
    reset: '重置',
    no: '序号',
    colIssuedNo: '出库单号',
    colIssuedDate: '出库日期',
    colItemNo: '物料代码',
    colItemName: '物料名称',
    colCategory: '物料类别',
    colUom: '单位',
    colQty: '数量',
    found: '条记录',
    show: '显示',
    rows: '行',
    go: '页',
    of: '共',
    records: '显示',
    noData: '暂无交易数据。',
  },
} as const;

export const PublicCatalog: React.FC<PublicCatalogProps> = ({ lang, theme, mroRecords }) => {
  const isDarkMode = theme === 'dark';
  const [pageSize, setPageSize] = useState(25);
  const [currentPage, setCurrentPage] = useState(1);
  const [draftFilters, setDraftFilters] = useState({ from: '', to: '', issuedNo: '', itemNo: '', category: 'ALL' });
  const [appliedFilters, setAppliedFilters] = useState({ from: '', to: '', issuedNo: '', itemNo: '', category: 'ALL' });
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
      // fallback: if enrich not exposed, reload records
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

  const categories = useMemo(
    () => Array.from(new Set(Object.values(masterItems).map((i: any) => i.category))).sort(),
    []
  );

  const filteredRecords = useMemo(() => {
    return localRecords.filter(rec => {
      const item = masterItems[rec.itemNo];
      const fromOk = !appliedFilters.from || rec.date >= appliedFilters.from;
      const toOk = !appliedFilters.to || rec.date <= appliedFilters.to;
      const issuedOk = !appliedFilters.issuedNo || rec.issuedNo.toLowerCase().includes(appliedFilters.issuedNo.toLowerCase());
      const itemNoOk = !appliedFilters.itemNo || rec.itemNo.toLowerCase().includes(appliedFilters.itemNo.toLowerCase());
      const catOk = appliedFilters.category === 'ALL' || (item?.category === appliedFilters.category);
      return fromOk && toOk && issuedOk && itemNoOk && catOk;
    });
  }, [localRecords, appliedFilters, masterItems]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / pageSize));
  const startRow = filteredRecords.length === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endRow = Math.min(currentPage * pageSize, filteredRecords.length);
  const pagedRecords = filteredRecords.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const handleApplyFilter = () => {
    setAppliedFilters({ ...draftFilters });
    setCurrentPage(1);
    triggerLoading();
  };

  const handleResetFilter = () => {
    setDraftFilters({ from: '', to: '', issuedNo: '', itemNo: '', category: 'ALL' });
    setAppliedFilters({ from: '', to: '', issuedNo: '', itemNo: '', category: 'ALL' });
    setCurrentPage(1);
    triggerLoading();
  };

  const inputStyle = {
    borderColor: 'var(--color-border)',
    backgroundColor: 'var(--color-bg-page)',
    color: 'var(--color-text-primary)',
  } as const;

  return (
    <div className="space-y-4">
      {/* Dashboard KPI Cards */}
      <DashboardSummary lang={lang} theme={theme} mroRecords={mroRecords} />

            {/* Search & Filter Card */}
            <div className="rounded-xl p-5 border shadow-sm"
                 style={{ backgroundColor: 'var(--color-bg-card)', borderColor: 'var(--color-border)' }}>
              <h2 className="text-base font-bold mb-1">{t.title}</h2>
              <p className="text-[11px] mb-4" style={{ color: 'var(--color-text-secondary)' }}>{t.subtitle}</p>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider block" style={{ color: 'var(--color-text-secondary)' }}>{t.fromDate}</label>
                  <CustomDatePicker
                    value={draftFilters.from}
                    onChange={(val) => setDraftFilters(p => ({ ...p, from: val }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider block" style={{ color: 'var(--color-text-secondary)' }}>{t.toDate}</label>
                  <CustomDatePicker
                    value={draftFilters.to}
                    onChange={(val) => setDraftFilters(p => ({ ...p, to: val }))}
                  />
                </div>
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-wider block" style={{ color: 'var(--color-text-secondary)' }}>{t.issuedNo}</label>
            <input type="text" value={draftFilters.issuedNo} placeholder={t.issuedNoPh}
                   onChange={e => setDraftFilters(p => ({ ...p, issuedNo: e.target.value }))}
                   className="w-full rounded-lg px-3 py-2 text-xs border focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                   style={inputStyle} />
          </div>
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-wider block" style={{ color: 'var(--color-text-secondary)' }}>{t.itemNo}</label>
            <input type="text" value={draftFilters.itemNo} placeholder={t.itemNoPh}
                   onChange={e => setDraftFilters(p => ({ ...p, itemNo: e.target.value }))}
                   className="w-full rounded-lg px-3 py-2 text-xs border focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                   style={inputStyle} />
          </div>
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-wider block" style={{ color: 'var(--color-text-secondary)' }}>{t.category}</label>
            <select value={draftFilters.category}
                    onChange={e => setDraftFilters(p => ({ ...p, category: e.target.value }))}
                    className="w-full rounded-lg px-3 py-2 text-xs border focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                    style={inputStyle}>
              <option value="ALL">{t.all}</option>
              {categories.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2 mt-4">
          <button onClick={handleApplyFilter}
                  className="inline-flex items-center gap-2 px-4 h-9 rounded-lg text-xs font-bold text-white transition-colors"
                  style={{ backgroundColor: '#5CB85C' }}>
            <Search size={14} />
            {t.btnFind}
          </button>
          <button onClick={handleResetFilter}
                  className="inline-flex items-center justify-center px-3 h-9 rounded-lg border transition-colors"
                  style={{ backgroundColor: isDarkMode ? 'var(--color-bg-card)' : 'var(--color-bg-page)', color: 'var(--color-text-primary)', borderColor: 'var(--color-border)' }}
                  title={t.reset}>
            <History size={16} />
          </button>
        </div>
      </div>

      {/* Table Card */}
      <div className="rounded-xl p-5 border shadow-sm"
           style={{ backgroundColor: 'var(--color-bg-card)', borderColor: 'var(--color-border)' }}>
        <div className="text-[11px] font-bold mb-3" style={{ color: 'var(--color-text-secondary)' }}>
          {filteredRecords.length} {t.found}
        </div>

        {/* Pagination Bar (Top) */}
        <div className={`flex flex-wrap items-center justify-between gap-3 mb-3 px-4 py-2.5 rounded-xl border ${isDarkMode ? 'bg-neutral-900/80 border-neutral-800 text-neutral-400' : 'bg-slate-50 border-slate-200 text-slate-600'}`}>
          <div className="text-[11px] font-mono">
            {t.records} <span className={`font-bold ${isDarkMode ? 'text-blue-400' : 'text-blue-600'}`}>{startRow} - {endRow}</span> {t.of} {filteredRecords.length}
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold">
              <span>{t.show}</span>
              <select value={pageSize} onChange={e => { setPageSize(Number(e.target.value)); setCurrentPage(1); triggerLoading(); }}
                      className={`rounded px-1.5 py-0.5 border text-xs focus:outline-none focus-visible:ring-1 focus-visible:ring-blue-500 ${isDarkMode ? 'bg-neutral-800 border-neutral-700 text-neutral-100' : 'bg-white border-slate-300 text-slate-900'}`}>
                {[10, 25, 50, 100].map(s => <option key={s} value={s}>{s}</option>)}
              </select>
              <span>{t.rows}</span>
            </div>
            <div className={`flex items-center border rounded overflow-hidden ${isDarkMode ? 'border-neutral-700' : 'border-slate-300'}`}>
              <button onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                      disabled={currentPage === 1}
                      className={`px-2 py-1.5 disabled:opacity-30 transition-colors border-r ${isDarkMode ? 'border-neutral-700 hover:bg-neutral-800' : 'border-slate-300 hover:bg-slate-100'}`}>
                <ChevronLeft size={14} />
              </button>
              <div className={`px-3 py-1.5 text-[11px] font-bold ${isDarkMode ? 'bg-neutral-800 text-neutral-100' : 'bg-white text-slate-900'}`}>
                {currentPage} {t.go} {totalPages}
              </div>
              <button onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                      disabled={currentPage >= totalPages}
                      className={`px-2 py-1.5 disabled:opacity-30 transition-colors border-l ${isDarkMode ? 'border-neutral-700 hover:bg-neutral-800' : 'border-slate-300 hover:bg-slate-100'}`}>
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </div>

        <div className="relative overflow-auto max-h-[68vh] rounded-t-xl border border-slate-200 dark:border-neutral-800 table-scrollbar">
          {isLoading && (
            <div className={`absolute inset-0 z-40 flex items-center justify-center backdrop-blur-[1px] ${isDarkMode ? 'bg-neutral-900/75' : 'bg-white/75'}`}>
              <SquareLoader label={lang === 'ID' ? 'Memuat data...' : lang === 'CN' ? '加载数据中...' : 'Loading data...'} />
            </div>
          )}
          <table className="w-full text-xs border-separate border-spacing-0 min-w-[1100px]">
            <thead className="text-[11px] font-bold uppercase tracking-wider">
              <tr>
                <th className="sticky top-0 left-0 z-30 px-4 py-3.5 text-center whitespace-nowrap bg-[#1e4068] text-white dark:bg-neutral-800 dark:text-neutral-100 border-b border-slate-300 dark:border-neutral-700">{t.no}</th>
                <th className="sticky top-0 z-20 px-4 py-3.5 text-left whitespace-nowrap bg-[#1e4068] text-white dark:bg-neutral-800 dark:text-neutral-100 border-b border-slate-300 dark:border-neutral-700">{t.colIssuedNo}</th>
                <th className="sticky top-0 z-20 px-4 py-3.5 text-left whitespace-nowrap bg-[#1e4068] text-white dark:bg-neutral-800 dark:text-neutral-100 border-b border-slate-300 dark:border-neutral-700">{t.colIssuedDate}</th>
                <th className="sticky top-0 z-20 px-4 py-3.5 text-left whitespace-nowrap bg-[#1e4068] text-white dark:bg-neutral-800 dark:text-neutral-100 border-b border-slate-300 dark:border-neutral-700">{t.colItemNo}</th>
                <th className="sticky top-0 z-20 px-4 py-3.5 text-left min-w-[260px] bg-[#1e4068] text-white dark:bg-neutral-800 dark:text-neutral-100 border-b border-slate-300 dark:border-neutral-700">{t.colItemName}</th>
                <th className="sticky top-0 z-20 px-4 py-3.5 text-left whitespace-nowrap bg-[#1e4068] text-white dark:bg-neutral-800 dark:text-neutral-100 border-b border-slate-300 dark:border-neutral-700">{t.colCategory}</th>
                <th className="sticky top-0 z-20 px-4 py-3.5 text-center whitespace-nowrap bg-[#1e4068] text-white dark:bg-neutral-800 dark:text-neutral-100 border-b border-slate-300 dark:border-neutral-700">{t.colUom}</th>
                <th className="sticky top-0 z-20 px-4 py-3.5 text-right whitespace-nowrap tabular-nums bg-[#1e4068] text-white dark:bg-neutral-800 dark:text-neutral-100 border-b border-slate-300 dark:border-neutral-700">{t.colQty}</th>
              </tr>
            </thead>
            <tbody className="[&>tr>td]:border-b [&>tr>td]:border-slate-200 dark:[&>tr>td]:border-neutral-800">
              {pagedRecords.length > 0 ? pagedRecords.map((rec, i) => {
                const item = masterItems[rec.itemNo];
                const nameId = resolveItemName(item, 'ID', rec.itemNo);
                const nameEn = resolveItemName(item, 'EN', rec.itemNo);
                const nameCn = resolveItemName(item, 'CN', rec.itemNo);
                return (
                  <tr key={rec.id} className={`${isDarkMode ? 'hover:bg-neutral-800/50' : 'hover:bg-slate-50'}`}>
                    <td className={`sticky left-0 z-10 px-4 py-3.5 text-left whitespace-nowrap align-middle font-mono ${isDarkMode ? 'bg-neutral-900' : 'bg-white'}`} style={{ color: 'var(--color-text-secondary)' }}>
                      {startRow + i}
                    </td>
                    <td className="px-4 py-3.5 text-left whitespace-nowrap align-middle font-mono font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                      {rec.issuedNo}
                    </td>
                    <td className="px-4 py-3.5 text-left whitespace-nowrap align-middle font-mono" style={{ color: 'var(--color-text-secondary)' }}>
                      {rec.date}
                    </td>
                    <td className="px-4 py-3.5 text-left whitespace-nowrap align-middle font-mono font-bold" style={{ color: 'var(--color-text-link)' }}>
                      {rec.itemNo}
                    </td>
                    <td className="px-4 py-3.5 text-left min-w-[260px] align-middle">
                      <div className="font-medium" style={{ color: 'var(--color-text-primary)' }}>
                        [EN] {item?.nameEN || item?.nameID || rec.itemNo}
                      </div>
                      <div className="text-[10px]" style={{ color: 'var(--color-text-secondary)' }}>
                        [CN] {item?.nameCN || '— [CN] belum diisi —'}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-left align-middle">
                      {(() => {
                        const code = item?.item_category || (typeof item?.category === 'string' && item.category.startsWith('IC') ? item.category : '');
                        const cat = code ? ITEM_CATEGORY_LABELS[code] : null;
                        if (cat) {
                          return (
                            <div className="flex flex-col leading-tight">
                              <span className="font-medium" style={{ color: 'var(--color-text-primary)' }}>{cat.ref} - {cat.EN}</span>
                              <span className="text-[10px]" style={{ color: 'var(--color-text-secondary)' }}>{cat.CN}</span>
                            </div>
                          );
                        }
                        return <span style={{ color: 'var(--color-text-secondary)' }}>{item?.category ?? '—'}</span>;
                      })()}
                    </td>
                    <td className="px-4 py-3.5 text-center font-mono font-semibold" style={{ color: 'var(--color-text-secondary)' }}>
                      {(() => {
                        const cn = item?.cn_uom || '';
                        const en = item?.en_uom || rec.uom || item?.uom || '';
                        if (cn && en) return `${cn} / ${en}`;
                        return cn || en || '—';
                      })()}
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap tabular-nums align-middle font-mono font-bold" style={{ color: 'var(--color-text-primary)' }}>
                      {rec.qty}
                    </td>
                  </tr>
                );
              }) : (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center italic" style={{ color: 'var(--color-text-secondary)' }}>
                    {t.noData}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

import React, { useState, useMemo } from 'react';
import { SearchX } from 'lucide-react';
import { Search, CheckCircle, Info, Calendar, FileText, ClipboardList, X } from 'lucide-react';
import { mroApi, resolveItemName } from '../services/mroApi';
import type { MroRecord } from '../services/mroApi';
import { CustomDatePicker } from './CustomDatePicker';
import { SquareLoader } from './SquareLoader';
import { PaginationToolbar } from './PaginationToolbar';
import { TableLoadingRow } from './TableLoadingRow';
import { CustomSelect } from './CustomSelect';

interface WasteScrapManagementProps {
  lang: 'ID' | 'EN' | 'CN';
  theme: 'light' | 'dark';
  mroRecords: MroRecord[];
  setMroRecords: React.Dispatch<React.SetStateAction<MroRecord[]>>;
  activeDept: string;
  showToast: (msg: string) => void;
}

const LABELS = {
  ID: {
    title: 'Manajemen Waste/Scrap',
    subtitle: 'Validasi outbound barang yang telah diklasifikasikan sebagai Waste/Scrap dari seluruh departemen',
    searchPlaceholder: 'Cari Item No., Nama Barang, atau No. Pengeluaran...',
    category: 'Kategori Limbah',
    all: 'Semua Kategori',
    no: 'No', dept: 'Departemen', issuedNo: 'No. Pengeluaran', itemNo: 'Item No.', itemName: 'Nama Barang',
    categoryCol: 'Kategori Limbah', uom: 'Satuan', qty: 'Jumlah', applicant: 'Pemohon', date: 'Tgl. Pengeluaran',
    action: 'Aksi', validated: 'Tervalidasi', validateBtn: 'Validasi Outbound',
    summary: 'Ringkasan Total Kuantitas per Jenis Scrap', total: 'Total', records: 'Menampilkan', show: 'Tampilkan', rows: 'Baris', go: 'hal', of: 'dari',
    ready: 'Validated / Outbound Ready', pending: 'Menunggu Validasi',
    validateSuccess: 'Validasi outbound berhasil. Transaksi dikunci.',
    accessDenied: 'Akses ditolak: hanya GA, EHS, atau ADMIN ONLY yang dapat memvalidasi outbound.',
    confirmTitle: 'Konfirmasi Validasi Outbound',
    confirmSummary: 'Ringkasan Item',
    validateDate: 'Tanggal Validasi',
    outboundRef: 'No. Referensi / Berita Acara',
    notes: 'Catatan Verifikasi Fisik',
    warning: 'Data akan dikunci secara permanen dan tidak dapat diubah lagi oleh departemen asal setelah dikonfirmasi.',
    cancel: 'Batal',
    confirm: 'Konfirmasi Validasi',
    notesPlaceholder: 'Fisik limbah sesuai dan diterima di area TPS',
    refPlaceholder: 'BA-SCRAP-2026-001',
    validatedBy: 'Divalidasi oleh',
    validatedAt: 'pada',
    noData: 'Tidak ada data transaksi.',
    loading: 'Memuat data...',
    thPick: 'Pilih',
  },
  EN: {
    title: 'Waste/Scrap Management',
    subtitle: 'Validate outbound for items classified as Waste/Scrap from all departments',
    searchPlaceholder: 'Search Item No., Item Name, or Issued No....',
    category: 'Scrap Category',
    all: 'All Categories',
    no: 'No', dept: 'Department', issuedNo: 'Issued No.', itemNo: 'Item No.', itemName: 'Item Name',
    categoryCol: 'Scrap Category', uom: 'UoM', qty: 'Quantity', applicant: 'Applicant', date: 'Issued Date',
    action: 'Action', validated: 'Validated', validateBtn: 'Validate Outbound',
    summary: 'Total Quantity Summary by Scrap Type', total: 'Total', records: 'Showing', show: 'Show', rows: 'rows', go: 'page', of: 'of',
    ready: 'Validated / Outbound Ready', pending: 'Pending Validation',
    validateSuccess: 'Outbound validation successful. Transaction locked.',
    accessDenied: 'Access denied: only GA, EHS, or ADMIN ONLY can validate outbound.',
    confirmTitle: 'Confirm Outbound Validation',
    confirmSummary: 'Item Summary',
    validateDate: 'Validation Date',
    outboundRef: 'Reference No. / Outbound Report',
    notes: 'Physical Verification Notes',
    warning: 'Data will be permanently locked and cannot be modified by the origin department after confirmation.',
    cancel: 'Cancel',
    confirm: 'Confirm Validation',
    notesPlaceholder: 'Physical waste verified and received at TPS area',
    refPlaceholder: 'BA-SCRAP-2026-001',
    validatedBy: 'Validated by',
    validatedAt: 'on',
    noData: 'No transaction data.',
    loading: 'Searching items...',
    thPick: 'Pick',
  },
  CN: {
    title: '废料/报废管理',
    subtitle: '验证所有部门分类为废料/报废的物料出库',
    searchPlaceholder: '搜索物料代码、物料名称或出库单号...',
    category: '废料类别',
    all: '全部类别',
    no: '序号', dept: '部门', issuedNo: '出库单号', itemNo: '物料代码', itemName: '物料名称',
    categoryCol: '废料类别', uom: '单位', qty: '数量', applicant: '领用人', date: '出库日期',
    action: '操作', validated: '已验证', validateBtn: '验证出库',
    summary: '各类废料总数量汇总', total: '总计', records: '显示', show: '显示', rows: '行', go: '页', of: '共',
    ready: '已验证 / 可出库', pending: '待验证',
    validateSuccess: '出库验证成功，交易已锁定。',
    accessDenied: '访问被拒绝：仅 GA、EHS 或 ADMIN ONLY 可执行出库验证。',
    confirmTitle: '确认出库验证',
    confirmSummary: '物料摘要',
    validateDate: '验证日期',
    outboundRef: '参考编号 / 出库报告',
    notes: '物理验证备注',
    warning: '确认后，数据将永久锁定，原部门无法修改。',
    cancel: '取消',
    confirm: '确认验证',
    notesPlaceholder: 'TPS 区域已核实并接收物理废料',
    refPlaceholder: 'BA-SCRAP-2026-001',
    validatedBy: '验证人',
    validatedAt: '于',
    noData: '暂无交易数据。',
    loading: '正在搜索物料...',
    thPick: '选择',
  },
};

const SCRAP_CATEGORIES = ['Metal', 'Plastic', 'Paper', 'Wood', 'Glass'];
const PAGE_SIZES = [5, 10, 25, 50, 100, 500];

export const WasteScrapManagement: React.FC<WasteScrapManagementProps> = ({ lang, theme, mroRecords, setMroRecords, activeDept, showToast }) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('ALL');
  const [pageSize, setPageSize] = useState(25);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedRowId, setSelectedRowId] = useState<string | null>(null);
  const [selectedRecord, setSelectedRecord] = useState<MroRecord | null>(null);
  const [validateDate, setValidateDate] = useState(new Date().toISOString().split('T')[0]);
  const [outboundRef, setOutboundRef] = useState('');
  const [outboundNotes, setOutboundNotes] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [masterItems, setMasterItems] = useState<Record<string, any>>(() => mroApi.getMasterItems());
  React.useEffect(() => {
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
  const [isSubmitting, setIsSubmitting] = useState(false);

  const t = LABELS[lang];
  const isDarkMode = theme === 'dark';
  const canValidate = activeDept === 'GA' || activeDept === 'EHS' || activeDept === 'ADMIN ONLY';

  const triggerLoading = () => {
    setIsLoading(true);
    setTimeout(() => setIsLoading(false), 350);
  };

  const scrapRecords = useMemo(() =>
    // Only the 5 official scrap categories enter Waste/Scrap Management.
    // "In use" (and any legacy/unknown status) is excluded by definition.
    mroRecords.filter(r => SCRAP_CATEGORIES.includes(r.status)),
    [mroRecords]
  );

  const results = useMemo(() => {
    const q = query.toLowerCase();
    return scrapRecords.filter((rec) => {
      const catOk = category === 'ALL' || rec.status === category;
      const item = masterItems[rec.itemNo];
      const qOk = !q || rec.itemNo.toLowerCase().includes(q) ||
        rec.issuedNo.toLowerCase().includes(q) ||
        (item?.nameEN || '').toLowerCase().includes(q) ||
        (item?.nameCN || '').toLowerCase().includes(q) ||
        (item?.nameID || '').toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [query, category, scrapRecords]);

  const nameOf = (itemNo: string) => {
    const item = masterItems[itemNo];
    return resolveItemName(item, lang, itemNo);
  };

  const totalPages = Math.ceil(results.length / pageSize) || 1;
  const startRow = (currentPage - 1) * pageSize + 1;
  const endRow = Math.min(currentPage * pageSize, results.length);
  const pagedResults = results.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const summary = useMemo(() => {
    const map: Record<string, number> = {};
    scrapRecords.forEach(r => { map[r.status] = (map[r.status] || 0) + r.qty; });
    return SCRAP_CATEGORIES.map(cat => ({ category: cat, total: map[cat] || 0 }));
  }, [scrapRecords]);

  const handleOpenValidateModal = (rec: MroRecord) => {
    if (!canValidate) {
      showToast(t.accessDenied);
      return;
    }
    setSelectedRecord(rec);
    setValidateDate(new Date().toISOString().split('T')[0]);
    setOutboundRef('');
    setOutboundNotes('');
  };

  const handleConfirmValidation = () => {
    if (!selectedRecord) return;
    const now = new Date();
    const formattedNow = `${now.toLocaleDateString()} ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;

    const updatedRecord: MroRecord = {
      ...selectedRecord,
      outboundValidated: true,
      outboundValidatedBy: activeDept,
      outboundValidatedAt: formattedNow,
      outboundReference: outboundRef || undefined,
      outboundNotes: outboundNotes || undefined
    };

    // Persist first so every view (MRO Data, Guest, other tabs) stays in sync after refresh
    mroApi.updateRecord(updatedRecord)
      .then(() => mroApi.listRecords())
      .then(recs => setMroRecords(recs))
      .catch(() => {
        setMroRecords(prev => prev.map(r => r.id === selectedRecord.id ? updatedRecord : r));
      })
      .finally(() => {
        setSelectedRecord(null);
        setSelectedRowId(null);
        showToast(t.validateSuccess);
      });
  };

  return (
    <div className="space-y-4">
      <div className="glass-surface rounded-xl p-5 border relative z-30"
                 style={{ borderColor: 'var(--color-border)' }}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-base font-bold mb-1">{t.title}</h2>
            <p className="text-[11px]" style={{ color: 'var(--color-text-secondary)' }}>{t.subtitle}</p>
          </div>
          <div className="flex items-center gap-3">
            {(() => {
              const selectedRow = results.find(r => String(r.id) === selectedRowId) || null;
              const isValidated = selectedRow?.outboundValidated === true;
              const disabled = !selectedRowId || isValidated || !canValidate;
              return (
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => { if (selectedRow) handleOpenValidateModal(selectedRow); }}
                  title={!canValidate ? t.accessDenied : !selectedRowId ? t.pending : t.validateBtn}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed shadow-lg shadow-emerald-600/20 transition-all active:scale-95"
                >
                  <CheckCircle size={16} />
                  {isValidated ? t.validated : t.validateBtn}
                </button>
              );
            })()}
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-4">
          {summary.map(su => (
            <div key={su.category} className="rounded-lg p-3 border text-center"
                 style={{ backgroundColor: theme === 'light' ? '#FEF3C7' : '#2A2110', borderColor: theme === 'light' ? '#FDE68A' : '#78350F' }}>
              <div className="text-[9px] font-bold uppercase" style={{ color: theme === 'light' ? '#92400E' : '#FCD34D' }}>{su.category}</div>
              <div className="text-xl font-bold" style={{ color: theme === 'light' ? '#78350F' : '#FBBF24' }}>{su.total}</div>
            </div>
          ))}
          <div className="rounded-lg p-3 border text-center"
               style={{ backgroundColor: theme === 'light' ? '#DCFCE7' : '#14532D', borderColor: theme === 'light' ? '#BBF7D0' : '#166534' }}>
            <div className="text-[9px] font-bold uppercase" style={{ color: theme === 'light' ? '#15803D' : '#BBF7D0' }}>{t.total}</div>
            <div className="text-xl font-bold" style={{ color: theme === 'light' ? '#166534' : '#86EFAC' }}>{scrapRecords.reduce((a, r) => a + r.qty, 0)}</div>
          </div>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="md:col-span-2 relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    style={{ color: 'var(--color-text-secondary)' }} />
            <input type="text" value={query} onChange={e => { setQuery(e.target.value); setCurrentPage(1); triggerLoading(); }}
                   placeholder={t.searchPlaceholder}
                   className="glass-input w-full rounded-lg pl-9 pr-3 py-2 border text-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500" />
          </div>
          <CustomSelect
            value={category}
            onChange={val => { setCategory(val); setCurrentPage(1); triggerLoading(); }}
            options={[
              { value: 'ALL', label: t.all },
              ...SCRAP_CATEGORIES.map(c => ({ value: c, label: c }))]}
            placeholder={t.all}
          />
        </div>
      </div>

      {/* ===== PAGINATION + TABLE dalam 1 container glass ===== */}
      <div className="glass-surface rounded-2xl overflow-hidden relative z-10">
        <div className="text-[11px] font-bold mb-0 px-4 pt-3 pb-0" style={{ color: 'var(--color-text-secondary)' }}>
          {results.length} {t.records}
        </div>
        
        <PaginationToolbar
          startRow={results.length === 0 ? 0 : startRow}
          endRow={endRow}
          total={results.length}
          currentPage={currentPage}
          totalPages={totalPages}
          pageSize={pageSize}
          pageSizeOptions={PAGE_SIZES}
          onPageSizeChange={(size) => { setPageSize(size); setCurrentPage(1); }}
          onPrev={() => setCurrentPage(Math.max(1, currentPage - 1))}
          onNext={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
          recordsLabel={t.records}
          ofLabel={t.of}
          pageLabel={t.go}
          showLabel={t.show}
          rowsLabel={t.rows}
        />

        <div className="relative overflow-auto max-h-[68vh] table-scrollbar">
          <table className="w-full text-xs border-separate border-spacing-0 min-w-[1100px]">
            <thead className="text-[11px] font-bold uppercase tracking-wider">
              <tr>
                <th className="sticky top-0 left-0 z-30 px-3 py-3.5 text-center whitespace-nowrap w-12 glass-table-head border-b border-slate-300 dark:border-white/20">{t.thPick}</th>
                <th className="sticky top-0 left-12 z-30 px-4 py-3.5 text-center whitespace-nowrap glass-table-head border-b border-slate-300 dark:border-white/20">{t.no}</th>
                <th className="sticky top-0 z-20 px-4 py-3.5 text-center whitespace-nowrap glass-table-head border-b border-slate-300 dark:border-white/20">{t.dept}</th>
                <th className="sticky top-0 z-20 px-4 py-3.5 text-left whitespace-nowrap glass-table-head border-b border-slate-300 dark:border-white/20">{t.issuedNo}</th>
                <th className="sticky top-0 z-20 px-4 py-3.5 text-left whitespace-nowrap glass-table-head border-b border-slate-300 dark:border-white/20">{t.itemNo}</th>
                <th className="sticky top-0 z-20 px-4 py-3.5 text-left min-w-[260px] glass-table-head border-b border-slate-300 dark:border-white/20">{t.itemName}</th>
                <th className="sticky top-0 z-20 px-4 py-3.5 text-left whitespace-nowrap glass-table-head border-b border-slate-300 dark:border-white/20">{t.categoryCol}</th>
                <th className="sticky top-0 z-20 px-4 py-3.5 text-center whitespace-nowrap glass-table-head border-b border-slate-300 dark:border-white/20">{t.uom}</th>
                <th className="sticky top-0 z-20 px-4 py-3.5 text-right whitespace-nowrap tabular-nums glass-table-head border-b border-slate-300 dark:border-white/20">{t.qty}</th>
                <th className="sticky top-0 z-20 px-4 py-3.5 text-left whitespace-nowrap glass-table-head border-b border-slate-300 dark:border-white/20">{t.applicant}</th>
                <th className="sticky top-0 z-20 px-4 py-3.5 text-left whitespace-nowrap glass-table-head border-b border-slate-300 dark:border-white/20">{t.date}</th>
                <th className="sticky top-0 z-20 px-4 py-3.5 text-center whitespace-nowrap glass-table-head border-b border-slate-300 dark:border-white/20">Status</th>
              </tr>
            </thead>
            <tbody className="[&>tr>td]:border-b [&>tr>td]:border-slate-200 dark:[&>tr>td]:border-neutral-800">
              {isLoading ? (
                <TableLoadingRow colSpan={12} label={t.loading} />
              ) : results.length === 0 ? (
                <tr>
                  <td colSpan={12} className="px-4 py-12">
                    <div className="flex flex-col items-center justify-center gap-2 text-center">
                      <div className="w-12 h-12 rounded-full bg-slate-100 glass-pill flex items-center justify-center text-slate-400 dark:text-slate-400 border border-slate-300/30 dark:border-white/10">
                        <SearchX size={22} />
                      </div>
                      <span className="text-sm font-medium text-slate-700 dark:text-neutral-200">{t.noData}</span>
                      <span className="text-xs text-slate-500 dark:text-neutral-400">
                        {lang === 'ID' ? 'Coba ubah kata kunci atau filter pencarian' : lang === 'CN' ? '请尝试更改关键字或搜索筛选条件' : 'Try changing keywords or search filters'}
                      </span>
                      <button onClick={() => { setQuery(''); setCategory('ALL'); setCurrentPage(1); }}
                              className="mt-2 inline-flex items-center gap-1.5 px-3 h-8 rounded-lg text-xs font-semibold border border-slate-300 dark:border-white/20 text-slate-600 dark:text-neutral-300 hover:bg-slate-100 dark:hover:bg-white/[0.10] transition-colors">
                        {lang === 'ID' ? 'Reset Filter' : lang === 'CN' ? '重置筛选' : 'Reset Filter'}
                      </button>
                    </div>
                  </td>
                </tr>
              ) : pagedResults.map((rec, idx) => {
                const item = masterItems[rec.itemNo];
                const isValidated = rec.outboundValidated === true;
                const isSelected = selectedRowId === String(rec.id);
                return (
                  <tr
                    key={rec.id}
                    onClick={() => setSelectedRowId(String(rec.id))}
                    className={`group transition-colors cursor-pointer ${
                      isSelected
                        ? (isDarkMode ? 'bg-blue-900/30' : 'bg-blue-50')
                        : 'hover:bg-slate-50 dark:hover:bg-white/[0.06]'
                    }`}
                  >
                    <td
                      className={`sticky left-0 z-10 px-3 py-3.5 text-center align-middle ${isSelected ? (isDarkMode ? 'bg-blue-900/30' : 'bg-blue-50') : 'bg-transparent group-hover:bg-white/[0.07]'}`}
                      onClick={e => e.stopPropagation()}
                    >
                      <input
                        type="radio"
                        name="wscrap-pick"
                        checked={isSelected}
                        onChange={() => setSelectedRowId(String(rec.id))}
                        className="w-4 h-4 cursor-pointer accent-blue-600"
                        title={t.thPick}
                      />
                    </td>
                    <td className={`sticky left-12 z-10 px-4 py-3.5 text-center whitespace-nowrap align-middle font-mono text-neutral-500 dark:text-slate-300 ${isSelected ? (isDarkMode ? 'bg-blue-900/30' : 'bg-blue-50') : 'bg-transparent group-hover:bg-white/[0.07]'}`}>{startRow + idx}</td>
                    <td className="px-4 py-3.5 text-center whitespace-nowrap align-middle">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold border ${isDarkMode ? 'glass-pill text-neutral-100 border-white/20' : 'bg-blue-50 text-blue-700 border-blue-200'}`}>
                        {rec.dept}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-left whitespace-nowrap align-middle font-mono font-bold">{rec.issuedNo}</td>
                    <td className="px-4 py-3.5 text-left whitespace-nowrap align-middle font-mono font-bold text-blue-600 dark:text-blue-400">{rec.itemNo}</td>
                    <td className="px-4 py-3.5 min-w-[260px] align-middle">
                      <div className="font-medium leading-snug">{`[EN] ${item?.nameEN || item?.nameID || rec.itemNo}`}</div>
                      <div className="text-[10px] text-neutral-400 dark:text-slate-300 leading-snug">[CN] {item?.nameCN || (lang === 'CN' ? '— [CN] 未填写 —' : lang === 'EN' ? '— [CN] not filled —' : '— [CN] belum diisi —')}</div>
                    </td>
                    <td className="px-4 py-3.5 text-center whitespace-nowrap align-middle">
                      <span className={`px-2 py-0.5 rounded text-[9px] font-bold border ${
                        rec.status === 'Metal' ? (isDarkMode ? 'bg-rose-950/60 text-rose-300 border-rose-800' : 'bg-rose-50 text-rose-700 border-rose-200') :
                        rec.status === 'Plastic' ? (isDarkMode ? 'bg-amber-950/60 text-amber-300 border-amber-800' : 'bg-amber-50 text-amber-700 border-amber-200') :
                        rec.status === 'Paper' ? (isDarkMode ? 'bg-sky-950/60 text-sky-300 border-sky-800' : 'bg-sky-50 text-sky-700 border-sky-200') :
                        rec.status === 'Wood' ? (isDarkMode ? 'bg-purple-950/60 text-purple-300 border-purple-800' : 'bg-purple-50 text-purple-700 border-purple-200') :
                        (isDarkMode ? 'bg-teal-950/60 text-teal-300 border-teal-800' : 'bg-teal-50 text-teal-700 border-teal-200')
                      }`}>
                        {rec.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-center whitespace-nowrap align-middle font-mono text-neutral-500 dark:text-slate-300">
                      {(() => {
                        const cn = item?.cn_uom || '';
                        const en = item?.en_uom || rec.uom || item?.uom || '';
                        if (cn && en) return `${cn} / ${en}`;
                        return cn || en || '-';
                      })()}
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap tabular-nums align-middle font-mono font-bold text-blue-600 dark:text-blue-400">{rec.qty}</td>
                    <td className="px-4 py-3.5 text-left whitespace-nowrap align-middle text-neutral-600 dark:text-neutral-300">{rec.applicant}</td>
                    <td className="px-4 py-3.5 text-left whitespace-nowrap align-middle font-mono" style={{ color: 'var(--color-text-secondary)' }}>{rec.date}</td>
                    <td className="px-4 py-3.5 text-center whitespace-nowrap align-middle">
                      {isValidated ? (
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold border ${isDarkMode ? 'bg-emerald-950/40 text-emerald-300 border-emerald-800' : 'bg-emerald-50 text-emerald-700 border-emerald-200'}`}>
                          <CheckCircle size={12} />
                          {t.validated}
                        </span>
                      ) : (
                        <span className="text-xs text-neutral-400 dark:text-slate-400 italic">
                          {lang === 'ID' ? 'Menunggu Validasi' : lang === 'CN' ? '待验证' : 'Pending Validation'}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

      </div>

      {/* Confirmation Modal */}
      {selectedRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto glass-modal-backdrop animate-in fade-in duration-200">
          <div className={`w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden rounded-2xl border animate-in zoom-in-95 duration-200 glass-modal ${isDarkMode ? 'text-neutral-100' : 'text-slate-900'}`}>
            <div className="shrink-0 px-6 py-4 border-b border-slate-200/60 dark:border-white/10 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-emerald-600">
                <CheckCircle size={20} />
                              <h3 className="font-bold text-sm">{t.confirmTitle}</h3>
                            </div>
                            <button onClick={() => setSelectedRecord(null)} className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-200/60 dark:text-neutral-400 dark:hover:text-white dark:hover:bg-white/10 transition-colors cursor-pointer">
                              <X size={18} />
                            </button>
                          </div>

                          <div className="flex-1 overflow-y-auto p-6">
                            {/* Item Summary Card */}
                            <div className={`rounded-xl p-4 mb-5 border ${isDarkMode ? 'bg-white/[0.08] border-white/15' : 'bg-white/60 border-slate-200/80'}`}>
                <div className="text-[10px] font-bold text-neutral-400 uppercase mb-3 flex items-center gap-1.5">
                  <Info size={12} /> {t.confirmSummary}
                </div>
                <div className="grid grid-cols-2 gap-y-3 gap-x-4 text-[11px]">
                  <div>
                    <div className="text-neutral-500 mb-0.5">{t.dept}</div>
                    <div className="font-bold">{selectedRecord.dept}</div>
                  </div>
                  <div>
                    <div className="text-neutral-500 mb-0.5">{t.issuedNo}</div>
                    <div className="font-mono font-bold text-blue-600">{selectedRecord.issuedNo}</div>
                  </div>
                  <div className="col-span-2">
                    <div className="text-neutral-500 mb-0.5">{t.itemName}</div>
                    <div className="font-bold leading-tight">{nameOf(selectedRecord.itemNo)}</div>
                    <div className="text-[10px] font-mono text-neutral-400 mt-0.5">{selectedRecord.itemNo}</div>
                  </div>
                  <div>
                    <div className="text-neutral-500 mb-0.5">{t.categoryCol}</div>
                    <div className="font-bold uppercase text-emerald-600">{selectedRecord.status}</div>
                  </div>
                  <div>
                    <div className="text-neutral-500 mb-0.5">{t.qty}</div>
                    <div className="font-bold text-base">{selectedRecord.qty} <span className="text-[10px] text-neutral-400 font-normal">{selectedRecord.uom}</span></div>
                  </div>
                </div>
              </div>

              {/* Form Inputs */}
              <div className="space-y-4">
                <div>
                  <label className="flex items-center gap-1.5 text-[11px] font-bold mb-1.5 text-neutral-600 dark:text-neutral-400">
                    <Calendar size={13} /> {t.validateDate}
                  </label>
                  <CustomDatePicker
                    value={validateDate}
                    onChange={setValidateDate}
                    theme={isDarkMode ? 'dark' : 'light'}
                  />
                </div>

                <div>
                  <label className="flex items-center gap-1.5 text-[11px] font-bold mb-1.5 text-neutral-600 dark:text-neutral-400">
                    <FileText size={13} /> {t.outboundRef}
                  </label>
                  <input type="text" value={outboundRef} onChange={e => setOutboundRef(e.target.value)}
                         placeholder={t.refPlaceholder}
                         className="glass-input w-full rounded-lg px-3 py-2 border text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all" />
                </div>

                <div>
                  <label className="flex items-center gap-1.5 text-[11px] font-bold mb-1.5 text-neutral-600 dark:text-neutral-400">
                    <ClipboardList size={13} /> {t.notes}
                  </label>
                  <textarea rows={2} value={outboundNotes} onChange={e => setOutboundNotes(e.target.value)}
                            placeholder={t.notesPlaceholder}
                            className="glass-input w-full rounded-lg px-3 py-2 border text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all resize-none" />
                </div>
              </div>

              {/* Warning Banner */}
              <div className="mt-6 flex gap-3 p-3 rounded-xl border bg-amber-500/5 border-amber-500/20 text-amber-600 dark:text-amber-400">
                <div className="mt-0.5"><Info size={14} /></div>
                <div className="text-[10px] leading-relaxed font-medium">{t.warning}</div>
              </div>
            </div>

            <div className="shrink-0 px-6 py-4 bg-white/50 dark:bg-white/[0.06] border-t flex justify-end gap-3" style={{ borderColor: 'var(--color-border)' }}>
              <button onClick={() => setSelectedRecord(null)}
                                    className="px-4 py-2 rounded-lg text-xs font-bold border transition-colors bg-white/70 hover:bg-slate-100/90 text-slate-700 border-slate-300/70 glass-pill dark:hover:bg-[#1f314f] dark:text-slate-100 dark:border-slate-500/35">
                {t.cancel}
              </button>
              <button onClick={handleConfirmValidation}
                                    className="px-6 py-2 rounded-lg text-xs font-bold text-white transition-colors bg-sky-600 hover:bg-sky-700 disabled:opacity-50 disabled:cursor-not-allowed">
                {t.confirm}
              </button>
            </div>
          </div>
        </div>
      )}
      {isSubmitting && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center glass-modal-backdrop">
          <div className={`px-8 py-6 rounded-2xl border glass-modal ${isDarkMode ? 'text-neutral-100' : 'text-slate-900'}`}>
            <SquareLoader label={lang === 'ID' ? 'Memvalidasi...' : lang === 'CN' ? '验证中...' : 'Validating...'} />
          </div>
        </div>
      )}
    </div>
  );
};
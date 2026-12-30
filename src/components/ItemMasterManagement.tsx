import React, { useState, useMemo, useEffect } from 'react';
import {
  Search, Edit, AlertTriangle, X, Download, RefreshCw, SearchX,
} from 'lucide-react';
import { PaginationToolbar } from './PaginationToolbar';
import { TableLoadingRow } from './TableLoadingRow';
import { CustomSelect } from './CustomSelect';
import { mroApi, isPmcAdmin } from '../services/mroApi';
import { USE_MOCK } from '../services/env';
import MASTER_SEED from '../data/masterItemsDummy.json';
import { translateCnToEn, hasUntranslatedCjk } from '../data/cnEnDictionary';
import { mapToStandardBaseUnit, mapStandardToCn, UOM_OPTIONS } from '../data/uomReference';
import { mapErpToItemCategory, ERP_TO_ITEM_CATEGORY, ERP_CATEGORIES, ITEM_CATEGORY_LABELS } from '../data/itemCategoryReference';

/* ERP_CATEGORIES & ITEM_CATEGORY_LABELS imported from itemCategoryReference.ts */

interface MasterItemRow {
  id: number;
  item_no: string;
  item_no_src: string;
  en_desc: string;
  cn_desc: string;
  en_uom: string;
  cn_uom: string;
  erp_category: string;
  item_category: string;
  hs_code: string;
  is_active: boolean;
  uom_ref_target?: string;
  item_type?: string;
  inc_ref_target?: string;
  insw_item_name?: string;
}

interface ItemMasterManagementProps {
  lang: 'ID' | 'EN' | 'CN';
  theme: 'light' | 'dark';
  currentDept: string;
  currentUser?: string;
  rbacRole?: string;
}

const STORAGE_KEY = 'mro-master-items-v13';

/** Strip CR/LF artefacts that the backend ships inside item_desc strings. */
const cleanText = (s: unknown): string =>
  typeof s === 'string' ? s.replace(/[\r\n]+/g, ' ').trim() : '';

/** Helper: deteksi nilai "-" / "—" / kosong / "null" */
const isBlankValue = (v?: string | null) => {
  const s = (v ?? '').trim();
  return !s || s === '-' || s === '—' || s.toLowerCase() === 'null';
};

/** Map a tx_code 30/35 row (MasterItem shape from mroApi.checkItems) into the table row shape. */
const mapApiRow = (raw: any): MasterItemRow => {
  // Backend item_type is an ERP category NAME ("Machine and Equipment"), not an IC code.
  // Translate it to the IC code the table/ITEM_CATEGORY_LABELS expects; fall back to
  // an already-valid IC code if the backend ever sends one directly.
  // "-" / "—" / "null" / kosong = belum diisi -> jangan biarkan tersimpan sebagai "-".
  const erpCat = cleanText(raw?.item_type) || cleanText(raw?.erp_category);
  const erpCatClean = isBlankValue(erpCat) ? '' : erpCat;
  const rawCat = cleanText(raw?.item_category);
  const icCode = (rawCat && ITEM_CATEGORY_LABELS[rawCat])
    ? rawCat
    : (mapErpToItemCategory(erpCatClean) || (rawCat && /^IC\d$/.test(rawCat) ? rawCat : ''));
  return {
    id: Number(raw?.id),
    item_no: cleanText(raw?.item_no) || cleanText(raw?.item_no_src),
    item_no_src: cleanText(raw?.item_no_src),
    en_desc: cleanText(raw?.nameEN ?? raw?.descriptionEN),
    cn_desc: cleanText(raw?.nameCN ?? raw?.descriptionCN),
    en_uom: cleanText(raw?.en_uom),
    cn_uom: cleanText(raw?.cn_uom),
    uom_ref_target: cleanText(raw?.uom_ref_target),
    item_type: erpCatClean,
    inc_ref_target: cleanText(raw?.inc_ref_target),
    insw_item_name: cleanText(raw?.insw_item_name),
    erp_category: erpCatClean,
    item_category: icCode,
    hs_code: cleanText(raw?.hs_code),
    is_active: raw?.is_active !== false,
  };
};

/* MRO + full 15 ERP category scope (per spec) */
const MRO_ERP_CATS = new Set(ERP_CATEGORIES);

const UNASSIGNED_LABELS = {
  ID: { enDesc: '— [EN] belum diisi —', category: '— [Category] belum diisi —', cnDesc: '— [CN] belum diisi —', enUom: '— [EN UoM] belum diisi —' },
  EN: { enDesc: '— [EN] not filled —', category: '— [Category] not filled —', cnDesc: '— [CN] not filled —', enUom: '— [EN UoM] not filled —' },
  CN: { enDesc: '— [EN] 未填写 —', category: '— [Category] 未填写 —', cnDesc: '— [CN] 未填写 —', enUom: '— [EN UoM] 未填写 —' },
};

/* Seed rows validated against the new schema — empty category is ALLOWED (test case) */
const SEED: MasterItemRow[] = (MASTER_SEED as MasterItemRow[]).filter(
  r => r && typeof r.id === 'number' && typeof r.en_desc === 'string'
    && (r.erp_category === '' || MRO_ERP_CATS.has(r.erp_category)),
);

const isComplete = (r: MasterItemRow) => {
  const enDesc = !isBlankValue(r.en_desc);
  const enUom = !isBlankValue(r.en_uom);
  const hasCategory = !isBlankValue(r.item_category);
  // Item dianggap incomplete jika salah satu field wajib kosong:
  // 1. Item Description (EN)
  // 2. UoM (EN)
  // 3. Item Category
  // Nilai "-", "—", kosong, atau "null" dianggap belum diisi.
  return enDesc && enUom && hasCategory;
};

export const ItemMasterManagement: React.FC<ItemMasterManagementProps> = ({ lang, theme, currentDept, currentUser, rbacRole }) => {
  const [items, setItems] = useState<MasterItemRow[]>([]);
  const [totalItemsCount, setTotalItemsCount] = useState<number>(0);
  const [query, setQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [itemCatFilter, setItemCatFilter] = useState<string>('ALL');
  const [onlyIncomplete, setOnlyIncomplete] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedRowId, setSelectedRowId] = useState<number | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editForm, setEditForm] = useState<MasterItemRow | null>(null);
  const [uomDropdownOpen, setUomDropdownOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const isDarkMode = theme === 'dark';

  const triggerLoading = () => {
    setIsLoading(true);
    window.setTimeout(() => setIsLoading(false), 250);
  };
  const resetPage = () => setCurrentPage(1);

  /* ===== RBAC ===== */
  const isAdminOnly = currentDept === 'ADMIN ONLY';
  // PMC admin:
  // - Mode API asli: rbac_role === 'PMC_ADMIN' (dept_name backend tetap 'PMC', bukan 'ADMIN-PMC')
  // - Mode mock/simulasi: currentDept === 'ADMIN-PMC'
  const isPmcAdminUser = USE_MOCK
    ? (currentDept || '').toUpperCase() === 'ADMIN-PMC'
    : (rbacRole || '').toUpperCase() === 'PMC_ADMIN';
  const canUpdate = isPmcAdminUser || isAdminOnly;
  const canCreate = isAdminOnly;
  const canDelete = isAdminOnly;

  /* ===== Fetch Real Data ===== */
  useEffect(() => {
    const fetchData = async () => {
      if (USE_MOCK) {
        // Fallback to seed for mock mode
        const raw = localStorage.getItem(STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : SEED;
        const mapped = parsed.map((r: any) => ({ ...r, en_desc: r.en_desc || r.nameEN || '' }));
        setItems(mapped);
        setTotalItemsCount(mapped.length);
        return;
      }

      setIsLoading(true);
      try {
        const res = await mroApi.checkItems(query, 1000); // Fetch large batch for client-side filter/page
        setItems(res.items.map(mapApiRow));
        setTotalItemsCount(res.total);
      } catch (err) {
        setToast(t.failFetch);
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, [query, USE_MOCK]);

  /* ===== Save Update (tx_code: 35) ===== */
  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editForm) return;
    setIsSubmitting(true);

    try {
      if (!USE_MOCK) {
        // Validasi: jika item_type (erp_category) kosong atau "-" jangan submit
        const itemType = editForm.erp_category || '';
        if (!itemType || isBlankValue(itemType)) {
          setToast(t.catRequired);
          setIsSubmitting(false);
          return;
        }

        // Validate id
        const itemId = Number(editForm.id);
        if (!itemId || isNaN(itemId)) {
          throw new Error('Invalid item ID: ' + editForm.id);
        }

        // Validate base_unit: empty EN UoM must be rejected here (no silent 'PCS' fallback).
        const rawEnUom = (editForm.en_uom || '').trim();
        const baseUnit = mapToStandardBaseUnit(rawEnUom);
        if (!rawEnUom || !baseUnit) {
          setToast(t.uomEnRequired);
          setIsSubmitting(false);
          return;
        }

        // Backend expects item_type as ERP category NAME (e.g. \"Machine and Equipment\"),
        // NOT IC code. Use erp_category which holds the ERP name.
        const payload = {
          id: itemId,
          item_desc: editForm.en_desc,
          base_unit: baseUnit,
          item_type: editForm.erp_category || '',
          logged: currentUser || 'Unknown User'
        };

        console.debug('[ItemMaster] Sending update payload:', JSON.stringify(payload, null, 2));

        const updated = await mroApi.updateItem(payload);
        console.debug('[ItemMaster] Update response:', updated);

        const newRow = mapApiRow(updated);
        setItems(prev => prev.map(r => r.id === newRow.id ? newRow : r));
        setToast(t.successUpdate);
      } else {
        // Mock update
        setItems(prev => prev.map(r => r.id === editForm.id ? { ...editForm } : r));
        setToast(t.successUpdate);
      }
      setIsEditOpen(false);
      setUomDropdownOpen(false);
      setEditForm(null);
      setSelectedRowId(null);
    } catch (err) {
      console.error('[ItemMaster] Update error:', err);
      setToast(t.failUpdate + ': ' + (err as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredItems = useMemo(() => {
    const q = query.toLowerCase().trim();
    return items.filter(r => {
      const matchQuery = !q
        || (r.item_no || '').toLowerCase().includes(q)
        || (r.en_desc || '').toLowerCase().includes(q)
        || (r.cn_desc || '').toLowerCase().includes(q);
      const matchCat = itemCatFilter === 'ALL' || r.item_category === itemCatFilter;
      const matchIncomplete = !onlyIncomplete || !isComplete(r);
      return matchQuery && matchCat && matchIncomplete;
    });
  }, [items, query, itemCatFilter, onlyIncomplete]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const startRow = filteredItems.length === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endRow = Math.min(safePage * pageSize, filteredItems.length);
  const hasFilter = itemCatFilter !== 'ALL' || onlyIncomplete || query.trim() !== '';
  const pagedResults = filteredItems.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleOpenEdit = (row: MasterItemRow) => {
    // Pastikan erp_category bersih saat buka modal
    const cleanErp = isBlankValue(row.erp_category) ? '' : row.erp_category;
    setEditForm({ ...row, erp_category: cleanErp });
    setIsEditOpen(true);
  };

  // ... (rest of component)


  const onErpChange = (val: string) => {
    if (!editForm) return;
    setEditForm({
      ...editForm,
      erp_category: val,
      // kosongkan Item Category jika ERP Category dikosongkan (jangan fallback ke nilai lama)
      item_category: val ? (mapErpToItemCategory(val) || '') : '',
    });
  };

  /* ===== LABELS ===== */
  const t = {
    ID: {
      title: 'Manajemen Master Data Item (PMC)', search: 'Cari Item no. / Deskripsi EN / CN...',
      catLabel: 'Kategori Item', allOption: 'Semua / All', incompleteToggle: 'Data belum lengkap',
      editBtn: 'Ubah', exportBtn: 'Export', showing: 'Menampilkan', of: 'dari', rows: 'Baris', data: 'Data',
      page: 'Hal.', show: 'Tampilkan', thParentNo: 'PARENT ITEM NO.', thItemNo: 'ITEM NO.', thEnDesc: 'ITEM DESCRIPTION', thCnDesc: 'CN DESCRIPTION',
      thUom: 'UNIT (CN/EN)', thCat: 'ITEM CATEGORY', thHsNo: 'HS NO.', thErpCat: 'ERP CATEGORY', thStatus: 'STATUS', thPick: 'PILIH', incompleteBadge: 'Belum Lengkap',
      editTitle: 'Update Master Data Item', itemNo: 'Item no.', enDesc: 'EN Description',
      cnDesc: 'CN Description', uom: 'UoM', erpCat: 'ERP Category',
      itemCatAuto: 'Item Category (otomatis)', hsNo: 'HS No.', isActive: 'Status',
      cancel: 'Batal', save: 'Simpan', emptyRow: 'Tidak ada data master item sesuai filter.',
      loading: 'Memuat data...', noCat: 'Tanpa kategori', readOnlyHint: 'Hanya PMC / Admin yang dapat mengubah data ini.',
      autoTranslate: 'Auto-Translate',
      autoMapUom: 'Auto-Map UoM',
      translateSuccess: 'Penerjemahan berhasil diterapkan',
      mapSuccess: 'UoM berhasil di-mapping',
      mapOverride: 'EN UoM di-override (manual)',
      uomEnRequired: 'Unit of Measure (EN) wajib diisi — base_unit tidak boleh kosong',
      translateNoCjk: 'Tidak ada teks Mandarin yang terdeteksi untuk diterjemahkan',
      translateEmptyCn: 'CN Description kosong, tidak bisa diterjemahkan',
      mapEmptyUom: 'CN UoM / EN UoM kosong, tidak bisa auto-map',
      failFetch: 'Gagal memuat data master item dari API',
      failUpdate: 'Gagal memperbarui data',
      catRequired: 'Pilih kategori ERP Category terlebih dahulu sebelum menyimpan',
      successUpdate: 'Item updated successfully',
      mockSuccess: 'Mock update successful',
      active: 'Aktif',
      inactive: 'Nonaktif',
      parentNo: 'Parent Item No.',
      uomLabel: 'Unit of Measure (CN/EN)',
    },
    EN: {
      title: 'Item Master Management (PMC)', search: 'Search Item no. / EN / CN description...',
      catLabel: 'Item Category', allOption: 'All', incompleteToggle: 'Data not complete',
      editBtn: 'Edit', exportBtn: 'Export', showing: 'Showing', of: 'of', rows: 'Rows', data: 'Records',
      page: 'Page', show: 'Show', thParentNo: 'PARENT ITEM NO.', thItemNo: 'ITEM NO.', thEnDesc: 'ITEM DESCRIPTION', thCnDesc: 'CN DESCRIPTION',
      thUom: 'Unit (CN/EN)', thCat: 'ITEM CATEGORY', thHsNo: 'HS No.', thErpCat: 'ERP Category', thStatus: 'STATUS', thPick: 'SELECT', incompleteBadge: 'Incomplete',
      editTitle: 'Update Item Master Data', itemNo: 'Item no.', enDesc: 'EN Description',
      cnDesc: 'CN Description', uom: 'UoM', erpCat: 'ERP Category',
      itemCatAuto: 'Item Category (auto)', hsNo: 'HS No.', isActive: 'Status',
      cancel: 'Cancel', save: 'Save', emptyRow: 'No master item data matches the filter.',
      loading: 'Loading data...', noCat: 'No category', readOnlyHint: 'Only PMC / Admin can modify this data.',
      autoTranslate: 'Auto Translate',
      autoMapUom: 'Auto-Map UoM',
      translateSuccess: 'Translation applied',
      mapSuccess: 'UoM mapped successfully',
      mapOverride: 'EN UoM overridden (manual)',
      uomEnRequired: 'Unit of Measure (EN) is required — base_unit cannot be empty',
      translateNoCjk: 'No Chinese text detected to translate',
      translateEmptyCn: 'CN Description is empty, nothing to translate',
      mapEmptyUom: 'CN UoM / EN UoM is empty, cannot auto-map',
      failFetch: 'Failed to fetch master items from API',
      failUpdate: 'Failed to update data',
      catRequired: 'Select an ERP Category before saving',
      successUpdate: 'Item updated successfully',
      mockSuccess: 'Mock update successful',
      active: 'Active',
      inactive: 'Inactive',
      parentNo: 'Parent Item No.',
      uomLabel: 'Unit of Measure (CN/EN)',
    },
    CN: {
      title: '物料主数据管理 (PMC)', search: '搜索物料编号 / 中英文描述...',
      catLabel: '物料类别', allOption: '全部', incompleteToggle: '数据不完整',
      editBtn: '编辑', exportBtn: '导出', showing: '显示', of: '共', rows: '行', data: '记录数',
      page: '页', show: '显示',
      thParentNo: '上级物料编号', thItemNo: '物料编号', thEnDesc: '物料描述',
      thUom: '单位 (CN/EN)', thCat: '物料类别', thHsNo: 'HS 编码', thErpCat: 'ERP 类别', thStatus: '状态', thPick: '选择', incompleteBadge: '未完整',
      editTitle: '更新物料主数据', itemNo: '物料编号', enDesc: '英文描述',
      cnDesc: '中文描述', uom: '英文单位', erpCat: 'ERP 类别',
      itemCatAuto: '物料类别 (自动)', hsNo: 'HS 编码', isActive: '状态',
      cancel: '取消', save: '保存', emptyRow: '没有符合筛选条件的物料主数据。',
      loading: '加载数据中...', noCat: '无类别', readOnlyHint: '仅 PMC / 管理员可修改数据。',
      autoTranslate: '自动翻译',
      autoMapUom: '自动映射',
      translateSuccess: '翻译已应用',
      mapSuccess: '单位已成功映射',
      mapOverride: 'EN 单位已覆盖 (手动)',
      active: '活跃',
      inactive: '非活跃',
      parentNo: '上级物料编号',
      uomLabel: '计量单位 (CN/EN)',
      uomEnRequired: '计量单位 (EN) 为必填项 — base_unit 不能为空',
      translateNoCjk: '未检测到可翻译的中文文本',
      translateEmptyCn: '中文描述为空，无法翻译',
      mapEmptyUom: '中文单位 / 英文单位为空，无法自动映射',
      failFetch: '无法从 API 获取物料主数据',
      failUpdate: '更新数据失败',
      catRequired: '保存前请先选择 ERP 类别',
      successUpdate: '物料更新成功',
      mockSuccess: '模拟更新成功',
    },
  }[lang];

  const isDark = theme === 'dark';
  const fieldCls = 'glass-input w-full rounded-xl px-3 py-2 text-sm border outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-500 transition-colors';
  const fieldStyle: React.CSSProperties = {};
  const readOnlyStyle: React.CSSProperties = {
    backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(241,245,249,0.7)', borderColor: 'var(--color-border)', color: 'var(--color-text-primary)',
  };

  const catLabelText = (code: string, lg: 'ID' | 'EN' | 'CN', withRef: boolean) => {
    const c = ITEM_CATEGORY_LABELS[code];
    if (!c) return code || '-';
    return withRef ? `${c.ref || ''} - ${c[lg] || c.EN || ''}` : (c[lg] || c.EN || '');
  };

  const catOptions = Object.keys(ITEM_CATEGORY_LABELS)
    .map(code => ({
      value: code,
      label: `${ITEM_CATEGORY_LABELS[code]?.ref || ''} - ${ITEM_CATEGORY_LABELS[code]?.[lang] || ''}`,
    }));

  const handleExport = () => {
    const header = ['Item No.', 'EN Description', 'CN Description', 'UoM (CN/EN)', 'Item Category', 'ERP Category', 'HS No', 'Status'];
    const rows = filteredItems.map(r => [
      r.item_no, r.en_desc, r.cn_desc, `${r.cn_uom || ''} / ${r.en_uom || ''}`,
      r.item_category ? catLabelText(r.item_category, 'EN', true) : '',
      r.erp_category, r.hs_code, r.is_active ? 'Active' : 'Inactive',
    ]);
    const csv = [header, ...rows]
      .map(row => row.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `master-items-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2500);
  };

  return (
    <div className="space-y-4">
      {/* ===== HEADER: tanpa tombol Tambah / Hapus di tabel, hanya Export ===== */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
        <h2 className="text-xl font-bold" style={{ color: 'var(--color-text-primary)' }}>{t.title}</h2>
          <div className="flex items-center gap-2 w-full md:w-auto justify-end">
            <button
              type="button"
              onClick={handleExport}
              className="flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold border transition-all shadow-sm active:scale-95"
              style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-primary)', backgroundColor: 'var(--color-bg-card)' }}
            >
              <Download size={16} /> {t.exportBtn}
            </button>
            {canUpdate && (
              <button
                type="button"
                disabled={!selectedRowId}
                onClick={() => { const row = items.find(r => r.id === selectedRowId); if (row) handleOpenEdit(row); }}
                className="flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold text-white shadow-lg shadow-blue-500/20 transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
                style={{ backgroundColor: '#0284C7' }}
                title={t.editBtn}
              >
                <Edit size={16} /> {t.editBtn}
              </button>
            )}
          </div>
      </div>

      {/* ===== FILTER ===== */}
      <div
        className="glass-surface rounded-2xl border p-4 flex flex-col lg:flex-row flex-wrap items-stretch lg:items-center gap-3 relative z-30"
        style={{ borderColor: 'var(--color-border)' }}
      >
        <label
          className="flex items-center gap-2 cursor-pointer select-none text-sm px-3 py-2.5 rounded-xl border shrink-0 whitespace-nowrap glass-pill border-slate-300/50 dark:border-white/15"
        >
          <input
            type="checkbox"
            checked={onlyIncomplete}
            onChange={e => { setOnlyIncomplete(e.target.checked); resetPage(); triggerLoading(); }}
            className="w-4 h-4 accent-blue-600"
          />
          <span className="font-semibold" style={{ color: 'var(--color-text-primary)' }}>{t.incompleteToggle}</span>
        </label>

        <div className="relative flex-1 min-w-[260px]">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none opacity-50" />
          <input
            type="text"
            value={query}
            onChange={e => { setQuery(e.target.value); resetPage(); triggerLoading(); }}
            placeholder={t.search}
            className="glass-input w-full rounded-xl pl-9 pr-3 py-2.5 text-sm border outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <CustomSelect
          value={itemCatFilter}
          onChange={val => { setItemCatFilter(val); resetPage(); triggerLoading(); }}
          options={[
            { value: 'ALL', label: `${t.catLabel}: ${t.allOption}` },
            ...catOptions.map(o => ({ value: o.value, label: o.label }))]}
          placeholder={t.allOption}
          className="w-full sm:w-[260px] lg:w-[280px] shrink-0"
          triggerClassName="!px-3 !py-2.5 !text-sm !rounded-xl"
        />
      </div>

      {/* ===== PAGINATION + TABLE dalam 1 container glass ===== */}
            <div className="glass-surface rounded-2xl overflow-hidden relative z-10">
        <PaginationToolbar
          startRow={startRow}
          endRow={endRow}
          total={hasFilter ? filteredItems.length : totalItemsCount}
          currentPage={safePage}
          totalPages={totalPages}
          pageSize={pageSize}
          pageSizeOptions={[25, 50, 100, 500, 1000, 2000, 5000]}
          onPageSizeChange={(size) => { setPageSize(size); setCurrentPage(1); }}
          onPrev={() => setCurrentPage(Math.max(1, safePage - 1))}
          onNext={() => setCurrentPage(Math.min(totalPages, safePage + 1))}
          recordsLabel={t.data}
          ofLabel={t.of}
          pageLabel={t.page}
          showLabel={t.show}
          rowsLabel={t.rows}
        />

      <div className="relative overflow-auto max-h-[68vh] table-scrollbar">
        <table className="w-full text-left border-separate border-spacing-0 min-w-[1000px] text-[11px]">
          <thead className="text-[11px] font-bold uppercase tracking-wider">
            <tr>
              <th className="sticky top-0 left-0 z-30 px-3 py-3.5 text-center whitespace-nowrap w-14 glass-table-head border-b border-slate-300 dark:border-neutral-700">{t.thPick}</th>
              <th className="sticky top-0 z-20 px-3 py-3.5 text-left whitespace-nowrap glass-table-head border-b border-slate-300 dark:border-neutral-700">{t.thItemNo}</th>
              <th className="sticky top-0 z-20 px-3 py-3.5 text-left min-w-[300px] glass-table-head border-b border-slate-300 dark:border-neutral-700">{t.thEnDesc}</th>
              <th className="sticky top-0 z-20 px-3 py-3.5 text-left whitespace-nowrap glass-table-head border-b border-slate-300 dark:border-neutral-700">{t.thUom}</th>
              <th className="sticky top-0 z-20 px-3 py-3.5 text-left whitespace-nowrap glass-table-head border-b border-slate-300 dark:border-neutral-700">{t.thCat}</th>
              <th className="sticky top-0 z-20 px-3 py-3.5 text-left whitespace-nowrap glass-table-head border-b border-slate-300 dark:border-neutral-700">{t.thHsNo}</th>
              <th className="sticky top-0 z-20 px-3 py-3.5 text-left whitespace-nowrap glass-table-head border-b border-slate-300 dark:border-neutral-700">{t.thErpCat}</th>
              <th className="sticky top-0 z-20 px-3 py-3.5 text-center whitespace-nowrap glass-table-head border-b border-slate-300 dark:border-neutral-700">{t.thStatus}</th>
            </tr>
          </thead>
          <tbody className="[&>tr>td]:border-b [&>tr>td]:border-slate-200 dark:[&>tr>td]:border-neutral-800">
            {isLoading ? (
              <TableLoadingRow colSpan={8} label={t.loading} />
            ) : pagedResults.length > 0 ? pagedResults.map(r => {
              const complete = isComplete(r);
                            const isIncomplete = (!r.en_desc || !r.en_desc.trim()) ||
                                                 (!r.en_uom || !r.en_uom.trim()) ||
                                                 (!r.item_category || !r.item_category.trim());
                            const cat = ITEM_CATEGORY_LABELS[r.item_category];
                            const isSelected = selectedRowId === r.id;

              return (
                <tr
                  key={r.id}
                  onClick={() => canUpdate && setSelectedRowId(r.id)}
                  className={`cursor-pointer transition-colors ${
                    isSelected
                      ? (isDark ? 'bg-blue-900/30' : 'bg-blue-50')
                      : 'hover:bg-white/45 dark:hover:bg-white/[0.07]'
                  }`}
                  style={{ cursor: canUpdate ? 'pointer' : 'default' }}
                >
                  <td className={`sticky left-0 z-10 px-3 py-3.5 text-center align-middle ${isSelected ? (isDark ? 'bg-blue-900/30' : 'bg-blue-50') : 'bg-transparent'}`} onClick={e => e.stopPropagation()}>
                    <input
                      type="radio"
                      name="mm-pick"
                      checked={isSelected}
                      onChange={() => canUpdate && setSelectedRowId(r.id)}
                      className="w-4 h-4 cursor-pointer accent-blue-600"
                      title={t.thPick}
                      disabled={!canUpdate}
                    />
                  </td>
                  <td className="px-3 py-3.5 text-left whitespace-nowrap align-middle font-mono font-bold text-blue-600">
                    {r.item_no}
                  </td>
                  <td className="px-3 py-3.5 text-left min-w-[300px] align-middle">
                    <div>
                      <span className={`font-semibold block ${isBlankValue(r.en_desc) ? 'text-red-500 font-semibold italic' : ''}`}>
                        {isBlankValue(r.en_desc) ? UNASSIGNED_LABELS[lang].enDesc : r.en_desc}
                      </span>
                      <span className={`block text-[10px] ${r.cn_desc ? 'opacity-80' : 'opacity-40'}`}>
                        {isBlankValue(r.cn_desc) ? UNASSIGNED_LABELS[lang].cnDesc : r.cn_desc}
                        {!isBlankValue(r.cn_desc) && !complete && <span className="text-[9px] opacity-60 ml-1">[Mandarin]</span>}
                      </span>
                    </div>
                    {!complete && (
                      <span className="inline-flex items-center gap-1 mt-1 px-1.5 py-0.5 rounded text-[9px] font-bold bg-red-500/10 text-red-500 border border-red-500/20">
                        <AlertTriangle size={10} /> {t.incompleteBadge}
                        {isBlankValue(r.en_desc) && ' [EN Desc]'}
                        {isBlankValue(r.en_uom) && ' [EN UoM]'}
                        {isBlankValue(r.item_category) && ' [Category]'}
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-3.5 text-center whitespace-nowrap align-middle font-mono font-semibold">
                    {isBlankValue(r.en_uom)
                      ? (r.cn_uom ? r.cn_uom : UNASSIGNED_LABELS[lang].enUom)
                      : (r.cn_uom && r.en_uom ? `${r.cn_uom} / ${r.en_uom}` : (r.cn_uom ? r.cn_uom : r.en_uom))}
                  </td>
                  <td className="px-3 py-3.5 text-left whitespace-nowrap align-middle">
                    {isBlankValue(r.item_category) || !ITEM_CATEGORY_LABELS[r.item_category] ? (
                      <span className="text-red-500 font-medium">{UNASSIGNED_LABELS[lang].category}</span>
                    ) : (
                      <span className="inline-flex flex-col leading-tight">
                        <span className="font-bold" style={{ color: isDark ? '#93c5fd' : '#1d4ed8' }}>{ITEM_CATEGORY_LABELS[r.item_category]?.ref} - {ITEM_CATEGORY_LABELS[r.item_category]?.[lang === 'CN' ? 'CN' : 'EN'] || ITEM_CATEGORY_LABELS[r.item_category]?.EN}</span>
                        <span className="text-[10px] opacity-70">{ITEM_CATEGORY_LABELS[r.item_category]?.CN}</span>
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-3.5 text-left whitespace-nowrap align-middle">
                    {r.hs_code || '—'}
                  </td>
                  <td className="px-3 py-3.5 text-left whitespace-nowrap align-middle">
                    {r.erp_category || '—'}
                  </td>
                  <td className="px-3 py-3.5 text-center whitespace-nowrap align-middle">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${r.is_active ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20' : 'bg-neutral-500/10 text-neutral-500 dark:text-slate-300 border border-neutral-500/20'}`}>
                      {r.is_active ? t.active : t.inactive}
                    </span>
                  </td>
                </tr>
              );
            }) : (
              <tr>
                <td colSpan={8} className="px-4 py-12">
                  <div className="flex flex-col items-center justify-center gap-2 text-center">
                    <div className="w-12 h-12 rounded-full bg-slate-100/70 dark:bg-white/[0.06] border border-slate-200/70 dark:border-white/15 flex items-center justify-center text-slate-400 dark:text-slate-300">
                      <SearchX size={22} />
                    </div>
                    <span className="text-sm font-medium text-slate-700 dark:text-neutral-200">{t.emptyRow}</span>
                    <span className="text-xs text-slate-500 dark:text-slate-300">
                      {lang === 'ID' ? 'Coba ubah kata kunci atau filter pencarian' : lang === 'CN' ? '请尝试更改关键字或搜索筛选条件' : 'Try changing keywords or search filters'}
                    </span>
                    <button onClick={() => { setQuery(''); setItemCatFilter('ALL'); setOnlyIncomplete(false); resetPage(); }}
                            className="glass-btn-secondary mt-2 inline-flex items-center gap-1.5 px-3 h-8 rounded-lg text-xs font-semibold border border-slate-300 dark:border-neutral-700 transition-colors">
                      {lang === 'ID' ? 'Reset Filter' : lang === 'CN' ? '重置筛选' : 'Reset Filter'}
                    </button>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      </div>

      {!canUpdate && (
        <p className="text-[11px] opacity-60 px-1">{t.readOnlyHint}</p>
      )}

      {/* ===== MODAL UPDATE ONLY ===== */}
      {isEditOpen && editForm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 overflow-y-auto glass-modal-backdrop animate-in fade-in duration-200" data-theme={theme}>
          <div
            className="w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden rounded-2xl border text-slate-900 dark:text-neutral-100 animate-in zoom-in-95 duration-200 glass-modal"
            style={{ color: 'var(--color-text-primary)' }}
          >
            <div className="shrink-0 flex items-center justify-between gap-2 px-6 py-4 border-b" style={{ borderColor: 'var(--color-border)' }}>
              <h3 className="text-base font-bold flex items-center gap-2" style={{ color: '#0284C7' }}>
                <Edit size={18} /> {t.editTitle}
              </h3>
              <button type="button" onClick={() => { setIsEditOpen(false); setUomDropdownOpen(false); setEditForm(null); setSelectedRowId(null); }} className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:text-white dark:hover:bg-white/10 transition-colors cursor-pointer">
                              <X size={20} />
                            </button>
            </div>

            <form onSubmit={handleSaveEdit} className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* ==== LEFT COLUMN ==== */}
                <div className="space-y-4">
                  {/* Item No — read-only */}
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>{t.itemNo}</label>
                    <input type="text" readOnly value={editForm.item_no} className={fieldCls + ' font-mono font-bold'} style={readOnlyStyle} />
                  </div>

                  {/* Item Description (CN) */}
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>{t.cnDesc}</label>
                    <textarea rows={3} value={editForm.cn_desc} onChange={e => setEditForm({ ...editForm, cn_desc: e.target.value })} className={fieldCls + ' resize-y'} style={fieldStyle} />
                  </div>

                  {/* Item Description (EN) + Auto-Translate link */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--color-text-secondary)' }}>{t.enDesc}</label>
                      <button
                        type="button"
                        onClick={() => {
                          const cn = editForm.cn_desc || '';
                          if (cn.trim()) {
                            // First try suggested clean English translation
                            const orig = items.find(r => r.id === editForm.id);
                            let mapped = (orig as any)?.en_desc_suggested?.trim() || '';
                            if (!mapped || /[\u4e00-\u9fff]/.test(mapped)) {
                              mapped = translateCnToEn(cn);
                            }
                            // Guarantee no CJK remains (spec: [\u4e00-\u9fa5] must be empty)
                            const clean = mapped.replace(/[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/g, '').trim();
                            if (clean && clean !== (editForm.en_desc || '')) {
                              setEditForm({ ...editForm, en_desc: clean });
                              showToast(t.translateSuccess);
                            } else if (!hasUntranslatedCjk(cn)) {
                              showToast(t.translateNoCjk);
                            } else {
                              setEditForm({ ...editForm, en_desc: clean || 'Description' });
                              showToast(t.translateSuccess);
                            }
                          } else {
                            showToast(t.translateEmptyCn);
                          }
                        }}
                        className="text-blue-500 hover:underline text-xs cursor-pointer"
                      >
                        {t.autoTranslate}
                      </button>
                    </div>
                    <textarea rows={3} value={editForm.en_desc} onChange={e => setEditForm({ ...editForm, en_desc: e.target.value })} className={fieldCls + ' resize-y'} style={fieldStyle} />
                  </div>
                </div>

                {/* ==== RIGHT COLUMN ==== */}
                <div className="space-y-4">
                  {/* UoM (CN) & UoM (EN) + Auto-Map link */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--color-text-secondary)' }}>{t.uomLabel}</label>
                      <button
                        type="button"
                        onClick={() => {
                          const cn = (editForm.cn_uom || '').trim();
                          const en = (editForm.en_uom || '').trim().toUpperCase();
                          if (!cn && !en) {
                            showToast(t.mapEmptyUom);
                            return;
                          }
                          // Bidirectional: if CN filled, map to EN; else if EN filled, map to CN
                          if (cn) {
                            const mappedEn = mapToStandardBaseUnit(cn);
                            if (mappedEn && mappedEn !== en) {
                              setEditForm({ ...editForm, en_uom: mappedEn });
                              showToast(t.mapSuccess);
                            } else {
                              showToast(t.mapOverride);
                            }
                          } else if (en) {
                            // Reverse map EN -> CN using standard reference
                            const cnMap = mapStandardToCn(en);
                            if (cnMap && cnMap !== cn) {
                              setEditForm({ ...editForm, cn_uom: cnMap });
                              showToast(t.mapSuccess);
                            } else {
                              showToast(t.mapOverride);
                            }
                          }
                        }}
                        className="text-blue-500 hover:underline text-xs cursor-pointer"
                      >
                        {t.autoMapUom}
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider mb-1 opacity-70" style={{ color: 'var(--color-text-secondary)' }}>CN</label>
                        <input type="text" value={editForm.cn_uom} onChange={e => setEditForm({ ...editForm, cn_uom: e.target.value })} className={fieldCls + ' font-mono'} style={fieldStyle} />
                      </div>
                      <div className="relative">
                        <label className="block text-[10px] font-bold uppercase tracking-wider mb-1 opacity-70" style={{ color: 'var(--color-text-secondary)' }}>EN</label>
                        <input
                          type="text"
                          value={editForm.en_uom}
                          onChange={e => { setEditForm({ ...editForm, en_uom: e.target.value.toUpperCase() }); setUomDropdownOpen(true); }}
                          onFocus={() => setUomDropdownOpen(true)}
                          onBlur={() => { window.setTimeout(() => setUomDropdownOpen(false), 150); }}
                          className={fieldCls + ' font-mono'}
                          style={fieldStyle}
                          placeholder="e.g. PCS"
                          autoComplete="off"
                        />
                        {uomDropdownOpen && (() => {
                          const q = (editForm.en_uom || '').trim().toUpperCase();
                          const filtered = UOM_OPTIONS.filter(opt => {
                            if (!q) return true;
                            const hay = `${opt.value} ${opt.label}`.toUpperCase();
                            return hay.includes(q);
                          }).slice(0, 12);
                          if (filtered.length === 0) return null;
                          return (
                            <div className="absolute right-0 z-[80] mt-1 w-auto min-w-[220px] max-w-[260px] rounded-xl border shadow-2xl shadow-slate-900/15 backdrop-blur-xl bg-white/95 border-slate-200/90 dark:bg-[#111e35]/95 dark:border-sky-400/25 dark:shadow-black/60 max-h-56 overflow-y-auto p-1">
                              {filtered.map(opt => {
                                const isActive = (editForm.en_uom || '').toUpperCase() === opt.value.toUpperCase();
                                return (
                                  <button
                                    key={opt.value}
                                    type="button"
                                    onMouseDown={(e) => { e.preventDefault(); setEditForm({ ...editForm, en_uom: opt.value.toUpperCase() }); setUomDropdownOpen(false); }}
                                    className={`w-full flex flex-col gap-0.5 rounded-lg px-3 py-2 text-left transition-colors cursor-pointer ${isActive ? 'bg-sky-500/15 text-sky-700 font-semibold dark:bg-sky-500/25 dark:text-sky-200' : 'text-slate-700 hover:bg-sky-500/10 dark:text-slate-200 dark:hover:bg-white/10'}`}
                                  >
                                    <span className="text-xs font-mono font-semibold">{opt.value}</span>
                                    <span className="text-[10px] opacity-70 truncate">{opt.label}</span>
                                  </button>
                                );
                              })}
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                  </div>

                  {/* ERP Category */}
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>{t.erpCat}</label>
                    <CustomSelect
                      value={editForm.erp_category}
                      onChange={val => onErpChange(val)}
                      options={[
                        { value: '', label: `-- ${lang === 'ID' ? 'Pilih' : lang === 'CN' ? '选择' : 'Select'} ERP Category --` },
                        ...ERP_CATEGORIES.map(c => ({ value: c, label: c }))]}
                      placeholder="Select ERP Category"
                      triggerStyle={fieldStyle}
                      triggerClassName={fieldCls}
                    />
                  </div>

                  {/* Item Category — auto, read-only */}
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>{t.itemCatAuto}</label>
                    <input type="text" readOnly value={editForm.item_category ? `${catLabelText(editForm.item_category, lang, true)} · ${ITEM_CATEGORY_LABELS[editForm.item_category]?.CN ?? ''}` : '—'} placeholder="—" className={fieldCls + ' opacity-80 font-semibold'} style={readOnlyStyle} />
                  </div>

                  {/* HS No. (Optional) */}
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>{t.hsNo}</label>
                    <input type="text" value={editForm.hs_code} onChange={e => setEditForm({ ...editForm, hs_code: e.target.value })} className={fieldCls + ' font-mono'} style={fieldStyle} />
                  </div>

                  {/* Toggle Is Active */}
                  <div className="flex items-center justify-between rounded-xl border px-3 py-2.5" style={{ borderColor: 'var(--color-border)', backgroundColor: isDark ? 'rgba(38,38,38,0.5)' : '#f8fafc' }}>
                    <span className="text-sm font-bold">{t.isActive}</span>
                    <label className="relative inline-flex items-center cursor-pointer select-none">
                      <input type="checkbox" checked={editForm.is_active} onChange={e => setEditForm({ ...editForm, is_active: e.target.checked })} className="sr-only peer" />
                      <div className="w-10 h-6 bg-neutral-300 rounded-full peer dark:bg-neutral-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border after:border-gray-300 after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600" />
                      <span className="ml-2 text-xs font-bold" style={{ color: editForm.is_active ? '#10b981' : 'var(--color-text-secondary)' }}>
                        {editForm.is_active ? t.active : t.inactive}
                      </span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Toast notification */}
              {toast && (
                <div className="fixed bottom-4 right-4 z-50 rounded-xl px-4 py-2.5 text-xs font-bold text-white shadow-lg animate-in slide-in-from-bottom-2" style={{ backgroundColor: '#0284C7' }}>
                  {toast}
                </div>
              )}

              <div className="flex justify-end gap-3 pt-4 border-t" style={{ borderColor: 'var(--color-border)' }}>
                <button
                  type="button"
                  onClick={() => { setIsEditOpen(false); setEditForm(null); setSelectedRowId(null); }}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold border transition-all"
                  style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-secondary)' }}
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-8 py-2.5 rounded-xl text-xs font-bold text-white shadow-lg shadow-blue-500/20 transition-all active:scale-95 disabled:opacity-60"
                  style={{ backgroundColor: '#0284C7' }}
                >
                  {isSubmitting ? '...' : t.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ItemMasterManagement;
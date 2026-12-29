import { USE_MOCK, setAuthToken, setServerTime, getAuthToken, type AuthUser } from './services/env';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ArrowLeft,
  Plus,
  Pencil,
  Trash2,
  Moon,
  Sun,
  Clock as ClockIcon,
  User,
  Building2,
  X,
  History,
  ChevronLeft,
  ChevronRight,
  Search,
  Lock,
  LogOut,
  LogIn,
  Menu
} from 'lucide-react';
import { SearchX } from 'lucide-react';

import ThemeDayNightSwitch from './components/ThemeDayNightSwitch';
import './components/ThemeDayNightSwitch.css';
import { CustomDatePicker } from './components/CustomDatePicker';
import { CustomSelect } from './components/CustomSelect';
import { SquareLoader } from './components/SquareLoader';
import { TableLoadingRow } from './components/TableLoadingRow';
import { ConfirmModal } from './components/ConfirmModal';
import './components/SquareLoader.css';
import { AuthModal } from './modals/AuthModal';
import { PublicCatalog } from './modals/PublicCatalog';
import { WasteScrapManagement } from './components/WasteScrapManagement';
import { PaginationToolbar } from './components/PaginationToolbar';
import { ItemMasterManagement } from './components/ItemMasterManagement';
// User Management dipindahkan ke iWeb (dikelola langsung di iWeb) — komponen & tab dinonaktifkan di frontend.
// import { UserManagement } from './components/UserManagement';
import { ITEM_CATEGORY_LABELS } from './data/itemCategoryReference';

import {
  DEPARTMENTS,
  SCRAP_CATEGORIES,
  WASTE_CATEGORIES,
  getApplicants,
  getAvailableQty,
  type Department,
  type MroRecord,
  type ScrapStatus,
  mroApi,
  resolveItemName,
  onlyCompleteActive,
  roleLabel,
  isPmcAdmin,
  isNormalUser,
  type MasterItem,
} from './services/mroApi';

const THREE_DAYS_MS = 3 * 24 * 60 * 60 * 1000;

const THEME_KEY = 'mro-theme';

/* ============================================================
   SESSION PERSISTENCE (sessionStorage) — survives F5 / Ctrl+R
   Keeps role, department and the last active tab. Only Logout
   clears it and returns the app to the Guest view.
   ============================================================ */
const SESSION_KEY = 'mro-session-v1';

type AppTab = 'mro' | 'waste' | 'master' | 'users';

interface AppSession {
  isLoggedIn: boolean;
  currentUser: string;
  currentDept: Department;
  activeTab: AppTab;
  authUser?: AuthUser | null;
}

const readSession = (): AppSession | null => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AppSession>;
    if (typeof parsed?.isLoggedIn !== 'boolean') return null;
    const tab: AppTab = (['mro', 'waste', 'master'] as AppTab[]).includes(parsed.activeTab as AppTab)
      ? (parsed.activeTab as AppTab)
      : 'mro';
    return {
      isLoggedIn: parsed.isLoggedIn,
      currentUser: typeof parsed.currentUser === 'string' ? parsed.currentUser : '',
      currentDept: typeof parsed.currentDept === 'string' ? parsed.currentDept : 'IT',
      activeTab: tab,
      authUser: parsed.authUser ?? null,
    };
  } catch {
    return null;
  }
};

const writeSession = (s: AppSession) => {
  if (typeof window === 'undefined') return;
  try { sessionStorage.setItem(SESSION_KEY, JSON.stringify(s)); } catch { /* ignore quota */ }
};

const clearSession = () => {
  if (typeof window === 'undefined') return;
  try { sessionStorage.removeItem(SESSION_KEY); } catch { /* ignore */ }
};

const getCategoryOptions = (items: Record<string, any>): { value: string; label: string }[] => {
    const seen = new Set<string>();
    const options: { value: string; label: string }[] = [];
    if (!items) return options;
    Object.values(items).forEach((item: any) => {
      const code = typeof item?.category === 'string' ? item.category.trim() : '';
      // Jangan masukkan kategori kosong / placeholder
      if (!code || code.includes('belum diisi') || code.includes('not filled') || code.includes('未填写') || seen.has(code)) return;
      seen.add(code);
      const def = ITEM_CATEGORY_LABELS[code];
      // value tetap kode asli agar logika filtering tidak berubah
      options.push({ value: code, label: def ? `${def.ref} - ${def.EN} (${def.CN})` : code });
    });
    return options.sort((a, b) => a.value.localeCompare(b.value));
  };

interface FilterState {
  from: string;
  to: string;
  issuedNo: string;
  itemNo: string;
  status: ScrapStatus | "ALL";
  category: string | "ALL";
  adminDept: Department | "ALL";
}

const EMPTY_FILTERS: FilterState = {
  from: "2026-01-01",
  to: "2026-12-31",
  issuedNo: "",
  itemNo: "",
  status: "ALL",
  category: "ALL",
  adminDept: "ALL"
};

/* ============================================================
   I18N DICTIONARY — ID / EN / CN  (100% UI coverage)
   ============================================================ */
const I18N = {
  ID: {
    // Sub-header
    backBtn: "Kembali ke KEK Reporting (iWeb)",
    pageTitle: "Modul MRO Data",
    pageSubtitle: "Mutasi Internal & Kontrol Pemakaian MRO • DJBC PER-24/BC/2023",
    loginDept: "Login Dept (RBAC):",
    deptReadOnly: "Departemen Aktif:",
    themeLight: "Terang",
    themeDark: "Gelap",
    themeTitle: "Ganti Mode Terang / Gelap",
    // Info bars
    rbacBanner: "Filter RBAC Aktif: Menampilkan riwayat MRO milik departemen",
    adminBanner: "Mode ADMIN ONLY: Akses penuh ke seluruh departemen (tanpa batas 3 hari).",
    jumpserverTime: "Waktu Jumpserver",
    // Filter panel
    fromDate: "Dari Tanggal",
    toDate: "Sampai Tanggal",
    issuedNo: "No. Pengeluaran",
    issuedNoPlaceholder: "Cari No. ISS...",
    itemNo: "Kode Barang",
    itemNoPlaceholder: "Item No...",
    wasteScrap: "Status Waste/Scrap",
    category: "Kategori Barang",
    adminDept: "Filter Dept (Admin)",
    all: "Semua",
    allDepartments: "Semua Departemen",
    inUse: "In use",
    stillInUse: "Masih digunakan",
    wasteClassificationLabel: "KLASIFIKASI LIMBAH:",
    scrap: "Scrap",
    btnFind: "Cari",
    btnReset: "Reset",
    resetTitle: "Reset Filter",
    // Toolbar
    btnAdd: "Add new",
    btnEdit: "Edit",
    btnDelete: "Delete",
    deleteHint: "Penghapusan hanya diizinkan maksimal 3 hari setelah tanggal pengeluaran (Jumpserver timestamp). Lewat dari itu terkunci, kecuali ADMIN ONLY.",
    // Table headers
    colSel: "PILIH",
    colNo: "NO",
    colDept: "DEPARTEMEN",
    colIssuedNo: "NO. PENGELUARAN",
    colIssuedDate: "TGL PENGELUARAN",
    colAge: "STATUS UMUR",
    colItemNo: "KODE BARANG",
    colLot: "LOT / BATCH",
    colItemName: "NAMA BARANG",
    colCategory: "KATEGORI BARANG",
    colUom: "SATUAN",
    colQty: "JUMLAH",
    colApplicant: "PEMOHON",
    colStoreLoc: "LOKASI GUDANG",
    colWaste: "STATUS WASTE/SCRAP",
    colAction: "AKSI",
    // Age status
    locked: "Terkunci",
    hourAgo: "jam lalu",
    dayAgo: "hari",
    tabMroData: "MRO Data",
    tabWasteScrap: "Waste/Scrap Management",
    tabItemMaster: "Item Master Management",
    tabUserManagement: "User Management",
    noData: "Data tidak ditemukan untuk departemen",
    noDataSuggestion: "Coba ubah kata kunci atau filter pencarian",
    // Pagination
    records: "Data",
    page: "Halaman",
        of: "dari",
        data: "Data",
    show: "Tampilkan",
    rows: "baris",
    // Modal Add
    addTitle: "Tambah Data MRO Baru",
    addDesc: "Catat pengeluaran material MRO (Mutasi Internal / WMS Outbound).",
    labelDept: "Departemen",
    labelItemNo: "Item No.",
    labelItemDesc: "Keterangan Item (Trilingual)",
    issuedListItems: "Issued List Items",
    tblNo: "No",
    tblApplicant: "Applicant",
    tblLot: "Lot / Batch",
    tblIssuedNo: "Issued No.",
    tblDate: "Date",
    tblQty: "Qty",
    tblStoreLoc: "Store Loc",
    tblAction: "Aksi",
    addRow: "Tambah Baris",
    itemCategory: "Item Category",
    uom: "UoM",
    availableQty: "Available Qty",
    clearItem: "Hapus pilihan item",
    searchItemPlaceholder: "Cari kode / nama barang...",
    noItemFound: "Tidak ada item cocok",
    validateMsg: "Validasi: Total Quantity tidak boleh melebihi Available Quantity. Tombol Save akan dinonaktifkan jika validasi gagal.",
    btnCancel: "Batal",
    btnSave: "Save",
    // Modal Edit
    editTitle: "Update Data MRO",
    editIssuedDate: "Issued Date",
    editUom: "Unit of Measure",
    editScrapClass: "Klasifikasi Waste/Scrap",
    editStoreLoc: "Store Location",
    editQty: "Quantity",
    editApplicant: "Applicant",
    editHint: "Simpan perubahan klasifikasi Waste/Scrap. Lokasi, Qty, dan Pemohon dapat diubah.",
    quantityLimit: "Quantity harus antara 1 sampai {qty}.",
    stockEmpty: "Stok habis: AVAILABLE QTY = 0. Transaksi tidak dapat disimpan.",
    qtyExceedsMsg: "Total QTY ({requested}) melebihi AVAILABLE QTY ({available}). Kurangi jumlah permintaan.",
    pickItemFirst: "Pilih item terlebih dahulu.",
    issuedNoRequired: "Nomor Pengeluaran (Issued No) tidak boleh kosong.",
    qtyRowInvalid: "Quantity tiap baris harus lebih besar dari 0.",
    qtyZeroMsg: "Total QTY harus lebih besar dari 0.",
    btnUpdate: "Update",
    // Messages
    confirmTitle: "Konfirmasi Penghapusan Data",
    confirmDesc: "Data yang dipilih akan dihapus secara permanen. Pastikan nomor dokumen dan barang yang dipilih sudah benar.",
    confirmDelete: "Hapus data ini secara permanen?",
    deleteDenied: "Akses Ditolak: Batas waktu penghapusan (3 hari) sudah terlewati.",
    deleteFailed: "Gagal menghapus data.",
    saveSuccess: "Data MRO baru berhasil disimpan.",
    updateSuccess: "Data MRO berhasil diperbarui.",
    authLoadingLogin: "Memuat dashboard...",
    authLoadingLogout: "Keluar dari sesi...",
    wmDept: "DEPT",
    receiptNo: "Transaction ID",
    receiptNoLabel: "No. Transaksi",
    receiptDate: "Transaction Date",
    receiptDateLabel: "Tgl Transaksi",
    warehouse: "Warehouse",
    dept: "Departemen",
    btnClear: "Bersihkan",
    btnSubmit: "Kirim",
    totalItemsLabel: "Total Items",
    totalQtyLabel: "Total Qty",
    tblItemCode: "Item Code / ID",
    tblItemDesc: "Item Description",
    tblItemEN: "[EN]",
    tblItemCN: "[CN]",
  },
  EN: {
    backBtn: "Back to KEK Reporting (iWeb)",
    pageTitle: "MRO Data Module",
    pageSubtitle: "Internal Material Issue & MRO Lifecycle • Compliant with DJBC PER-24/BC/2023",
    loginDept: "Login Dept (RBAC):",
    deptReadOnly: "Active Department:",
    themeLight: "Light",
    themeDark: "Dark",
    themeTitle: "Switch Light / Dark Mode",
    rbacBanner: "Active RBAC Filter: Showing MRO history belonging to department",
    adminBanner: "ADMIN ONLY Mode: Full access to all departments (no 3-day limit).",
    jumpserverTime: "Jumpserver Time",
    fromDate: "From Date",
    toDate: "To Date",
    issuedNo: "Issued No.",
    issuedNoPlaceholder: "Search ISS No...",
    itemNo: "Item Code",
    itemNoPlaceholder: "Item No...",
    wasteScrap: "Waste/Scrap Status",
    category: "Item Category",
    adminDept: "Dept Filter (Admin)",
    all: "All",
    allDepartments: "All Departments",
    inUse: "In use",
    stillInUse: "Still in use",
    wasteClassificationLabel: "WASTE CLASSIFICATION:",
    scrap: "Scrap",
    btnFind: "Find",
    btnReset: "Reset",
    resetTitle: "Reset Filters",
    btnAdd: "Add new",
    btnEdit: "Edit",
    btnDelete: "Delete",
    deleteHint: "Deletion is only allowed within 3 days of the issued date (Jumpserver timestamp). Beyond that it is locked, except for ADMIN ONLY.",
    colSel: "SEL",
    colNo: "NO",
    colDept: "DEPARTMENT",
    colIssuedNo: "ISSUED NO.",
    colIssuedDate: "ISSUED DATE",
    colAge: "AGE STATUS",
    colItemNo: "ITEM NO.",
    colLot: "LOT / BATCH",
    colItemName: "ITEM NAME",
    colCategory: "ITEM CATEGORY",
    colUom: "UNIT OF MEASURE",
    colQty: "QUANTITY",
    colApplicant: "APPLICANT",
    colStoreLoc: "STORE LOCATION",
    colWaste: "WASTE/SCRAP STATUS",
    colAction: "ACTION",
    locked: "Locked",
    hourAgo: "hours ago",
    dayAgo: "day",
    tabMroData: "MRO Data",
    tabWasteScrap: "Waste/Scrap Management",
    tabItemMaster: "Item Master Management",
    tabUserManagement: "User Management",
    noData: "No data found for department",
    noDataSuggestion: "Try changing keywords or search filters",
    records: "Records",
    page: "Page",
        of: "of",
        data: "Records",
    show: "Show",
    rows: "rows",
    addTitle: "Add New MRO Data",
    addDesc: "Record MRO material issue (Internal Mutation / WMS Outbound).",
    labelDept: "Department",
    labelItemNo: "Item No.",
    labelItemDesc: "Item Description (Trilingual)",
    issuedListItems: "Issued List Items",
    tblNo: "No",
    tblApplicant: "Applicant",
    tblLot: "Lot / Batch",
    tblIssuedNo: "Issued No.",
    tblDate: "Date",
    tblQty: "Qty",
    tblStoreLoc: "Store Loc",
    tblAction: "Action",
    addRow: "Add Row",
    itemCategory: "Item Category",
    uom: "UoM",
    availableQty: "Available Qty",
    clearItem: "Clear item selection",
    searchItemPlaceholder: "Search code / item name...",
    noItemFound: "No matching item found",
    validateMsg: "Validation: Total Quantity must not exceed Available Quantity. The Save button is disabled when validation fails.",
    btnCancel: "Cancel",
    btnSave: "Save",
    editTitle: "Update MRO Data",
    editIssuedDate: "Issued Date",
    editUom: "Unit of Measure",
    editScrapClass: "Waste/Scrap Classification",
    editStoreLoc: "Store Location",
    editQty: "Quantity",
    editApplicant: "Applicant",
    editHint: "Save the Waste/Scrap classification change. Location, Qty, and Applicant can be edited.",
    quantityLimit: "Quantity must be between 1 and {qty}.",
    stockEmpty: "Stock exhausted: AVAILABLE QTY = 0. The transaction cannot be saved.",
    qtyExceedsMsg: "Total QTY ({requested}) exceeds AVAILABLE QTY ({available}). Reduce the requested quantity.",
    pickItemFirst: "Select item & row first.",
    issuedNoRequired: "Issued No cannot be empty.",
    qtyRowInvalid: "Quantity for every row must be greater than 0.",
    qtyZeroMsg: "Total QTY must be greater than 0.",
    btnUpdate: "Update",
    confirmTitle: "Confirm Record Deletion",
    confirmDesc: "The selected record will be permanently deleted. Please make sure the document number and item are correct.",
    confirmDelete: "Permanently delete this record?",
    deleteDenied: "Access Denied: The 3-day deletion window has passed.",
    deleteFailed: "Failed to delete the record.",
    saveSuccess: "New MRO data saved successfully.",
    updateSuccess: "MRO data updated successfully.",
    authLoadingLogin: "Signing in...",
    authLoadingLogout: "Signing out...",
    wmDept: "DEPT",
    receiptNo: "Transaction ID",
    receiptNoLabel: "Receipt No.",
    receiptDate: "Transaction Date",
    receiptDateLabel: "Receipt Date",
    warehouse: "Warehouse",
    dept: "Department",
    btnClear: "Clear",
    btnSubmit: "Submit",
    totalItemsLabel: "Total Items",
    totalQtyLabel: "Total Qty",
    tblItemCode: "Item Code / ID",
    tblItemDesc: "Item Description",
    tblItemEN: "[EN]",
    tblItemCN: "[CN]",
  },
  CN: {
    backBtn: "返回 KEK 报表 (iWeb)",
    pageTitle: "MRO 备件模块",
    pageSubtitle: "内部领用与报废追踪 • 符合海关 PER-24/BC/2023 规范",
    loginDept: "登录部门 (RBAC):",
    deptReadOnly: "当前活动部门:",
    themeLight: "浅色",
    themeDark: "深色",
    themeTitle: "切换浅色 / 深色模式",
    rbacBanner: "当前 RBAC 过滤：显示所属部门的 MRO 记录",
    adminBanner: "仅管理员模式：可访问全部部门（无 3 天限制）。",
    jumpserverTime: "跳板机时间",
    fromDate: "开始日期",
    toDate: "结束日期",
    issuedNo: "出库单号",
    issuedNoPlaceholder: "搜索出库单号...",
    itemNo: "物料编码",
    itemNoPlaceholder: "物料编号...",
    wasteScrap: "报废状态",
    category: "物料类别",
    adminDept: "部门筛选 (管理员)",
    all: "全部",
    allDepartments: "全部部门",
    inUse: "使用中",
    stillInUse: "使用中",
    wasteClassificationLabel: "废料分类：",
    scrap: "报废",
    btnFind: "查询",
    btnReset: "重置",
    resetTitle: "重置筛选",
    btnAdd: "新增",
    btnEdit: "编辑",
    btnDelete: "删除",
    tabMroData: "MRO 数据",
    tabWasteScrap: "废料/报废管理",
    tabItemMaster: "物料主数据管理",
    tabUserManagement: "用户管理",
    deleteHint: "仅允许在出库日期后 3 天内删除（跳板机时间戳）。超期将锁定，仅管理员可操作。",
    colSel: "选择",
    colNo: "序号",
    colDept: "部门",
    colIssuedNo: "出库单号",
    colIssuedDate: "出库日期",
    colAge: "时效状态",
    colItemNo: "物料编号",
    colLot: "批次号",
    colItemName: "物料名称",
    colCategory: "物料类别",
    colUom: "计量单位",
    colQty: "数量",
    colApplicant: "领用人",
    colStoreLoc: "库位",
    colWaste: "报废状态",
    colAction: "操作",
    locked: "已锁定",
    hourAgo: "小时前",
    dayAgo: "天",
    noData: "未找到该部门的记录",
    noDataSuggestion: "请尝试更改关键字或搜索筛选条件",
    records: "记录数",
    page: "第",
        of: "共",
        data: "记录数",
    show: "显示",
    rows: "行",
    addTitle: "新增 MRO 数据",
    addDesc: "登记 MRO 物料领用（内部调拨 / WMS 出库）。",
    labelDept: "部门",
    labelItemNo: "物料编号",
    labelItemDesc: "物料描述（三语）",
    issuedListItems: "领用明细",
    tblNo: "序号",
    tblApplicant: "领用人",
    tblLot: "批次号",
    tblIssuedNo: "出库单号",
    tblDate: "日期",
    tblQty: "数量",
    tblStoreLoc: "库位",
    tblAction: "操作",
    addRow: "添加行",
    itemCategory: "物料类别",
    uom: "计量单位",
    availableQty: "可用数量",
    clearItem: "清除所选物料",
    searchItemPlaceholder: "搜索代码 / 物料名称...",
    noItemFound: "未找到匹配的物料",
    receiptNo: "交易 ID",
    receiptNoLabel: "单据编号",
    receiptDate: "交易日期",
    receiptDateLabel: "出库日期",
    warehouse: "仓库",
    dept: "部门",
    btnClear: "清空",
    btnSubmit: "提交",
    totalItemsLabel: "总物料数",
    totalQtyLabel: "总数量",
    tblItemCode: "物料代码 / ID",
    tblItemDesc: "物料描述",
    tblItemEN: "[EN]",
    tblItemCN: "[CN]",
    validateMsg: "保存前请确保所有字段有效。",
    btnCancel: "取消",
    editTitle: "更新 MRO 数据",
    editIssuedDate: "出库日期",
    editUom: "计量单位",
    editScrapClass: "报废分类",
    editStoreLoc: "库位",
    editQty: "数量",
    editApplicant: "领用人",
    editHint: "保存报废分类变更。库位、数量与领用人可修改。",
    quantityLimit: "数量必须在 1 到 {qty} 之间。",
    stockEmpty: "库存耗尽：AVAILABLE QTY = 0。无法保存该交易。",
    qtyExceedsMsg: "QTY 总计 ({requested}) 超过可用数量 ({available})。请减少请求数量。",
    pickItemFirst: "请先选择物料。",
    issuedNoRequired: "出库单号不能为空。",
    qtyRowInvalid: "每一行的数量都必须大于 0。",
    qtyZeroMsg: "数量总计必须大于 0。",
    btnUpdate: "更新",
    confirmTitle: "确认删除记录",
    confirmDesc: "所选记录将被永久删除。请确认已选择正确的文件编号和商品。",
    confirmDelete: "确定永久删除此记录？",
    deleteDenied: "拒绝访问：已超过 3 天删除期限。",
    deleteFailed: "删除记录失败。",
    saveSuccess: "新MRO数据已成功保存。",
    updateSuccess: "MRO数据已成功更新。",
    authLoadingLogin: "正在登录...",
    authLoadingLogout: "正在退出...",
    wmDept: "部门"
  }
} as const;

type LangKey = keyof typeof I18N;

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [mroRecords, setMroRecords] = useState<MroRecord[]>([]);
  // Live master map — always re-read from mro-master-items-v13
  const [masterItems, setMasterItems] = useState<Record<string, any>>(() => mroApi.getMasterItems());
  // Session hydration — restores role, department and last tab after F5 / Ctrl+R
  const initialSession = readSession();
  const [activeDept, setActiveDept] = useState<Department>(initialSession?.currentDept ?? 'IT');
  const [currentUser, setCurrentUser] = useState<string>(initialSession?.currentUser ?? '');
  const [authUser, setAuthUser] = useState<AuthUser | null>(initialSession?.authUser ?? null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(initialSession?.isLoggedIn ?? false);
  const [authTransition, setAuthTransition] = useState<'login' | 'logout' | null>(null);
  const [activeTab, setActiveTab] = useState<'mro' | 'waste' | 'master' | 'users'>(initialSession?.activeTab ?? 'mro');
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [publicQuery, setPublicQuery] = useState('');
  const [publicCategory, setPublicCategory] = useState('ALL');
  const [lang, setLang] = useState<LangKey>('ID');
  const [jumpserverTime, setJumpserverTime] = useState<Date>(new Date());
  const [selectedId, setSelectedId] = useState<number | null>(null);

  // RBAC helper: PMC admin di mode API (rbac_role PMC_ADMIN) atau mode mock (dept ADMIN-PMC).
  // Mode selalu dipisah eksplisit: API asli pakai rbac_role, mock pakai dept simulasi terpilih.
  const isPmcAdminUser = USE_MOCK
    ? activeDept === 'ADMIN-PMC'
    : (authUser?.rbac_role || '').toUpperCase() === 'PMC_ADMIN';

  // Pagination
  const [pageSize, setPageSize] = useState<10 | 25 | 50 | 100 | 500>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Filters — `draft` is what the user edits, `applied` is what actually filters the table
  const [draftFilters, setDraftFilters] = useState<FilterState>(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState<FilterState>(EMPTY_FILTERS);
  const [isLoading, setIsLoading] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [deleteTargetId, setDeleteTargetId] = useState<number | null>(null);
    const [isScrolled, setIsScrolled] = useState<boolean>(false); // scroll state for floating glass header (>=24px)
    const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false); // <md dropdown menu

    useEffect(() => {
      const handleScroll = () => setIsScrolled(window.scrollY > 24);
      handleScroll();
      window.addEventListener('scroll', handleScroll, { passive: true });
      return () => window.removeEventListener('scroll', handleScroll);
    }, []);

  const triggerLoading = () => {
    setIsLoading(true);
    setTimeout(() => setIsLoading(false), 350);
  };

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editStatus, setEditStatus] = useState<ScrapStatus>('In use');
  const [editApplicant, setEditApplicant] = useState('');
  const [itemQuery, setItemQuery] = useState('');
  const [selectedItem, setSelectedItem] = useState<string | null>(null);
  const [selectedItemObj, setSelectedItemObj] = useState<any>(null);
  const [searchResults, setSearchResults] = useState<{ code: string; item: any }[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const itemSearchDebounceRef = useRef<number | null>(null);
  const [showItemList, setShowItemList] = useState(false);
  const itemSearchRef = useRef<HTMLDivElement>(null);
  const [addReceiptNo, setAddReceiptNo] = useState('');
  const [addReceiptDate, setAddReceiptDate] = useState(new Date().toISOString().split('T')[0]);
  const [addWarehouse, setAddWarehouse] = useState('IT-MRO');
  const [addQty, setAddQty] = useState(1);
  const [issuedRows, setIssuedRows] = useState<{ id: number; item: any; item_id: number; qty: number }[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [editStoreLoc, setEditStoreLoc] = useState('');
  const [editQty, setEditQty] = useState(1);
  const [editQtyOriginal, setEditQtyOriginal] = useState(1);
  const [editStatusOriginal, setEditStatusOriginal] = useState<ScrapStatus>('In use');

  const t = I18N[lang];
  const isDarkMode = theme === 'dark';

  // MRO Data table — always re-fetched from tx_code: 41 (scope MY_DEPT)
    const refreshMroTable = async (q: string = '') => {
      try {
        const { items } = await mroApi.getMroDashboardItems(q, 'MY_DEPT');
        setMroRecords(items as any);
      } catch (err) {
        console.error('Failed to load MRO dashboard (tx_code 41):', err);
        showToast(lang === 'ID' ? 'Gagal memuat data MRO.' : lang === 'EN' ? 'Failed to load MRO data.' : '加载 MRO 数据失败。');
      }
    };

    // Reset ALL MRO Data state immediately on logout / auth loss (no dept data leakage).
    const resetMroState = () => {
      setMroRecords([]);
      setSelectedId(null);
      setSearchResults([]);
      setSelectedItem(null);
      setSelectedItemObj(null);
      setShowItemList(false);
      setItemQuery('');
    };

    // Fetch Item Master (tx_code: 30) and merge into masterItems so KATEGORI BARANG
    // lookup works even if the user never opened the Item Master tab.
    const refreshMasterItems = async (limit: number = 1000) => {
      try {
        const { items } = await mroApi.checkItems('', limit);
        if (!Array.isArray(items) || items.length === 0) return;
        const map: Record<string, any> = {};
        for (const it of items) {
          if (!it) continue;
          const id = it.item_id != null ? String(it.item_id) : '';
          const no = it.item_no || it.code || '';
          const src = it.item_no_src || '';
          if (id) map[id] = { ...(map[id] || {}), ...it };
          if (no) map[no] = { ...(map[no] || {}), ...it };
          if (src) map[src] = { ...(map[src] || {}), ...it };
        }
        setMasterItems(prev => ({ ...mroApi.getMasterItems(), ...prev, ...map }));
      } catch (err) {
        console.error('Failed to load Item Master (tx_code 30):', err);
      }
    };

  // Persistence: Update sessionStorage whenever login session changes
  useEffect(() => {
    if (isAuthenticated) {
      writeSession({ isLoggedIn: true, currentUser, currentDept: activeDept, activeTab, authUser });
    }
  }, [isAuthenticated, currentUser, activeDept, activeTab, authUser]);

  useEffect(() => {
    // Restore theme from localStorage
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') {
      setTheme(saved);
    }
  }, []);

  useEffect(() => {
    // Smooth theme transition (~300ms) on toggle — no layout/color changes.
    const root = document.documentElement;
    root.classList.add('theme-transitioning');
    root.setAttribute('data-theme', theme);
    const id = window.setTimeout(() => root.classList.remove('theme-transitioning'), 320);
    return () => window.clearTimeout(id);
  }, [theme]);

  // Live-sync: PMC Save -> re-read master items + re-enrich records, no reload needed
  useEffect(() => {
    const handleMasterUpdate = () => {
      setMasterItems(mroApi.getMasterItems());
      refreshMroTable();
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'mro-master-items-v13') handleMasterUpdate();
    };
    window.addEventListener('mro-master-updated', handleMasterUpdate);
    window.addEventListener('mro-master-items-updated', handleMasterUpdate);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('mro-master-updated', handleMasterUpdate);
      window.removeEventListener('mro-master-items-updated', handleMasterUpdate);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      // Only fetch when the session is actually authenticated (token + user).
      const token = getAuthToken();
      if (!isAuthenticated || !authUser || !token) {
        resetMroState();
        return;
      }
      try {
        const jsTime = await mroApi.getJumpserverTime();
        await refreshMroTable();
        // Ensure KATEGORI BARANG lookup data exists even if user never opened Item Master tab.
        if (Object.keys(masterItems || {}).length === 0) {
          await refreshMasterItems();
        }
        setJumpserverTime(new Date(jsTime));
      } catch (err) {
        console.error("Fetch error:", err);
      }
    };
    fetchData();

    const timer = setInterval(() => {
      setJumpserverTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
    // Re-fetch whenever the authenticated user / department changes (login, logout, switch dept)
  }, [isAuthenticated, authUser, activeDept]);

  const toggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    localStorage.setItem(THEME_KEY, next);
  };

  const formatJSTime = (date: Date) => {
    return date.toLocaleString('en-GB', { hour12: false }).replace(',', '') + ' WIB';
  };

  const getAgeStatus = (createdAtMs: number) => {
    const diff = jumpserverTime.getTime() - createdAtMs;
    const isExpired = diff > THREE_DAYS_MS;
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(hours / 24);
    const remHours = hours % 24;
    return { isExpired, days, hours: remHours, totalHours: hours };
  };

  // Localized age label: "{n}d {m}h ago" / "{n} hari {m} jam lalu" / "{n}天{m}小时前"
  const formatAge = (age: { days: number; hours: number; totalHours: number }) => {
    if (age.days > 0) {
      if (lang === 'ID') return `${age.days} ${t.dayAgo} ${age.hours} ${t.hourAgo}`;
      if (lang === 'CN') return `${age.days}${t.dayAgo}${age.hours}${t.hourAgo}`;
      return `${age.days}d ${age.hours}h ${t.hourAgo}`;
    }
    if (lang === 'CN') return `${age.totalHours}${t.hourAgo}`;
    return `${age.totalHours} ${t.hourAgo}`;
  };

  const getDeptName = (rec: MroRecord) => {
    // API mode: department is department_id (number) — show dept_name if available, else department_id
    if (!USE_MOCK) {
      return rec.dept_name || (rec.department_id != null ? String(rec.department_id) : '');
    }
    // Mock mode: rec.dept is department name string
    return rec.dept || '';
  };
  const filteredRecords = mroRecords.filter(rec => {
    // In API mode, tx_code 41 scopes by MY_DEPT already — no local dept filter (dept is department_id).
    // Only filter in mock mode (dept is department name string) or ADMIN ONLY (filter by applied dept).
    const isDeptMatch = USE_MOCK
      ? (activeDept === "ADMIN ONLY" ? (appliedFilters.adminDept === "ALL" || rec.dept === appliedFilters.adminDept) : rec.dept === activeDept)
      : (activeDept === "ADMIN ONLY" ? (appliedFilters.adminDept === "ALL" || getDeptName(rec) === appliedFilters.adminDept) : true);

    // Date filter: rows without a parseable date (empty string) must not be silently dropped.
    const isDateMatch = !rec.date || (rec.date >= appliedFilters.from && rec.date <= appliedFilters.to);
    const isIssuedMatch = rec.issuedNo.toLowerCase().includes(appliedFilters.issuedNo.toLowerCase());
    const isItemMatch = rec.itemNo.toLowerCase().includes(appliedFilters.itemNo.toLowerCase());
    const isStatusMatch = appliedFilters.status === "ALL" || rec.status === appliedFilters.status;

    // Filter by item category (join with MASTER_ITEMS) — API mode: masterItems is empty/stale, skip category filter.
    if (!USE_MOCK) {
      return isDeptMatch && isDateMatch && isIssuedMatch && isItemMatch && isStatusMatch;
    }
    const item = masterItems[rec.itemNo];
    const isCategoryMatch = appliedFilters.category === "ALL" || (item && item.category === appliedFilters.category);

    return isDeptMatch && isDateMatch && isIssuedMatch && isItemMatch && isStatusMatch && isCategoryMatch;
  });

  // Auto-redirect: jika user pindah login dept ke yang tidak punya akses tab eksklusif,
  // kembalikan activeTab ke MRO Data
  useEffect(() => {
    // Strict RBAC: exclusive modules are accessible ONLY by their allowlist departments
    // AND by rbac_role from authUser (PMC_ADMIN gets full access, NORMAL_USER gets read-only).
    // Fallback: any other activeDept -> MRO Data.
    const accessMap: Record<string, string[]> = {
      waste: ['GA', 'EHS', 'ADMIN ONLY'],
      // master: admin ditentukan oleh isPmcAdmin() di bawah, bukan daftar dept statis.
      master: [],
      // User Management dinonaktifkan (dikelola di iWeb) — arahkan semua role ke 'mro'.
      users: [],
    };
    if (activeTab === 'master' && !isPmcAdminUser) {
      setActiveTab('mro');
      return;
    }
    const allowed = accessMap[activeTab];
    if (allowed && allowed.length > 0 && !allowed.includes(activeDept)) {
      setActiveTab('mro');
    }
  }, [activeDept, activeTab, authUser, isPmcAdminUser]);

  // MRO Data Add/Edit: item picker MUST show only complete & active items for ALL departments.
  const allowedMaster = useMemo(() => onlyCompleteActive(masterItems), [masterItems]);

  // If selected item is no longer valid (e.g. became incomplete after PMC save) — mock only;
  // in API mode allowedMaster is seeded from old dummy data, don't clear a tx_code 40 selection.
  useEffect(() => {
    if (USE_MOCK && selectedItem && !allowedMaster[selectedItem]) {
      setSelectedItem(null);
      setSelectedItemObj(null);
      setItemQuery('');
    }
  }, [allowedMaster, selectedItem]);

  // Item search for Add MRO modal (ITEM NO. dropdown):
  //  - API mode: fetch tx_code 40 (searchMroItems) — initial list on modal open, debounced ~300ms on typing.
  //  - Mock mode: local filtering only (searchResults stays empty, filteredItems uses masterItems).
  useEffect(() => {
    if (USE_MOCK || !isAddModalOpen) return;
    if (itemSearchDebounceRef.current) window.clearTimeout(itemSearchDebounceRef.current);
    itemSearchDebounceRef.current = window.setTimeout(() => {
      (async () => {
        setSearchLoading(true);
        try {
          const q = itemQuery.trim();
          const { items } = await mroApi.searchMroItems(q, 50);
          const mapped = (items || []).map((it: any) => {
            // searchMroItems already maps via mapTxItemToMasterItem (keeps item_id, qty_akhir, item_no_src,
            // item_desc/item_desc_src, base_unit/q/base_unit_src). Normalise here for the dropdown.
            const code = it.item_no_src || it.itemNo || it.code || it.item_code || '';
            return {
              code: String(code),
              item: {
                ...it,
                item_id: Number(it.item_id),
                item_no_src: code,
                item_desc: it.item_desc ?? it.nameEN ?? '',
                item_desc_src: it.item_desc_src ?? it.nameCN ?? '',
                qty_akhir: it.qty_akhir != null && it.qty_akhir !== '' ? Number(it.qty_akhir) : (it.initialStock ?? it.availQty ?? it.availableQty ?? 0),
                en_uom: it.en_uom || it.base_unit || it.q || '',
                cn_uom: it.cn_uom || it.base_unit_src || '',
              },
            };
          }).filter((r: any) => r.code);
          setSearchResults(mapped);
          // If an item code is still selected but its object came from stale master data, prefer API object.
          if (selectedItem) {
            const found = mapped.find((r: any) => r.code === selectedItem);
            setSelectedItemObj(found ? found.item : null);
          }
        } catch (err) {
          console.error('searchMroItems (tx_code 40) failed:', err);
          setSearchResults([]);
          showToast(
            lang === 'ID'
              ? 'Pencarian item gagal: ' + ((err as any)?.message || 'Kesalahan jaringan')
              : lang === 'CN'
              ? '物料搜索失败: ' + ((err as any)?.message || '网络错误')
              : 'Item search failed: ' + ((err as any)?.message || 'Network error')
          );
        } finally {
          setSearchLoading(false);
        }
      })();
    }, 300);
    return () => {
      if (itemSearchDebounceRef.current) window.clearTimeout(itemSearchDebounceRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemQuery, isAddModalOpen, USE_MOCK]);

  const filteredItems = useMemo(() => {
    if (!USE_MOCK) return searchResults.map(r => [r.code, r.item] as [string, any]);
    const q = itemQuery.trim().toLowerCase();
    return Object.entries(allowedMaster).filter(([code, item]: [string, any]) => {
      return code.toLowerCase().includes(q) ||
             (item.nameEN?.toLowerCase().includes(q)) ||
             (item.nameID?.toLowerCase().includes(q)) ||
             (item.nameCN?.toLowerCase().includes(q));
    }).sort((a, b) => a[0].localeCompare(b[0]));
  }, [itemQuery, allowedMaster, searchResults]);

  const currentMasterItem = selectedItem ? (selectedItemObj || masterItems[selectedItem]) : null;

  // Close ITEM NO. search dropdown on outside mousedown (or Escape).
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (itemSearchRef.current && !itemSearchRef.current.contains(event.target as Node)) {
        setShowItemList(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setShowItemList(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const handleApplyFilter = () => {
    setAppliedFilters({ ...draftFilters });
    setCurrentPage(1); // Reset pagination on search
    setSelectedId(null); // Clear selection on search
  };

  const handleResetFilter = () => {
    setDraftFilters(EMPTY_FILTERS);
    setAppliedFilters(EMPTY_FILTERS);
    setCurrentPage(1);
    setSelectedId(null);
  };

  const recordCount = filteredRecords.length;
  const currentSelection = mroRecords.find(r => r.id === selectedId);
  const deleteLocked = currentSelection ? getAgeStatus(currentSelection.createdAtMs).isExpired : true;

  // Pagination slice
  const pagedRecords = filteredRecords.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );
  const totalPages = Math.max(1, Math.ceil(recordCount / pageSize));
  const startRow = recordCount === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endRow = Math.min(currentPage * pageSize, recordCount);

  const handleDelete = async (id?: string | number) => {
    const targetId = id ?? selectedId;
    if (!targetId) return;
    const targetRec = mroRecords.find(r => r.id === (targetId as number));
    if (targetRec?.outboundValidated && activeDept !== 'ADMIN ONLY') {
      showToast(lockDeniedMsg);
      return;
    }
    if (deleteLocked && activeDept !== "ADMIN ONLY") {
      showToast(t.deleteDenied);
      return;
    }
    setDeleteTargetId(targetId as number);
    setShowDeleteModal(true);
  };

  const handleEdit = (rec: MroRecord) => {
    if (rec.outboundValidated && activeDept !== 'ADMIN ONLY') {
      showToast(lockDeniedMsg);
      return;
    }
    setSelectedId(rec.id);
    setEditStatus(rec.status);
    setEditStatusOriginal(rec.status);
    setEditApplicant(rec.applicant);
    setEditStoreLoc(rec.location ?? '');
    setEditQtyOriginal(Number(rec.qty ?? rec.quantity ?? 0));
        setEditQty(Number(rec.qty ?? rec.quantity ?? 0) || 1);
    setIsEditModalOpen(true);
  };

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  };

  // A record validated outbound by GA/EHS/ADMIN is locked: only ADMIN ONLY can edit/delete
  const validatedLocked = (rec: MroRecord) => rec.outboundValidated === true && activeDept !== 'ADMIN ONLY';
  const lockDeniedMsg = lang === 'ID'
    ? 'Baris ini sudah tervalidasi outbound oleh GA/EHS dan terkunci. Hanya ADMIN ONLY yang dapat mengubahnya.'
    : lang === 'EN'
      ? 'This row is outbound-validated by GA/EHS and locked. Only ADMIN ONLY can modify it.'
      : '该行已由 GA/EHS 出库验证并锁定。仅 ADMIN ONLY 可以修改。';

  // Real-time stock state for the Add New modal (recomputed on every render from
  // `mroRecords`, so available qty drops the moment a record is saved/edited/deleted).
  // API mode: available qty comes from tx_code 40 `qty_akhir` of the selected item;
  // mock mode keeps the legacy local-stock computation.
  const selectedApiQty = selectedItemObj && selectedItemObj.qty_akhir != null
    ? Number(selectedItemObj.qty_akhir)
    : null;
  const addAvailableQty = !USE_MOCK && selectedItem && selectedApiQty != null && Number.isFinite(selectedApiQty)
    ? Math.max(0, selectedApiQty)
    : (selectedItem ? getAvailableQty(selectedItem, mroRecords, masterItems) : 0);
  
  // Total qty for the current item_id across all rows in the issuedRows (for validation)
  const totalQtyPerItem = (itemId: number) => issuedRows.filter(r => r.item_id === itemId).reduce((sum, r) => sum + r.qty, 0);
  
  const addStockExhausted = !!selectedItem && addAvailableQty === 0;
  
  // Submit validation
  const canSubmit = addReceiptNo.trim() !== '' && 
                   addReceiptDate.trim() !== '' && 
                   addWarehouse.trim() !== '' && 
                   issuedRows.length > 0 &&
                   issuedRows.every(r => {
                     const avail = !USE_MOCK && r.item && r.item.qty_akhir != null ? Number(r.item.qty_akhir) : getAvailableQty(r.item.code, mroRecords, masterItems);
                     return r.qty > 0 && r.qty <= avail && totalQtyPerItem(r.item_id) <= avail;
                   });

  // Real-time stock state for the Edit modal.
  // NOTE: Update button validation uses editQtyOriginal (original row qty), NOT getAvailableQty.
  const editTargetRec = selectedId != null ? mroRecords.find(r => String(r.id) === String(selectedId)) : undefined;
  const actualOriginalQty = Number(editTargetRec?.qty ?? editTargetRec?.quantity ?? 0);
  const editQtyNum = Number(editQty);
  const editQtyInvalid = !editTargetRec || !Number.isFinite(editQtyNum) || editQtyNum <= 0 || editQtyNum > actualOriginalQty;

  const stockWarnMsg = (requested: number, available: number, exhausted: boolean) => {
    if (exhausted) {
      return t.stockEmpty;
    }
    if (lang === 'ID') {
      return t.qtyExceedsMsg.replace('{requested}', String(requested)).replace('{available}', String(available));
    }
    if (lang === 'EN') {
      return t.qtyExceedsMsg.replace('{requested}', String(requested)).replace('{available}', String(available));
    }
    return t.qtyExceedsMsg.replace('{requested}', String(requested)).replace('{available}', String(available));
  };

  const handleAddItemToList = () => {
    if (!selectedItemObj || !selectedItem) return;
    const qty = Number(addQty);
    if (!(qty > 0)) {
      showToast(t.qtyRowInvalid);
      return;
    }
    const itemId = Number(selectedItemObj.item_id);
    const currentTotal = totalQtyPerItem(itemId);
    const avail = addAvailableQty;
    if (currentTotal + qty > avail) {
      showToast(t.qtyExceedsMsg.replace('{requested}', String(currentTotal + qty)).replace('{available}', String(avail)));
      return;
    }
    setIssuedRows(prev => [
      ...prev,
      { id: Date.now() + prev.length, item: selectedItemObj, item_id: itemId, qty: qty }
    ]);
    setAddQty(1);
    // clear item search for next addition
    setSelectedItem(null);
    setSelectedItemObj(null);
    setItemQuery('');
  };

  const handleClearAddList = () => {
    if (issuedRows.length === 0) return;
    if (!confirm(lang === 'ID' ? 'Hapus semua item dari daftar?' : lang === 'CN' ? '清空列表中的所有物料？' : 'Clear all items from list?')) return;
    setIssuedRows([]);
    setAddReceiptNo('');
    setAddReceiptDate(new Date().toISOString().split('T')[0]);
  };

  const handleSaveMro = () => {
    if (!addReceiptNo.trim() || !addReceiptDate.trim() || !addWarehouse.trim() || issuedRows.length === 0) {
      showToast(t.qtyZeroMsg);
      return;
    }
    
    // Ensure receipt_date is YYYY-MM-DD
    const rawDate = String(addReceiptDate).trim();
    let dateStr = rawDate;
    const mmddMatch = rawDate.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (mmddMatch) {
      dateStr = `${mmddMatch[3]}-${mmddMatch[2]}-${mmddMatch[1]}`;
    }
    const isoMatch = rawDate.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (isoMatch) {
      dateStr = `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
    }
    
    // Validate total qty per item_id against available qty
    const itemTotals = new Map<number, number>();
    for (const row of issuedRows) {
      itemTotals.set(row.item_id, (itemTotals.get(row.item_id) || 0) + row.qty);
    }
    for (const [itemId, totalQty] of itemTotals.entries()) {
      const row = issuedRows.find(r => r.item_id === itemId);
      const avail = row ? ((!USE_MOCK && row.item && row.item.qty_akhir != null) ? Number(row.item.qty_akhir) : getAvailableQty(row.item?.code || '', mroRecords, masterItems)) : 0;
      if (totalQty > avail) {
        showToast(t.qtyExceedsMsg.replace('{requested}', String(totalQty)).replace('{available}', String(avail)));
        return;
      }
    }

    const payload = {
      receipt_no: addReceiptNo,
      receipt_date: dateStr,
      warehouse: addWarehouse,
      items: issuedRows.map(r => ({ item_id: Number(r.item_id), qty: Number(r.qty) })),
    };
    
    setIsSubmitting(true);
    setTimeout(async () => {
      try {
        const res = await mroApi.insertMroData(payload);
        if (res && res.receipt_no && res.items) {
          // success
          await refreshMroTable();
          setIsAddModalOpen(false);
          setIssuedRows([]);
          setSelectedItem(null);
          setSelectedItemObj(null);
          setItemQuery('');
          setAddReceiptNo('');
          setAddReceiptDate(new Date().toISOString().split('T')[0]);
          setAddWarehouse('IT-MRO');
          setAddQty(1);
          const msg = lang === 'ID' 
            ? `Berhasil: ${res.receipt_no || payload.receipt_no} | ${res.total_items ?? payload.items.length} item | total qty ${res.total_qty ?? payload.items.reduce((a,b)=>a+b.qty,0)}`
            : lang === 'CN'
            ? `成功：${res.receipt_no || payload.receipt_no} | ${res.total_items ?? payload.items.length} 项 | 总数量 ${res.total_qty ?? payload.items.reduce((a,b)=>a+b.qty,0)}`
            : `Success: ${res.receipt_no || payload.receipt_no} | ${res.total_items ?? payload.items.length} items | total qty ${res.total_qty ?? payload.items.reduce((a,b)=>a+b.qty,0)}`;
          showToast(msg);
        } else {
          throw new Error(lang === 'ID' ? 'Gagal menyimpan: Respons tidak valid' : 'Save failed: Invalid response');
        }
      } catch (err) {
        console.error('Failed to insert MRO data:', err);
        showToast(
          lang === 'ID'
            ? 'Gagal menyimpan data MRO. ' + ((err as any)?.message || '')
            : lang === 'CN'
            ? '保存 MRO 数据失败。 ' + ((err as any)?.message || '')
            : 'Failed to save MRO data. ' + ((err as any)?.message || '')
        );
      } finally {
        setIsSubmitting(false);
      }
    }, 100);
  };

  const handleUpdateMro = () => {
    if (!selectedId) return;
    const target = mroRecords.find(r => String(r.id) === String(selectedId));
    if (!target) return;

    // Never trust the editQtyOriginal state — re-read the original record directly
    // so a stale default (1) can never reject a valid qty or trigger a wrong full-update.
    const origQty = Number(target.qty ?? (target as any).quantity ?? 0);
    const newQty = Number(editQty);
    if (!Number.isFinite(newQty) || newQty <= 0 || newQty > origQty) {
      showToast(
        t.quantityLimit.replace('{qty}', String(origQty))
      );
      return;
    }

    const isWasteStatus = (s: string) => s === 'Metal' || s === 'Plastic' || s === 'Paper' || s === 'Wood' || s === 'Glass';
    const isPartialScrap =
      (editStatusOriginal || target.status) === 'In use' &&
      isWasteStatus(editStatus) &&
      newQty < origQty;

    setIsSubmitting(true);
    setTimeout(async () => {
      try {
        // Full update using tx_code: 43
        await mroApi.updateMroQty({
          gr_id: Number(target.gr_id),
          wip_id: Number(target.wip_id),
          qty: newQty
        });
        await refreshMroTable();
        setIsEditModalOpen(false);
        setSelectedId(null);
        showToast(t.updateSuccess || 'Data berhasil diperbarui');
      } catch (err) {
        console.error('Failed to update MRO qty:', err);
        showToast(lang === 'ID' ? 'Gagal memperbarui data MRO.' : lang === 'EN' ? 'Failed to update MRO data.' : '更新 MRO 数据失败。');
      }
      setIsSubmitting(false);
    }, 450);
  };

  const authT = {
    ID: {
      loginTitle: 'Masuk ke Workspace MRO', emailPlaceholder: 'Email',
      passwordPlaceholder: 'Password', signin: 'Sign In', demoMode: 'Simulasi Role (Demo)',
      demoHint: 'Mode demo: role dipilih manual. Mode API: role dari server.', recaptcha: 'Protected by Google reCAPTCHA v3',
      invalidEmail: 'Format email tidak valid', invalidPassword: 'Password wajib diisi', loginFailed: 'Login gagal. Periksa kredensial Anda.',
      invalidCredentials: 'Email atau password salah. Silakan coba lagi.',
      networkError: 'Gagal terhubung ke server. Silakan coba lagi nanti.',
      loginBtn: 'Login', logoutBtn: 'Logout'
    },
    EN: {
      loginTitle: 'Sign in to MRO Workspace', emailPlaceholder: 'Email',
      passwordPlaceholder: 'Password', signin: 'Sign In', demoMode: 'Role Simulation (Demo)',
      demoHint: 'Demo mode: role selected manually. API mode: role from server.', recaptcha: 'Protected by Google reCAPTCHA v3',
      invalidEmail: 'Invalid email format', invalidPassword: 'Password is required', loginFailed: 'Login failed. Check your credentials.',
      invalidCredentials: 'Invalid email or password. Please try again.',
      networkError: 'Failed to connect to the server. Please try again later.',
      loginBtn: 'Login', logoutBtn: 'Logout'
    },
    CN: {
      loginTitle: '登录 MRO 工作区', emailPlaceholder: 'Email',
      passwordPlaceholder: '密码', signin: '登录', demoMode: '角色模拟 (演示)',
      demoHint: '演示模式：手动选择角色。API 模式：角色来自服务器。', recaptcha: '由 Google reCAPTCHA v3 保护',
      invalidEmail: '邮箱格式无效', invalidPassword: '密码不能为空', loginFailed: '登录失败。请检查您的凭据。',
      invalidCredentials: '邮箱或密码错误，请重试。',
      networkError: '连接服务器失败，请稍后重试。',
      loginBtn: '登录', logoutBtn: '退出'
    }
  }[lang];
  const viewT = { ...t, loginBtn: authT.loginBtn, logoutBtn: authT.logoutBtn };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen p-6 pt-24 font-sans relative overflow-x-clip">

        <div className="max-w-[1440px] mx-auto space-y-4 relative z-10">
          <header className={`fixed z-40 transition-all duration-300 ease-out ${isScrolled
            ? 'top-4 left-4 right-4 mx-auto max-w-[calc(100%-2rem)] md:max-w-3xl rounded-full px-4 py-2.5 glass-header-scrolled'
            : 'top-2 left-4 right-4 max-w-[1440px] mx-auto rounded-2xl px-5 py-4 glass-header'}`}
                style={{
                  color: 'var(--color-text-primary)'
                }}>
            <div className="flex items-center justify-between gap-3 min-w-0">
              <div className="flex items-center gap-4 min-w-0">
                <button className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors glass-pill whitespace-nowrap"
                        style={{
                          backgroundColor: isDarkMode ? undefined : 'var(--color-bg-page)',
                          color: isDarkMode ? undefined : 'var(--color-text-primary)',
                          border: '1px solid var(--color-border)'
                        }}>
                  <ArrowLeft size={14} /> {t.backBtn}
                </button>
                <div className="md:border-l md:pl-4 min-w-0" style={{ borderColor: 'var(--color-border)' }}>
                  <h1 className="text-base md:text-lg font-bold truncate" style={{ color: 'var(--color-text-primary)' }}>{t.pageTitle}</h1>
                  <p className="text-[10px] truncate" style={{ color: 'var(--color-text-secondary)' }}>{t.pageSubtitle}</p>
                </div>
              </div>

              {/* Desktop controls */}
              <div className="hidden md:flex items-center gap-3 shrink-0">
                <div className="lang-toggle h-9">
                  {(['ID', 'EN', 'CN'] as const).map(l => (
                    <button
                      key={l}
                      onClick={() => setLang(l)}
                      className={lang === l ? 'active' : 'inactive'}
                    >
                      {l}
                    </button>
                  ))}
                </div>

                <ThemeDayNightSwitch isDarkMode={isDarkMode} onToggle={toggleTheme} />

                <button
                  onClick={() => setLoginModalOpen(true)}
                  className="flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-bold text-white transition-colors bg-sky-500/85 border border-sky-400/50 backdrop-blur-md shadow-sm hover:bg-sky-600/90 dark:bg-sky-500/55 dark:border-sky-300/45 dark:hover:bg-sky-500/70">
                  <LogIn size={14} /> {viewT.loginBtn}
                </button>
              </div>

              {/* Mobile controls */}
              <div className="flex md:hidden items-center gap-2 shrink-0">
                <ThemeDayNightSwitch isDarkMode={isDarkMode} onToggle={toggleTheme} />
                <button
                  onClick={() => setMobileMenuOpen(o => !o)}
                  aria-haspopup="true"
                  aria-expanded={mobileMenuOpen}
                  aria-label="Menu"
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold glass-pill"
                  style={{ border: '1px solid var(--color-border)' }}>
                  {mobileMenuOpen ? <X size={14} /> : <Menu size={14} />} Menu
                </button>
              </div>
            </div>

            {/* Mobile glass dropdown */}
            {mobileMenuOpen && (
              <div className="md:hidden mt-3 rounded-2xl p-3 space-y-3 glass-header-scrolled border"
                   style={{ borderColor: 'var(--color-border)' }}>
                <div className="lang-toggle h-9 w-full justify-center">
                  {(['ID', 'EN', 'CN'] as const).map(l => (
                    <button
                      key={l}
                      onClick={() => { setLang(l); setMobileMenuOpen(false); }}
                      className={lang === l ? 'active' : 'inactive'}
                    >
                      {l}
                    </button>
                  ))}
                </div>
                <button
                  className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium glass-pill"
                  style={{
                    backgroundColor: isDarkMode ? undefined : 'var(--color-bg-page)',
                    color: 'var(--color-text-primary)',
                    border: '1px solid var(--color-border)'
                  }}>
                  <ArrowLeft size={14} /> {t.backBtn}
                </button>
                <button
                  onClick={() => { setLoginModalOpen(true); setMobileMenuOpen(false); }}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-bold text-white transition-colors bg-sky-500/85 border border-sky-400/50 backdrop-blur-md shadow-sm hover:bg-sky-600/90">
                  <LogIn size={14} /> {viewT.loginBtn}
                </button>
              </div>
            )}
          </header>

          <PublicCatalog lang={lang} theme={theme} mroRecords={mroRecords} />

          <AuthModal open={loginModalOpen} onClose={() => setLoginModalOpen(false)}
                       onAuth={(dept, email, user) => {
                         setAuthTransition('login');
                         setTimeout(() => {
                           setIsAuthenticated(true);
                           setActiveDept(dept);
                           setCurrentUser(email);
                           setAuthUser(user ?? null);
                           writeSession({ isLoggedIn: true, currentUser: email, currentDept: dept, activeTab: 'mro', authUser: user });
                           setLoginModalOpen(false);
                           setAuthTransition(null);
                         }, 800);
                       }} t={authT} theme={theme} />
          {authTransition && (
            <div className="fixed inset-0 z-[80] flex items-center justify-center glass-modal-backdrop">
              <SquareLoader label={authTransition === 'login' ? t.authLoadingLogin : t.authLoadingLogout} />
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6 pt-24 font-sans relative overflow-x-clip">

      <div className="max-w-[1440px] mx-auto space-y-4 relative z-10">
        {/* Sub-header */}
        <header className={`fixed z-40 transition-all duration-300 ease-out ${isScrolled
          ? 'top-4 left-4 right-4 mx-auto max-w-[calc(100%-2rem)] md:max-w-5xl rounded-full px-4 py-2.5 glass-header-scrolled'
          : 'top-2 left-4 right-4 max-w-[1440px] mx-auto rounded-2xl px-5 py-4 glass-header'}`}
                style={{
                  color: 'var(--color-text-primary)'
                }}>
          <div className="flex items-center justify-between gap-3 min-w-0">
            <div className="flex items-center gap-4 min-w-0">
              <button className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors glass-pill whitespace-nowrap"
                      style={{
                        backgroundColor: isDarkMode ? undefined : 'var(--color-bg-page)',
                        color: isDarkMode ? undefined : 'var(--color-text-primary)',
                        border: `1px solid var(--color-border)`
                      }}>
                <ArrowLeft size={14} /> {t.backBtn}
              </button>
              <div className="md:border-l md:pl-4 min-w-0" style={{ borderColor: 'var(--color-border)' }}>
                <h1 className="text-base md:text-lg font-bold flex items-center gap-2 min-w-0" style={{ color: 'var(--color-text-primary)' }}>
                  <span className="truncate">{t.pageTitle}</span>
                  <span className="hidden sm:inline bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded font-mono text-[10px] whitespace-nowrap">
                    MRO-SERVICE v3.0
                  </span>
                </h1>
                <p className="text-[10px] truncate" style={{ color: 'var(--color-text-secondary)' }}>{t.pageSubtitle}</p>
              </div>
            </div>

            <div className="hidden md:flex items-center gap-3 shrink-0">
              {isAuthenticated ? (
                <>
                  {USE_MOCK ? (
                    <div className="flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs border glass-pill"
                         style={{
                           backgroundColor: isDarkMode ? undefined : 'var(--color-bg-page)',
                           borderColor: isDarkMode ? undefined : 'var(--color-border)',
                           color: isDarkMode ? undefined : 'var(--color-text-primary)'
                         }}>
                      <User size={14} style={{ color: 'var(--color-text-secondary)' }} />
                                            <span className="font-medium" style={{ color: 'var(--color-text-primary)' }}>{t.loginDept}</span>
                                            <CustomSelect
                                              value={activeDept}
                                              onChange={(val) => {
                          const nextDept = val as Department;
                          setActiveDept(nextDept);
                          setSelectedId(null);
                          setCurrentPage(1);
                          if (USE_MOCK) {
                            setAuthUser(prev => ({
                              ...(prev || { email: 'mock@tmai.co.id', name: 'Mock User', department_id: nextDept, dept_name: nextDept, rbac_role: 'NORMAL_USER' as const }),
                              department_id: nextDept,
                              dept_name: nextDept,
                              rbac_role: nextDept === 'ADMIN-PMC' ? 'PMC_ADMIN' : 'NORMAL_USER',
                              group_name: nextDept === 'ADMIN-PMC' ? 'Administrator' : 'Pegawai Lainnya',
                            }));
                          }
                        }}
                                              options={DEPARTMENTS.map(d => ({
                                                value: d,
                                                label: d === 'ADMIN-PMC' ? 'ADMIN-PMC (Admin PMC)' : d === 'PMC' ? 'PMC (User Biasa)' : d,
                                              }))}
                                              className="!w-auto flex-1 min-w-0"
                                              triggerClassName="!bg-transparent !border-0 !px-0 !py-0 !text-xs font-bold font-mono !w-auto !min-w-0"
                                              triggerStyle={{ color: 'var(--color-primary)' }}
                                            />
                                            {isPmcAdminUser && (
                                              <span className="ml-1 px-2 py-0.5 rounded-full text-[10px] font-bold border bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-400/40">
                                                {roleLabel(authUser, lang)}
                                              </span>
                                            )}
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs border glass-pill"
                         style={{
                           backgroundColor: isDarkMode ? undefined : 'var(--color-bg-page)',
                           borderColor: isDarkMode ? undefined : 'var(--color-border)',
                           color: isDarkMode ? undefined : 'var(--color-text-primary)'
                         }}>
                      <User size={14} style={{ color: 'var(--color-text-secondary)' }} />
                      <span className="font-medium" style={{ color: 'var(--color-text-secondary)' }}>{t.deptReadOnly}</span>
                      <span className="font-bold font-mono" style={{ color: 'var(--color-text-primary)' }}>{activeDept}</span>
                      {authUser && (
                        <span className={`ml-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${isPmcAdminUser ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-400/40' : 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-400/40'}`}>
                          {roleLabel(authUser, lang)}
                        </span>
                      )}
                    </div>
                  )}
                  <div className="lang-toggle h-9">
                    {(['ID', 'EN', 'CN'] as const).map(l => (
                      <button
                        key={l}
                        onClick={() => setLang(l)}
                        className={lang === l ? 'active' : 'inactive'}
                      >
                        {l}
                      </button>
                    ))}
                  </div>

                  {/* Light/Dark toggle */}
                  <ThemeDayNightSwitch isDarkMode={isDarkMode} onToggle={toggleTheme} />

                  {/* Logout button - always at far right */}
                  <button
                      onClick={() => {
                        setAuthTransition('logout');
                        setTimeout(() => {
                          setIsAuthenticated(false);
                          setSelectedId(null);
                          setLoginModalOpen(false);
                          clearSession();
                          setAuthToken('');
                          setServerTime('');
                          setAuthUser(null);
                          resetMroState();
                          setAuthTransition(null);
                        }, 700);
                      }}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors backdrop-blur-md shadow-sm ${theme === 'light' ? 'bg-rose-500/15 hover:bg-rose-500/25 text-rose-700 border-rose-400/50' : 'bg-rose-500/25 hover:bg-rose-500/35 text-rose-200 border-rose-400/35'}`}>
                    <LogOut size={14} /> {viewT.logoutBtn}
                  </button>
                </>
              ) : (
                <button
                  onClick={() => setLoginModalOpen(true)}
                  className="flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-bold text-white transition-colors bg-sky-500/85 border border-sky-400/50 backdrop-blur-md shadow-sm hover:bg-sky-600/90 dark:bg-sky-500/55 dark:border-sky-300/45 dark:hover:bg-sky-500/70">
                  <LogIn size={14} /> {viewT.loginBtn}
                </button>
              )}
            </div>

            {/* Mobile controls */}
            <div className="flex md:hidden items-center gap-2 shrink-0">
              <ThemeDayNightSwitch isDarkMode={isDarkMode} onToggle={toggleTheme} />
              <button
                onClick={() => setMobileMenuOpen(o => !o)}
                aria-haspopup="true"
                aria-expanded={mobileMenuOpen}
                aria-label="Menu"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold glass-pill"
                style={{ border: '1px solid var(--color-border)' }}>
                {mobileMenuOpen ? <X size={14} /> : <Menu size={14} />} Menu
              </button>
            </div>
          </div>

          {/* Mobile glass dropdown */}
          {mobileMenuOpen && (
            <div className="md:hidden mt-3 rounded-2xl p-3 space-y-3 glass-header-scrolled border"
                 style={{ borderColor: 'var(--color-border)' }}>
              <div className="lang-toggle h-9 w-full justify-center">
                {(['ID', 'EN', 'CN'] as const).map(l => (
                  <button
                    key={l}
                    onClick={() => { setLang(l); setMobileMenuOpen(false); }}
                    className={lang === l ? 'active' : 'inactive'}
                  >
                    {l}
                  </button>
                ))}
              </div>
              {isAuthenticated && (
                <div className="flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs border glass-pill"
                       style={{
                         backgroundColor: isDarkMode ? undefined : 'var(--color-bg-page)',
                         borderColor: isDarkMode ? undefined : 'var(--color-border)',
                         color: isDarkMode ? undefined : 'var(--color-text-primary)'
                       }}>
                    <User size={14} style={{ color: 'var(--color-text-secondary)' }} />
                    <span className="font-medium" style={{ color: 'var(--color-text-secondary)' }}>{USE_MOCK ? t.loginDept : t.deptReadOnly}</span>
                    {USE_MOCK ? (
                      <CustomSelect
                        value={activeDept}
                        onChange={(val) => { 
                          setActiveDept(val as Department); 
                          setSelectedId(null); 
                          setCurrentPage(1); 
                        }}
                        options={DEPARTMENTS.map(d => ({ 
                          value: d, 
                          label: d === 'ADMIN-PMC' ? 'ADMIN-PMC (Admin PMC)' : d === 'PMC' ? 'PMC (User Biasa)' : d 
                        }))}
                        className="!w-auto flex-1 min-w-0"
                        triggerClassName="!bg-transparent !border-0 !px-0 !py-0 !text-xs font-bold font-mono !w-auto !min-w-0"
                        triggerStyle={{ color: 'var(--color-primary)' }}
                      />
                    ) : (
                      <span className="font-bold font-mono" style={{ color: 'var(--color-text-primary)' }}>{activeDept}</span>
                    )}
                  </div >
              )}
              <button
                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium glass-pill"
                style={{
                  backgroundColor: isDarkMode ? undefined : 'var(--color-bg-page)',
                  color: 'var(--color-text-primary)',
                  border: '1px solid var(--color-border)'
                }}>
                <ArrowLeft size={14} /> {t.backBtn}
              </button>
              {isAuthenticated ? (
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setAuthTransition('logout');
                    setTimeout(() => {
                      setIsAuthenticated(false);
                      setSelectedId(null);
                      setLoginModalOpen(false);
                      clearSession();
                      setAuthToken('');
                      setServerTime('');
                      setAuthUser(null);
                      resetMroState();
                      setAuthTransition(null);
                    }, 700);
                  }}
                  className={`w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border text-xs font-bold transition-colors ${theme === 'light' ? 'bg-rose-500/15 hover:bg-rose-500/25 text-rose-700 border-rose-400/50' : 'bg-rose-500/25 hover:bg-rose-500/35 text-rose-200 border-rose-400/35'}`}>
                  <LogOut size={14} /> {viewT.logoutBtn}
                </button>
              ) : (
                <button
                  onClick={() => { setLoginModalOpen(true); setMobileMenuOpen(false); }}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-bold text-white transition-colors bg-sky-500/85 border border-sky-400/50 backdrop-blur-md shadow-sm hover:bg-sky-600/90">
                  <LogIn size={14} /> {viewT.loginBtn}
                </button>
              )}
            </div>
          )}
        </header>

        {/* Navigation Tabs (RBAC) - only when authenticated */}
        {isAuthenticated && (
          <div className="glass-surface rounded-2xl p-4 border" style={{ borderColor: 'var(--color-border)' }}>
            <div className="flex items-center gap-4 overflow-x-auto">
              <button
                onClick={() => setActiveTab('mro')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap border ${activeTab === 'mro' ? 'bg-blue-600 text-white border-blue-600 dark:bg-sky-500/60 dark:border-sky-400/40 dark:backdrop-blur-md' : (theme === 'light' ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200' : 'dark:bg-white/[0.12] dark:hover:bg-white/[0.20] dark:border-white/25 dark:text-slate-100 dark:backdrop-blur-md')}`}
              >
                {t.tabMroData}
              </button>
              {(activeDept === 'GA' || activeDept === 'EHS' || activeDept === 'ADMIN ONLY') && (
                <button
                  onClick={() => setActiveTab('waste')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap border ${activeTab === 'waste' ? 'bg-blue-600 text-white border-blue-600 dark:bg-sky-500/60 dark:border-sky-400/40 dark:backdrop-blur-md' : (theme === 'light' ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200' : 'dark:bg-white/[0.12] dark:hover:bg-white/[0.20] dark:border-white/25 dark:text-slate-100 dark:backdrop-blur-md')}`}
                >
                  {t.tabWasteScrap}
                </button>
              )}
              {isPmcAdminUser && (
                              <button
                                onClick={() => setActiveTab('master')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap border ${activeTab === 'master' ? 'bg-blue-600 text-white border-blue-600 dark:bg-sky-500/60 dark:border-sky-400/40 dark:backdrop-blur-md' : (theme === 'light' ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200' : 'dark:bg-white/[0.12] dark:hover:bg-white/[0.20] dark:border-white/25 dark:text-slate-100 dark:backdrop-blur-md')}`}
                >
                  {t.tabItemMaster}
                </button>
              )}
              {/* User Management dinonaktifkan di frontend — dikelola langsung di iWeb.
              {(activeDept === 'IT' || activeDept === 'ADMIN ONLY') && (
                <button
                  onClick={() => setActiveTab('users')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap border ${activeTab === 'users' ? 'bg-blue-600 text-white border-blue-600 dark:bg-sky-500/60 dark:border-sky-400/40 dark:backdrop-blur-md' : (theme === 'light' ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200' : 'dark:bg-white/[0.12] dark:hover:bg-white/[0.20] dark:border-white/25 dark:text-slate-100 dark:backdrop-blur-md')}`}
                >
                  {t.tabUserManagement}
                </button>
              )}
              */}
            </div>
          </div>
        )}

        {/* Filter panel (6 Parameters) */}
        {activeTab === 'mro' ? (
        <>
        <div className="glass-surface rounded-2xl p-5 grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4 border relative z-30">
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--color-text-secondary)' }}>{t.fromDate}</label>
            <CustomDatePicker
              value={draftFilters.from}
              onChange={(val) => setDraftFilters(p => ({ ...p, from: val }))}
              theme={theme === 'dark' ? 'dark' : 'light'}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--color-text-secondary)' }}>{t.toDate}</label>
            <CustomDatePicker
              value={draftFilters.to}
              onChange={(val) => setDraftFilters(p => ({ ...p, to: val }))}
              theme={theme === 'dark' ? 'dark' : 'light'}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--color-text-secondary)' }}>{t.issuedNo}</label>
            <input type="text" placeholder={t.issuedNoPlaceholder} value={draftFilters.issuedNo} onChange={e => setDraftFilters(p => ({ ...p, issuedNo: e.target.value }))}
                   className="glass-input w-full rounded-lg px-3 py-2 text-xs border focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-blue-500" />
          </div>
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--color-text-secondary)' }}>{t.itemNo}</label>
            <input type="text" placeholder={t.itemNoPlaceholder} value={draftFilters.itemNo} onChange={e => setDraftFilters(p => ({ ...p, itemNo: e.target.value }))}
                   className="glass-input w-full rounded-lg px-3 py-2 text-xs border focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-blue-500" />
          </div>
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--color-text-secondary)' }}>{t.wasteScrap}</label>
            <CustomSelect
              value={draftFilters.status}
              onChange={(val) => setDraftFilters(p => ({ ...p, status: val as ScrapStatus | "ALL" }))}
              options={[
                { value: 'ALL', label: t.all },
                ...SCRAP_CATEGORIES.map(s => ({ value: s, label: s === "In use" ? t.inUse : `${t.scrap}: ${s}` }))]}
              placeholder={t.all}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--color-text-secondary)' }}>{t.category}</label>
            <CustomSelect
              value={draftFilters.category}
              onChange={(val) => setDraftFilters(p => ({ ...p, category: val }))}
              options={[
                { value: 'ALL', label: t.all },
                ...getCategoryOptions(masterItems).map(opt => ({ value: opt.value, label: opt.label }))]}
              placeholder={t.all}
            />
          </div>

          {activeDept === "ADMIN ONLY" && (
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-wider" style={{ color: '#D97706' }}>{t.adminDept}</label>
              <CustomSelect
                value={draftFilters.adminDept}
                onChange={(val) => setDraftFilters(p => ({ ...p, adminDept: val as Department | "ALL" }))}
                options={[
                  { value: 'ALL', label: t.allDepartments },
                  ...DEPARTMENTS.filter(d => d !== "ADMIN ONLY").map(d => ({ value: d, label: d }))]}
                placeholder={t.allDepartments}
              />
            </div>
          )}

          <div className="flex items-end gap-2">
            <button onClick={() => { handleApplyFilter(); triggerLoading(); }} className="flex-1 flex items-center justify-center gap-1.5 text-white font-bold text-xs h-9 rounded-lg transition-colors bg-emerald-500/90 border border-white/25 backdrop-blur-md shadow-sm hover:bg-emerald-600/90 dark:bg-emerald-500/60 dark:border-white/25 dark:hover:bg-emerald-500/75">
              {t.btnFind}
            </button>
            <button onClick={handleResetFilter}
                    className="glass-btn-secondary px-3 rounded-lg h-9 transition-colors border"
                    title={t.resetTitle}><History size={16} /></button>
          </div>
        </div>

        {/* Toolbar actions — Add new / Edit / Delete only (no Export) */}
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => { setShowItemList(false); setIsAddModalOpen(true); }}
                  className="flex items-center gap-2 px-4 py-2 text-white font-bold text-xs rounded-lg transition-all active:scale-95 bg-sky-500/85 border border-sky-400/50 backdrop-blur-md shadow-sm hover:bg-sky-600/90 dark:bg-sky-500/55 dark:border-sky-300/45 dark:hover:bg-sky-500/70">
            <Plus size={16} /> {t.btnAdd}
          </button>
          <button disabled={!selectedId} onClick={() => {
                      const rec = filteredRecords.find(r => String(r.id) === String(selectedId));
                      if (rec) handleEdit(rec);
                    }}                  className="flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed border"
                  style={{
                    backgroundColor: theme === 'light' ? 'var(--color-bg-page)' : 'var(--color-bg-card)',
                    color: 'var(--color-text-primary)',
                    borderColor: 'var(--color-border)'
                  }}>
            <Pencil size={14} style={{ color: 'var(--color-text-link)' }} /> {t.btnEdit}
          </button>
          <button disabled={!selectedId || (deleteLocked && activeDept !== "ADMIN ONLY")} onClick={() => handleDelete()}
                  className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed border ${theme === 'light' ? 'bg-red-50 text-red-600 border-red-300 hover:bg-red-100 hover:text-red-700' : 'bg-rose-500/55 text-white border-white/25 backdrop-blur-md hover:bg-rose-500/70 shadow-sm'}`}>
            <Trash2 size={14} /> {t.btnDelete}
          </button>
        </div>

        {/* Delete 3-day rule hint */}
        <div className="rounded-lg px-3 py-2 text-[10px] flex items-start gap-2 border bg-amber-50/75 border-amber-300/80 text-amber-900 dark:bg-amber-500/15 dark:border-amber-400/35 dark:text-amber-200 backdrop-blur-sm">
          <ClockIcon size={12} className="mt-0.5 shrink-0" />
          <span>{t.deleteHint}</span>
        </div>

        {/* Pagination Bar (Top) */}
        <div className="glass-surface rounded-2xl overflow-hidden mb-4 relative z-10">
          <PaginationToolbar
            startRow={startRow}
            endRow={endRow}
            total={recordCount}
            currentPage={currentPage}
            totalPages={totalPages}
            pageSize={pageSize}
            pageSizeOptions={[10, 25, 50, 100, 500]}
            onPageSizeChange={(size) => { setPageSize(size as 25|50|100|500); setCurrentPage(1); }}
            onPrev={() => setCurrentPage(Math.max(1, currentPage - 1))}
            onNext={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
            recordsLabel={t.data}
            ofLabel={t.of}
            pageLabel={t.page}
            showLabel={t.show}
            rowsLabel={t.rows}
          />

          {/* Data table */}
          <div className="relative overflow-auto max-h-[68vh] table-scrollbar">
            <table className="w-full text-left border-separate border-spacing-0 min-w-[1680px]">
              <thead className="text-[11px] font-bold uppercase tracking-wider">
                <tr>
                  <th className="sticky top-0 left-0 z-30 px-4 py-3.5 w-12 text-center whitespace-nowrap glass-table-head border-b border-slate-300 dark:border-neutral-700">{t.colSel}</th>
                  <th className="sticky top-0 z-20 px-4 py-3.5 w-12 text-center whitespace-nowrap glass-table-head border-b border-slate-300 dark:border-neutral-700">{t.colNo}</th>
                  <th className="sticky top-0 z-20 px-4 py-3.5 text-center whitespace-nowrap glass-table-head border-b border-slate-300 dark:border-neutral-700">{t.colDept}</th>
                  <th className="sticky top-0 z-20 px-4 py-3.5 text-left whitespace-nowrap glass-table-head border-b border-slate-300 dark:border-neutral-700">{t.colIssuedNo}</th>
                  <th className="sticky top-0 z-20 px-4 py-3.5 text-left whitespace-nowrap glass-table-head border-b border-slate-300 dark:border-neutral-700">{t.colIssuedDate}</th>
                  <th className="sticky top-0 z-20 px-4 py-3.5 text-center whitespace-nowrap glass-table-head border-b border-slate-300 dark:border-neutral-700">{t.colAge}</th>
                  <th className="sticky top-0 z-20 px-4 py-3.5 text-left whitespace-nowrap glass-table-head border-b border-slate-300 dark:border-neutral-700">{t.colItemNo}</th>
                  <th className="sticky top-0 z-20 px-4 py-3.5 text-left min-w-[260px] glass-table-head border-b border-slate-300 dark:border-neutral-700">{t.colItemName}</th>
                  <th className="sticky top-0 z-20 px-4 py-3.5 text-left whitespace-nowrap glass-table-head border-b border-slate-300 dark:border-neutral-700">{t.colCategory}</th>
                  <th className="sticky top-0 z-20 px-4 py-3.5 text-center whitespace-nowrap glass-table-head border-b border-slate-300 dark:border-neutral-700">{t.colUom}</th>
                  <th className="sticky top-0 z-20 px-4 py-3.5 text-right whitespace-nowrap tabular-nums glass-table-head border-b border-slate-300 dark:border-neutral-700">{t.colQty}</th>
                  <th className="sticky top-0 z-20 px-4 py-3.5 text-left whitespace-nowrap glass-table-head border-b border-slate-300 dark:border-neutral-700">{t.colApplicant}</th>
                  <th className="sticky top-0 z-20 px-4 py-3.5 text-center whitespace-nowrap glass-table-head border-b border-slate-300 dark:border-neutral-700">{t.colStoreLoc}</th>
                  <th className="sticky top-0 z-20 px-4 py-3.5 text-center whitespace-nowrap glass-table-head border-b border-slate-300 dark:border-neutral-700">{t.colWaste}</th>
                </tr>
              </thead>
              <tbody className="text-[11px] [&>tr>td]:border-b [&>tr>td]:border-slate-200 dark:[&>tr>td]:border-neutral-800">
                {isLoading ? (
                  <TableLoadingRow colSpan={14} label={lang === 'ID' ? 'Memuat data...' : lang === 'CN' ? '加载数据中...' : 'Loading data...'} />
                ) : pagedRecords.length > 0 ? pagedRecords.map((rec, i) => {
                  const age = getAgeStatus(rec.createdAtMs);
                  const isSelected = selectedId === rec.id;
                  const item = masterItems[rec.itemNo];
                  // KATEGORI BARANG via Item Master lookup (tx_code: 30)
                  // Backend tx_code: 41 sends item_id AND item_no_src; match both,
                  // plus item_no / code fallback. Show '—' only if nothing found.
                  const masterByItemId = masterItems[String(rec.item_id)] || {};
                  const masterByNoSrc = masterItems[String(rec.item_no_src || rec.itemNo)] || {};
                  const masterLookup = masterByItemId || masterByNoSrc || masterItems[rec.itemNo] || {};
                  const masterType = masterLookup.item_type || masterLookup.item_category || masterLookup.category || '';
                  const rowCategory = rec.item_type || rec.item_category || masterType || '—';
                  return (
                    <tr key={rec.id} onClick={() => setSelectedId(rec.id)}
                        className="cursor-pointer transition-colors"
                        style={{ backgroundColor: isSelected ? (theme === 'light' ? '#EFF6FF' : '#1E3A8A40') : undefined }}>
                      <td className={`sticky left-0 z-10 px-4 py-3.5 text-center whitespace-nowrap align-middle ${isSelected ? 'bg-[var(--color-hover-row)]' : (theme === 'light' ? 'bg-white/25' : 'bg-white/03')}`}>
                        <div className={`w-3.5 h-3.5 mx-auto rounded-full border flex items-center justify-center transition-all ${isSelected ? 'bg-blue-600 border-blue-600' : ''}`}
                             style={isSelected ? undefined : { borderColor: '#9CA3AF' }}>
                          {isSelected && <div className="w-1.5 h-1.5 bg-white rounded-full" />}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-center whitespace-nowrap align-middle font-mono" style={{ color: 'var(--color-text-secondary)' }}>{startRow + i}</td>
                      <td className="px-4 py-3.5 text-center whitespace-nowrap align-middle">
                        <span className={`px-1.5 py-0.5 rounded font-mono font-bold text-[9px] ${
                          theme === 'light'
                            ? 'bg-slate-100 text-slate-900 border border-slate-200'
                            : 'dark:bg-white/[0.10] dark:text-slate-200 border border-slate-500/25'
                        }`}>{getDeptName(rec)}</span>
                      </td>
                      <td className="px-4 py-3.5 text-left whitespace-nowrap align-middle font-mono font-bold">{rec.issuedNo}</td>
                      <td className="px-4 py-3.5 text-left whitespace-nowrap align-middle font-mono" style={{ color: 'var(--color-text-secondary)' }}>{rec.date}</td>
                      <td className="px-4 py-3.5 text-center whitespace-nowrap align-middle">
                        <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[9px] font-bold whitespace-nowrap ${age.isExpired ? 'bg-rose-100 text-rose-700' : 'bg-green-100 text-green-700'}`}>
                          <ClockIcon size={10} />{formatAge(age)}{age.isExpired && ` (${t.locked})`}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-left whitespace-nowrap align-middle font-mono font-bold">{rec.itemNo}</td>
                      <td className="px-4 py-3.5 min-w-[260px] align-middle">
                        <div className="flex flex-col gap-0.5 leading-snug">
                          <div className="font-medium" style={{ color: 'var(--color-text-primary)' }}>
                            [EN] {rec.nameEN || item?.nameEN || item?.nameID || rec.itemNo}
                          </div>
                          <div className="text-[10px]" style={{ color: 'var(--color-text-secondary)' }}>
                            [CN] {rec.nameCN || item?.nameCN || (lang === 'CN' ? '— [CN] 未填写 —' : lang === 'EN' ? '— [CN] not filled —' : '— [CN] belum diisi —')}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-left align-middle">
                        {(() => {
                          if (!rowCategory || rowCategory === '—') {
                            return <span style={{ color: 'var(--color-text-secondary)' }}>—</span>;
                          }
                          const cat = ITEM_CATEGORY_LABELS[rowCategory];
                          if (cat) {
                            return (
                              <div className="flex flex-col leading-tight">
                                <span className="font-medium" style={{ color: 'var(--color-text-primary)' }}>{cat.ref} - {cat.EN}</span>
                                <span className="text-[10px]" style={{ color: 'var(--color-text-secondary)' }}>{cat.CN}</span>
                              </div>
                            );
                          }
                          return <span style={{ color: 'var(--color-text-primary)' }}>{rowCategory}</span>;
                        })()}
                      </td>
                      <td className="px-4 py-3.5 text-center whitespace-nowrap align-middle font-mono font-semibold" style={{ color: 'var(--color-text-secondary)' }}>
                        {(() => {
                          const cn = item?.cn_uom || '';
                          const en = item?.en_uom || rec.uom || item?.uom || '';
                          if (cn && en) return `${cn} / ${en}`;
                          return cn || en || '—';
                        })()}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap tabular-nums align-middle font-mono font-bold">{rec.qty}</td>
                      <td className="px-4 py-3.5 text-left whitespace-nowrap align-middle">{rec.applicant}</td>
                      <td className="px-4 py-3.5 text-center whitespace-nowrap align-middle font-mono" style={{ color: 'var(--color-text-secondary)' }}>{rec.location}</td>
                      <td className="px-4 py-3.5 text-center whitespace-nowrap align-middle">
                        <span className={`px-2 py-1 rounded-md text-[9px] font-bold inline-flex items-center gap-1.5 ${rec.status === 'In use' ? 'bg-green-100 text-green-700 border border-green-200' : 'bg-rose-100 text-rose-700 border border-rose-200'}`}>
                          <div className={`w-1.5 h-1.5 rounded-full ${rec.status === 'In use' ? 'bg-green-500' : 'bg-rose-500'}`} />
                          {rec.status === 'In use' ? t.inUse : rec.status}
                        </span>
                      </td>

                    </tr>
                  );
                }) : (
                  <tr>
                    <td colSpan={15} className="py-12">
                      <div className="flex flex-col items-center justify-center gap-2 text-center">
                        <div className="w-12 h-12 rounded-full bg-slate-100 glass-pill flex items-center justify-center text-slate-400 border border-slate-300/30 dark:border-white/10">
                          <SearchX size={22} />
                        </div>
                        <span className="text-sm font-medium text-slate-700 dark:text-neutral-200">{t.noData} <strong>{activeDept}</strong>.</span>
                        <span className="text-xs text-slate-500 dark:text-slate-300">{t.noDataSuggestion}</span>
                        <button onClick={handleResetFilter}
                                className="mt-2 inline-flex items-center gap-1.5 px-3 h-8 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1f314f] transition-colors">
                          <History size={13} /> {t.btnReset}
                        </button>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

        </div>
        </>
        ) : activeTab === 'waste' ? (
          <WasteScrapManagement lang={lang} theme={theme} mroRecords={mroRecords} setMroRecords={setMroRecords} activeDept={activeDept} showToast={showToast} />
        ) : activeTab === 'master' ? (
          <ItemMasterManagement lang={lang} theme={theme} currentDept={activeDept} currentUser={currentUser} rbacRole={authUser?.rbac_role} />
        ) : (
          /* User Management dinonaktifkan di frontend — dikelola langsung di iWeb. */
          null
        )}
      </div>

      {/* ===================== MODAL ADD NEW ===================== */}
      <div className={`fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto ${isAddModalOpen ? '' : 'hidden'}`}>
        <div className="fixed inset-0 glass-modal-backdrop" onClick={() => setIsAddModalOpen(false)} />
        <div className="relative w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden rounded-2xl border shadow-2xl z-10 glass-modal"
             style={{ color: 'var(--color-text-primary)' }}>
          <div className="shrink-0 flex items-center justify-between gap-2 px-6 py-4 border-b border-slate-200/60 dark:border-white/10">
                      <h2 className="text-lg font-bold">{t.addTitle}</h2>
                      <button type="button" onClick={() => setIsAddModalOpen(false)} className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:text-white dark:hover:bg-white/10 transition-colors cursor-pointer"><X size={20} /></button>
                    </div>
          <div className="flex-1 overflow-y-auto px-6 py-4">
          <p className="text-[10px] mb-4" style={{ color: 'var(--color-text-secondary)' }}>{t.addDesc}</p>

          {/* Header */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-4">
            <div>
              <label className="text-[10px] font-bold uppercase mb-1 block" style={{ color: 'var(--color-text-secondary)' }}>{t.receiptNo}</label>
              <input
                type="text"
                value={addReceiptNo}
                onChange={e => setAddReceiptNo(e.target.value)}
                placeholder="MRO-TEST-001"
                className="w-full rounded-lg px-3 py-2 border text-xs font-mono focus:outline-none focus:ring-2 focus:ring-sky-500/40 bg-white/95 dark:bg-[#111e35] border-slate-300/70 dark:border-white/15"
                style={{ color: 'var(--color-text-primary)' }}
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase mb-1 block" style={{ color: 'var(--color-text-secondary)' }}>{t.receiptDate}</label>
              <input
                type="date"
                value={addReceiptDate}
                onChange={e => setAddReceiptDate(e.target.value)}
                className="w-full rounded-lg px-3 py-2 border text-xs font-mono focus:outline-none focus:ring-2 focus:ring-sky-500/40 bg-white/95 dark:bg-[#111e35] border-slate-300/70 dark:border-white/15"
                style={{ color: 'var(--color-text-primary)' }}
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase mb-1 block" style={{ color: 'var(--color-text-secondary)' }}>{t.warehouse}</label>
              <input
                type="text"
                value={addWarehouse}
                onChange={e => setAddWarehouse(e.target.value)}
                placeholder="IT-MRO"
                className="w-full rounded-lg px-3 py-2 border text-xs font-mono focus:outline-none focus:ring-2 focus:ring-sky-500/40 bg-white/95 dark:bg-[#111e35] border-slate-300/70 dark:border-white/15"
                style={{ color: 'var(--color-text-primary)' }}
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase mb-1 block" style={{ color: 'var(--color-text-secondary)' }}>{t.labelDept}</label>
              <div className={`w-full rounded-lg px-3 py-2 border text-xs cursor-not-allowed flex items-center gap-2 ${isDarkMode ? 'dark:bg-white/[0.08] border-slate-500/35 text-slate-100' : 'bg-slate-100 border-slate-300 text-slate-700'}`}>
                <Lock size={12} />
                <span className="font-mono font-bold">{activeDept}</span>
              </div>
            </div>
          </div>

          {/* Staging Bar */}
          <div className="rounded-xl border p-4 mb-4" style={{ borderColor: 'var(--color-border)', backgroundColor: isDarkMode ? 'rgba(255,255,255,0.03)' : 'rgba(248,250,252,0.9)' }}>
            <div className="flex items-center justify-between gap-2 mb-3">
              <label className="text-[10px] font-bold uppercase block" style={{ color: 'var(--color-text-secondary)' }}>{t.issuedListItems}</label>
              <span className="text-[10px]" style={{ color: 'var(--color-text-secondary)' }}>
                {lang === 'ID' ? 'Cari item, atur qty, lalu tambahkan ke daftar' : lang === 'CN' ? '搜索物料、设置数量，然后加入列表' : 'Search item, set qty, then add to list'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-[1fr_140px_120px] gap-3 items-end">
              <div className="relative z-30" ref={itemSearchRef}>
                <label className="text-[10px] font-bold uppercase mb-1 block" style={{ color: 'var(--color-text-secondary)' }}>{t.labelItemNo}</label>
                <div className="relative">
                  <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--color-text-secondary)' }} />
                  <input
                    type="text"
                    value={itemQuery}
                    onChange={e => { setItemQuery(e.target.value); setShowItemList(true); }}
                    onFocus={() => setShowItemList(true)}
                    placeholder={t.searchItemPlaceholder}
                    className="w-full rounded-lg pl-8 pr-8 py-2 border text-xs focus:outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-500 hover:border-slate-400/80 dark:hover:border-white/30 transition-colors bg-white/95 dark:bg-[#111e35] border-slate-300/70 dark:border-white/15"
                    style={{ color: 'var(--color-text-primary)' }}
                  />
                  {selectedItem && (
                    <button type="button" onClick={() => { setSelectedItem(null); setSelectedItemObj(null); setItemQuery(''); }}
                            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-0.5 hover:bg-black/10"
                            style={{ color: 'var(--color-text-secondary)' }} title={t.clearItem}>
                      <X size={13} />
                    </button>
                  )}
                </div>

                {showItemList && (
                  <div className="absolute top-full left-0 right-0 mt-1 max-h-64 overflow-y-auto rounded-lg z-[60] bg-white/95 border border-slate-200/90 shadow-2xl shadow-slate-900/15 backdrop-blur-xl dark:bg-[#111e35]/95 dark:border-sky-400/25 dark:shadow-2xl dark:shadow-black/60"
                       role="listbox">
                    {searchLoading && (
                      <div className="px-3 py-3 flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-300">
                        <span className="animate-spin rounded-full h-3 w-3 border-2 border-current border-sky-500"></span>
                        {lang === 'ID' ? 'Mencari item...' : lang === 'CN' ? '正在搜索物料...' : 'Searching items...'}
                      </div>
                    )}
                    {!searchLoading && filteredItems.length === 0 && (
                      <div className="px-3 py-2 text-[11px] text-slate-500 dark:text-slate-300">{t.noItemFound}</div>
                    )}
                    {!searchLoading && filteredItems.map(([code, item]) => (
                      <button key={code} type="button"
                              onClick={() => { setSelectedItem(code); setSelectedItemObj(item); setItemQuery(code); setShowItemList(false); }}
                              className="w-full text-left px-3 py-2 border-b last:border-b-0 border-slate-200/70 dark:border-white/10 transition-colors text-slate-800 dark:text-slate-100 hover:bg-sky-500/10 dark:hover:bg-white/10">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] font-bold" style={{ color: 'var(--color-text-link)' }}>{code}</span>
                          <span className="text-[10px] font-bold whitespace-nowrap text-emerald-700 dark:text-emerald-400">
                            {t.availableQty}: {(() => {
                              if (!USE_MOCK) {
                                const qRaw = (item as any).qty_akhir ?? (item as any).availableQty ?? (item as any).available_qty;
                                const q = qRaw !== undefined && qRaw !== null ? Number(qRaw) : 0;
                                return Number.isFinite(q) ? q : 0;
                              }
                              return getAvailableQty(code, mroRecords, masterItems);
                            })()} {(() => { const cn = (item as any).cn_uom || (item as any).cn_uom_src || (item as any).base_unit_src || ''; const en = (item as any).en_uom || (item as any).base_unit || (item as any).q || (item as any).en_uom_src || ''; return (cn && en) ? `${cn} / ${en}` : (cn || en || ''); })()}
                          </span>
                        </div>
                        <div className="text-[10px] leading-snug mt-0.5 text-slate-800 dark:text-slate-100">
                          [EN] {item.item_desc || item.item_desc_src || item.nameEN || item.nameID || code}
                        </div>
                        <div className="text-[9px] leading-snug text-slate-500 dark:text-slate-300">
                          [CN] {item.item_desc_src || item.nameCN || (lang === 'CN' ? '— [CN] 未填写 —' : lang === 'EN' ? '— [CN] not filled —' : '— [CN] belum diisi —')}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase mb-1 block" style={{ color: 'var(--color-text-secondary)' }}>{t.tblQty}</label>
                <input
                  type="number"
                  min="1"
                  value={addQty}
                  onChange={e => setAddQty(Number(e.target.value))}
                  onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleAddItemToList(); } }}
                  className="w-full rounded-lg px-3 py-2 border text-xs focus:outline-none focus:ring-2 focus:ring-sky-500/40 bg-white/95 dark:bg-[#111e35] border-slate-300/70 dark:border-white/15"
                  style={{ color: 'var(--color-text-primary)' }}
                />
              </div>

              <button
                type="button"
                onClick={handleAddItemToList}
                disabled={!selectedItemObj || !selectedItem}
                className="h-[38px] px-4 rounded-lg text-xs font-bold bg-sky-600 hover:bg-sky-700 text-white disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 transition-colors"
              >
                <Plus size={14} /> {lang === 'ID' ? 'Tambah' : lang === 'CN' ? '添加' : 'Add'}
              </button>
            </div>

            {/* Master Item Info Box */}
            {currentMasterItem && (
              <div className={`mt-4 rounded-lg p-3 grid grid-cols-1 md:grid-cols-4 gap-4 text-[10px] border ${isDarkMode ? 'bg-white/[0.04] border-white/10' : 'bg-white border-slate-200'}`}>
                <div className="md:col-span-2">
                  <div className="font-bold uppercase text-[9px] text-slate-600 dark:text-slate-300 mb-1">Item</div>
                  <div className="font-mono text-xs font-bold" style={{ color: 'var(--color-text-link)' }}>{selectedItem}</div>
                  <div className="text-[10px] mt-0.5 text-slate-700 dark:text-slate-200">[EN] {currentMasterItem.item_desc || currentMasterItem.nameEN || currentMasterItem.nameID || '-'}</div>
                  <div className="text-[9px] text-slate-500 dark:text-slate-300">[CN] {currentMasterItem.item_desc_src || currentMasterItem.nameCN || '-'}</div>
                </div>
                <div>
                  <div className="font-bold uppercase text-[9px] text-slate-600 dark:text-slate-300">{t.itemCategory}</div>
                  <div className="flex flex-col leading-tight mt-0.5">
                    {(() => {
                      const code = currentMasterItem.item_category || (typeof currentMasterItem.category === 'string' && currentMasterItem.category.startsWith('IC') ? currentMasterItem.category : '');
                      const cat = code ? ITEM_CATEGORY_LABELS[code] : null;
                      if (cat) {
                        return (
                          <>
                            <span className="font-mono text-sm font-medium text-emerald-700 dark:text-emerald-400">{cat.ref} - {cat.EN}</span>
                            <span className="text-[10px] text-slate-600 dark:text-slate-300">{cat.CN}</span>
                          </>
                        );
                      }
                      return <span className="font-mono text-sm text-emerald-700 dark:text-emerald-400">{currentMasterItem.category || '-'}</span>;
                    })()}
                  </div>
                </div>
                <div>
                  <div className="font-bold uppercase text-[9px] text-slate-600 dark:text-slate-300">{t.uom}</div>
                  <div className="font-mono text-sm font-medium mt-0.5 text-emerald-700 dark:text-emerald-400">
                    {(() => {
                      const cn = currentMasterItem.cn_uom || currentMasterItem.base_unit_src || '';
                      const en = currentMasterItem.en_uom || currentMasterItem.base_unit || currentMasterItem.q || '';
                      if (cn && en) return `${cn} / ${en}`;
                      return cn || en || '-';
                    })()}
                  </div>
                  <div className="mt-2 font-bold uppercase text-[9px] text-slate-600 dark:text-slate-300">{t.availableQty}</div>
                  <div className="font-mono text-sm font-bold mt-0.5 text-emerald-700 dark:text-emerald-400">{addAvailableQty}</div>
                </div>
              </div>
            )}
          </div>

          <div className="mb-4">
            <label className="text-[10px] font-bold uppercase mb-1 block" style={{ color: 'var(--color-text-secondary)' }}>{t.issuedListItems}</label>
            <div className="relative overflow-auto max-h-[55vh] rounded-t-xl border border-slate-200 dark:border-neutral-800 table-scrollbar bg-white/95 dark:bg-[#111e35]/95 backdrop-blur-xl">
              <table className="w-full text-xs border-separate border-spacing-0 min-w-[900px]">
                <thead className="text-[11px] font-bold uppercase tracking-wider">
                  <tr>
                    <th className="sticky top-0 left-0 z-30 px-4 py-3.5 text-center whitespace-nowrap glass-table-head border-b border-slate-300 dark:border-neutral-700">{t.tblNo}</th>
                    <th className="sticky top-0 z-20 px-4 py-3.5 text-left whitespace-nowrap glass-table-head border-b border-slate-300 dark:border-neutral-700">{t.tblItemCode}</th>
                    <th className="sticky top-0 z-20 px-4 py-3.5 text-left whitespace-nowrap glass-table-head border-b border-slate-300 dark:border-neutral-700">{t.tblItemDesc}</th>
                    <th className="sticky top-0 z-20 px-4 py-3.5 text-right whitespace-nowrap tabular-nums glass-table-head border-b border-slate-300 dark:border-neutral-700">{t.tblQty}</th>
                    <th className="sticky top-0 z-20 px-4 py-3.5 text-center whitespace-nowrap glass-table-head border-b border-slate-300 dark:border-neutral-700">{t.tblAction}</th>
                  </tr>
                </thead>
                <tbody className="[&>tr>td]:border-b [&>tr>td]:border-slate-200 dark:[&>tr>td]:border-neutral-800">
                  {issuedRows.map((row, idx) => (
                    <tr key={row.id}>
                    <td className={`sticky left-0 z-10 px-4 py-3.5 text-center whitespace-nowrap align-middle font-mono text-neutral-500 dark:text-slate-300 ${isDarkMode ? 'bg-white/03' : 'bg-white/25'}`}>{idx + 1}</td>
                      <td className="px-4 py-3.5 text-left whitespace-nowrap align-middle min-w-[150px]">
                        <div className="font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-400">{row.item?.item_no_src || row.item?.item_no || '-'}</div>
                        <div className="font-mono text-[10px] text-neutral-500 dark:text-slate-400">ID: {row.item_id}</div>
                      </td>
                      <td className="px-4 py-3.5 text-left align-middle min-w-[220px]">
                        <div className="text-xs font-medium text-slate-800 dark:text-slate-100 whitespace-nowrap">[EN] {row.item?.item_desc || '-'}</div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 whitespace-nowrap">[CN] {row.item?.item_desc_src || '-'}</div>
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap tabular-nums align-middle min-w-[110px]">
                        <input type="number" min="1" className="w-full rounded-lg px-3 py-2 text-xs font-mono text-right focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                               value={row.qty === 0 || Number.isNaN(row.qty) ? '' : row.qty}
                               onChange={e => {
                                 const raw = e.target.value;
                                 const next = [...issuedRows];
                                 next[idx] = { ...next[idx], qty: raw === '' ? 0 : Number(raw) };
                                 setIssuedRows(next);
                               }}
                               style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-primary)', backgroundColor: 'var(--color-bg-page)' }} />
                      </td>
                      <td className="px-3 py-2 border text-center" style={{ borderColor: 'var(--color-border)' }}>
                        <button type="button"
                                onClick={() => setIssuedRows(prev => prev.filter((_, i) => i !== idx))}
                                className="font-bold text-[14px] px-2 py-0.5 rounded transition-colors hover:bg-red-50 dark:hover:bg-red-900/20"
                                style={{ color: 'var(--color-text-danger)' }}>
                          &times;
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </div>
          </div>

          <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-t border-slate-200/60 dark:border-white/10 bg-transparent">
            <div className="text-xs font-medium" style={{ color: 'var(--color-text-secondary)' }}>
              {t.totalItemsLabel} : <span className="font-mono font-bold" style={{ color: 'var(--color-text-primary)' }}>{issuedRows.length}</span>
              <span className="mx-2 opacity-40">|</span>
              {t.totalQtyLabel} : <span className="font-mono font-bold" style={{ color: 'var(--color-text-primary)' }}>{issuedRows.reduce((sum, r) => sum + (Number(r.qty) || 0), 0)}</span>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={handleClearAddList} className="px-4 py-2 rounded-lg border text-xs font-bold transition-colors bg-white/95 hover:bg-slate-100 text-slate-700 border-slate-300/70 dark:bg-white/[0.12] dark:hover:bg-white/[0.20] dark:text-slate-100 dark:border-white/25">{t.btnClear}</button>
              <button type="button" disabled={!canSubmit} onClick={handleSaveMro} className="px-4 py-2 rounded-lg text-white text-xs font-bold transition-colors bg-sky-600 hover:bg-sky-700 disabled:opacity-50 disabled:cursor-not-allowed">{t.btnSubmit}</button>
            </div>
          </div>
        </div>
      </div>
      {toast && (
        <div className="fixed bottom-5 right-5 z-[60] rounded-lg px-4 py-3 text-xs font-bold text-white shadow-xl" style={{ backgroundColor: 'var(--color-bg-card)', color: 'var(--color-text-primary)', border: '1px solid var(--color-border)' }}>
          {toast}
        </div>
      )}
      <ConfirmModal
        open={showDeleteModal}
        isDarkMode={isDarkMode}
        title={t.confirmTitle}
        description={t.confirmDesc}
        confirmLabel={lang === 'ID' ? 'Ya, Hapus' : lang === 'CN' ? '确认删除' : 'Yes, Delete'}
        cancelLabel='Batal'
        details={(() => {
          const rec = deleteTargetId != null ? mroRecords.find(r => r.id === deleteTargetId) : undefined;
          if (!rec) return [];
          const item = masterItems[rec.itemNo];
          const itemName = item ? resolveItemName(item, lang) : rec.itemNo;
          return [
            { label: t.tblIssuedNo || 'NO. PENGELUARAN', value: rec.issuedNo || rec.id.toString() },
            { label: 'NAMA BARANG', value: itemName || '-' },
          ];
        })()}
        onConfirm={() => {
          if (!deleteTargetId) return;
          const targetRec = mroRecords.find(r => r.id === deleteTargetId);
          if (!targetRec) {
            setShowDeleteModal(false);
            return;
          }
          setShowDeleteModal(false);
          setIsSubmitting(true);
          setTimeout(async () => {
            try {
              await mroApi.deleteMroData({
                gr_id: Number(targetRec.gr_id),
                wip_id: Number(targetRec.wip_id),
              });
              await refreshMroTable();
              setSelectedId(null);
              setDeleteTargetId(null);
            } catch (err) {
              console.error('Failed to delete MRO data (tx_code 44):', err);
              showToast(lang === 'ID' ? 'Gagal menghapus data MRO.' : lang === 'EN' ? 'Failed to delete MRO data.' : '删除 MRO 数据失败。');
            } finally {
              setIsSubmitting(false);
            }
          }, 450);
        }}
        onCancel={() => {
          setShowDeleteModal(false);
          setDeleteTargetId(null);
        }}
      />

      {/* ===================== MODAL UPDATE (EDIT WASTE/SCRAP) ===================== */}
      <div className={`fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto ${isEditModalOpen ? '' : 'hidden'}`}>
        <div className="fixed inset-0 glass-modal-backdrop" onClick={() => setIsEditModalOpen(false)} />
        <div className="relative w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden rounded-2xl border shadow-2xl z-10 glass-modal"
             style={{ color: 'var(--color-text-primary)' }}>
          <div className="shrink-0 flex items-center justify-between gap-2 px-6 py-4 border-b border-slate-200/60 dark:border-white/10">
                      <h2 className="text-lg font-bold">{t.editTitle}</h2>
                      <button onClick={() => setIsEditModalOpen(false)} className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:text-white dark:hover:bg-white/10 transition-colors cursor-pointer"><X size={20} /></button>
                    </div>

          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3">
            {(() => {
              const selRec = mroRecords.find(r => r.id === selectedId);
              return (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] font-bold uppercase mb-1 block" style={{ color: 'var(--color-text-secondary)' }}>{t.colIssuedNo}</label>
                <div className="rounded px-3 py-2 font-mono text-sm" style={{ backgroundColor: isDarkMode ? '#27272A' : '#F4F4F5', border: `1px solid ${isDarkMode ? '#3F3F46' : '#D4D4D8'}`, color: isDarkMode ? '#D4D4D8' : '#3F3F46' }}>{selRec?.issuedNo ?? '-'}</div>
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase mb-1 block" style={{ color: 'var(--color-text-secondary)' }}>{t.editIssuedDate}</label>
                <div className="rounded px-3 py-2 font-mono text-sm" style={{ backgroundColor: isDarkMode ? '#27272A' : '#F4F4F5', border: `1px solid ${isDarkMode ? '#3F3F46' : '#D4D4D8'}`, color: isDarkMode ? '#D4D4D8' : '#3F3F46' }}>{selRec?.date ?? '-'}</div>
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase mb-1 block" style={{ color: 'var(--color-text-secondary)' }}>{t.colItemNo}</label>
                <div className="rounded px-3 py-2 font-mono text-sm" style={{ backgroundColor: isDarkMode ? '#27272A' : '#F4F4F5', border: `1px solid ${isDarkMode ? '#3F3F46' : '#D4D4D8'}`, color: isDarkMode ? '#D4D4D8' : '#3F3F46' }}>{selRec?.itemNo ?? '-'}</div>
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase mb-1 block" style={{ color: 'var(--color-text-secondary)' }}>{t.editUom}</label>
                <div className="rounded px-3 py-2 font-mono text-sm" style={{ backgroundColor: isDarkMode ? '#27272A' : '#F4F4F5', border: `1px solid ${isDarkMode ? '#3F3F46' : '#D4D4D8'}`, color: isDarkMode ? '#D4D4D8' : '#3F3F46' }}>{selRec?.uom ?? '-'}</div>
              </div>
            </div>
              );
            })()}

            <div>
              <label className="text-[10px] font-bold uppercase mb-1 block" style={{ color: 'var(--color-text-secondary)' }}>{t.editScrapClass}</label>
              {/* Baris 1 — Status Normal (In use) */}
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <button
                  type="button"
                  onClick={() => setEditStatus('In use')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition-all border ${editStatus === 'In use'
                    ? (isDarkMode ? 'border-emerald-400/80 bg-emerald-950/70 ring-2 ring-emerald-400/40 text-emerald-100'
                                  : 'border-emerald-400 bg-emerald-50 ring-2 ring-emerald-300 text-emerald-800')
                    : (isDarkMode ? 'border-zinc-600 bg-zinc-800 text-zinc-300'
                                  : 'border-zinc-300 bg-white text-zinc-600')
                  }`}
                >
                  <span className={`w-2.5 h-2.5 rounded-full ${editStatus === 'In use' ? 'bg-emerald-500' : 'bg-zinc-400'}`} />
                  <span>{t.inUse}</span>
                </button>
                <span className="text-[9px] font-semibold" style={{ color: 'var(--color-text-secondary)' }}>{t.stillInUse}</span>
              </div>

              {/* Baris 2 — Kategori Limbah */}
              <label className="text-[10px] font-bold uppercase mb-1 block" style={{ color: 'var(--color-text-secondary)' }}>
                {t.wasteClassificationLabel}
              </label>
              <div className="flex flex-wrap gap-2">
                {WASTE_CATEGORIES.map(status => {
                  const isActive = editStatus === status;
                  const pillClass = isDarkMode
                    ? (isActive
                        ? 'border-rose-400/80 bg-rose-950/70 ring-2 ring-rose-400/40 text-rose-100'
                        : 'border-zinc-600 bg-zinc-800 text-zinc-300')
                    : (isActive
                        ? 'border-rose-400 bg-rose-50 ring-2 ring-rose-300 text-rose-800'
                        : 'border-zinc-300 bg-white text-zinc-600');
                  const dotClass = isActive ? 'bg-rose-500' : 'bg-zinc-400';
                  return (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setEditStatus(status as ScrapStatus)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${pillClass}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${dotClass}`} />
                      {status}
                    </button>
                  );
                })}
              </div>

            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-bold uppercase mb-1 block" style={{ color: 'var(--color-text-secondary)' }}>{t.editStoreLoc}</label>
                <input type="text" value={editStoreLoc} onChange={e => setEditStoreLoc(e.target.value)} className="w-full rounded-lg px-3 py-2 border text-xs focus:outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-500 hover:border-slate-400/80 dark:hover:border-white/30 transition-colors bg-white/95 dark:bg-[#111e35] border-slate-300/70 dark:border-white/15"
                       style={{ color: 'var(--color-text-primary)' }} />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase mb-1 block" style={{ color: 'var(--color-text-secondary)' }}>{t.editQty}</label>
                <input type="number" min="1" value={editQty} onChange={e => setEditQty(Number(e.target.value))} className="w-full rounded-lg px-3 py-2 border text-xs focus:outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-500 hover:border-slate-400/80 dark:hover:border-white/30 transition-colors bg-white/95 dark:bg-[#111e35] border-slate-300/70 dark:border-white/15"
                       style={{ color: 'var(--color-text-primary)' }} />
              </div>
            </div>
            <div className="mt-3">
              <label className="text-[10px] font-bold uppercase mb-1 block" style={{ color: 'var(--color-text-secondary)' }}>{t.editApplicant}</label>
              <CustomSelect
                value={editApplicant}
                onChange={(val) => setEditApplicant(val)}
                options={(() => {
                  const list = getApplicants(activeDept);
                  const opts = editApplicant && !list.includes(editApplicant) ? [editApplicant, ...list] : list;
                  return opts;
                })().map(name => ({ value: name, label: name }))}
                placeholder=""
              />
            </div>
          </div>

          <div className="shrink-0 flex justify-end gap-2 px-6 py-4 border-t border-slate-200/60 dark:border-white/10 bg-transparent">
            <button onClick={() => setIsEditModalOpen(false)} className="px-4 py-2 rounded-lg border text-xs font-bold transition-colors bg-white/95 hover:bg-slate-100 text-slate-700 border-slate-300/70 dark:bg-white/[0.12] dark:hover:bg-white/[0.20] dark:text-slate-100 dark:border-white/25">{t.btnCancel}</button>
            <button disabled={editQtyInvalid || !editStoreLoc.trim()} onClick={handleUpdateMro} className="px-4 py-2 rounded-lg text-white text-xs font-bold transition-colors bg-sky-600 hover:bg-sky-700 disabled:opacity-50 disabled:cursor-not-allowed">{t.btnUpdate}</button>
          </div>
        </div>
      </div>

      {/* Watermark (static footer at bottom of page, right-aligned, no longer floating) */}
      <div className="max-w-[1440px] mx-auto mt-2 text-right">
        <div className="px-3 py-1.5 rounded-lg font-mono text-[10px] font-bold select-none inline-block pointer-events-none"
             style={{
               backgroundColor: theme === 'light' ? 'rgba(37, 99, 235, 0.10)' : 'rgba(0,0,0,0.30)',
               color: theme === 'light' ? 'var(--color-text-secondary)' : 'var(--color-text-primary)',
               border: `1px solid var(--color-border)`
             }}>
          {t.wmDept}: <span className="font-bold">{activeDept}</span> • {formatJSTime(jumpserverTime)} (Jumpserver)
        </div>
      </div>
      {isSubmitting && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center glass-modal-backdrop">
          <div className={`px-8 py-6 rounded-2xl border glass-modal ${isDarkMode ? 'text-neutral-100' : 'text-slate-900'}`}>
            <SquareLoader label={lang === 'ID' ? 'Memproses...' : lang === 'CN' ? '处理中...' : 'Processing...'} />
          </div>
        </div>
      )}
      {authTransition && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center glass-modal-backdrop">
          <SquareLoader label={authTransition === 'login' ? t.authLoadingLogin : t.authLoadingLogout} />
        </div>
      )}
    </div>
  );
}

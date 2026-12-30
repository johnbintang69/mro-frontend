export type Department = string;

export const DEPARTMENTS: string[] = [
  'CELL-EQUIPMENT',
  'CELL QUALITY',
  'CUSTOMS',
  'EHS',
  'FACILITY',
  'FINANCE',
  'GA',
  'HRGA',
  'HRGS',
  'IT',
  'LEGAL',
  'MODULE-EQUIPMENT',
  'MODULE-QUALITY',
  'PMC',
  'PLANNING',
  'PMC-CELL',
  'PMC-MODULE',
  'ADMIN-PMC',  // Simulasi: PMC Admin (full access Item Master Management)
  'PROCUREMENT',
  'SALES',
  'WAREHOUSE',
  'ADMIN ONLY',
];

export type ScrapStatus = string;

export const SCRAP_CATEGORIES: string[] = ['Metal', 'Plastic', 'Paper', 'Wood', 'Glass', 'In use'];
// Kategori limbah saja (tanpa 'In use') untuk pill horizontal di modal Edit.
export const WASTE_CATEGORIES: string[] = ['Metal', 'Plastic', 'Paper', 'Wood', 'Glass'];

export interface MasterItem {
  code: string;
  category: string;
  uom: string;
  availQty: number;
  warehouse: string;
  lots: string[];
  lotControlled: boolean;
  initialStock: number;
  nameEN: string;
  nameCN: string;
  nameID: string;
  descriptionID: string;
  descriptionEN: string;
  descriptionCN: string;
  cn_uom?: string;
  en_uom?: string;
  erp_category?: string;
  item_category?: string;
  hs_code?: string;
  is_active?: boolean;
  item_no?: string;
  item_no_src?: string;
  item_id?: number;
  qty_akhir?: number;
  availableQty?: number;
  available_qty?: number;
  item_desc?: string;
  item_desc_src?: string;
  q?: string;
  base_unit?: string;
}

export interface MroRecord {
  id: number;
  dept: string;
  issuedNo: string;
  date: string;
  itemNo: string;
  uom: string;
  qty: number;
  applicant: string;
  location: string;
  status: string;
  createdAtMs: number;
  outboundValidated?: boolean;
  gr_id?: number;  // new: gr_id from tx_code 41
  wip_id?: number;  // new: wip_id from tx_code 41
  logged: string;    // email pembuat data (asli dari backend tx_code 41)
  pr_applicant: string; // nama tampilan pemilik akun (contoh: "Normal IT User")
  [key: string]: any;
}

import masterItemsRawData from '../data/masterItemsDummy.json';
import { USE_MOCK, API_BASE_URL, postTx, setAuthToken, setServerTime,
  type LoginResponse, type LoginResult, type AuthUser, TX } from './env';

/* ===== RBAC role helpers (backend: user.rbac_role + user.dept_name) ===== */
export type RbacRole = 'PMC_ADMIN' | 'NORMAL_USER' | string;

/** PMC_ADMIN -> full PMC rights; NORMAL_USER in PMC -> read/limited. */
export const isPmcAdmin = (role: RbacRole | null | undefined, dept?: string): boolean =>
  (role || '').toUpperCase() === 'PMC_ADMIN' || (dept || '').toUpperCase() === 'ADMIN-PMC';

export const isNormalUser = (role: RbacRole | null | undefined): boolean =>
  (role || '').toUpperCase() === 'NORMAL_USER';

/**
 * Derive the RBAC department string used across the UI from the API user.
 * PMC_ADMIN maps to 'PMC' (the dept the existing permission checks look for);
 * every other role falls back to dept_name (or department_id).
 */
export function deptFromUser(user: AuthUser | null | undefined): string {
  if (!user) return 'IT';
  if (isPmcAdmin(user.rbac_role, user.dept_name)) return 'PMC';
  const dept = (user.dept_name || user.department_id || '').trim();
  if (!dept) return 'IT';
  const upper = dept.toUpperCase();
  return upper === 'ADMINISTRATOR' ? 'ADMIN ONLY' : upper;
}

/**
 * Human-readable badge label for the logged-in user's role.
 * - PMC_ADMIN -> "Admin PMC"
 * - NORMAL_USER in PMC -> "PMC Normal User"
 * - NORMAL_USER in other departments (IT, QA, etc.) -> "Normal User"
 */
export function roleLabel(user: AuthUser | null | undefined, lang: 'ID' | 'EN' | 'CN'): string {
  if (!user) return '';
  if (isPmcAdmin(user.rbac_role, user.dept_name)) {
    return { ID: 'Admin PMC', EN: 'Admin PMC', CN: 'PMC 管理员' }[lang];
  }
  if (isNormalUser(user.rbac_role)) {
    const deptUpper = (user.dept_name || user.department_id || '').toUpperCase();
    const isPmcDept = deptUpper === 'PMC' || deptUpper === 'ADMIN-PMC';
    return isPmcDept
      ? { ID: 'PMC Normal User', EN: 'PMC Normal User', CN: 'PMC 普通用户' }[lang]
      : { ID: 'Normal User', EN: 'Normal User', CN: '普通用户' }[lang];
  }
  return user.rbac_role || user.dept_name || '';
}

/** Normalize a raw /tx item payload into the MasterItem row shape. */
/**
 * Map a tx_code 41 (MRO dashboard) row into the MroRecord shape the table renders.
 * Keeps gr_id / wip_id (needed by tx_code 43 & 44) plus the raw API fields.
 */
/** Convert an ISO timestamp (e.g. "2026-12-28T16:00:00.000Z") to a YYYY-MM-DD date in WIB (Asia/Jakarta). */
function wibDateStr(input: any): string {
  if (!input) return '';
  const d = new Date(input);
  if (isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(d);
}

function mapDashboardRowToRecord(r: any): MroRecord {
  const grId = Number(r.gr_id);
  const wipId = Number(r.wip_id);
  const receiptDate = r.receipt_date ? new Date(r.receipt_date) : null;
  const validDate = receiptDate && !isNaN(receiptDate.getTime()) ? receiptDate : null;
  // Jika receipt_date sudah dalam format YYYY-MM-DD polos, gunakan langsung tanpa konversi WIB
  const receiptDateStr = String(r.receipt_date || '').trim();
  const normalizedDate = receiptDateStr && /^\d{4}-\d{2}-\d{2}$/.test(receiptDateStr) ? receiptDateStr : wibDateStr(r.receipt_date);
  const wasteScrap = r.waste_scrap;
  const status = typeof wasteScrap === 'string' && wasteScrap.trim() ? wasteScrap : 'In use';
  // Ambil logged & pr_applicant dari payload, fallback ke field lama
  const logged = r.logged || r.applicant || '';
  const prApplicant = r.pr_applicant || logged || '';
  return {
    ...r,
    // React key / row selection: unique per (gr_id, wip_id)
    id: grId,
    gr_id: grId,
    wip_id: wipId,
    dept: r.department_id || '',
    dept_name: r.department_name || '',
    department_id: r.department_id || 0,
    issuedNo: r.receipt_no || '',
    date: normalizedDate,
    itemNo: r.item_no_src || '',
    nameEN: r.item_desc || '',
    nameCN: r.item_desc_src || '',
    uom: r.base_unit || r.q || r.base_unit_src || 'PCS',
    qty: Number(r.total_pro || r.qty || 0),
    applicant: logged || '',       // ambil logged utama untuk kolom PEMOHON
    location: r.warehouse || '',
    status,
    createdAtMs: validDate ? validDate.getTime() : Date.now(),
    // Simpan sebagai record tersendiri agar bisa dipakai tooltip/button delete
    logged,
    pr_applicant: prApplicant,
  } as MroRecord;
}

function mapTxItemToMasterItem(raw: any): MasterItem {
  const itemNo = raw.item_no_src || raw.item_no || raw.itemNo || raw.code || '';
  const nameEN = raw.item_desc || raw.item_desc_src || raw.nameEN || '';
  const nameCN = raw.item_desc_src || raw.nameCN || '';
  // tx_code 40 returns qty_akhir as string (e.g. "6.00000") — parse to number, never default to 100.
  const qtyRaw = raw.qty_akhir !== undefined && raw.qty_akhir !== null ? Number(raw.qty_akhir) : NaN;
  const qty = Number.isFinite(qtyRaw) ? qtyRaw : 0;
  const enUom = raw.base_unit || raw.q || '';
  return {
    code: itemNo,
    item_no: itemNo,
    item_no_src: raw.item_no_src,
    item_id: Number(raw.item_id),
    qty_akhir: qty,
    availableQty: qty,
    available_qty: qty,
    category: raw.item_category || '',
    item_category: raw.item_category || '',
    uom: enUom || raw.base_unit_src || raw.uom || 'PCS',
    availQty: qty,
    warehouse: 'TMAI-001',
    lots: ['LOT-' + itemNo + '-001'],
    lotControlled: true,
    initialStock: qty,
    nameEN,
    nameCN,
    nameID: nameEN,
    descriptionID: nameEN,
    descriptionEN: nameEN,
    descriptionCN: nameCN,
    cn_uom: raw.base_unit_src || '',
    en_uom: enUom,
    item_desc: raw.item_desc || '',
    item_desc_src: raw.item_desc_src || '',
    q: raw.q || '',
    base_unit: raw.base_unit || '',
    item_type: raw.item_type,
    inc_ref_target: raw.inc_ref_target,
    insw_item_name: raw.insw_item_name,
    uom_ref_target: raw.uom_ref_target,
    is_active: true,
    id: raw.id,
    logged: raw.logged,
    updated_at: raw.updated_at,
  } as MasterItem;
}


const masterItemsRaw = masterItemsRawData as any[];

/** Map any raw row (seed JSON / PMC-saved array row) into a MasterItem. */
function mapRawToMasterItem(raw: any): MasterItem {
  const itemNo = raw.item_no || raw.itemNo || raw.code || '';
  // Prefer PMC-verified item_category for display, fall back to erp_category.
  const category = raw.item_category || raw.erp_category || '';
  // [EN] must come from en_desc only — never fall back to CN/mandarin text.
  const nameEN = raw.en_desc ?? raw.nameEN ?? raw.descriptionEN ?? '';
  const nameCN = raw.cn_desc ?? raw.nameCN ?? raw.descriptionCN ?? '';
  const uom = raw.en_uom || raw.uom || raw.cn_uom || 'PCS';
  const lots = Array.isArray(raw.lots) && raw.lots.length
    ? raw.lots
    : ['LOT-' + itemNo + '-001', 'LOT-' + itemNo + '-002'];
  return {
    code: itemNo,
    category,
    uom,
    availQty: typeof raw.availQty === 'number' ? raw.availQty : 100,
    warehouse: raw.warehouse || 'TMAI-001',
    lots,
    lotControlled: raw.lotControlled !== undefined ? !!raw.lotControlled : true,
    initialStock: typeof raw.initialStock === 'number' ? raw.initialStock : 100,
    nameEN,
    nameCN,
    nameID: nameEN,
    descriptionID: nameEN,
    descriptionEN: nameEN,
    descriptionCN: nameCN,
    cn_uom: raw.cn_uom,
    en_uom: raw.en_uom,
    erp_category: raw.erp_category,
    item_category: raw.item_category,
    hs_code: raw.hs_code,
    is_active: raw.is_active,
    item_no: raw.item_no || itemNo,
    item_no_src: raw.item_no_src,
  };
}

/**
 * Normalize any stored master-item payload (array saved by ItemMasterManagement,
 * or object saved by older mroApi seeds) into a Record keyed by item_no.
 */
export function normalizeMasterItems(data: any): Record<string, MasterItem> {
  if (!data) return {};
  if (Array.isArray(data)) {
    const acc: Record<string, MasterItem> = {};
    for (const raw of data) {
      if (!raw) continue;
      const itemNo = raw.item_no || raw.itemNo || raw.code;
      if (!itemNo) continue;
      acc[itemNo] = mapRawToMasterItem(raw);
    }
    return acc;
  }
  if (typeof data === 'object') {
    const acc: Record<string, MasterItem> = {};
    for (const [key, raw] of Object.entries<any>(data)) {
      if (!raw || typeof raw !== 'object') continue;
      const itemNo = raw.item_no || raw.itemNo || raw.code || key;
      acc[itemNo] = mapRawToMasterItem({ ...raw, item_no: itemNo });
    }
    return acc;
  }
  return {};
}

export const MASTER_ITEMS: Record<string, MasterItem> = masterItemsRaw.reduce((acc, raw) => {
  const item = mapRawToMasterItem(raw);
  acc[item.code] = item;
  return acc;
}, {} as Record<string, MasterItem>);

export const MASTER_ITEMS_ACTIVE: Record<string, MasterItem> = Object.fromEntries(
  Object.entries(MASTER_ITEMS).filter(([_, item]) => item.is_active)
);

/**
 * "Lengkap & Siap Pakai": is_active true, en_desc filled, item_category filled,
 * and en_uom/cn_uom filled. Only these items are selectable by non-PMC departments.
 */
export function isMasterItemComplete(item: MasterItem | null | undefined): boolean {
  if (!item) return false;
  if (item.is_active !== true) return false;

  const enDesc = String(item.nameEN ?? item.descriptionEN ?? '').trim();
  const category = String(item.item_category ?? item.category ?? '').trim();
  const enUom = String(item.en_uom ?? item.uom ?? '').trim();
  const cnUom = String(item.cn_uom ?? '').trim();
  const erpCat = String(item.erp_category ?? '').trim();

  const isPlaceholder = (v: string) => v.includes('belum diisi') || v.includes('not filled') || v.includes('未填写');

  // en_desc not empty (and not a leftover placeholder from legacy cache)
  if (enDesc === '' || isPlaceholder(enDesc)) return false;

  // item_category not empty
  if (category === '' || isPlaceholder(category)) return false;

  // en_uom / cn_uom not empty
  if (enUom === '' && cnUom === '') return false;

  // erp_category not empty and not "--"
  if (erpCat === '' || erpCat === '—') return false;

  return true;
}

/** Filter a master map down to items that are complete & active. */
export function onlyCompleteActive(items: Record<string, MasterItem>): Record<string, MasterItem> {
  return Object.fromEntries(Object.entries(items).filter(([, it]) => isMasterItemComplete(it)));
}

const APPLICANTS: Record<string, string[]> = {
  'CELL-EQUIPMENT': ['Rizky Pratama', 'Andi Wijaya', 'Fajar Nugroho'],
  'CELL QUALITY': ['Dwi Lestari', 'Sri Wahyuni', 'Nur Aisyah'],
  'CUSTOMS': ['Hendra Gunawan', 'Yulianto Putra', 'Rina Kartika'],
  'EHS': ['Bambang Suryono', 'Ika Puspita', 'Agus Salim'],
  'FACILITY': ['Ahmad Fauzi', 'Dedi Setiawan', 'Wahyu Hidayat'],
  'FINANCE': ['Siti Fauziyah', 'Rudi Hartono', 'Dewi Anjani'],
  'GA': ['Rian Saputra', 'Maya Sari', 'Indra Kusuma'],
  'HRGA': ['Putri Handayani', 'Ayu Lestari', 'Dian Pratiwi'],
  'HRGS': ['Hendra Saputra', 'Rina Marlina', 'Teguh Prasetyo'],
  'IT': ['Bintang Ilham Kurniawan', 'Hardi Sukoco', 'Rizky Ramadhan'],
  'LEGAL': ['Dewi Sartika', 'Agung Prakoso', 'Nina Kurnia'],
  'MODULE-EQUIPMENT': ['Arif Rahman', 'Dimas Aditya', 'Yusuf Maulana'],
  'MODULE-QUALITY': ['Lina Marlina', 'Fitri Handayani', 'Sari Dewi'],
  'PMC': ['Bintang Ilham Kurniawan', 'Hardi Sukoco', 'Ahmad Fauzi', 'Rizky Pratama'],
  'PLANNING': ['Eko Prasetyo', 'Wulan Sari', 'Adi Nugroho'],
  'PMC-CELL': ['Fajar Hidayat', 'Rian Pratama', 'Bagus Setiawan'],
  'PMC-MODULE': ['Rizal Fauzi', 'Doni Saputra', 'Adit Prakoso'],
  'PROCUREMENT': ['Fajar Sidik', 'Desi Ratnasari', 'Iwan Kurnia'],
  'SALES': ['Maya Putri', 'Nanda Pratama', 'Rizki Amelia'],
  'WAREHOUSE': ['Susanto Wijaya', 'Yanto Susilo', 'Rizal Maulana'],
  'ADMIN ONLY': ['System Admin'],
};

export function getApplicants(activeDept: string): string[] {
  const key = (activeDept || '').trim().toUpperCase();
  return APPLICANTS[key] || APPLICANTS['PMC'] || [];
}

/**
 * Dynamic available quantity for a given item.
 * initialStock comes from master item (fallback 100). Subtracts sum of qty
 * from all MRO records with the same itemNo. Optional excludeRecordId for edit mode.
 */
export function getAvailableQty(
  itemNo: string,
  records: MroRecord[],
  masterItems: Record<string, MasterItem>,
  excludeRecordId?: number
): number {
  const code = (itemNo ?? '').toString().trim().toUpperCase();
  const master = masterItems[itemNo] ?? masterItems[code];
  const initialStock = Number((master as any)?.initialStock ?? (master as any)?.availQty ?? (master as any)?.available_qty ?? 0);
  let totalIssued = 0;
  for (const r of records as any[]) {
    const recCode = (r?.itemNo ?? r?.item_no ?? r?.itemCode ?? '').toString().trim().toUpperCase();
    if (recCode === code && (!excludeRecordId || r?.id !== excludeRecordId)) {
      // Sum the actual quantity value (NOT +1 per row / NOT records.length).
      totalIssued += Number(r?.quantity ?? r?.qty ?? 0) || 0;
    }
  }
  return Math.max(0, initialStock - totalIssued);
}

export function resolveItemName(item: MasterItem | undefined | null, lang: string, itemNo?: string): string {
  if (!item) return itemNo || 'UNKNOWN';
  if (lang === 'CN') return item.nameCN || '— [CN] 未填写 —';
  if (lang === 'ID') return item.nameID || item.nameEN || '— [EN] belum diisi —';
  return item.nameEN || '— [EN] not filled —';
}

export const RECORDS_KEY = 'mro-records-v23';
export const MASTER_ITEMS_KEY = 'mro-master-items-v13';

/**
 * Legacy record keys (v13 .. v22) purged on every app load so the browser always
 * picks up the fresh v23 seed (13 "In use" + 7 scrap transactions with the 5
 * official categories: Metal / Plastic / Paper / Wood / Glass, varied applicants).
 */
const LEGACY_RECORDS_KEYS = [
  'mro-records-v13', 'mro-records-v14', 'mro-records-v15', 'mro-records-v16',
  'mro-records-v17', 'mro-records-v18', 'mro-records-v19', 'mro-records-v20',
  'mro-records-v21', 'mro-records-v22',
];

function purgeLegacyRecords() {
  if (typeof window === 'undefined') return;
  for (const k of LEGACY_RECORDS_KEYS) {
    try { localStorage.removeItem(k); } catch { /* ignore */ }
  }
}

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(key, JSON.stringify(value));
}

function readStoredMasterItems(): Record<string, MasterItem> {
  try {
    const data = readJson<any>(MASTER_ITEMS_KEY, null);
    const normalized = normalizeMasterItems(data);
    if (Object.keys(normalized).length > 0) return normalized;
    return MASTER_ITEMS;
  } catch {
    return MASTER_ITEMS;
  }
}

function ensureStorage() {
  if (typeof window === 'undefined') return;
  purgeLegacyRecords();
  if (!localStorage.getItem(MASTER_ITEMS_KEY)) {
    writeJson(MASTER_ITEMS_KEY, MASTER_ITEMS);
  }
  if (!localStorage.getItem(RECORDS_KEY)) {
    const validItems = onlyCompleteActive(readStoredMasterItems());
    const validCodes = Object.keys(validItems);
    const validDepts = DEPARTMENTS.filter(d => d !== 'ADMIN ONLY');

    // 7 of the 20 seed rows carry a real scrap category (Metal/Plastic/Paper/Wood/Glass);
    // the remaining 13 are "In use". No fabricated scrap-status strings.
    const SCRAP_SEED: string[] = ['Metal', 'Plastic', 'Paper', 'Wood', 'Glass', 'Metal', 'Plastic'];

    const initialRecords: MroRecord[] = [];
    for (let i = 0; i < 20; i++) {
      const itemCode = validCodes.length > 0 ? validCodes[(i * 3 + 1) % validCodes.length] : '';
      const dept = validDepts.length > 0 ? validDepts[i % validDepts.length] : 'PMC';
      // Applicant comes from that department's real staff list (User Management data),
      // cycling so seed rows show varied names instead of one hardcoded "MRO Staff".
      const deptApplicants = getApplicants(dept);
      const applicant = deptApplicants.length > 0
        ? deptApplicants[i % deptApplicants.length]
        : 'MRO Staff';
      const item = itemCode ? validItems[itemCode] : null;
      const uom = item ? (item.en_uom || item.uom || item.cn_uom || 'PCS') : 'PCS';
      // The 7 scrap rows are assigned to the first 7 seed entries; the other 13 stay "In use".
      const scrapIdx = i < 7 ? i : -1;
      const isScrap = scrapIdx >= 0;
      const status = isScrap ? SCRAP_SEED[scrapIdx] : 'In use';

      initialRecords.push({
        id: i + 1,
        dept,
        issuedNo: `ISS-2026-${String(i + 1).padStart(3, '0')}`,
        date: `2026-11-${String(i + 1).padStart(2, '0')}`,
        itemNo: itemCode,
        uom,
        qty: (i % 5) + 1,
        applicant,
        location: `TMAI-${String(i + 1).padStart(3, '0')}`,
        status,
        createdAtMs: Date.now() - 86400000 * (20 - i),
        logged: applicant, // fallback to applicant for seeded data
        pr_applicant: applicant,
      });
    }
    writeJson(RECORDS_KEY, initialRecords);
  }
}

try { ensureStorage(); } catch { /* ignore in non-browser contexts */ }

// Mock state: dashboard rows inserted at runtime (tx_code 42) + searchable stock (tx_code 40)
let mockSearchStock: any[] = [
  {
    item_id: '1903',
    item_no_src: 'MDD00541',
    item_desc_src: 'KABEL POWER 5M',
    item_desc: 'POWER CABLE 5M',
    qty_akhir: '6.00000',
    base_unit_src: '包',
    q: 'PCS',
  },
  {
    item_id: '1873',
    item_no_src: 'MLH00439',
    item_desc_src: 'BOYONG KUNING',
    item_desc: 'YELLOW TAPE',
    qty_akhir: '24.00000',
    base_unit_src: 'PC',
    q: 'PCS',
  },
];
let mockDashboardRows: any[] = [];
// Current mock session (set by login()) — used so inserted rows carry the right dept/logged.
let mockLoggedEmail = 'pmc1@tmai.co.id';
let mockLoggedName = 'Mock PMC User';
let mockDeptId = '18';

const MOCK_DASHBOARD_SEED: any[] = [
  {
    gr_id: 101,
    wip_id: 201,
    session_id: 'sess_001',
    receipt_date: '2026-12-29',
    receipt_no: 'GR-2026-001',
    item_id: '1903',
    item_no_src: 'MDD00541',
    item_desc_src: 'KABEL POWER 5M',
    item_desc: 'POWER CABLE 5M',
    total_pro: '6.00000',
    base_unit_src: '包',
    base_unit: 'PCS',
    warehouse: 'WH-01',
    logged: 'pmc1@tmai.co.id',
    pr_applicant: 'Normal PMC User',
    waste_scrap: 'inuse',
    department_id: '18',
  },
  {
    gr_id: 102,
    wip_id: 202,
    session_id: 'sess_002',
    receipt_date: '2026-12-30',
    receipt_no: 'GR-2026-002',
    item_id: '1873',
    item_no_src: 'MLH00439',
    item_desc_src: 'BOYONG KUNING',
    item_desc: 'YELLOW TAPE',
    total_pro: '24.00000',
    base_unit_src: 'PC',
    base_unit: 'PCS',
    warehouse: 'WH-02',
    logged: 'it1@tmai.co.id',
    pr_applicant: 'Normal IT User',
    waste_scrap: 'inuse',
    department_id: '18',
  },
];

export const mroApi = {
  getMasterItems(): Record<string, MasterItem> {
    try {
      const data = readJson<any>(MASTER_ITEMS_KEY, null);
      const normalized = normalizeMasterItems(data);
      if (Object.keys(normalized).length > 0) return normalized;
      return MASTER_ITEMS;
    } catch {
      return MASTER_ITEMS;
    }
  },

  saveMasterItems(items: Record<string, MasterItem> | any[]) {
    writeJson(MASTER_ITEMS_KEY, items);
    // Notify every mounted view (App / PublicCatalog / WasteScrap / Dashboard)
    // so they re-read master items without a page reload.
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('mro-master-items-updated'));
    }
  },

  async listRecords(): Promise<MroRecord[]> {
    try { ensureStorage(); } catch {}
    const records = readJson<MroRecord[]>(RECORDS_KEY, []);
    const master = this.getMasterItems();
    return records.map((r) => enrichRecordWithMaster(r, master));
  },

  async getJumpserverTime(): Promise<string> {
    return new Date().toISOString();
  },

  async deleteRecord(id: number): Promise<boolean> {
    try {
      const records = readJson<MroRecord[]>(RECORDS_KEY, []);
      writeJson(RECORDS_KEY, records.filter(r => r.id !== id));
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('mro-records-updated'));
      }
      return true;
    } catch {
      return false;
    }
  },

  async updateRecord(record: MroRecord): Promise<boolean> {
    try {
      const records = readJson<MroRecord[]>(RECORDS_KEY, []);
      const idx = records.findIndex(r => r.id === record.id);
      if (idx >= 0) records[idx] = { ...records[idx], ...record };
      else records.push(record);
      writeJson(RECORDS_KEY, records);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('mro-records-updated'));
      }
      return true;
    } catch {
      return false;
    }
  },

  async addRecord(record: Omit<MroRecord, 'id' | 'createdAtMs'> & Partial<Pick<MroRecord, 'id' | 'createdAtMs'>>): Promise<MroRecord> {
    const records = readJson<MroRecord[]>(RECORDS_KEY, []);
    const next: MroRecord = {
      id: record.id ?? (Date.now() + Math.floor(Math.random() * 1000)),
      createdAtMs: record.createdAtMs ?? Date.now(),
      dept: record.dept,
      issuedNo: record.issuedNo,
      date: record.date,
      itemNo: record.itemNo,
      uom: record.uom,
      qty: record.qty,
      applicant: record.applicant,
      location: record.location,
      status: record.status,
      outboundValidated: record.outboundValidated,
      outboundValidatedBy: record.outboundValidatedBy,
      outboundValidatedAt: record.outboundValidatedAt,
      logged: record.logged || record.applicant,
      pr_applicant: record.pr_applicant || record.applicant,
    };
    records.unshift(next);
    writeJson(RECORDS_KEY, records);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('mro-records-updated'));
    }
    return next;
  },

  /**
   * Guest View Item Search integration (real API).
   * POST txUrl() => http://10.199.2.42:5151/api/tx
   * Body: { "tx_code": 1, "data": { "q": "<keyword>" } }
   */
  async login(email: string, password: string): Promise<LoginResult> {
    if (!USE_MOCK) {
      const res = await postTx<LoginResponse>(TX.LOGIN, { email, password });
      if (res.status !== 'OK') {
        throw new Error(res.status || 'Login failed');
      }
      setAuthToken(res.token);
      setServerTime(res.server_time);
      // Pastikan field RBAC dari backend tersimpan utuh (jangan hilang saat mapping).
      const user: AuthUser = {
        email: res.user.email,
        name: res.user.name,
        department_id: res.user.department_id || res.user.dept_name || 'PMC',
        dept_name: res.user.dept_name || 'PMC',
        rbac_role: res.user.rbac_role || 'NORMAL_USER',
        group_name: res.user.group_name || 'Pegawai Lainnya',
      };
      console.debug('[Auth] tx_code 20 user:', JSON.stringify(user));
      return { token: res.token, serverTime: res.server_time, user };
    }
    // Mock logic — give distinct department_id per user so MY_DEPT filtering / RBAC can be tested.
    const isItUser = email.toLowerCase().startsWith('it');
    const mockDeptName = isItUser ? 'IT' : 'PMC';
    const mockDeptIdNum = isItUser ? '22' : '18';
    const mockUser: AuthUser = {
      email,
      name: isItUser ? 'Mock IT User' : 'Mock PMC User',
      department_id: mockDeptIdNum,
      dept_name: mockDeptName,
      rbac_role: isItUser ? 'NORMAL_USER' : 'PMC_ADMIN',
    };
    mockLoggedEmail = email || 'pmc1@tmai.co.id';
    mockLoggedName = isItUser ? 'Mock IT User' : 'Mock PMC User';
    mockDeptId = mockDeptIdNum;
    const mockRes: LoginResult = {
      token: 'mock-token',
      serverTime: new Date().toISOString(),
      user: mockUser,
    };
    setAuthToken(mockRes.token);
    setServerTime(mockRes.serverTime);
    return mockRes;
  },

  async checkItems(q: string, limit: number = 50): Promise<{ items: MasterItem[]; total: number }> {
      if (!USE_MOCK) {
        const res = await postTx<{ data: any[], total?: number }>(TX.PMC_CHECK_ITEM, { q, limit });
        const rawList = res.data || [];
        const total = res.total ?? rawList.length;
        return { items: rawList.map(mapTxItemToMasterItem), total };
      }
      const mockItems = Object.values(MASTER_ITEMS).slice(0, limit);
      return { items: mockItems, total: mockItems.length };
    },

  async updateItem(data: {
    id: number;
    item_desc: string;
    base_unit: string;
    item_type: string;
    logged: string;
  }): Promise<MasterItem> {
    if (!USE_MOCK) {
      console.debug('[MRO API] updateItem() calling tx_code 35 with payload:', JSON.stringify(data, null, 2));
      try {
        const res = await postTx<{ data: any }>(TX.PMC_UPDATE_ITEM, data);
        console.debug('[MRO API] updateItem() success:', res);
        return mapTxItemToMasterItem(res.data);
      } catch (err) {
        console.error('[MRO API] updateItem() failed:', err);
        // Try to extract detailed error message from backend if available
        if (err instanceof Error && err.message.includes('400')) {
          console.error('[MRO API] Backend returned 400 Bad Request. Check DevTools Network tab for full response body.');
        }
        throw err;
      }
    }
    throw new Error('Mock update not implemented');
  },

  async searchMroItems(q: string = '', limit: number = 50): Promise<{ items: any[]; total: number }> {
    if (!USE_MOCK) {
      const res = await postTx<any>(TX.MRO_SEARCH, { q, limit });
      if (res && res.status && res.status !== 'OK') {
        throw new Error(res.message || res.error || `Search failed: ${res.status}`);
      }
      const rawList = res?.data || [];
      return { items: rawList, total: res.total ?? rawList.length };
    }
    // Mock mode: match backend fields exactly (tx_code 40)
    // qty_akhir is decremented by tx_code 42 (insert batch) so stock validation can be tested locally.
    const needle = (q || '').trim().toLowerCase();
    const mockItems = mockSearchStock.filter(m =>
      !needle ||
      String(m.item_no_src).toLowerCase().includes(needle) ||
      String(m.item_desc).toLowerCase().includes(needle) ||
      String(m.item_desc_src).toLowerCase().includes(needle) ||
      String(m.item_id).toLowerCase().includes(needle)
    ).map(m => ({ ...m }));
    return { items: mockItems, total: mockItems.length };
  },

  async getMroDashboardItems(q: string = '', scope: string = 'MY_DEPT'): Promise<{ items: any[]; total: number }> {
    if (!USE_MOCK) {
      const res = await postTx<any>(TX.MRO_DASHBOARD, { scope, q });
      if (res && res.status && res.status !== 'OK') {
        throw new Error(res.message || res.error || `Dashboard failed: ${res.status}`);
      }
      const rawList = res?.data || [];
      const parsed = rawList.map(mapDashboardRowToRecord);
      return { items: parsed, total: res.total ?? rawList.length };
    }
    // Mock: return rows in the exact backend shape (tx_code 41)
    // Fields: gr_id, wip_id, session_id, receipt_date (ISO UTC), receipt_no, item_id, item_no_src,
    // item_desc_src, item_desc, total_pro, base_unit_src, base_unit, warehouse, logged, waste_scrap, department_id
    const allMock = [...MOCK_DASHBOARD_SEED, ...mockDashboardRows];
    const scopeDept = String(scope).replace(/^MY_/, '');
    const filtered = allMock.filter(i => scopeDept === 'ANY' || i.department_id === scopeDept);
    return { items: filtered, total: filtered.length };
  },

  async insertMroData(payload: { receipt_no: string; receipt_date: string; warehouse: string; items: { item_id: number; qty: number }[] }): Promise<{ receipt_no: string; batch_session_id: string; total_items: number; total_qty: number; items: { good_receipt: any; wip: any }[] }> {
    if (!payload.receipt_no || payload.receipt_no.trim() === '') {
      throw new Error('Receipt number is required');
    }
    if (!payload.receipt_date || !/^\d{4}-\d{2}-\d{2}$/.test(payload.receipt_date)) {
      throw new Error('Receipt date must be in YYYY-MM-DD format');
    }
    if (!payload.warehouse || payload.warehouse.trim() === '') {
      throw new Error('Warehouse is required');
    }
    if (!payload.items || payload.items.length === 0) {
      throw new Error('At least one item is required');
    }
    for (const item of payload.items) {
      if (item.item_id <= 0 || item.qty <= 0) {
        throw new Error('Each item must have item_id > 0 and qty > 0');
      }
    }

    if (!USE_MOCK) {
      const res = await postTx<any>(TX.MRO_INSERT, payload);
      if (res && res.status && res.status !== 'OK') {
        throw new Error(res.message || res.error || `Insert failed: ${res.status}`);
      }
      return res?.data || { receipt_no: payload.receipt_no, batch_session_id: '', total_items: 0, total_qty: 0, items: [] };
    }

    // Mock implementation — store every items[] row into mockDashboardRows (tx_code 41)
    // and decrement qty_akhir in mockSearchStock (tx_code 40) so stock validation can be tested.
    const batch_session_id = Date.now().toString();
    const total_items = payload.items.length;
    const total_qty = payload.items.reduce((sum, item) => sum + item.qty, 0);
    const isoDate = payload.receipt_date; // sudah format YYYY-MM-DD dari input user

    const itemsResponse = payload.items.map((item, idx) => {
      const stockIdx = mockSearchStock.findIndex(s => String(s.item_id) === String(item.item_id));
      const stock = stockIdx >= 0 ? mockSearchStock[stockIdx] : null;
      // Decrement stock (qty_akhir) by submitted qty, formatted to 5 decimals.
      if (stock) {
        const prev = Number(stock.qty_akhir) || 0;
        stock.qty_akhir = Math.max(0, prev - Number(item.qty)).toFixed(5);
      }
      const grId = 200 + mockDashboardRows.length + idx + 1;
      const wipId = 300 + mockDashboardRows.length + idx + 1;
      const row = {
        gr_id: grId,
        wip_id: wipId,
        session_id: batch_session_id,
        receipt_date: isoDate,
        receipt_no: payload.receipt_no,
        item_id: String(item.item_id),
        item_no_src: stock?.item_no_src || '',
        item_desc_src: stock?.item_desc_src || '',
        item_desc: stock?.item_desc || '',
        total_pro: Number(item.qty).toFixed(5),
        base_unit_src: stock?.base_unit_src || '',
        base_unit: stock?.q || 'PCS',
        warehouse: payload.warehouse,
        logged: mockLoggedEmail,
        pr_applicant: mockLoggedName,
        waste_scrap: 'inuse',
        department_id: mockDeptId,
      };
      mockDashboardRows.push(row);
      return {
        good_receipt: {
          gr_id: grId,
          session_id: batch_session_id,
          receipt_no: payload.receipt_no,
          receipt_date: isoDate,
          total_pro: Number(item.qty).toFixed(5),
          warehouse: payload.warehouse,
          department_id: mockDeptId,
          item_id: String(item.item_id),
          waste_scrap: 'inuse',
        },
        wip: {
          wip_id: wipId,
          ref_no: payload.receipt_no,
          ref_date: isoDate,
          item_id: String(item.item_id),
          item_qty: Number(item.qty).toFixed(5),
          session_id: batch_session_id,
          trans_type: 'WIP 发放Issue',
        },
      };
    });

    return {
      receipt_no: payload.receipt_no,
      batch_session_id: batch_session_id,
      total_items: total_items,
      total_qty: total_qty,
      items: itemsResponse
    };
  },

  async updateMroQty({ gr_id, wip_id, qty }: { gr_id: number; wip_id: number; qty: number }): Promise<{ good_receipt: any; wip: any }> {
    if (!USE_MOCK) {
      if (typeof gr_id !== 'number' || typeof wip_id !== 'number' || typeof qty !== 'number' || qty <= 0) {
        throw new Error('Invalid gr_id, wip_id, or qty: must be positive numbers');
      }
      const res = await postTx<any>(TX.MRO_UPDATE, { gr_id: Number(gr_id), wip_id: Number(wip_id), qty: Number(qty) });
      if (res && res.status && res.status !== 'OK') {
        throw new Error(res.message || res.error || `Update failed: ${res.status}`);
      }
      return res?.data || { good_receipt: {}, wip: {} };
    }
    // Mock
    return {
      good_receipt: { id: gr_id, qty: qty, status: 'UPDATED', updatedAtMs: Date.now() },
      wip: { id: wip_id, qty: qty, status: 'UPDATED', updatedAtMs: Date.now() },
    };
  },

  async deleteMroData({ gr_id, wip_id }: { gr_id: number; wip_id: number }): Promise<{ deleted_good_receipt: any; deleted_wip: any }> {
    if (!USE_MOCK) {
      if (typeof gr_id !== 'number' || typeof wip_id !== 'number') {
        throw new Error('Invalid gr_id or wip_id: must be numbers');
      }
      const res = await postTx<any>(TX.MRO_DELETE, { gr_id: Number(gr_id), wip_id: Number(wip_id) });
      if (res && res.status && res.status !== 'OK') {
        throw new Error(res.message || res.error || `Delete failed: ${res.status}`);
      }
      return res?.data || { deleted_good_receipt: {}, deleted_wip: {} };
    }
    // Mock
    return {
      deleted_good_receipt: { id: gr_id, receipt_no: `RCPT-${gr_id}`, status: 'DELETED', deletedAtMs: Date.now() },
      deleted_wip: { id: wip_id, receipt_no: `RCPT-${wip_id}`, status: 'DELETED', deletedAtMs: Date.now() },
    };
  },

  async searchPublicCatalog(keyword: string, signal?: AbortSignal): Promise<any[]> {
    if (!USE_MOCK) {
      try {
        const json = await postTx<any>(TX.PUBLIC_SEARCH, { q: keyword }, signal);
        // Backend pattern: { success, data, error } — same handling as the pre-postTx version.
        const rawList = json?.data || json?.result || json || [];
        if (Array.isArray(rawList)) {
          return rawList.map((raw: any) => ({
            code: raw.material_no || raw.item_no_src || raw.item_no || raw.itemNo || raw.code || '',
            itemNo: raw.material_no || raw.item_no_src || raw.item_no || raw.itemNo || raw.code || '',
            nameEN: raw.item_desc || raw.nameEN || raw.descriptionEN || '',
            nameCN: raw.item_desc_src || raw.nameCN || raw.descriptionCN || '',
            nameID: raw.item_desc || raw.nameID || raw.descriptionID || '',
            uom: raw.base_unit || raw.q || raw.base_unit_src || raw.uom || 'PCS',
            cn_uom: raw.base_unit_src || raw.cn_uom,
            en_uom: raw.base_unit || raw.en_uom,
            lotControlled: raw.lot_control === 1 || raw.lot_control === true || raw.lot_controlled === true,
          }));
        }
        return [];
      } catch (err) {
        console.error('MRO API (Public Search) Error:', err);
        throw err;
      }
    }
    const master = this.getMasterItems();
    const q = (keyword || '').trim().toLowerCase();
    return Object.entries(master)
      .filter(([code, item]) => {
        if (!q) return true;
        const nameEn = (item.nameEN || '').toLowerCase();
        const nameCn = (item.nameCN || '').toLowerCase();
        return code.toLowerCase().includes(q) || nameEn.includes(q) || nameCn.includes(q);
      })
      .map(([code, item]) => ({
        code,
        itemNo: code,
        nameEN: item.nameEN,
        nameCN: item.nameCN,
        nameID: item.nameID,
        uom: item.uom,
        cn_uom: item.cn_uom,
        en_uom: item.en_uom,
        lotControlled: item.lotControlled,
      }));
  },

};

export default mroApi;


/**
 * Dynamic join: always resolve display fields from the latest master item (mro-master-items-v13)
 * by item_no / itemCode. Never trust stale snapshot text stored in mro-records.
 */
export function enrichRecordWithMaster(
  record: MroRecord,
  masterItems?: Record<string, MasterItem>
): MroRecord {
  const items = masterItems || mroApi.getMasterItems();
  const code = (record as any).itemNo || (record as any).item_no || (record as any).itemCode || '';
  const master = items[code];
  if (!master) return { ...record, itemNo: code };

  const nameEN = (master.nameEN && master.nameEN.trim()) ? master.nameEN : '';
  const nameCN = (master.nameCN && master.nameCN.trim()) ? master.nameCN : '';
  const category = (master.category && master.category.trim()) ? master.category : '';
  const uom = master.uom || (master as any).en_uom || (master as any).cn_uom || record.uom || 'PCS';

  return {
    ...record,
    itemNo: code,
    uom: record.uom || uom,
    nameEN,
    nameCN,
    category,
    masterUom: uom,
  };
}

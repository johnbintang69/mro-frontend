// src/data/uomReference.ts
// Standard UoM reference for PMC Item Master (backend-aligned)
// Standard codes: KG, PCS, ROLL, PAIR, PACK, BOX, etc.
// Target INSW codes: KGM, PCE, RO, PR, PK, BX, etc. (for uom_ref_target)

export const STANDARD_UOM_CODES = [
  'KG', 'PCS', 'ROLL', 'PAIR', 'PACK', 'BOX', 'SET', 'EA',
  'M2', 'M3', 'M', 'MM', 'L', 'G', 'T', 'BARREL', 'DRUM',
  'BUCKET', 'BOTTLE', 'CAN', 'PLATE', 'SHEET', 'STRIP',
  'BRANCH', 'ROOT', 'SECTION', 'VEHICLE', 'TOWER', 'UNIT',
  'BOOK', 'GALLON', 'OPEN', 'ONLY', 'INDIVIDUAL',
  'PIECE', 'PIECES', 'BUNDLE', 'CARTON', 'M2', 'M3',
];

export const TARGET_INSW_UOM_CODES = [
  'KGM', 'PCE', 'RO', 'PR', 'PK', 'BX', 'SET', 'EA',
  'MTK', 'MTQ', 'MTR', 'MMT', 'LTR', 'GRM', 'TNE',
  'B4', 'B4', 'BO', 'PU', 'ST', 'SR', 'PCE', 'ROD', 'SE',
  'NV', 'PCE', 'SET', 'D63', 'NG', 'ST', 'PCE', 'PCE', 'PCE',
  'PCE', 'B4', 'M2', 'M3',
];

export const UOM_MAPPINGS: Record<string, { standard: string; target: string; cn: string }> = {
  BAG: { standard: 'PACK', target: 'PK', cn: '袋' },
  BARREL: { standard: 'BARREL', target: 'B4', cn: '桶' },
  BOOK: { standard: 'BOOK', target: 'D63', cn: '本' },
  BOTTLE: { standard: 'BOTTLE', target: 'BO', cn: '瓶' },
  BOX: { standard: 'BOX', target: 'BX', cn: '盒' },
  BRANCH: { standard: 'PCS', target: 'PCE', cn: '支' },
  BUCKET: { standard: 'BARREL', target: 'B4', cn: '桶' },
  BUNDLE: { standard: 'PCS', target: 'PCE', cn: '捆' },
  CAN: { standard: 'CAN', target: 'CA', cn: '罐' },
  CARTON: { standard: 'BOX', target: 'CT', cn: '箱' },
  DRUM: { standard: 'BARREL', target: 'B4', cn: '桶' },
  EA: { standard: 'EA', target: 'EA', cn: '个' },
  G: { standard: 'G', target: 'GRM', cn: '克' },
  GALLON: { standard: 'GALLON', target: 'NG', cn: '加仑' },
  INDIVIDUAL: { standard: 'PCS', target: 'PCE', cn: '个' },
  KG: { standard: 'KG', target: 'KGM', cn: '公斤' },
  KM: { standard: 'M', target: 'KMT', cn: '公里' },
  L: { standard: 'L', target: 'LTR', cn: '升' },
  M: { standard: 'M', target: 'MTR', cn: '米' },
  M2: { standard: 'M2', target: 'MTK', cn: '平方米' },
  M3: { standard: 'M3', target: 'MTQ', cn: '立方米' },
  MM: { standard: 'MM', target: 'MMT', cn: '毫米' },
  ONLY: { standard: 'PCS', target: 'PCE', cn: '个' },
  OPEN: { standard: 'SHEET', target: 'ST', cn: '张' },
  PACK: { standard: 'PACK', target: 'PK', cn: '包' },
  PAIR: { standard: 'PAIR', target: 'PR', cn: '双' },
  PCS: { standard: 'PCS', target: 'PCE', cn: '个' },
  PIECE: { standard: 'PCS', target: 'PCE', cn: '件' },
  PIECES: { standard: 'PCS', target: 'PCE', cn: '个' },
  PLATE: { standard: 'PLATE', target: 'PU', cn: '张' },
  ROLL: { standard: 'ROLL', target: 'RO', cn: '卷' },
  ROOT: { standard: 'PCS', target: 'ROD', cn: '根' },
  SECTION: { standard: 'PCS', target: 'SE', cn: '节' },
  SET: { standard: 'SET', target: 'SET', cn: '套' },
  SHEET: { standard: 'SHEET', target: 'ST', cn: '张' },
  STRIP: { standard: 'STRIP', target: 'SR', cn: '条' },
  T: { standard: 'T', target: 'TNE', cn: '吨' },
  TOP: { standard: 'PCS', target: 'PCE', cn: '个' },
  TOWER: { standard: 'PCS', target: 'PCE', cn: '座' },
  UNIT: { standard: 'SET', target: 'SET', cn: '台' },
  VEHICLE: { standard: 'VEHICLE', target: 'NV', cn: '辆' },
  W: { standard: 'W', target: 'WTT', cn: '瓦' },
};

export const CN_TO_UOM_STANDARD: Record<string, string> = {
  '个': 'PCS', '件': 'PCS', '支': 'PCS', '条': 'STRIP', '根': 'PCS',
  '套': 'SET', '台': 'SET', '卷': 'ROLL', '公斤': 'KG', '米': 'M',
  '升': 'L', '瓶': 'BOTTLE', '箱': 'BOX', '盒': 'BOX', '袋': 'PACK',
  '桶': 'BARREL', '张': 'SHEET', '双': 'PAIR',
  '克': 'G', '吨': 'T', '公里': 'M', '毫米': 'MM',
  '平方米': 'M2', '立方米': 'M3', '加仑': 'GALLON', '罐': 'CAN',
  '本': 'BOOK', '节': 'PCS', '辆': 'VEHICLE', '瓦': 'W', '座': 'PCS',
  '包': 'PACK', '捆': 'PCS',
};

/**
 * Convert any UoM input to STANDARD code (for backend base_unit field).
 * Input: standard code ("KG"), target code ("KGM"), or CN ("公斤").
 * Output: standard code ("KG").
 */
export function mapToStandardBaseUnit(input: string): string {
  const raw = (input || '').trim();
  // NEVER default to 'PCS': an empty/unknown UoM must stay empty so the backend
  // can reject it instead of silently storing a wrong base_unit.
  if (!raw) return '';
  const upper = raw.toUpperCase();

  // If already standard, return as-is
  if (STANDARD_UOM_CODES.includes(upper)) return upper;

  // Check UOM_MAPPINGS by source key (e.g., "KG" -> "KG")
  if (UOM_MAPPINGS[upper]) return UOM_MAPPINGS[upper].standard;

  // Check by target code (e.g., "KGM" -> "KG")
  for (const [key, val] of Object.entries(UOM_MAPPINGS)) {
    if (val.target === upper) return val.standard;
  }

  // Check by CN (e.g., "公斤" -> "KG")
  if (CN_TO_UOM_STANDARD[raw]) return CN_TO_UOM_STANDARD[raw];

  // Check UOM_MAPPINGS by CN
  for (const [, val] of Object.entries(UOM_MAPPINGS)) {
    if (val.cn === raw) return val.standard;
  }

  // Unknown UoM: return the raw uppercased input instead of silently substituting 'PCS'.
  return upper;
}

/**
 * Convert any UoM input to TARGET INSW code (for uom_ref_target field).
 */
export function mapToTargetInswUom(input: string): string {
  const raw = (input || '').trim();
  if (!raw) return 'PCE';
  const upper = raw.toUpperCase();

  if (TARGET_INSW_UOM_CODES.includes(upper)) return upper;
  if (UOM_MAPPINGS[upper]) return UOM_MAPPINGS[upper].target;

  for (const [, val] of Object.entries(UOM_MAPPINGS)) {
    if (val.standard === upper) return val.target;
  }

  if (CN_TO_UOM_STANDARD[raw]) {
    const std = CN_TO_UOM_STANDARD[raw];
    for (const [, val] of Object.entries(UOM_MAPPINGS)) {
      if (val.standard === std) return val.target;
    }
  }

  return 'PCE'; // default
}

/**
 * Reverse map: standard code -> CN
 */
export function mapStandardToCn(input: string): string | undefined {
  const upper = (input || '').trim().toUpperCase();
  for (const [, val] of Object.entries(UOM_MAPPINGS)) {
    if (val.standard === upper) return val.cn;
  }
  return undefined;
}

/**
 * Generate UOM_OPTIONS for <datalist> — list standard codes with CN label.
 */
export const UOM_OPTIONS = Array.from(
  new Map(
    Object.entries(UOM_MAPPINGS).map(([source, v]) => [
      v.standard,
      { value: v.standard, label: `${source} (${v.cn}) -> ${v.standard}` },
    ])
  ).values()
);

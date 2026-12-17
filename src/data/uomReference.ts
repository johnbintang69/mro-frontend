// src/data/uomReference.ts
// Standard UoM reference for PMC Item Master (iWeb-aligned)
// 42 source -> target mappings + Chinese unit mapping

export const UOM_MAPPINGS: Record<string, { en: string; cn: string }> = {
  BAG: { en: 'PK', cn: '袋' },
  BARREL: { en: 'B4', cn: '桶' },
  BOOK: { en: 'D63', cn: '本' },
  BOTTLE: { en: 'BO', cn: '瓶' },
  BOX: { en: 'BX', cn: '盒' },
  BRANCH: { en: 'PCE', cn: '支' },
  BUCKET: { en: 'B4', cn: '桶' },
  BUNDLE: { en: 'PCE', cn: '捆' },
  CAN: { en: 'CA', cn: '罐' },
  CARTON: { en: 'CT', cn: '箱' },
  DRUM: { en: 'DR', cn: '桶' },
  EA: { en: 'EA', cn: '个' },
  G: { en: 'GRM', cn: '克' },
  GALLON: { en: 'NG', cn: '加仑' },
  INDIVIDUAL: { en: 'PCE', cn: '个' },
  KG: { en: 'KGM', cn: '公斤' },
  KM: { en: 'KMT', cn: '公里' },
  L: { en: 'LTR', cn: '升' },
  M: { en: 'MTR', cn: '米' },
  M2: { en: 'MTK', cn: '平方米' },
  M3: { en: 'MTQ', cn: '立方米' },
  MM: { en: 'MMT', cn: '毫米' },
  ONLY: { en: 'PCE', cn: '个' },
  OPEN: { en: 'ST', cn: '张' },
  PACK: { en: 'PK', cn: '包' },
  PAIR: { en: 'PR', cn: '双' },
  PCS: { en: 'PCE', cn: '个' },
  PIECE: { en: 'PCE', cn: '件' },
  PIECES: { en: 'PCE', cn: '个' },
  PLATE: { en: 'PU', cn: '张' },
  ROLL: { en: 'RO', cn: '卷' },
  ROOT: { en: 'ROD', cn: '根' },
  SECTION: { en: 'SE', cn: '节' },
  SET: { en: 'SET', cn: '套' },
  SHEET: { en: 'ST', cn: '张' },
  STRIP: { en: 'SR', cn: '条' },
  T: { en: 'TNE', cn: '吨' },
  TOP: { en: 'PCE', cn: '个' },
  TOWER: { en: 'PCE', cn: '座' },
  UNIT: { en: 'SET', cn: '台' },
  VEHICLE: { en: 'NV', cn: '辆' },
  W: { en: 'WTT', cn: '瓦' },
};

export const CN_TO_UOM_EN: Record<string, string> = {
  '个': 'PCE', '件': 'PCE', '支': 'PCE', '条': 'SR', '根': 'ROD',
  '套': 'SET', '台': 'SET', '卷': 'RO', '公斤': 'KGM', '米': 'MTR',
  '升': 'LTR', '瓶': 'BO', '箱': 'CT', '盒': 'BX', '袋': 'PK',
  '桶': 'B4', '张': 'ST', '双': 'PR',
  '克': 'GRM', '吨': 'TNE', '公里': 'KMT', '毫米': 'MMT',
  '平方米': 'MTK', '立方米': 'MTQ', '加仑': 'NG', '罐': 'CA',
  '本': 'D63', '节': 'SE', '辆': 'NV', '瓦': 'WTT', '座': 'PCE',
  '包': 'PK', '捆': 'PCE',
};

export function mapToStandardUom(input: string): string {
  const raw = (input || '').trim();
  if (!raw) return 'PCE';
  const upper = raw.toUpperCase();
  if (UOM_MAPPINGS[upper]) return UOM_MAPPINGS[upper].en;
  if (CN_TO_UOM_EN[raw]) return CN_TO_UOM_EN[raw];
  const byCn = Object.values(UOM_MAPPINGS).find(v => v.cn === raw);
  if (byCn) return byCn.en;
  return 'PCE';
}

export const UOM_OPTIONS = Array.from(
  new Map(
    Object.entries(UOM_MAPPINGS).map(([source, v]) => [
      v.en,
      { value: v.en, label: `${source} (${v.cn}) -> ${v.en}` },
    ])
  ).values()
);

export function mapEnToStandardCn(input: string): string | undefined {
  const upper = (input || '').trim().toUpperCase();
  for (const [, v] of Object.entries(UOM_MAPPINGS)) {
    if (v.en === upper) return v.cn;
  }
  const reverseMap: Record<string, string> = {
    'PCE': '个', 'PCS': '个', 'PACK': '包', 'SET': '套', 'UNIT': '台',
    'ROLL': '卷', 'BOX': '盒', 'BOTTLE': '瓶', 'DRUM': '桶', 'M': '米',
    'M2': '平方米', 'KGM': '千克', 'L': '升', 'SHEET': '张', 'PAIR': '双',
    'PR': '双', 'PK': '包', 'CT': '箱', 'ST': '张', 'MTK': '平方米',
    'KG': '千克', 'LTR': '升', 'MTR': '米',
  };
  return reverseMap[upper];
}

// Item Category reference (INSW / iWeb aligned) — ref 1-8
export type ItemCategoryCode = 'IC1' | 'IC2' | 'IC3' | 'IC4' | 'IC5' | 'IC6' | 'IC7' | 'IC8';

export interface ItemCategoryDef {
  ref: number;
  code: ItemCategoryCode;
  label: { ID: string; EN: string; CN: string };
}

export const ITEM_CATEGORIES: ItemCategoryDef[] = [
  { ref: 1, code: 'IC1', label: { ID: 'Bahan Baku', EN: 'Raw Materials', CN: '原材料' } },
  { ref: 2, code: 'IC2', label: { ID: 'Bahan Penolong', EN: 'Auxiliary & MRO Materials', CN: '辅料' } },
  { ref: 3, code: 'IC3', label: { ID: 'Bahan Habis Pakai', EN: 'Consumable Materials', CN: '消耗品' } },
  { ref: 4, code: 'IC4', label: { ID: 'Barang Dagangan', EN: 'Merchandise', CN: '商品' } },
  { ref: 5, code: 'IC5', label: { ID: 'Mesin dan Peralatan', EN: 'Machine & Equipment', CN: '机器与设备' } },
  { ref: 6, code: 'IC6', label: { ID: 'Barang dalam proses', EN: 'Work in Process (WIP)', CN: '在制品' } },
  { ref: 7, code: 'IC7', label: { ID: 'Barang Jadi', EN: 'Finished Goods', CN: '成品' } },
  { ref: 8, code: 'IC8', label: { ID: 'Barang Reject & Scrap', EN: 'Reject & Scrap', CN: '报废品' } },
];

export const ITEM_CATEGORY_BY_CODE: Record<ItemCategoryCode, ItemCategoryDef> =
  Object.fromEntries(ITEM_CATEGORIES.map(c => [c.code, c])) as Record<ItemCategoryCode, ItemCategoryDef>;

export function getItemCategoryLabel(code: string, lang: 'ID' | 'EN' | 'CN'): string {
  const def = ITEM_CATEGORY_BY_CODE[code as ItemCategoryCode];
  if (!def) return code || '-';
  return `${def.ref} - ${def.label[lang]}`;
}

export function getItemCategoryShort(code: string, lang: 'ID' | 'EN' | 'CN'): string {
  const def = ITEM_CATEGORY_BY_CODE[code as ItemCategoryCode];
  if (!def) return code || '-';
  return def.label[lang];
}

// Convenience map: code -> { ref, EN, CN, ID } (used by Item Master UI)
export const ITEM_CATEGORY_LABELS: Record<string, { ref: string; EN: string; CN: string; ID: string }> =
  Object.fromEntries(
    ITEM_CATEGORIES.map(c => [c.code, { ref: String(c.ref), EN: c.label.EN, CN: c.label.CN, ID: c.label.ID }]),
  );

// ERP Category (item_type in SQL) -> Item Category mapping
export const ERP_TO_ITEM_CATEGORY: Record<string, ItemCategoryCode> = {
  'BOM': 'IC1',
  'MRO Materials': 'IC2',
  'Consumable Material': 'IC3',
  'Machine and Equipment': 'IC5',
  'FG - A- Cell': 'IC7',
  'FG - Fail': 'IC7',
  'FG - Q1 Cell': 'IC7',
  'FG - Q1 Cell Inefficient': 'IC7',
  'FG - Q1 Module': 'IC7',
  'FG - Q2 Cell': 'IC7',
  'FG - Q3 Cell': 'IC7',
  'FG - Q3 Module': 'IC7',
  'FG - Q4 Cell': 'IC7',
  'FG - Q4 Module': 'IC7',
  'Defect': 'IC8',
};

export const ERP_CATEGORIES: string[] = [
  'BOM',
  'MRO Materials',
  'Consumable Material',
  'Machine and Equipment',
  'FG - A- Cell',
  'FG - Fail',
  'FG - Q1 Cell',
  'FG - Q1 Cell Inefficient',
  'FG - Q1 Module',
  'FG - Q2 Cell',
  'FG - Q3 Cell',
  'FG - Q3 Module',
  'FG - Q4 Cell',
  'FG - Q4 Module',
  'Defect',
];

export function mapErpToItemCategory(erpCategory: string): ItemCategoryCode | '' {
  return ERP_TO_ITEM_CATEGORY[erpCategory] || '';
}

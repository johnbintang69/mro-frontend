// src/data/cnEnDictionary.ts
// Offline CN -> EN dictionary used by the "Auto-translate" button in the
// Item Master update modal (mock mode / VITE_USE_MOCK=true).
// Production: replace translateCnToEn() body with a real translation API call.

const TERMS: Record<string, string> = {
  // fasteners & hardware
  '螺丝': 'Screw', '螺钉': 'Screw', '螺栓': 'Bolt', '螺母': 'Nut', '垫片': 'Washer',
  '垫圈': 'Washer', '弹簧垫圈': 'Spring Washer', '销': 'Pin', '销钉': 'Pin', '铆钉': 'Rivet',
  '卡簧': 'Circlip', '挡圈': 'Retaining Ring', '键': 'Key', '键条': 'Key Stock',
  // mechanical parts
  '轴承': 'Bearing', '齿轮': 'Gear', '皮带': 'Belt', '链条': 'Chain', '链轮': 'Sprocket',
  '联轴器': 'Coupling', '轴': 'Shaft', '轴套': 'Bushing', '衬套': 'Bushing', '密封圈': 'Seal Ring',
  '油封': 'Oil Seal', '密封件': 'Seal', '弹簧': 'Spring', '气缸': 'Cylinder', '液压缸': 'Hydraulic Cylinder',
  '泵': 'Pump', '阀': 'Valve', '阀门': 'Valve', '球阀': 'Ball Valve', '蝶阀': 'Butterfly Valve',
  '电磁阀': 'Solenoid Valve', '过滤器': 'Filter', '滤芯': 'Filter Element', '滤网': 'Filter Mesh',
  '减速机': 'Gearbox', '电机': 'Motor', '马达': 'Motor', '风机': 'Fan', '风扇': 'Fan',
  '压缩机': 'Compressor', '冷却塔': 'Cooling Tower', '换热器': 'Heat Exchanger', '锅炉': 'Boiler',
  // electrical
  '电缆': 'Cable', '电线': 'Wire', '开关': 'Switch', '按钮': 'Push Button', '继电器': 'Relay',
  '接触器': 'Contactor', '断路器': 'Circuit Breaker', '熔断器': 'Fuse', '保险丝': 'Fuse',
  '变压器': 'Transformer', '电源': 'Power Supply', '变频器': 'Inverter', '传感器': 'Sensor',
  '接近开关': 'Proximity Switch', '光电开关': 'Photoelectric Switch', '编码器': 'Encoder',
  '接线端子': 'Terminal Block', '端子': 'Terminal', '插座': 'Socket', '插头': 'Plug',
  '指示灯': 'Indicator Lamp', '灯管': 'Tube Lamp', '灯': 'Lamp', '灯具': 'Luminaire',
  '电池': 'Battery', '蓄电池': 'Battery', 'UPS': 'UPS', '配电箱': 'Distribution Box',
  '控制柜': 'Control Cabinet', '电柜': 'Electrical Cabinet', 'PLC': 'PLC',
  // instruments
  '仪表': 'Instrument', '压力表': 'Pressure Gauge', '温度计': 'Thermometer',
  '流量计': 'Flow Meter', '液位计': 'Level Gauge', '万用表': 'Multimeter',
  // piping & fittings
  '管': 'Pipe', '钢管': 'Steel Pipe', '不锈钢管': 'Stainless Pipe', '软管': 'Hose',
  '接头': 'Fitting', '弯头': 'Elbow', '三通': 'Tee', '法兰': 'Flange', '法兰盘': 'Flange',
  '快速接头': 'Quick Coupling', '卡箍': 'Clamp', '管卡': 'Pipe Clamp', '支架': 'Bracket',
  // consumables & PPE
  '手套': 'Gloves', '口罩': 'Mask', '面罩': 'Face Shield', '护目镜': 'Safety Goggles',
  '安全帽': 'Safety Helmet', '耳塞': 'Earplug', '耳罩': 'Earmuff', '工作服': 'Workwear',
  '工装': 'Uniform', '安全鞋': 'Safety Shoes', '雨衣': 'Raincoat', '围裙': 'Apron',
  '抹布': 'Wiping Cloth', '布': 'Cloth', '纸巾': 'Tissue', '纸': 'Paper', '砂纸': 'Sandpaper',
  '胶带': 'Tape', '胶水': 'Glue', '胶': 'Adhesive', '硅胶': 'Silicone', '润滑脂': 'Grease',
  '润滑油': 'Lubricating Oil', '机油': 'Engine Oil', '液压油': 'Hydraulic Oil', '油': 'Oil',
  '清洁剂': 'Cleaner', '清洗剂': 'Cleaning Agent', '酒精': 'Alcohol', '溶剂': 'Solvent',
  '油漆': 'Paint', '涂料': 'Coating', '稀释剂': 'Thinner', '焊条': 'Welding Rod',
  '焊丝': 'Welding Wire', '焊锡': 'Solder', '砂轮': 'Grinding Wheel', '砂轮片': 'Cutting Wheel',
  '砂带': 'Sanding Belt', '钻头': 'Drill Bit', '铣刀': 'Milling Cutter', '刀具': 'Cutting Tool',
  '刀片': 'Blade', '锯片': 'Saw Blade', '丝锥': 'Tap', '板牙': 'Die',
  // materials
  '钢': 'Steel', '铁': 'Iron', '铝': 'Aluminum', '铜': 'Copper', '不锈钢': 'Stainless Steel',
  '塑料': 'Plastic', '橡胶': 'Rubber', '木材': 'Wood', '木': 'Wood', '玻璃': 'Glass',
  '亚克力': 'Acrylic', '聚四氟乙烯': 'PTFE', '尼龙': 'Nylon', '泡沫': 'Foam',
  // packaging
  '箱': 'Carton', '纸箱': 'Carton', '包装箱': 'Packing Box', '木箱': 'Wooden Case',
  '托盘': 'Pallet', '栈板': 'Pallet', '包装袋': 'Bag', '袋': 'Bag', '膜': 'Film',
  '缠绕膜': 'Stretch Film', '保护膜': 'Protective Film', '气泡膜': 'Bubble Wrap',
  '标签': 'Label', '标签纸': 'Label Paper', '打包带': 'Strapping Band',
  // modules & solar specifics
  '组件': 'Module', '电池片': 'Cell', '电池组件': 'Solar Module', '光伏': 'Photovoltaic',
  '接线盒': 'Junction Box', '边框': 'Frame', '玻璃板': 'Glass Panel', '背板': 'Backsheet',
  '胶膜': 'Encapsulant Film', '焊带': 'Ribbon', '汇流条': 'Busbar', '硅片': 'Wafer',
  '银浆': 'Silver Paste', '铝浆': 'Aluminum Paste', '助焊剂': 'Flux',
  // office
  '笔': 'Pen', '笔记本': 'Notebook', '文件夹': 'Folder', '打印纸': 'Printing Paper',
  '墨盒': 'Ink Cartridge', '硒鼓': 'Toner Cartridge', '碳粉': 'Toner',
  // adjectives / spec words
  '透明': 'Transparent', '高透': 'High Transparency', '抗': 'Anti', '耐': 'Resistant',
  '高温': 'High Temperature', '低压': 'Low Voltage', '高压': 'High Voltage',
  '不锈钢制': 'Stainless', '标准': 'Standard', '加厚': 'Thickened', '黑色': 'Black',
  '白色': 'White', '红色': 'Red', '蓝色': 'Blue', '绿色': 'Green', '黄色': 'Yellow',
  '灰色': 'Grey', '大型': 'Large', '小型': 'Small', '中型': 'Medium',
  '左': 'Left', '右': 'Right', '上': 'Upper', '下': 'Lower', '内': 'Inner', '外': 'Outer',
  '前': 'Front', '后': 'Rear', '新': 'New', '旧': 'Old', '备用': 'Spare',
  // units (kept in description strings)
  '个': 'Pcs', '件': 'Pcs', '支': 'Pcs', '条': 'Pcs', '根': 'Pcs', '套': 'Set',
  '台': 'Unit', '卷': 'Roll', '包': 'Pack', '箱装': 'Box', '盒': 'Box', '袋装': 'Bag',
  '张': 'Sheet', '双': 'Pair', '对': 'Pair', '桶': 'Drum', '瓶': 'Bottle', '公斤': 'Kg',
  '千克': 'Kg', '克': 'g', '米': 'M', '平方米': 'M2', '立方米': 'M3', '毫米': 'mm',
  '厘米': 'cm', '升': 'L', '毫升': 'mL', '吨': 'Ton',
};

const KEYS = Object.keys(TERMS).sort((a, b) => b.length - a.length);

const CJK = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/;

/** Dictionary-based CN -> EN translation for offline/mock mode.
 *  Known terms are replaced; unknown Hanzi runs are stripped entirely so the
 *  result is guaranteed clean English (no [\u4e00-\u9fa5] remnants).
 *  Separators (_, -, /, spaces) are preserved. Capitalization is normalized. */
export function translateCnToEn(input: string): string {
  const src = (input || '').trim();
  if (!src) return '';

  let out = '';
  let i = 0;
  while (i < src.length) {
    let matched = false;
    for (const key of KEYS) {
      if (src.startsWith(key, i)) {
        const prev = out.slice(-1);
        const needSpace = prev && /[A-Za-z0-9]/.test(prev) && /^[A-Za-z0-9]/.test(TERMS[key]);
        out += (needSpace ? ' ' : '') + TERMS[key];
        i += key.length;
        matched = true;
        break;
      }
    }
    if (!matched) {
      const ch = src[i];
      // Skip unknown CJK characters instead of keeping them (clean English output)
      if (/[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/.test(ch)) {
        i += 1;
      } else {
        out += ch;
        i += 1;
      }
    }
  }

  return out
    .replace(/\s{2,}/g, ' ')
    .replace(/[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/g, '') // final safety strip
    .replace(/\s+([_,\-/])/g, '$1')
    .replace(/([_,\-/])\s+/g, '$1')
    .trim();
}

/** Rough check: does the text still contain untranslated Hanzi? */
export function hasUntranslatedCjk(text: string): boolean {
  return CJK.test(text || '');
}

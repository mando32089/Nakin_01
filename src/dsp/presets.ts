import { BAND_FREQUENCIES, clamp, resampleGainsLog } from './eqMath';
import type { EqBandCount, EqPreset } from './types';

export const BUILT_IN_PRESETS: EqPreset[] = [
  {
    id: 'normal',
    name: 'Flat',
    thaiName: 'เสียงเดิม',
    builtIn: true,
    bandCount: 10,
    gainsDb: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    enhancements: { bassBoost: 0, subBassDb: 0, bassPunchDb: 0, trebleBoost: 0, virtualizer: 0, vocalEnhancer: 0, clarityBoost: 0 },
  },
  {
    id: 'bluetooth-speaker',
    name: 'Bluetooth Speaker',
    thaiName: 'ลำโพงบลูทูธ',
    builtIn: true,
    bandCount: 10,
    gainsDb: [-2.0, 5.5, 4.0, 1.5, 0.5, 0.5, 1.5, 2.5, 3.5, 3.5],
    enhancements: { bassPunchDb: 3.5, bassPunchEnabled: true, loudnessPlusDb: 3.0, loudnessPlusEnabled: true, clarityBoost: 20 },
  },
  {
    id: 'car-aux',
    name: 'Car AUX',
    thaiName: 'รถยนต์ / สาย AUX',
    builtIn: true,
    bandCount: 10,
    gainsDb: [4.5, 3.5, 1.5, -1.5, -2.5, -1.5, 0.5, 2.0, 3.5, 4.0],
    enhancements: { subBassDb: 4.5, subBassEnabled: true, bassPunchDb: 3.0, bassPunchEnabled: true, bassBoost: 45, bassBoostEnabled: true },
  },
  {
    id: 'earphone',
    name: 'Earphone',
    thaiName: 'หูฟัง',
    builtIn: true,
    bandCount: 10,
    gainsDb: [2.0, 2.5, 1.5, 0.5, 0, 0.5, 1.5, -1.0, 1.5, 2.5],
    enhancements: { headCrossfeed: true, surroundEffect: 45, surroundEnabled: true, stereoWidth: 112 },
  },
  {
    id: 'mor-lam',
    name: 'Mor Lam',
    thaiName: 'หมอลำ',
    builtIn: true,
    bandCount: 10,
    gainsDb: [4.0, 3.5, 1.0, -1.5, -1.0, 1.5, 3.0, 3.5, 2.5, 1.5],
    enhancements: { bassPunchDb: 4.5, bassPunchEnabled: true, vocalEnhancer: 35, trebleBoost: 20 },
  },
  {
    id: 'deep-bass',
    name: 'Tight Bass',
    thaiName: 'เบสแน่น',
    builtIn: true,
    bandCount: 10,
    gainsDb: [4.5, 7.0, 5.5, 1.0, -1.0, -0.5, 0.5, 1.0, 1.5, 1.5],
    enhancements: { subBassDb: 5.5, subBassEnabled: true, bassPunchDb: 4.5, bassPunchEnabled: true, bassBoost: 55, bassBoostEnabled: true },
  },
  {
    id: 'acoustic',
    name: 'Acoustic',
    thaiName: 'อะคูสติก',
    builtIn: true,
    bandCount: 10,
    gainsDb: [2.5, 2.0, 1.0, 0, 0.5, 1.5, 2.5, 3.0, 2.5, 2.0],
    enhancements: { clarityBoost: 25, stereoWidth: 114 },
  },
  {
    id: 'sam-cha',
    name: 'Sam Cha',
    thaiName: 'สามช่า / รถแห่',
    builtIn: true,
    bandCount: 10,
    gainsDb: [5.5, 6.0, 5.0, -1.0, -2.5, -0.5, 2.0, 3.5, 3.5, 2.5],
    enhancements: { subBassDb: 6.0, subBassEnabled: true, bassPunchDb: 5.5, bassPunchEnabled: true, loudnessPlusDb: 4.0, loudnessPlusEnabled: true },
  },
  {
    id: 'luk-krung',
    name: 'Luk Krung',
    thaiName: 'ลูกกรุง',
    builtIn: true,
    bandCount: 10,
    gainsDb: [1.5, 1.5, 1.0, 1.5, 0.5, 1.5, 2.5, 2.5, 1.5, 1.0],
    enhancements: { vocalEnhancer: 35, contourPercent: 25, contourEnabled: true },
  },
  {
    id: 'ballad',
    name: 'Ballad',
    thaiName: 'เพลงช้า อกหัก',
    builtIn: true,
    bandCount: 10,
    gainsDb: [1.5, 2.0, 1.5, 0.5, 0.5, 2.0, 3.0, 2.5, 1.5, 0.5],
    enhancements: { vocalEnhancer: 40, surroundEffect: 35, surroundEnabled: true },
  },
  {
    id: 'reggae-ska',
    name: 'Reggae Ska',
    thaiName: 'เร้กเก้ / สกา',
    builtIn: true,
    bandCount: 10,
    gainsDb: [3.5, 4.5, 3.0, -2.5, -1.0, 0.5, 2.5, 3.5, 2.0, 1.5],
    enhancements: { subBassDb: 4.0, subBassEnabled: true, bassBoost: 35, bassBoostEnabled: true },
  },
  {
    id: 'metal',
    name: 'Metal',
    thaiName: 'เมทัล',
    builtIn: true,
    bandCount: 10,
    gainsDb: [4.5, 3.5, 1.0, -2.0, -3.5, -1.0, 2.0, 4.0, 4.5, 3.5],
    enhancements: { bassPunchDb: 4.0, bassPunchEnabled: true, clarityBoost: 35 },
  },
  {
    id: 'luk-thung',
    name: 'Luk Thung',
    thaiName: 'ลูกทุ่ง',
    builtIn: true,
    bandCount: 10,
    gainsDb: [2.5, 3.0, 1.5, 0.5, 0, 2.0, 3.5, 3.0, 2.0, 1.5],
    enhancements: { vocalEnhancer: 45, bassPunchDb: 2.5, bassPunchEnabled: true },
  },
  {
    id: 'mor-lam-sing',
    name: 'Mor Lam Sing',
    thaiName: 'หมอลำซิ่ง',
    builtIn: true,
    bandCount: 10,
    gainsDb: [5.0, 5.5, 3.5, -1.5, -2.0, 1.0, 3.0, 4.0, 3.5, 2.5],
    enhancements: { subBassDb: 5.0, subBassEnabled: true, bassPunchDb: 5.0, bassPunchEnabled: true, clarityBoost: 30 },
  },
  {
    id: 'phuea-chiwit',
    name: 'Phleng Phuea Chiwit',
    thaiName: 'เพื่อชีวิต',
    builtIn: true,
    bandCount: 10,
    gainsDb: [2.5, 2.5, 2.0, 1.5, 0.5, 1.5, 3.0, 3.0, 2.0, 1.5],
    enhancements: { vocalEnhancer: 30, clarityBoost: 20, contourPercent: 20, contourEnabled: true },
  },
];

const ALLOWED_BAND_COUNTS = new Set<number>([5, 10, 15, 30, 31, 35, 45, 60]);

export function getPresetGainsForBandCount(preset: EqPreset, targetBandCount: EqBandCount): number[] {
  const sourceFreqs = BAND_FREQUENCIES[preset.bandCount];
  const targetFreqs = BAND_FREQUENCIES[targetBandCount];
  return resampleGainsLog(preset.gainsDb, sourceFreqs, targetFreqs);
}

export function serializePresetJson(preset: EqPreset): string {
  return JSON.stringify(
    {
      schema: 'aethereq.preset.v1',
      name: preset.name,
      thaiName: preset.thaiName,
      bandCount: preset.bandCount,
      gainsDb: preset.gainsDb,
      enhancements: preset.enhancements,
    },
    null,
    2
  );
}

export function parseImportedPresetJson(raw: string): EqPreset {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('Invalid JSON format in preset file.');
  }
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Preset payload must be a JSON object.');
  }
  const obj = parsed as Record<string, unknown>;
  const name = typeof obj.name === 'string' && obj.name.trim().length > 0 ? obj.name.trim().slice(0, 48) : '';
  if (!name) {
    throw new Error('Preset must include a non-empty "name" field.');
  }
  const bandCount = obj.bandCount;
  if (typeof bandCount !== 'number' || !ALLOWED_BAND_COUNTS.has(bandCount)) {
    throw new Error('Preset "bandCount" must be 5, 10, 15, 30, 31, 35, 45, or 60.');
  }
  if (!Array.isArray(obj.gainsDb) || obj.gainsDb.length !== bandCount) {
    throw new Error(`Preset "gainsDb" must contain exactly ${bandCount} numeric values.`);
  }
  const gainsDb = obj.gainsDb.map((v) => {
    if (typeof v !== 'number' || !Number.isFinite(v)) {
      throw new Error('All gain values must be valid numbers.');
    }
    return clamp(Number(v.toFixed(1)), -15, 15);
  });

  const enhancements =
    obj.enhancements && typeof obj.enhancements === 'object'
      ? (obj.enhancements as EqPreset['enhancements'])
      : {};

  return {
    id: `imported-${Date.now()}`,
    name,
    thaiName: typeof obj.thaiName === 'string' ? obj.thaiName : undefined,
    builtIn: false,
    bandCount: bandCount as EqBandCount,
    gainsDb,
    enhancements,
  };
}

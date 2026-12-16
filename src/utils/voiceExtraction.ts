import type { ExtractedCropData, QuantityUnit } from '../types/crop.ts';

export const ALLOWED_UNITS: readonly QuantityUnit[] = [
  'kg',
  'baskets',
  'crates',
  'bags',
  'tonnes',
  'lbs',
];

export function normalizeUnit(rawUnit: string): QuantityUnit {
  const cleaned = rawUnit.trim().toLowerCase();
  if (cleaned === 'basket' || cleaned === 'baskets') return 'baskets';
  if (cleaned === 'crate' || cleaned === 'crates') return 'crates';
  if (cleaned === 'bag' || cleaned === 'bags') return 'bags';
  if (cleaned === 'tonne' || cleaned === 'tonnes' || cleaned === 'tons' || cleaned === 'ton') {
    return 'tonnes';
  }
  if (cleaned === 'lb' || cleaned === 'lbs' || cleaned === 'pound' || cleaned === 'pounds') {
    return 'lbs';
  }
  return 'kg';
}

export function addDaysIso(baseDateIso: string, daysToAdd: number): string {
  const parts = baseDateIso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return baseDateIso;
  }
  const date = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + daysToAdd));
  return date.toISOString().slice(0, 10);
}

export function parseAndNormalizeExtractedCrop(
  rawJsonText: string,
  fallbackDateIso: string
): ExtractedCropData {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJsonText);
  } catch {
    throw new Error('Model returned invalid JSON while extracting voice note.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Model response did not contain a JSON object.');
  }

  const record = parsed as Record<string, unknown>;

  const crop = typeof record.crop === 'string' ? record.crop.trim() : '';
  const quantityNum = Number(record.quantity);
  const rawUnit = typeof record.unit === 'string' && record.unit.trim()
    ? record.unit.trim()
    : 'kg';
  const location = typeof record.location === 'string' ? record.location.trim() : '';
  const rawDate = typeof record.harvestDate === 'string' ? record.harvestDate.trim() : '';
  const priceNum = Number(record.expectedPrice);

  if (!crop) {
    throw new Error('Could not identify a crop name from the description.');
  }

  const harvestDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
    ? rawDate
    : addDaysIso(fallbackDateIso, 1);

  return {
    crop,
    quantity: Number.isFinite(quantityNum) && quantityNum > 0 ? quantityNum : 1,
    unit: rawUnit,
    location: location || 'Unspecified location',
    harvestDate,
    expectedPrice:
      Number.isFinite(priceNum) && priceNum >= 0
        ? Math.round((priceNum + Number.EPSILON) * 100) / 100
        : 0,
  };
}

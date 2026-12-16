import type {
  CropFormValues,
  CropListing,
  EscrowSummary,
  QuantityUnit,
  ShockEvent,
} from '../types/crop';
import {
  DEFAULT_SHOCK_PAYOUT_AMOUNT,
  formatCurrency,
  formatHarvestDate,
} from './escrowLogic';
import { addDaysIso, normalizeUnit } from './voiceExtraction';

export type UssdStep =
  | 'menu'
  | 'sell_crop'
  | 'sell_confirmed'
  | 'check_pickup'
  | 'emergency_pool'
  | 'emergency_disbursed';

export interface UssdSessionState {
  step: UssdStep;
  screenLines: string[];
  errorMessage?: string;
}

export interface UssdActionEffect {
  nextState: UssdSessionState;
  newCropValues?: CropFormValues;
  triggerShock?: boolean;
}

export function createInitialUssdState(): UssdSessionState {
  return {
    step: 'menu',
    screenLines: [
      'USSD Session: *35678#',
      'Welcome to HarvestClear',
      '1 = sell crop',
      '2 = check pickup',
      '3 = emergency pool',
    ],
  };
}

export function parseUssdSellInput(
  rawInput: string,
  referenceDateIso: string
): { values?: CropFormValues; error?: string } {
  const parts = rawInput
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);

  if (parts.length < 4) {
    return {
      error:
        'Format: Crop, Qty Unit, Location, Price (e.g. Tomatoes, 15 baskets, Kaduna road, 8000)',
    };
  }

  const cropName = parts[0];
  const qtySegment = parts[1];
  const location = parts[2];
  const priceSegment = parts[parts.length - 1];

  const qtyMatch = qtySegment.match(/^(\d+(?:\.\d+)?)\s*(.*)$/);
  if (!qtyMatch) {
    return {
      error: 'Include a numeric quantity (e.g. 15 baskets or 200 kg).',
    };
  }

  const quantity = qtyMatch[1];
  const rawUnit = qtyMatch[2]?.trim() || 'kg';
  const unit: QuantityUnit = normalizeUnit(rawUnit);

  const numericPrice = priceSegment.replace(/[^0-9.]/g, '');
  if (!numericPrice || Number(numericPrice) <= 0) {
    return {
      error: 'Include a valid expected price greater than 0 (e.g. 8000).',
    };
  }

  // Optional 5th segment if user enters: Crop, Qty, Location, Date, Price
  let harvestDate = addDaysIso(referenceDateIso, 1);
  if (parts.length >= 5 && /^\d{4}-\d{2}-\d{2}$/.test(parts[3])) {
    harvestDate = parts[3];
  }

  return {
    values: {
      cropName,
      quantity,
      unit,
      location,
      harvestDate,
      expectedPrice: numericPrice,
    },
  };
}

export function processUssdInput(
  currentState: UssdSessionState,
  rawInput: string,
  crops: CropListing[],
  summary: EscrowSummary,
  referenceDateIso: string,
  lastShock?: ShockEvent | null
): UssdActionEffect {
  const trimmed = rawInput.trim();

  if (!trimmed) {
    return {
      nextState: {
        ...currentState,
        errorMessage: 'Enter a menu choice (1, 2, 3) or *35678#.',
      },
    };
  }

  if (trimmed === '*35678#' || trimmed === '0' || trimmed === '#') {
    return {
      nextState: createInitialUssdState(),
    };
  }

  if (
    currentState.step === 'menu' ||
    currentState.step === 'sell_confirmed' ||
    currentState.step === 'check_pickup' ||
    currentState.step === 'emergency_disbursed'
  ) {
    if (trimmed === '1') {
      return {
        nextState: {
          step: 'sell_crop',
          screenLines: [
            'Sell Unsold Crop (*35678*1#)',
            'Reply with: Crop, Qty Unit, Location, Price',
            'Example: Tomatoes, 15 baskets, Kaduna road, 8000',
            '0 = Back to menu',
          ],
        },
      };
    }

    if (trimmed === '2') {
      const reservedLots = crops.filter((crop) => crop.status === 'reserved');
      const lines: string[] = ['Check Pickup Schedule (*35678*2#)'];
      if (reservedLots.length === 0) {
        lines.push('No reserved pickups scheduled yet.');
        lines.push(`${summary.availableCount} open lots awaiting buyer deposit.`);
      } else {
        for (const lot of reservedLots.slice(0, 3)) {
          lines.push(
            `${lot.cropName} (${lot.quantity} ${lot.unit}) · ${lot.location} · Pickup ${formatHarvestDate(lot.harvestDate)}`
          );
        }
        lines.push(
          `${reservedLots.length} reserved · ${summary.availableCount} open`
        );
      }
      lines.push('0 = Back to menu');
      return {
        nextState: {
          step: 'check_pickup',
          screenLines: lines,
        },
      };
    }

    if (trimmed === '3') {
      return {
        nextState: {
          step: 'emergency_pool',
          screenLines: [
            'Emergency Resilience Pool (*35678*3#)',
            `Pool balance: ${formatCurrency(summary.resiliencePoolBalance)}`,
            `Protected reserved lots: ${summary.reservedCount}`,
            `Total relief paid: ${formatCurrency(summary.resiliencePoolDisbursedTotal)}`,
            `1 = Request emergency shock payout (${formatCurrency(DEFAULT_SHOCK_PAYOUT_AMOUNT)})`,
            '0 = Back to menu',
          ],
        },
      };
    }

    return {
      nextState: {
        ...currentState,
        errorMessage: 'Invalid option. Reply 1, 2, 3, or *35678#.',
      },
    };
  }

  if (currentState.step === 'sell_crop') {
    const parsed = parseUssdSellInput(trimmed, referenceDateIso);
    if (parsed.error || !parsed.values) {
      return {
        nextState: {
          ...currentState,
          errorMessage: parsed.error,
        },
      };
    }

    const v = parsed.values;
    return {
      newCropValues: v,
      nextState: {
        step: 'sell_confirmed',
        screenLines: [
          'Listing Published via *35678#',
          `${v.cropName} · ${v.quantity} ${v.unit}`,
          `Location: ${v.location} · Harvest: ${v.harvestDate}`,
          `Expected price: ${formatCurrency(Number(v.expectedPrice))}`,
          'Now visible in Buyer Reservation.',
          '0 = Back to menu',
        ],
      },
    };
  }

  if (currentState.step === 'emergency_pool') {
    if (trimmed === '1') {
      if (summary.resiliencePoolBalance <= 0) {
        return {
          nextState: {
            ...currentState,
            errorMessage: 'Emergency pool balance is currently ₦0.00.',
          },
        };
      }
      const payout = Math.min(summary.resiliencePoolBalance, 50);
      const after = Math.max(0, summary.resiliencePoolBalance - payout);
      return {
        triggerShock: true,
        nextState: {
          step: 'emergency_disbursed',
          screenLines: [
            'Emergency Pool Relief Disbursed',
            `Before: ${formatCurrency(summary.resiliencePoolBalance)}`,
            `Payout: -${formatCurrency(payout)}`,
            `After: ${formatCurrency(after)}`,
            lastShock ? 'Updated live on Escrow Dashboard.' : 'Recorded on Escrow Dashboard.',
            '0 = Back to menu',
          ],
        },
      };
    }

    return {
      nextState: {
        ...currentState,
        errorMessage: 'Reply 1 to request emergency payout, or 0 for menu.',
      },
    };
  }

  return {
    nextState: createInitialUssdState(),
  };
}

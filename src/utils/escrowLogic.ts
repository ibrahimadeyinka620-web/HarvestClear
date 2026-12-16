import type {
  CropFormErrors,
  CropFormValues,
  CropListing,
  EscrowSummary,
  ShockEvent,
} from '../types/crop';

export const STORAGE_KEY = 'fieldledger_crops_v2';
export const SHOCK_STORAGE_KEY = 'fieldledger_shocks_v2';

export const BUYER_DEPOSIT_RATE = 0.25;
export const UPFRONT_PAYOUT_PERCENTAGE = 50.0;
export const FARMER_PAYOUT_PERCENTAGE = 95.5;
export const RESILIENCE_POOL_PERCENTAGE = 2.0;
export const CLEARING_FEE_PERCENTAGE = 2.5;
export const BASE_RESILIENCE_POOL_BALANCE = 340.0;
export const DEFAULT_SHOCK_PAYOUT_AMOUNT = 50.0;

export function roundCurrency(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

export function calculateDepositAmount(expectedPrice: number): number {
  if (!Number.isFinite(expectedPrice) || expectedPrice <= 0) {
    return 0;
  }
  return roundCurrency(expectedPrice * BUYER_DEPOSIT_RATE);
}

export function calculateUpfrontPayoutReady(expectedPrice: number): number {
  if (!Number.isFinite(expectedPrice) || expectedPrice <= 0) {
    return 0;
  }
  return roundCurrency(expectedPrice * (UPFRONT_PAYOUT_PERCENTAGE / 100));
}

export function calculateResilienceContribution(expectedPrice: number): number {
  if (!Number.isFinite(expectedPrice) || expectedPrice <= 0) {
    return 0;
  }
  return roundCurrency(expectedPrice * (RESILIENCE_POOL_PERCENTAGE / 100));
}

export function calculateEstimatedFarmerPayout(expectedPrice: number): number {
  if (!Number.isFinite(expectedPrice) || expectedPrice <= 0) {
    return 0;
  }
  return roundCurrency(expectedPrice * (FARMER_PAYOUT_PERCENTAGE / 100));
}

export function createInitialSeedCrops(): CropListing[] {
  return [
    {
      id: 'lot-avocado-01',
      cropName: 'Organic Hass Avocados',
      quantity: 620,
      unit: 'kg',
      location: 'Uruapan, Michoacán',
      harvestDate: '2026-12-21',
      expectedPrice: 2480,
      status: 'available',
      depositPaid: 0,
      upfrontPayoutReady: 0,
      resilienceContribution: 0,
      createdAt: '2026-12-15T10:30:00.000Z',
    },
    {
      id: 'lot-valencia-02',
      cropName: 'Red Valencia Oranges',
      quantity: 1100,
      unit: 'kg',
      location: 'Porterville, CA',
      harvestDate: '2026-12-24',
      expectedPrice: 1640,
      status: 'available',
      depositPaid: 0,
      upfrontPayoutReady: 0,
      resilienceContribution: 0,
      createdAt: '2026-12-15T14:15:00.000Z',
    },
    {
      id: 'lot-arabica-03',
      cropName: 'Highland Arabica Parchment',
      quantity: 380,
      unit: 'kg',
      location: 'Nyeri County, Kenya',
      harvestDate: '2026-12-19',
      expectedPrice: 3200,
      status: 'reserved',
      depositPaid: 800,
      upfrontPayoutReady: 1600,
      resilienceContribution: 64,
      createdAt: '2026-12-14T08:00:00.000Z',
      reservedAt: '2026-12-15T16:45:00.000Z',
    },
  ];
}

export function validateCropForm(values: CropFormValues): CropFormErrors {
  const errors: CropFormErrors = {};

  if (!values.cropName.trim()) {
    errors.cropName = 'Enter the crop name (e.g., Heirloom Roma Tomatoes).';
  } else if (values.cropName.trim().length < 2) {
    errors.cropName = 'Crop name must be at least 2 characters.';
  }

  const parsedQty = Number(values.quantity);
  if (!values.quantity.trim() || !Number.isFinite(parsedQty) || parsedQty <= 0) {
    errors.quantity = 'Enter a valid quantity greater than zero.';
  }

  if (!values.location.trim()) {
    errors.location = 'Enter the farm or pickup location.';
  }

  if (!values.harvestDate.trim()) {
    errors.harvestDate = 'Select the expected harvest date.';
  } else if (!/^\d{4}-\d{2}-\d{2}$/.test(values.harvestDate.trim())) {
    errors.harvestDate = 'Use a valid harvest date.';
  }

  const parsedPrice = Number(values.expectedPrice);
  if (
    !values.expectedPrice.trim() ||
    !Number.isFinite(parsedPrice) ||
    parsedPrice <= 0
  ) {
    errors.expectedPrice = 'Enter an expected total price greater than ₦0.';
  }

  return errors;
}

export function createListingFromForm(
  values: CropFormValues,
  id: string,
  nowIso: string = new Date().toISOString()
): CropListing {
  return {
    id,
    cropName: values.cropName.trim(),
    quantity: Number(values.quantity),
    unit: values.unit,
    location: values.location.trim(),
    harvestDate: values.harvestDate.trim(),
    expectedPrice: roundCurrency(Number(values.expectedPrice)),
    status: 'available',
    depositPaid: 0,
    upfrontPayoutReady: 0,
    resilienceContribution: 0,
    createdAt: nowIso,
  };
}

export function reserveCropListing(
  crops: CropListing[],
  cropId: string,
  nowIso: string = new Date().toISOString()
): CropListing[] {
  return crops.map((crop) => {
    if (crop.id !== cropId || crop.status !== 'available') {
      return crop;
    }
    return {
      ...crop,
      status: 'reserved',
      depositPaid: calculateDepositAmount(crop.expectedPrice),
      upfrontPayoutReady: calculateUpfrontPayoutReady(crop.expectedPrice),
      resilienceContribution: calculateResilienceContribution(crop.expectedPrice),
      reservedAt: nowIso,
    };
  });
}

export function settleCropListing(
  crops: CropListing[],
  cropId: string
): CropListing[] {
  return crops.map((crop) => {
    if (crop.id !== cropId || crop.status !== 'reserved') {
      return crop;
    }
    return {
      ...crop,
      status: 'settled',
      upfrontPayoutReady: 0,
    };
  });
}

export function simulateResilienceShock(
  currentPoolBalance: number,
  requestedPayout: number = DEFAULT_SHOCK_PAYOUT_AMOUNT,
  nowIso: string = new Date().toISOString()
): ShockEvent | null {
  if (!Number.isFinite(currentPoolBalance) || currentPoolBalance <= 0) {
    return null;
  }
  const beforeBalance = roundCurrency(currentPoolBalance);
  const payoutAmount = roundCurrency(Math.min(beforeBalance, requestedPayout));
  const afterBalance = roundCurrency(Math.max(0, beforeBalance - payoutAmount));

  return {
    id: `shock-${Date.now().toString(36)}`,
    beforeBalance,
    payoutAmount,
    afterBalance,
    timestamp: nowIso,
    reason: 'Weather & transit delay relief payout from resilience pool',
  };
}

export function computeEscrowSummary(
  crops: CropListing[],
  shockEvents: ShockEvent[] = []
): EscrowSummary {
  let simulatedEscrowBalance = 0;
  let upfrontPayoutReadyTotal = 0;
  let resilienceContributions = 0;
  let availableCount = 0;
  let reservedCount = 0;
  let settledCount = 0;
  let totalExpectedValue = 0;
  let estimatedFarmerPayoutOnEscrow = 0;

  for (const crop of crops) {
    totalExpectedValue += crop.expectedPrice;
    if (crop.status === 'available') {
      availableCount += 1;
    } else if (crop.status === 'reserved') {
      reservedCount += 1;
      simulatedEscrowBalance += crop.depositPaid;
      upfrontPayoutReadyTotal +=
        crop.upfrontPayoutReady || calculateUpfrontPayoutReady(crop.expectedPrice);
      resilienceContributions += crop.resilienceContribution;
      estimatedFarmerPayoutOnEscrow += calculateEstimatedFarmerPayout(
        crop.expectedPrice
      );
    } else if (crop.status === 'settled') {
      settledCount += 1;
      resilienceContributions += crop.resilienceContribution;
    }
  }

  const resiliencePoolDisbursedTotal = roundCurrency(
    shockEvents.reduce((sum, evt) => sum + evt.payoutAmount, 0)
  );
  const resiliencePoolBalance = roundCurrency(
    Math.max(
      0,
      BASE_RESILIENCE_POOL_BALANCE +
        resilienceContributions -
        resiliencePoolDisbursedTotal
    )
  );

  return {
    simulatedEscrowBalance: roundCurrency(simulatedEscrowBalance),
    upfrontPayoutReadyTotal: roundCurrency(upfrontPayoutReadyTotal),
    upfrontPayoutPercentage: UPFRONT_PAYOUT_PERCENTAGE,
    farmerPayoutPercentage: FARMER_PAYOUT_PERCENTAGE,
    resiliencePoolBalance,
    resiliencePoolDisbursedTotal,
    clearingFeePercentage: CLEARING_FEE_PERCENTAGE,
    resiliencePoolPercentage: RESILIENCE_POOL_PERCENTAGE,
    totalListingsCount: crops.length,
    availableCount,
    reservedCount,
    settledCount,
    totalExpectedValue: roundCurrency(totalExpectedValue),
    estimatedFarmerPayoutOnEscrow: roundCurrency(estimatedFarmerPayoutOnEscrow),
  };
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatHarvestDate(dateStr: string): string {
  if (!dateStr) return 'TBD';
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return dateStr;
  }
  const date = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

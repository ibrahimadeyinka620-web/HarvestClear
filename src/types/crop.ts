export type TabId = 'intake' | 'reservation' | 'dashboard';

export type CropStatus = 'available' | 'reserved' | 'settled';

export type QuantityUnit = 'kg' | 'baskets' | 'crates' | 'bags' | 'tonnes' | 'lbs';

export interface ExtractedCropData {
  crop: string;
  quantity: number;
  unit: string;
  location: string;
  harvestDate: string;
  expectedPrice: number;
}

export interface CropListing {
  id: string;
  cropName: string;
  quantity: number;
  unit: QuantityUnit;
  location: string;
  harvestDate: string; // YYYY-MM-DD
  expectedPrice: number;
  status: CropStatus;
  depositPaid: number; // 25% buyer deposit currently held in escrow
  upfrontPayoutReady: number; // 50% of expected price marked upfront payout ready when reserved
  resilienceContribution: number; // 2% of expected price allocated to resilience pool
  createdAt: string; // ISO date string
  reservedAt?: string; // ISO date string
}

export interface ShockEvent {
  id: string;
  beforeBalance: number;
  payoutAmount: number;
  afterBalance: number;
  timestamp: string;
  reason: string;
}

export interface CropFormValues {
  cropName: string;
  quantity: string;
  unit: QuantityUnit;
  location: string;
  harvestDate: string;
  expectedPrice: string;
}

export interface CropFormErrors {
  cropName?: string;
  quantity?: string;
  location?: string;
  harvestDate?: string;
  expectedPrice?: string;
}

export interface EscrowSummary {
  simulatedEscrowBalance: number;
  upfrontPayoutReadyTotal: number;
  upfrontPayoutPercentage: number;
  farmerPayoutPercentage: number;
  resiliencePoolBalance: number;
  resiliencePoolDisbursedTotal: number;
  clearingFeePercentage: number;
  resiliencePoolPercentage: number;
  totalListingsCount: number;
  availableCount: number;
  reservedCount: number;
  settledCount: number;
  totalExpectedValue: number;
  estimatedFarmerPayoutOnEscrow: number;
}

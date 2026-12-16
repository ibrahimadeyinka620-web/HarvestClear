import {
  calculateDepositAmount,
  calculateEstimatedFarmerPayout,
  calculateResilienceContribution,
  calculateUpfrontPayoutReady,
  CLEARING_FEE_PERCENTAGE,
  DEFAULT_SHOCK_PAYOUT_AMOUNT,
  roundCurrency,
  simulateResilienceShock,
} from './escrowLogic';

export interface LandingScenario {
  id: string;
  label: string;
  crop: string;
  category: 'Produce' | 'Grain';
  quantityLabel: string;
  corridor: string;
  intakeChannel: string;
  expectedPrice: number;
  priceDelta: string;
}

export interface ContractBreakdown {
  depositAmount: number;
  upfrontPayoutReady: number;
  farmerPayout: number;
  resilienceContribution: number;
  platformFee: number;
}

export const LANDING_SCENARIOS: LandingScenario[] = [
  {
    id: 'tomatoes-kaduna',
    label: 'Roma Tomatoes',
    crop: 'Roma Tomatoes',
    category: 'Produce',
    quantityLabel: '15 baskets',
    corridor: 'Kaduna Feeder Road',
    intakeChannel: 'WhatsApp Audio Note',
    expectedPrice: 8000,
    priceDelta: '+4.2%',
  },
  {
    id: 'maize-salinas',
    label: 'Yellow Maize',
    crop: 'Yellow Maize',
    category: 'Grain',
    quantityLabel: '1,200 kg',
    corridor: 'Fresno Aggregation Hub',
    intakeChannel: 'Live Voice Session',
    expectedPrice: 1800,
    priceDelta: '+2.8%',
  },
  {
    id: 'sorghum-kano',
    label: 'White Sorghum',
    crop: 'White Sorghum',
    category: 'Grain',
    quantityLabel: '35 bags',
    corridor: 'Kano Grain Corridor',
    intakeChannel: 'USSD *35678#',
    expectedPrice: 2100,
    priceDelta: '+3.5%',
  },
  {
    id: 'rice-benue',
    label: 'Paddy Rice',
    crop: 'Paddy Rice',
    category: 'Grain',
    quantityLabel: '2 tonnes',
    corridor: 'Benue Valley Depot',
    intakeChannel: 'WhatsApp Audio Note',
    expectedPrice: 3200,
    priceDelta: '+1.9%',
  },
];

export interface ScenarioPreviewMetrics {
  scenario: LandingScenario;
  breakdown: ContractBreakdown;
  poolAfterReservation: number;
  shockPreview: {
    before: number;
    payout: number;
    after: number;
  };
}

export function computeScenarioPreview(
  scenarioId: string,
  baseResiliencePool: number
): ScenarioPreviewMetrics {
  const scenario =
    LANDING_SCENARIOS.find((item) => item.id === scenarioId) ?? LANDING_SCENARIOS[0];
  const breakdown: ContractBreakdown = {
    depositAmount: calculateDepositAmount(scenario.expectedPrice),
    upfrontPayoutReady: calculateUpfrontPayoutReady(scenario.expectedPrice),
    farmerPayout: calculateEstimatedFarmerPayout(scenario.expectedPrice),
    resilienceContribution: calculateResilienceContribution(scenario.expectedPrice),
    platformFee: roundCurrency(scenario.expectedPrice * (CLEARING_FEE_PERCENTAGE / 100)),
  };
  const poolAfterReservation = roundCurrency(
    baseResiliencePool + breakdown.resilienceContribution
  );
  const shockEvent = simulateResilienceShock(
    poolAfterReservation,
    DEFAULT_SHOCK_PAYOUT_AMOUNT
  );

  return {
    scenario,
    breakdown,
    poolAfterReservation,
    shockPreview: shockEvent
      ? {
          before: shockEvent.beforeBalance,
          payout: shockEvent.payoutAmount,
          after: shockEvent.afterBalance,
        }
      : {
          before: poolAfterReservation,
          payout: 0,
          after: poolAfterReservation,
        },
  };
}

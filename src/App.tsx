import { useEffect, useMemo, useState } from 'react';
import { BuyerReservationView } from './components/BuyerReservationView';
import { EscrowDashboard } from './components/EscrowDashboard';
import { FarmerIntakeForm } from './components/FarmerIntakeForm';
import { Header } from './components/Header';
import { LandingPage } from './components/LandingPage';
import type { CropFormValues, CropListing, ShockEvent, TabId } from './types/crop';
import {
  DEFAULT_SHOCK_PAYOUT_AMOUNT,
  SHOCK_STORAGE_KEY,
  STORAGE_KEY,
  computeEscrowSummary,
  createInitialSeedCrops,
  createListingFromForm,
  reserveCropListing,
  settleCropListing,
  simulateResilienceShock,
} from './utils/escrowLogic';

function shouldAutostartWorkspace(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') === '1';
  } catch {
    return false;
  }
}

function loadInitialCrops(): CropListing[] {
  if (typeof window === 'undefined') {
    return createInitialSeedCrops();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialSeedCrops();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed as CropListing[];
    }
  } catch {
    // Fallback to clean seed data if localStorage is unavailable or malformed
  }
  return createInitialSeedCrops();
}

function loadInitialShockEvents(): ShockEvent[] {
  if (typeof window === 'undefined') {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(SHOCK_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed as ShockEvent[];
    }
  } catch {
    // Fallback to empty shock log
  }
  return [];
}

export default function App() {
  const [showLanding, setShowLanding] = useState<boolean>(() => !shouldAutostartWorkspace());
  const [activeTab, setActiveTab] = useState<TabId>('intake');
  const [crops, setCrops] = useState<CropListing[]>(loadInitialCrops);
  const [shockEvents, setShockEvents] = useState<ShockEvent[]>(loadInitialShockEvents);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(crops));
    } catch {
      // Ignore storage quota errors
    }
  }, [crops]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SHOCK_STORAGE_KEY, JSON.stringify(shockEvents));
    } catch {
      // Ignore storage quota errors
    }
  }, [shockEvents]);

  const summary = useMemo(
    () => computeEscrowSummary(crops, shockEvents),
    [crops, shockEvents]
  );

  function handleEnterWorkspace(targetTab: TabId = 'intake') {
    setActiveTab(targetTab);
    setShowLanding(false);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }

  function handleReturnToCover() {
    setShowLanding(true);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }

  function handleSubmitCrop(values: CropFormValues): CropListing {
    const id = `lot-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const newListing = createListingFromForm(values, id);
    setCrops((prev) => [newListing, ...prev]);
    return newListing;
  }

  function handleReserveCrop(cropId: string) {
    setCrops((prev) => reserveCropListing(prev, cropId));
  }

  function handleSettleCrop(cropId: string) {
    setCrops((prev) => settleCropListing(prev, cropId));
  }

  function handleSimulateShock() {
    const shock = simulateResilienceShock(
      summary.resiliencePoolBalance,
      DEFAULT_SHOCK_PAYOUT_AMOUNT
    );
    if (shock) {
      setShockEvents((prev) => [shock, ...prev]);
    }
  }

  function handleResetDemo() {
    const seed = createInitialSeedCrops();
    setCrops(seed);
    setShockEvents([]);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      window.localStorage.setItem(SHOCK_STORAGE_KEY, JSON.stringify([]));
    } catch {
      // Ignore storage errors
    }
  }

  if (showLanding) {
    return (
      <LandingPage
        summary={summary}
        onEnterWorkspace={handleEnterWorkspace}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F9FAF8] text-slate-900">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onResetDemo={handleResetDemo}
        onGoToCover={handleReturnToCover}
        availableCount={summary.availableCount}
        reservedCount={summary.reservedCount}
      />

      <main>
        {activeTab === 'intake' && (
          <FarmerIntakeForm
            crops={crops}
            summary={summary}
            lastShock={shockEvents[0] ?? null}
            onSubmitCrop={handleSubmitCrop}
            onSimulateShock={handleSimulateShock}
            onGoToReservation={() => setActiveTab('reservation')}
          />
        )}

        {activeTab === 'reservation' && (
          <BuyerReservationView
            crops={crops}
            onReserveCrop={handleReserveCrop}
            onGoToIntake={() => setActiveTab('intake')}
            onGoToDashboard={() => setActiveTab('dashboard')}
          />
        )}

        {activeTab === 'dashboard' && (
          <EscrowDashboard
            crops={crops}
            summary={summary}
            shockEvents={shockEvents}
            onSimulateShock={handleSimulateShock}
            onSettleCrop={handleSettleCrop}
            onGoToReservation={() => setActiveTab('reservation')}
          />
        )}
      </main>
    </div>
  );
}

import { useState, type FormEvent } from 'react';
import { Phone } from 'lucide-react';
import type {
  CropFormValues,
  CropListing,
  EscrowSummary,
  ShockEvent,
} from '../types/crop';
import {
  createInitialUssdState,
  processUssdInput,
  type UssdSessionState,
} from '../utils/ussdLogic';

interface UssdSimulatorProps {
  crops: CropListing[];
  summary: EscrowSummary;
  lastShock: ShockEvent | null;
  onSubmitCrop: (values: CropFormValues) => CropListing;
  onSimulateShock: () => void;
}

export function UssdSimulator({
  crops,
  summary,
  lastShock,
  onSubmitCrop,
  onSimulateShock,
}: UssdSimulatorProps) {
  const [session, setSession] = useState<UssdSessionState>(createInitialUssdState);
  const [inputText, setInputText] = useState('');

  function dispatchReply(replyValue: string) {
    const referenceDateIso = new Date().toLocaleDateString('en-CA');
    const effect = processUssdInput(
      session,
      replyValue,
      crops,
      summary,
      referenceDateIso,
      lastShock
    );

    if (effect.newCropValues) {
      onSubmitCrop(effect.newCropValues);
    }
    if (effect.triggerShock) {
      onSimulateShock();
    }

    setSession(effect.nextState);
    if (!effect.nextState.errorMessage) {
      setInputText('');
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    dispatchReply(inputText);
  }

  function handleDialMenu() {
    setSession(createInitialUssdState());
    setInputText('');
  }

  return (
    <section
      aria-labelledby="ussd-sim-heading"
      className="rounded-lg border border-slate-200 bg-white p-6 sm:p-7"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Phone className="h-4 w-4 text-emerald-700" aria-hidden="true" />
          <h2
            id="ussd-sim-heading"
            className="font-display text-base font-semibold text-slate-900"
          >
            USSD Simulation (*35678#)
          </h2>
        </div>
        <button
          type="button"
          onClick={handleDialMenu}
          className="cursor-pointer whitespace-nowrap text-xs font-medium text-emerald-700 hover:text-emerald-800 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
        >
          Dial *35678#
        </button>
      </div>

      <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
        Mimics a basic-phone telecom session without a live gateway. Reply with 1, 2, or 3.
      </p>

      {/* USSD Screen Output */}
      <div
        data-testid="ussd-screen"
        aria-live="polite"
        className="mt-4 rounded-md border border-slate-800 bg-slate-900 px-4 py-3.5 font-mono text-xs leading-relaxed text-slate-100"
      >
        {session.screenLines.map((line, idx) => (
          <p key={`${idx}-${line}`} className={idx === 0 ? 'font-semibold text-emerald-300' : ''}>
            {line}
          </p>
        ))}
      </div>

      {session.errorMessage && (
        <p role="alert" className="mt-2.5 text-xs text-red-600">
          {session.errorMessage}
        </p>
      )}

      {/* Quick Reply Choices */}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {session.step === 'sell_crop' ? (
          <button
            type="button"
            onClick={() => setInputText('Tomatoes, 15 baskets, Kaduna road, 8000')}
            className="cursor-pointer whitespace-nowrap rounded border border-slate-300 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            Fill sample reply
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={() => dispatchReply('1')}
              className="cursor-pointer whitespace-nowrap rounded border border-slate-300 bg-slate-50 px-2.5 py-1 font-mono text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              1
            </button>
            <button
              type="button"
              onClick={() => dispatchReply('2')}
              className="cursor-pointer whitespace-nowrap rounded border border-slate-300 bg-slate-50 px-2.5 py-1 font-mono text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              2
            </button>
            <button
              type="button"
              onClick={() => dispatchReply('3')}
              className="cursor-pointer whitespace-nowrap rounded border border-slate-300 bg-slate-50 px-2.5 py-1 font-mono text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              3
            </button>
            <button
              type="button"
              onClick={() => dispatchReply('0')}
              className="cursor-pointer whitespace-nowrap rounded border border-slate-300 bg-slate-50 px-2.5 py-1 font-mono text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              0 Menu
            </button>
          </>
        )}
      </div>

      <form onSubmit={handleSubmit} className="mt-3 flex gap-2">
        <label htmlFor="ussd-reply-input" className="sr-only">
          USSD menu reply
        </label>
        <input
          id="ussd-reply-input"
          type="text"
          value={inputText}
          onChange={(e) => {
            setInputText(e.target.value);
            if (session.errorMessage) {
              setSession((prev) => ({ ...prev, errorMessage: undefined }));
            }
          }}
          placeholder={
            session.step === 'sell_crop'
              ? 'Tomatoes, 15 baskets, Kaduna road, 8000'
              : 'Enter 1, 2, 3 or *35678#'
          }
          className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:outline-2 focus:outline-offset-0 focus:outline-emerald-700"
        />
        <button
          type="submit"
          className="cursor-pointer whitespace-nowrap shrink-0 rounded-md bg-slate-900 px-4 py-2 text-xs font-medium text-white transition-colors duration-150 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
        >
          Send
        </button>
      </form>
    </section>
  );
}

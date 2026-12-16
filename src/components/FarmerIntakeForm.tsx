import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2, Mic, Square, Upload } from 'lucide-react';
import type {
  CropFormErrors,
  CropFormValues,
  CropListing,
  EscrowSummary,
  ExtractedCropData,
  QuantityUnit,
  ShockEvent,
} from '../types/crop';
import {
  CLEARING_FEE_PERCENTAGE,
  FARMER_PAYOUT_PERCENTAGE,
  RESILIENCE_POOL_PERCENTAGE,
  UPFRONT_PAYOUT_PERCENTAGE,
  calculateDepositAmount,
  calculateEstimatedFarmerPayout,
  calculateResilienceContribution,
  calculateUpfrontPayoutReady,
  formatCurrency,
  validateCropForm,
} from '../utils/escrowLogic';
import { blobToBase64 } from '../utils/audioPcm';
import { ALLOWED_UNITS, normalizeUnit } from '../utils/voiceExtraction';
import { LiveVoiceConversation } from './LiveVoiceConversation';
import { UssdSimulator } from './UssdSimulator';

interface FarmerIntakeFormProps {
  crops: CropListing[];
  summary: EscrowSummary;
  lastShock: ShockEvent | null;
  onSubmitCrop: (values: CropFormValues) => CropListing;
  onSimulateShock: () => void;
  onGoToReservation: () => void;
}

type VoiceMode = 'note' | 'live';

const SAMPLE_VOICE_NOTE =
  '15 baskets of tomatoes, Kaduna road, harvest tomorrow, ₦8,000';

const INITIAL_FORM_VALUES: CropFormValues = {
  cropName: '',
  quantity: '',
  unit: 'kg',
  location: '',
  harvestDate: '2026-12-22',
  expectedPrice: '',
};

export function FarmerIntakeForm({
  crops,
  summary,
  lastShock,
  onSubmitCrop,
  onSimulateShock,
  onGoToReservation,
}: FarmerIntakeFormProps) {
  const [values, setValues] = useState<CropFormValues>(INITIAL_FORM_VALUES);
  const [errors, setErrors] = useState<CropFormErrors>({});
  const [lastSubmitted, setLastSubmitted] = useState<CropListing | null>(null);

  const [voiceMode, setVoiceMode] = useState<VoiceMode>('note');
  const [voiceNote, setVoiceNote] = useState('');
  const [isExtracting, setIsExtracting] = useState(false);
  const [isRecordingAudio, setIsRecordingAudio] = useState(false);
  const [extractError, setExtractError] = useState<string | null>(null);
  const [extractedData, setExtractedData] = useState<ExtractedCropData | null>(null);
  const [appliedNotice, setAppliedNotice] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const previewPrice = Number(values.expectedPrice);
  const hasValidPreview = Number.isFinite(previewPrice) && previewPrice > 0;
  const previewDeposit = hasValidPreview ? calculateDepositAmount(previewPrice) : 0;
  const previewUpfront = hasValidPreview ? calculateUpfrontPayoutReady(previewPrice) : 0;
  const previewPayout = hasValidPreview
    ? calculateEstimatedFarmerPayout(previewPrice)
    : 0;
  const previewResilience = hasValidPreview
    ? calculateResilienceContribution(previewPrice)
    : 0;

  function handleChange<K extends keyof CropFormValues>(
    field: K,
    value: CropFormValues[K]
  ) {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (errors[field as keyof CropFormErrors]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  }

  async function extractFromAudioBlob(blob: Blob, mimeType: string) {
    setIsExtracting(true);
    setExtractError(null);
    setAppliedNotice(null);

    try {
      const audioBase64 = await blobToBase64(blob);
      const referenceDate = new Date().toLocaleDateString('en-CA');
      const response = await fetch('/api/extract-crop-audio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ audioBase64, mimeType, referenceDate }),
      });

      const payload = (await response.json()) as {
        transcript?: string;
        extracted?: ExtractedCropData;
        error?: string;
      };

      if (!response.ok || !payload.extracted) {
        setExtractError(
          payload.error || 'Could not transcribe and extract crop details from audio.'
        );
        setExtractedData(null);
        return;
      }

      if (payload.transcript) {
        setVoiceNote(payload.transcript);
      }
      setExtractedData(payload.extracted);
    } catch {
      setExtractError(
        'Network error while sending audio to the extraction server. Please try again.'
      );
      setExtractedData(null);
    } finally {
      setIsExtracting(false);
    }
  }

  async function handleToggleRecordAudio() {
    if (isRecordingAudio) {
      mediaRecorderRef.current?.stop();
      setIsRecordingAudio(false);
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setExtractError(
        'Audio recording is unavailable in this browser. Upload an audio file or type the transcript instead.'
      );
      return;
    }

    setExtractError(null);
    setAppliedNotice(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        for (const track of stream.getTracks()) {
          track.stop();
        }
        const mimeType = recorder.mimeType || 'audio/webm';
        const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
        if (audioBlob.size > 0) {
          void extractFromAudioBlob(audioBlob, mimeType);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecordingAudio(true);
    } catch {
      setExtractError(
        'Microphone permission denied or unavailable. Upload an audio clip or type the note below.'
      );
    }
  }

  function handleAudioFileUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const mimeType = file.type || 'audio/mp3';
    void extractFromAudioBlob(file, mimeType);
    event.target.value = '';
  }

  async function handleExtractVoiceNote() {
    const trimmed = voiceNote.trim();
    if (!trimmed) {
      setExtractError('Enter, paste, or record a crop voice-note description first.');
      return;
    }

    setIsExtracting(true);
    setExtractError(null);
    setAppliedNotice(null);

    try {
      const referenceDate = new Date().toLocaleDateString('en-CA');
      const response = await fetch('/api/extract-crop', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transcript: trimmed, referenceDate }),
      });

      const payload = (await response.json()) as {
        extracted?: ExtractedCropData;
        error?: string;
      };

      if (!response.ok || !payload.extracted) {
        setExtractError(
          payload.error || 'Could not extract fields from that description.'
        );
        setExtractedData(null);
        return;
      }

      setExtractedData(payload.extracted);
    } catch {
      setExtractError(
        'Network error while reaching the extraction server. Please try again.'
      );
      setExtractedData(null);
    } finally {
      setIsExtracting(false);
    }
  }

  function handleConfirmExtracted() {
    if (!extractedData) return;
    setValues({
      cropName: extractedData.crop,
      quantity: String(extractedData.quantity),
      unit: normalizeUnit(extractedData.unit),
      location: extractedData.location,
      harvestDate: extractedData.harvestDate,
      expectedPrice: String(extractedData.expectedPrice),
    });
    setErrors({});
    setExtractedData(null);
    setAppliedNotice(
      'Extracted fields applied to the intake form below. Review and click Submit.'
    );
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validationErrors = validateCropForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const created = onSubmitCrop(values);
    setLastSubmitted(created);
    setErrors({});
    setAppliedNotice(null);
    setValues(INITIAL_FORM_VALUES);
  }

  return (
    <section
      id="panel-intake"
      role="tabpanel"
      aria-labelledby="tab-intake"
      className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10"
    >
      <div className="mb-8 max-w-2xl">
        <h1 className="text-balance font-display text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
          Submit Unsold Harvest Lot
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
          Record or paste a WhatsApp voice note, start a live voice conversation, or dial USSD *35678# to list harvest inventory.
        </p>
      </div>

      {lastSubmitted && (
        <div
          role="status"
          className="mb-8 flex flex-col justify-between gap-4 rounded-lg border border-emerald-200 bg-emerald-50/70 px-5 py-4 sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2
              className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700"
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-semibold text-slate-900">
                Listed &ldquo;{lastSubmitted.cropName}&rdquo; for buyer reservation
              </p>
              <p className="mt-0.5 text-xs text-slate-700 tabular-nums">
                {lastSubmitted.quantity.toLocaleString()} {lastSubmitted.unit} ·{' '}
                {lastSubmitted.location} · Expected{' '}
                {formatCurrency(lastSubmitted.expectedPrice)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onGoToReservation}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md bg-emerald-700 px-4 py-2 text-xs font-medium text-white transition-colors duration-150 hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            <span>Open Buyer Reservation</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          {/* WhatsApp Voice-Note & Live Voice Conversation Card */}
          <div className="rounded-lg border border-slate-200 bg-white p-6 sm:p-7">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2">
                <Mic className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                <h2 className="font-display text-base font-semibold text-slate-900">
                  WhatsApp Voice-Note &amp; Live Voice
                </h2>
              </div>

              <div
                role="group"
                aria-label="Voice input mode"
                className="inline-flex w-fit items-center gap-1 rounded-md border border-slate-200 bg-slate-100/80 p-1"
              >
                <button
                  type="button"
                  onClick={() => setVoiceMode('note')}
                  className={`cursor-pointer whitespace-nowrap rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                    voiceMode === 'note'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Audio &amp; Text Note
                </button>
                <button
                  type="button"
                  onClick={() => setVoiceMode('live')}
                  className={`cursor-pointer whitespace-nowrap rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                    voiceMode === 'live'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Live Conversation
                </button>
              </div>
            </div>

            {voiceMode === 'note' ? (
              <>
                <div className="mt-2 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                  <p className="text-xs leading-relaxed text-slate-600">
                    Record or upload a farmer audio note, or paste a WhatsApp voice-note transcription to extract structured fields.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setVoiceNote(SAMPLE_VOICE_NOTE);
                      setExtractError(null);
                    }}
                    className="cursor-pointer self-start whitespace-nowrap shrink-0 text-xs font-medium text-emerald-700 hover:text-emerald-800 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 sm:self-auto"
                  >
                    Use sample note
                  </button>
                </div>

                {/* Audio Recording & Upload Controls */}
                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={isExtracting}
                    onClick={handleToggleRecordAudio}
                    className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md px-3.5 py-2 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:opacity-60 ${
                      isRecordingAudio
                        ? 'bg-red-600 text-white hover:bg-red-700'
                        : 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                    }`}
                  >
                    {isRecordingAudio ? (
                      <>
                        <Square className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Stop &amp; Extract Audio</span>
                      </>
                    ) : (
                      <>
                        <Mic className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                        <span>Record Audio Note</span>
                      </>
                    )}
                  </button>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="audio/*"
                    onChange={handleAudioFileUpload}
                    className="hidden"
                    aria-label="Upload audio voice note"
                  />
                  <button
                    type="button"
                    disabled={isExtracting || isRecordingAudio}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 transition-colors duration-150 hover:bg-slate-50 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
                  >
                    <Upload className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
                    <span>Upload Audio</span>
                  </button>
                </div>

                <div className="mt-4">
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label
                      htmlFor="voice-note-input"
                      className="text-xs font-medium text-slate-700"
                    >
                      WhatsApp voice-note transcription
                    </label>
                    {voiceNote.trim() && (
                      <span className="text-[11px] font-medium text-emerald-700">
                        Transcript ready for AI extraction
                      </span>
                    )}
                  </div>
                  <textarea
                    id="voice-note-input"
                    rows={2}
                    value={voiceNote}
                    onChange={(e) => {
                      setVoiceNote(e.target.value);
                      if (extractError) setExtractError(null);
                    }}
                    placeholder={SAMPLE_VOICE_NOTE}
                    className="block w-full rounded-md border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-2 focus:outline-offset-0 focus:outline-emerald-700"
                  />
                </div>

                {extractError && (
                  <p
                    role="alert"
                    className="mt-3 rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700"
                  >
                    {extractError}
                  </p>
                )}

                {appliedNotice && (
                  <p
                    role="status"
                    className="mt-3 rounded-md border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs text-emerald-900"
                  >
                    {appliedNotice}
                  </p>
                )}

                <div className="mt-4 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    disabled={isExtracting || isRecordingAudio}
                    onClick={handleExtractVoiceNote}
                    className="cursor-pointer whitespace-nowrap shrink-0 rounded-md bg-slate-900 px-4 py-2 text-xs font-medium text-white transition-colors duration-150 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
                  >
                    {isExtracting ? 'Extracting...' : 'Extract Fields'}
                  </button>
                </div>
              </>
            ) : (
              <LiveVoiceConversation
                onExtracted={(data) => {
                  setExtractedData(data);
                  setAppliedNotice(null);
                }}
              />
            )}

            {/* Shared Extracted Fields Review (Before Confirming) */}
            {extractedData && (
              <div
                data-testid="extracted-preview"
                className="mt-5 border-t border-slate-200 pt-5"
              >
                <div className="flex items-center justify-between gap-4">
                  <h3 className="font-display text-sm font-semibold text-slate-900">
                    Extracted Fields — Confirm Before Filling Form
                  </h3>
                  <span className="text-xs font-medium text-emerald-700">
                    Ready for confirmation
                  </span>
                </div>

                <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2.5 text-xs sm:grid-cols-3">
                  <div>
                    <dt className="text-slate-500">crop</dt>
                    <dd className="mt-0.5 font-medium text-slate-900">
                      {extractedData.crop}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">quantity</dt>
                    <dd className="mt-0.5 font-mono font-medium tabular-nums text-slate-900">
                      {extractedData.quantity}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">unit</dt>
                    <dd className="mt-0.5 font-medium text-slate-900">
                      {extractedData.unit}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">location</dt>
                    <dd className="mt-0.5 font-medium text-slate-900">
                      {extractedData.location}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">harvestDate</dt>
                    <dd className="mt-0.5 font-mono font-medium tabular-nums text-slate-900">
                      {extractedData.harvestDate}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">expectedPrice</dt>
                    <dd className="mt-0.5 font-mono font-medium tabular-nums text-slate-900">
                      {extractedData.expectedPrice.toLocaleString()}
                    </dd>
                  </div>
                </dl>

                <pre className="mt-4 overflow-x-auto rounded-md border border-slate-200 bg-slate-50 p-3 font-mono text-[11px] leading-relaxed text-slate-700">
                  {JSON.stringify(extractedData, null, 2)}
                </pre>

                <div className="mt-4 flex flex-wrap items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setExtractedData(null)}
                    className="cursor-pointer whitespace-nowrap rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
                  >
                    Discard
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmExtracted}
                    className="cursor-pointer whitespace-nowrap rounded-md bg-emerald-700 px-4 py-2 text-xs font-medium text-white transition-colors duration-150 hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
                  >
                    Confirm &amp; Fill Form
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Crop Intake Form Card */}
          <form
            onSubmit={handleSubmit}
            noValidate
            className="rounded-lg border border-slate-200 bg-white p-6 sm:p-8"
          >
            <div className="space-y-5">
              <div>
                <label
                  htmlFor="crop-name"
                  className="block text-sm font-medium text-slate-800"
                >
                  Crop name
                </label>
                <input
                  id="crop-name"
                  name="cropName"
                  type="text"
                  required
                  value={values.cropName}
                  onChange={(e) => handleChange('cropName', e.target.value)}
                  placeholder="e.g., Heirloom Roma Tomatoes"
                  aria-invalid={Boolean(errors.cropName)}
                  aria-describedby={errors.cropName ? 'crop-name-error' : undefined}
                  className={`mt-1.5 block w-full rounded-md border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-2 focus:outline-offset-0 focus:outline-emerald-700 ${
                    errors.cropName ? 'border-red-500' : 'border-slate-300'
                  }`}
                />
                {errors.cropName && (
                  <p id="crop-name-error" className="mt-1.5 text-xs text-red-600">
                    {errors.cropName}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="crop-quantity"
                    className="block text-sm font-medium text-slate-800"
                  >
                    Quantity
                  </label>
                  <div className="mt-1.5 flex">
                    <input
                      id="crop-quantity"
                      name="quantity"
                      type="number"
                      min="1"
                      step="any"
                      required
                      value={values.quantity}
                      onChange={(e) => handleChange('quantity', e.target.value)}
                      placeholder="450"
                      aria-invalid={Boolean(errors.quantity)}
                      aria-describedby={errors.quantity ? 'crop-quantity-error' : undefined}
                      className={`block w-full rounded-l-md border bg-white px-3.5 py-2.5 font-mono text-sm tabular-nums text-slate-900 placeholder:text-slate-400 focus:z-10 focus:outline-2 focus:outline-offset-0 focus:outline-emerald-700 ${
                        errors.quantity ? 'border-red-500' : 'border-slate-300'
                      }`}
                    />
                    <label htmlFor="crop-unit" className="sr-only">
                      Quantity unit
                    </label>
                    <select
                      id="crop-unit"
                      name="unit"
                      value={values.unit}
                      onChange={(e) =>
                        handleChange('unit', e.target.value as QuantityUnit)
                      }
                      className="rounded-r-md border border-l-0 border-slate-300 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 focus:z-10 focus:outline-2 focus:outline-offset-0 focus:outline-emerald-700"
                    >
                      {ALLOWED_UNITS.map((unitOption) => (
                        <option key={unitOption} value={unitOption}>
                          {unitOption}
                        </option>
                      ))}
                    </select>
                  </div>
                  {errors.quantity && (
                    <p id="crop-quantity-error" className="mt-1.5 text-xs text-red-600">
                      {errors.quantity}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="harvest-date"
                    className="block text-sm font-medium text-slate-800"
                  >
                    Harvest date
                  </label>
                  <input
                    id="harvest-date"
                    name="harvestDate"
                    type="date"
                    required
                    value={values.harvestDate}
                    onChange={(e) => handleChange('harvestDate', e.target.value)}
                    aria-invalid={Boolean(errors.harvestDate)}
                    aria-describedby={errors.harvestDate ? 'harvest-date-error' : undefined}
                    className={`mt-1.5 block w-full rounded-md border bg-white px-3.5 py-2.5 font-mono text-sm tabular-nums text-slate-900 focus:outline-2 focus:outline-offset-0 focus:outline-emerald-700 ${
                      errors.harvestDate ? 'border-red-500' : 'border-slate-300'
                    }`}
                  />
                  {errors.harvestDate && (
                    <p id="harvest-date-error" className="mt-1.5 text-xs text-red-600">
                      {errors.harvestDate}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="crop-location"
                    className="block text-sm font-medium text-slate-800"
                  >
                    Location
                  </label>
                  <input
                    id="crop-location"
                    name="location"
                    type="text"
                    required
                    value={values.location}
                    onChange={(e) => handleChange('location', e.target.value)}
                    placeholder="e.g., Salinas Valley, CA"
                    aria-invalid={Boolean(errors.location)}
                    aria-describedby={errors.location ? 'crop-location-error' : undefined}
                    className={`mt-1.5 block w-full rounded-md border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-2 focus:outline-offset-0 focus:outline-emerald-700 ${
                      errors.location ? 'border-red-500' : 'border-slate-300'
                    }`}
                  />
                  {errors.location && (
                    <p id="crop-location-error" className="mt-1.5 text-xs text-red-600">
                      {errors.location}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="expected-price"
                    className="block text-sm font-medium text-slate-800"
                  >
                    Expected price (USD)
                  </label>
                  <div className="relative mt-1.5">
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center font-mono text-sm text-slate-500"
                    >
                      $
                    </span>
                    <input
                      id="expected-price"
                      name="expectedPrice"
                      type="number"
                      min="1"
                      step="0.01"
                      required
                      value={values.expectedPrice}
                      onChange={(e) => handleChange('expectedPrice', e.target.value)}
                      placeholder="1800.00"
                      aria-invalid={Boolean(errors.expectedPrice)}
                      aria-describedby={
                        errors.expectedPrice ? 'expected-price-error' : undefined
                      }
                      className={`block w-full rounded-md border bg-white py-2.5 pl-8 pr-3.5 font-mono text-sm tabular-nums text-slate-900 placeholder:text-slate-400 focus:outline-2 focus:outline-offset-0 focus:outline-emerald-700 ${
                        errors.expectedPrice ? 'border-red-500' : 'border-slate-300'
                      }`}
                    />
                  </div>
                  {errors.expectedPrice && (
                    <p id="expected-price-error" className="mt-1.5 text-xs text-red-600">
                      {errors.expectedPrice}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-7 flex items-center justify-between gap-4 border-t border-slate-100 pt-5">
              <p className="text-xs text-slate-500">
                Listings publish immediately to the Buyer Reservation board.
              </p>
              <button
                type="submit"
                className="cursor-pointer whitespace-nowrap shrink-0 rounded-md bg-emerald-700 px-6 py-2.5 text-sm font-medium text-white transition-colors duration-150 hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
              >
                Submit
              </button>
            </div>
          </form>
        </div>

        {/* Right Side: Settlement Preview & USSD Simulation */}
        <div className="space-y-6 lg:col-span-5">
          <aside className="rounded-lg border border-slate-200 bg-white p-6 sm:p-7">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Contract Settlement Preview
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              Estimated escrow deposit, upfront payout readiness, and resilience reserve calculated from expected price.
            </p>

            <dl className="mt-5 divide-y divide-slate-100 text-sm">
              <div className="flex items-center justify-between py-3">
                <dt className="text-slate-600">Expected contract value</dt>
                <dd className="font-mono font-medium tabular-nums text-slate-900">
                  {formatCurrency(hasValidPreview ? previewPrice : 0)}
                </dd>
              </div>
              <div className="flex items-center justify-between py-3">
                <dt className="text-slate-600">Buyer deposit held in escrow (25%)</dt>
                <dd className="font-mono font-semibold tabular-nums text-emerald-800">
                  {formatCurrency(previewDeposit)}
                </dd>
              </div>
              <div className="flex items-center justify-between py-3">
                <dt className="text-slate-600">
                  Upfront payout ready ({UPFRONT_PAYOUT_PERCENTAGE.toFixed(0)}%)
                </dt>
                <dd className="font-mono font-medium tabular-nums text-slate-900">
                  {formatCurrency(previewUpfront)}
                </dd>
              </div>
              <div className="flex items-center justify-between py-3">
                <dt className="text-slate-600">
                  Farmer payout ({FARMER_PAYOUT_PERCENTAGE.toFixed(1)}%)
                </dt>
                <dd className="font-mono font-medium tabular-nums text-slate-900">
                  {formatCurrency(previewPayout)}
                </dd>
              </div>
              <div className="flex items-center justify-between py-3">
                <dt className="text-slate-600">
                  Resilience pool reserve ({RESILIENCE_POOL_PERCENTAGE.toFixed(1)}%)
                </dt>
                <dd className="font-mono font-medium tabular-nums text-slate-700">
                  {formatCurrency(previewResilience)}
                </dd>
              </div>
              <div className="flex items-center justify-between py-3">
                <dt className="text-slate-600">
                  Escrow clearing fee ({CLEARING_FEE_PERCENTAGE.toFixed(1)}%)
                </dt>
                <dd className="font-mono font-medium tabular-nums text-slate-500">
                  {formatCurrency(
                    hasValidPreview
                      ? Math.max(0, previewPrice - previewPayout - previewResilience)
                      : 0
                  )}
                </dd>
              </div>
            </dl>
          </aside>

          <UssdSimulator
            crops={crops}
            summary={summary}
            lastShock={lastShock}
            onSubmitCrop={onSubmitCrop}
            onSimulateShock={onSimulateShock}
          />
        </div>
      </div>
    </section>
  );
}

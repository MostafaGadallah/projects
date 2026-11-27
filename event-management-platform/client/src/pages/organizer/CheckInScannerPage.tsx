import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { eventsApi } from '../../api/events.api';
import { ticketsApi, TicketValidationResult } from '../../api/tickets.api';
import { checkInApi, CheckInResponseData } from '../../api/checkin.api';
import { EventItem } from '../../types';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { Button } from '../../components/common/Button';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { Badge } from '../../components/common/Badge';
import { QrCode, CheckCircle2, AlertTriangle, XCircle, Search, Sparkles } from 'lucide-react';

export const CheckInScannerPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialEventId = searchParams.get('eventId') || '';

  const [myEvents, setMyEvents] = useState<EventItem[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>(initialEventId);
  const [ticketCodeInput, setTicketCodeInput] = useState<string>('');

  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [validationResult, setValidationResult] = useState<TicketValidationResult | null>(null);
  const [checkInSuccess, setCheckInSuccess] = useState<CheckInResponseData | null>(null);

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const events = await eventsApi.listMyEvents();
        const published = events.filter((e) => e.status === 'PUBLISHED');
        setMyEvents(published);
        if (!selectedEventId && published.length > 0) {
          setSelectedEventId(published[0].id);
        }
      } catch (err) {
        // Ignore
      }
    };
    fetchEvents();
  }, []);

  const handleValidate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketCodeInput.trim()) return;

    try {
      setErrorMsg(null);
      setValidationResult(null);
      setCheckInSuccess(null);
      setIsProcessing(true);

      const res = await ticketsApi.validate(ticketCodeInput.trim().toUpperCase(), selectedEventId || undefined);
      setValidationResult(res);
    } catch (err: any) {
      setErrorMsg(err.message || 'Ticket validation failed');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConfirmCheckIn = async () => {
    if (!selectedEventId) {
      setErrorMsg('Please select an event for check-in');
      return;
    }
    const code = validationResult?.ticketCode || ticketCodeInput.trim().toUpperCase();
    if (!code) return;

    try {
      setErrorMsg(null);
      setIsProcessing(true);

      const res = await checkInApi.performCheckIn(selectedEventId, code);
      setCheckInSuccess(res);
      setValidationResult(null);
      setTicketCodeInput('');
    } catch (err: any) {
      setErrorMsg(err.message || 'Check-in failed');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div style={{ maxWidth: '640px', margin: '0 auto' }} className="flex flex-col gap-6">
      <div className="text-center flex flex-col items-center gap-1">
        <div style={{ padding: '0.75rem', backgroundColor: '#eef2ff', borderRadius: '50%', color: '#4f46e5', marginBottom: '0.5rem' }}>
          <QrCode size={32} />
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900">Live Ticket Check-In Portal</h1>
        <p className="text-sm text-slate-600">Scan or enter ticket code to validate pass and record attendance</p>
      </div>

      <div className="card p-6 flex flex-col gap-6 shadow-md">
        {/* Event Selector */}
        <Select
          label="Select Target Event"
          value={selectedEventId}
          onChange={(e) => {
            setSelectedEventId(e.target.value);
            setValidationResult(null);
            setCheckInSuccess(null);
            setErrorMsg(null);
          }}
          options={[
            { value: '', label: '-- Select Published Event --' },
            ...myEvents.map((e) => ({ value: e.id, label: `${e.title} (${e.location})` })),
          ]}
        />

        {errorMsg && <ErrorAlert message={errorMsg} />}

        {/* Check In Code Entry Form */}
        <form onSubmit={handleValidate} className="flex flex-col gap-3">
          <Input
            label="Enter Ticket Code / Scan Token"
            placeholder="e.g. TKT-8F29A410..."
            value={ticketCodeInput}
            onChange={(e) => setTicketCodeInput(e.target.value)}
          />
          <div className="flex gap-2">
            <Button type="submit" variant="primary" isLoading={isProcessing} className="w-full">
              <Search size={18} /> Validate Ticket Token
            </Button>
            {validationResult && validationResult.valid && (
              <Button type="button" variant="secondary" onClick={handleConfirmCheckIn} isLoading={isProcessing} className="w-full">
                <Sparkles size={18} /> Instant Check-In
              </Button>
            )}
          </div>
        </form>

        {/* Validation Result Box */}
        {validationResult && (
          <div
            className={`p-6 rounded-xl border flex flex-col gap-4 ${
              validationResult.valid
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            <div className="flex items-center gap-3">
              {validationResult.valid ? (
                <CheckCircle2 size={32} className="text-emerald-600 flex-shrink-0" />
              ) : (
                <AlertTriangle size={32} className="text-rose-600 flex-shrink-0" />
              )}
              <div>
                <h3 className="font-extrabold text-lg">{validationResult.message}</h3>
                <span className="text-xs opacity-80">Ticket Token: {validationResult.ticketCode}</span>
              </div>
            </div>

            <div className="bg-white/80 p-3 rounded-lg border border-slate-200 text-xs flex flex-col gap-1">
              {validationResult.attendeeName && (
                <div>
                  <span className="font-bold text-slate-500">Attendee:</span>{' '}
                  <strong className="text-slate-900 text-sm">{validationResult.attendeeName}</strong>
                </div>
              )}
              {validationResult.eventTitle && (
                <div>
                  <span className="font-bold text-slate-500">Event:</span> {validationResult.eventTitle}
                </div>
              )}
              {validationResult.checkedInAt && (
                <div>
                  <span className="font-bold text-slate-500">First Scanned At:</span>{' '}
                  {new Date(validationResult.checkedInAt).toLocaleString()}
                </div>
              )}
            </div>

            {validationResult.valid && (
              <Button variant="primary" size="lg" isLoading={isProcessing} onClick={handleConfirmCheckIn}>
                <CheckCircle2 size={20} /> Confirm Check-In
              </Button>
            )}
          </div>
        )}

        {/* Check-In Success Result Banner */}
        {checkInSuccess && (
          <div className="p-6 bg-emerald-600 text-white rounded-xl flex flex-col items-center text-center gap-3 shadow-lg">
            <CheckCircle2 size={48} />
            <div>
              <h3 className="text-xl font-extrabold">Check-In Successful!</h3>
              <p className="text-sm opacity-90">{checkInSuccess.attendee.name} has been checked in.</p>
            </div>
            <span className="text-xs bg-emerald-700 px-3 py-1 rounded-full font-mono">
              Token: {checkInSuccess.ticketCode}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

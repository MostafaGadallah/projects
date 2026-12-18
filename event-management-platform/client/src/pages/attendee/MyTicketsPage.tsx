import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ticketsApi } from '../../api/tickets.api';
import { Ticket } from '../../types';
import { Spinner } from '../../components/common/Spinner';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { EmptyState } from '../../components/common/EmptyState';
import { TicketStatusBadge } from '../../components/common/Badge';
import { Ticket as TicketIcon, Calendar, MapPin, QrCode } from 'lucide-react';

export const MyTicketsPage: React.FC = () => {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const fetchTickets = async () => {
      try {
        setIsLoading(true);
        setErrorMsg(null);
        const data = await ticketsApi.getMyTickets();
        setTickets(data);
      } catch (err: any) {
        setErrorMsg(err.message || 'Failed to load tickets');
      } finally {
        setIsLoading(false);
      }
    };
    fetchTickets();
  }, []);

  if (isLoading) return <Spinner label="Loading your event tickets..." />;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">My Digital Tickets</h1>
          <p className="text-sm text-slate-600">Access your secure QR codes for seamless event entry</p>
        </div>
      </div>

      {errorMsg && <ErrorAlert message={errorMsg} />}

      {tickets.length === 0 ? (
        <EmptyState
          title="No Digital Tickets Issued"
          description="You don't have any active event tickets yet. Register for an event to receive your digital pass."
          action={
            <Link to="/" className="btn btn-primary">
              Browse Events
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {tickets.map((t) => {
            const event = t.registration?.event;
            const startDateFormatted = event
              ? new Date(event.startDate).toLocaleDateString('en-US', {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })
              : '';

            return (
              <div key={t.id} className="card p-6 flex flex-col justify-between border-l-4 border-l-indigo-600">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span
                      className="font-mono text-xs font-extrabold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded truncate"
                      title={t.ticketCode}
                    >
                      ...{t.ticketCode.slice(-6)}
                    </span>
                    <span className="shrink-0">
                      <TicketStatusBadge status={t.status} />
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-slate-900 mb-2">{event?.title || 'Event'}</h3>

                  {event && (
                    <div className="flex flex-col gap-1 text-xs text-slate-500 mb-4">
                      <div className="flex items-center gap-1.5">
                        <Calendar size={14} className="text-indigo-500" />
                        <span>{startDateFormatted}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <MapPin size={14} className="text-rose-500" />
                        <span>{event.location}</span>
                      </div>
                    </div>
                  )}

                  {t.qrCodeDataUrl && (
                    <div className="flex items-center justify-center p-3 bg-slate-50 rounded-lg border border-slate-200 my-2">
                      <img src={t.qrCodeDataUrl} alt="QR Code Ticket" className="w-32 h-32 object-contain" />
                    </div>
                  )}
                </div>

                <Link to={`/my-tickets/${t.id}`} className="btn btn-primary btn-sm w-full text-center mt-4">
                  <QrCode size={16} /> Open Full Digital Pass
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

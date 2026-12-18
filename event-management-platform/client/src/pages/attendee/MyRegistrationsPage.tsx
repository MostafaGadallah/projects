import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { registrationsApi } from '../../api/registrations.api';
import { Registration } from '../../types';
import { Spinner } from '../../components/common/Spinner';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { EmptyState } from '../../components/common/EmptyState';
import { Badge, TicketStatusBadge } from '../../components/common/Badge';
import { Calendar, MapPin, Ticket, ArrowRight, XCircle } from 'lucide-react';

export const MyRegistrationsPage: React.FC = () => {
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchRegistrations = async () => {
    try {
      setIsLoading(true);
      setErrorMsg(null);
      const data = await registrationsApi.getMyRegistrations();
      setRegistrations(data);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load registrations');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRegistrations();
  }, []);

  const handleCancel = async (eventId: string) => {
    if (!window.confirm('Are you sure you want to cancel this registration? Your ticket will become invalid.')) return;
    try {
      await registrationsApi.cancel(eventId);
      fetchRegistrations();
    } catch (err: any) {
      alert(err.message || 'Failed to cancel registration');
    }
  };

  if (isLoading) return <Spinner label="Loading your registrations..." />;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">My Event Registrations</h1>
          <p className="text-sm text-slate-600">Track and manage your registered event passes</p>
        </div>
        <Link to="/" className="btn btn-secondary btn-sm">
          Browse Events
        </Link>
      </div>

      {errorMsg && <ErrorAlert message={errorMsg} />}

      {registrations.length === 0 ? (
        <EmptyState
          title="No Registrations Yet"
          description="You haven't registered for any events yet. Explore upcoming conferences and summits to get your tickets!"
          action={
            <Link to="/" className="btn btn-primary">
              Explore Events
            </Link>
          }
        />
      ) : (
        <div className="flex flex-col gap-4">
          {registrations.map((reg) => {
            const event = reg.event;
            if (!event) return null;

            const isCancelled = reg.status === 'CANCELLED';
            const startDateFormatted = new Date(event.startDate).toLocaleDateString('en-US', {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            });

            return (
              <div key={reg.id} className="card flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">
                      {event.category?.name || 'General'}
                    </span>
                    {isCancelled ? (
                      <Badge variant="danger">Cancelled</Badge>
                    ) : (
                      <Badge variant="success">Active Registration</Badge>
                    )}
                    {reg.ticket && <TicketStatusBadge status={reg.ticket.status} />}
                  </div>

                  <h3 className="text-lg font-bold text-slate-900">{event.title}</h3>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 mt-1">
                    <div className="flex items-center gap-1">
                      <Calendar size={14} className="text-indigo-500" />
                      <span>{startDateFormatted}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <MapPin size={14} className="text-rose-500" />
                      <span>{event.location}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 w-full md:w-auto justify-end border-t md:border-t-0 pt-3 md:pt-0 border-slate-100">
                  {reg.ticket && !isCancelled && (
                    <Link to={`/my-tickets/${reg.ticket.id}`} className="btn btn-primary btn-sm">
                      <Ticket size={16} /> View Digital QR Ticket
                    </Link>
                  )}
                  {!isCancelled && (
                    <button
                      onClick={() => handleCancel(event.id)}
                      className="btn btn-secondary btn-sm text-danger-strong hover:bg-rose-50"
                    >
                      <XCircle size={16} /> Cancel
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

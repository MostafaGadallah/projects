import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { eventsApi } from '../../api/events.api';
import { registrationsApi, RegistrationResult } from '../../api/registrations.api';
import { useAuth } from '../../context/AuthContext';
import { EventItem } from '../../types';
import { Spinner } from '../../components/common/Spinner';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { EventStatusBadge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Modal } from '../../components/common/Modal';
import { Calendar, MapPin, Users, CheckCircle, Ticket, ArrowLeft, ShieldAlert } from 'lucide-react';

export const EventDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, isAuthenticated, isOrganizer, isAdmin } = useAuth();

  const [event, setEvent] = useState<EventItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Action States
  const [isRegistering, setIsRegistering] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [registrationSuccess, setRegistrationSuccess] = useState<RegistrationResult | null>(null);
  const [isRegistered, setIsRegistered] = useState(false);

  const fetchEvent = async () => {
    if (!id) return;
    try {
      setIsLoading(true);
      setErrorMsg(null);
      const data = await eventsApi.getById(id);
      setEvent(data);

      // Check if current user is registered
      if (isAuthenticated && !isOrganizer) {
        try {
          const myRegs = await registrationsApi.getMyRegistrations();
          const existing = myRegs.find((r) => r.eventId === id && r.status === 'ACTIVE');
          setIsRegistered(!!existing);
        } catch (err) {
          // Ignore
        }
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load event details');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchEvent();
  }, [id, isAuthenticated]);

  const handleRegister = async () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: `/events/${id}` } } });
      return;
    }

    if (!id) return;

    try {
      setActionError(null);
      setIsRegistering(true);
      const result = await registrationsApi.register(id);
      setRegistrationSuccess(result);
      setIsRegistered(true);
      fetchEvent();
    } catch (err: any) {
      setActionError(err.message || 'Failed to complete registration');
    } finally {
      setIsRegistering(false);
    }
  };

  const handleCancelRegistration = async () => {
    if (!id) return;
    if (!window.confirm('Are you sure you want to cancel your registration for this event?')) return;

    try {
      setActionError(null);
      setIsRegistering(true);
      await registrationsApi.cancel(id);
      setIsRegistered(false);
      fetchEvent();
    } catch (err: any) {
      setActionError(err.message || 'Failed to cancel registration');
    } finally {
      setIsRegistering(false);
    }
  };

  if (isLoading) return <Spinner label="Loading event details..." />;
  if (errorMsg || !event) return <ErrorAlert message={errorMsg || 'Event not found'} />;

  const isFull = (event.availableCapacity || 0) <= 0;
  const isPublished = event.status === 'PUBLISHED';
  const isOwner = user && event.organizerId === user.id;

  const startDateFormatted = new Date(event.startDate).toLocaleString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

  const endDateFormatted = new Date(event.endDate).toLocaleString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

  const occupancyPercent = event.capacity > 0 ? Math.min(100, Math.round(((event.activeRegistrationsCount || 0) / event.capacity) * 100)) : 0;

  return (
    <div style={{ maxWidth: '840px', margin: '0 auto' }} className="flex flex-col gap-6">
      <Link to="/" className="link-row inline-flex items-center gap-1 text-sm font-semibold text-slate-600 hover:text-indigo-600">
        <ArrowLeft size={16} /> Back to Events
      </Link>

      {/* Main Event Card */}
      <div className="card p-8 flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded">
              {event.category?.name || 'General'}
            </span>
            <EventStatusBadge status={event.status} />
          </div>
          {isOwner && (
            <Link to={`/organizer/events/${event.id}/edit`} className="btn btn-secondary btn-sm">
              Edit Event
            </Link>
          )}
        </div>

        <h1 style={{ fontSize: '2rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
          {event.title}
        </h1>

        {actionError && <ErrorAlert message={actionError} />}

        {/* Info Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-lg border border-slate-200">
          <div className="flex items-start gap-3">
            <Calendar size={20} className="text-indigo-600 mt-1" />
            <div>
              <span className="text-xs font-bold text-slate-500 block uppercase">Start Date & Time</span>
              <span className="text-sm font-semibold text-slate-800">{startDateFormatted}</span>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Calendar size={20} className="text-indigo-600 mt-1" />
            <div>
              <span className="text-xs font-bold text-slate-500 block uppercase">End Date & Time</span>
              <span className="text-sm font-semibold text-slate-800">{endDateFormatted}</span>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <MapPin size={20} className="text-rose-500 mt-1" />
            <div>
              <span className="text-xs font-bold text-slate-500 block uppercase">Location</span>
              <span className="text-sm font-semibold text-slate-800">{event.location}</span>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Users size={20} className="text-emerald-500 mt-1" />
            <div className="w-full">
              <span className="text-xs font-bold text-slate-500 block uppercase">Capacity</span>
              <span className="text-sm font-semibold text-slate-800">
                {event.activeRegistrationsCount || 0} / {event.capacity} Registered ({event.availableCapacity} seats left)
              </span>
              <div className="w-full bg-slate-200 h-2 rounded-full mt-1.5 overflow-hidden">
                <div
                  className={`h-full ${isFull ? 'bg-rose-500' : 'bg-emerald-500'}`}
                  style={{ width: `${occupancyPercent}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Event Description */}
        <div>
          <h3 className="text-base font-bold text-slate-900 mb-2">About This Event</h3>
          <p className="text-slate-700 leading-relaxed whitespace-pre-line">{event.description}</p>
        </div>

        {/* Organizer info */}
        {event.organizer && (
          <div className="border-t border-slate-200 pt-4 text-xs text-slate-500">
            Organized by <strong className="text-slate-700">{event.organizer.name}</strong>
          </div>
        )}

        {/* Registration CTA Section */}
        <div className="border-t border-slate-200 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          {!isPublished ? (
            <div className="flex items-center gap-2 text-amber-700 bg-amber-50 p-3 rounded-md w-full">
              <ShieldAlert size={18} />
              <span className="text-sm font-medium">This event is in DRAFT status and is not accepting registrations.</span>
            </div>
          ) : isRegistered ? (
            <div className="flex items-center justify-between w-full bg-emerald-50 border border-emerald-200 p-4 rounded-lg">
              <div className="flex items-center gap-2 text-emerald-800">
                <CheckCircle size={20} />
                <span className="font-semibold text-sm">You are registered for this event!</span>
              </div>
              <div className="flex items-center gap-2">
                <Link to="/my-tickets" className="btn btn-primary btn-sm">
                  <Ticket size={16} /> View Ticket
                </Link>
                <Button variant="danger" size="sm" isLoading={isRegistering} onClick={handleCancelRegistration}>
                  Cancel Registration
                </Button>
              </div>
            </div>
          ) : isFull ? (
            <div className="flex items-center gap-2 text-rose-700 bg-rose-50 p-3 rounded-md w-full">
              <ShieldAlert size={18} />
              <span className="text-sm font-medium">Registration is closed because this event has reached full capacity.</span>
            </div>
          ) : isOrganizer || isAdmin ? (
            <div className="flex items-center justify-between w-full bg-indigo-50 p-4 rounded-lg">
              <span className="text-sm text-indigo-800 font-semibold">You are an organizer. Manage attendees and check-ins below:</span>
              <Link to={`/organizer/events/${event.id}/attendees`} className="btn btn-primary btn-sm">
                Manage Attendees
              </Link>
            </div>
          ) : (
            <Button
              variant="primary"
              size="lg"
              className="w-full sm:w-auto"
              isLoading={isRegistering}
              onClick={handleRegister}
            >
              <Ticket size={20} />
              {isAuthenticated ? 'Register Now (Free Ticket)' : 'Log in to Register'}
            </Button>
          )}
        </div>
      </div>

      {/* Registration Success Modal */}
      {registrationSuccess && (
        <Modal
          isOpen={!!registrationSuccess}
          onClose={() => setRegistrationSuccess(null)}
          title="Registration Successful! 🎉"
        >
          <div className="flex flex-col items-center text-center gap-4 py-4">
            <div style={{ padding: '1rem', backgroundColor: '#dcfce7', borderRadius: '50%', color: '#16a34a' }}>
              <CheckCircle size={48} />
            </div>

            <div>
              <h4 className="text-lg font-bold text-slate-900">{registrationSuccess.eventTitle}</h4>
              <p className="text-sm text-slate-600 mt-1">Your ticket has been generated and issued.</p>
            </div>

            <div className="bg-slate-100 p-3 rounded-lg border border-slate-200 w-full text-center">
              <span className="text-xs font-semibold text-slate-500 uppercase block">Ticket Code</span>
              <span className="font-mono font-extrabold text-indigo-600 text-lg">
                {registrationSuccess.ticket.ticketCode}
              </span>
            </div>

            <div className="flex gap-2 w-full mt-2">
              <Link to={`/my-tickets/${registrationSuccess.ticket.id}`} className="btn btn-primary w-full text-center">
                View Digital QR Ticket
              </Link>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ticketsApi } from '../../api/tickets.api';
import { Ticket } from '../../types';
import { Spinner } from '../../components/common/Spinner';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { TicketStatusBadge } from '../../components/common/Badge';
import { ArrowLeft, Calendar, MapPin, Printer, ShieldCheck, User as UserIcon } from 'lucide-react';

export const TicketDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const fetchTicket = async () => {
      if (!id) return;
      try {
        setIsLoading(true);
        setErrorMsg(null);
        const data = await ticketsApi.getById(id);
        setTicket(data);
      } catch (err: any) {
        setErrorMsg(err.message || 'Failed to load ticket details');
      } finally {
        setIsLoading(false);
      }
    };
    fetchTicket();
  }, [id]);

  if (isLoading) return <Spinner label="Loading ticket pass..." />;
  if (errorMsg || !ticket) return <ErrorAlert message={errorMsg || 'Ticket not found'} />;

  const event = ticket.registration?.event;
  const attendee = ticket.registration?.user;

  const startDateFormatted = event
    ? new Date(event.startDate).toLocaleString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    : '';

  return (
    <div style={{ maxWidth: '640px', margin: '0 auto' }} className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <Link to="/my-tickets" className="inline-flex items-center gap-1 text-sm font-semibold text-slate-600 hover:text-indigo-600">
          <ArrowLeft size={16} /> Back to My Tickets
        </Link>
        <button
          onClick={() => window.print()}
          className="btn btn-secondary btn-sm"
        >
          <Printer size={16} /> Print Ticket Pass
        </button>
      </div>

      {/* Digital Pass Card */}
      <div className="card p-8 flex flex-col items-center text-center gap-6 border-t-8 border-t-indigo-600 shadow-xl">
        <div className="flex flex-col items-center gap-1 border-b border-slate-200 pb-4 w-full">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Official Event Entry Pass</span>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0f172a' }}>{event?.title}</h2>
          <div className="mt-1">
            <TicketStatusBadge status={ticket.status} />
          </div>
        </div>

        {/* QR Code Container */}
        {ticket.qrCodeDataUrl ? (
          <div className="p-4 bg-white rounded-xl border-2 border-dashed border-indigo-200 shadow-sm flex flex-col items-center">
            <img src={ticket.qrCodeDataUrl} alt="Ticket QR Code" className="w-56 h-56 object-contain" />
            <span className="font-mono font-extrabold text-indigo-700 text-lg mt-2 tracking-wide">
              {ticket.ticketCode}
            </span>
          </div>
        ) : (
          <div className="p-6 bg-slate-100 rounded-lg text-slate-500 text-sm font-mono">{ticket.ticketCode}</div>
        )}

        <div className="flex items-center gap-2 text-xs text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-full">
          <ShieldCheck size={16} />
          <span>Encrypted QR Pass — Ready for Scan at Entrance</span>
        </div>

        {/* Ticket Metadata */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full text-left bg-slate-50 p-4 rounded-lg border border-slate-200 text-xs">
          <div className="flex items-start gap-2">
            <UserIcon size={16} className="text-indigo-500 mt-0.5" />
            <div>
              <span className="font-bold text-slate-400 block uppercase">Attendee Name</span>
              <span className="font-semibold text-slate-800 text-sm">{attendee?.name || 'Attendee'}</span>
            </div>
          </div>

          <div className="flex items-start gap-2">
            <Calendar size={16} className="text-indigo-500 mt-0.5" />
            <div>
              <span className="font-bold text-slate-400 block uppercase">Date & Time</span>
              <span className="font-semibold text-slate-800">{startDateFormatted}</span>
            </div>
          </div>

          <div className="flex items-start gap-2 sm:col-span-2">
            <MapPin size={16} className="text-rose-500 mt-0.5" />
            <div>
              <span className="font-bold text-slate-400 block uppercase">Venue / Location</span>
              <span className="font-semibold text-slate-800">{event?.location}</span>
            </div>
          </div>
        </div>

        {ticket.checkIn && (
          <div className="w-full p-3 bg-purple-50 border border-purple-200 rounded-lg text-xs text-purple-900 font-medium">
            Checked in on {new Date(ticket.checkIn.checkedInAt).toLocaleString()}
          </div>
        )}
      </div>
    </div>
  );
};

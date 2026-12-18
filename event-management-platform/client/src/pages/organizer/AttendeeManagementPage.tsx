import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { checkInApi } from '../../api/checkin.api';
import { eventsApi } from '../../api/events.api';
import { AttendeeItem, EventItem } from '../../types';
import { Spinner } from '../../components/common/Spinner';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { EmptyState } from '../../components/common/EmptyState';
import { Badge, TicketStatusBadge } from '../../components/common/Badge';
import { ArrowLeft, Search, Users, QrCode, BarChart2 } from 'lucide-react';

export const AttendeeManagementPage: React.FC = () => {
  const { eventId } = useParams<{ eventId: string }>();
  const [event, setEvent] = useState<EventItem | null>(null);
  const [attendees, setAttendees] = useState<AttendeeItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const fetchAttendees = async () => {
    if (!eventId) return;
    try {
      setIsLoading(true);
      setErrorMsg(null);
      const [evData, attData] = await Promise.all([
        eventsApi.getById(eventId),
        checkInApi.getAttendees(eventId),
      ]);
      setEvent(evData);
      setAttendees(attData);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load attendees list');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAttendees();
  }, [eventId]);

  if (isLoading) return <Spinner label="Loading attendee roster..." />;
  if (errorMsg || !event) return <ErrorAlert message={errorMsg || 'Event not found'} />;

  const filteredAttendees = attendees.filter(
    (a) =>
      a.attendee.name.toLowerCase().includes(search.toLowerCase()) ||
      a.attendee.email.toLowerCase().includes(search.toLowerCase()) ||
      (a.ticket?.ticketCode && a.ticket.ticketCode.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="flex flex-col gap-6">
      <Link to="/organizer/events" className="link-row inline-flex items-center gap-1 text-sm font-semibold text-slate-600 hover:text-indigo-600">
        <ArrowLeft size={16} /> Back to My Events
      </Link>

      <div className="card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">
            Attendee Roster
          </span>
          <h1 className="text-xl font-extrabold text-slate-900 mt-1">{event.title}</h1>
          <p className="text-xs text-slate-500">Total registered: {attendees.length} / {event.capacity}</p>
        </div>
        <div className="flex items-center gap-2">
          <Link to={`/organizer/events/${event.id}/summary`} className="btn btn-secondary btn-sm">
            <BarChart2 size={16} /> Metrics
          </Link>
          <Link to={`/organizer/scanner?eventId=${event.id}`} className="btn btn-primary btn-sm">
            <QrCode size={16} /> Open Scanner
          </Link>
        </div>
      </div>

      {/* Filter / Search Bar */}
      <div className="flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            className="input pl-10"
            placeholder="Search attendee by name, email, or ticket code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {filteredAttendees.length === 0 ? (
        <EmptyState
          icon={<Users size={48} className="text-slate-400" />}
          title="No Attendees Found"
          description={search ? "No attendees match your search query." : "No attendees have registered for this event yet."}
        />
      ) : (
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Attendee Name</th>
                <th>Email Address</th>
                <th>Registration Status</th>
                <th>Ticket Code</th>
                <th>Check-In Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredAttendees.map((item) => (
                <tr key={item.registrationId}>
                  <td className="font-bold text-slate-900">{item.attendee.name}</td>
                  <td className="text-slate-600">{item.attendee.email}</td>
                  <td>
                    {item.registrationStatus === 'ACTIVE' ? (
                      <Badge variant="success">Active</Badge>
                    ) : (
                      <Badge variant="danger">Cancelled</Badge>
                    )}
                  </td>
                  <td className="font-mono text-xs font-bold text-indigo-600">
                    {item.ticket?.ticketCode || 'N/A'}
                  </td>
                  <td>
                    {item.ticket?.checkIn ? (
                      <div className="flex flex-col">
                        <Badge variant="purple">Checked In</Badge>
                        <span className="text-[10px] text-slate-500 mt-0.5">
                          {new Date(item.ticket.checkIn.checkedInAt).toLocaleTimeString()}
                        </span>
                      </div>
                    ) : (
                      <TicketStatusBadge status={item.ticket?.status || 'VALID'} />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

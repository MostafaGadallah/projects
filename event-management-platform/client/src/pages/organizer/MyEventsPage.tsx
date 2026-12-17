import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { eventsApi } from '../../api/events.api';
import { EventItem } from '../../types';
import { Spinner } from '../../components/common/Spinner';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { EmptyState } from '../../components/common/EmptyState';
import { EventStatusBadge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { PlusCircle, Edit3, Send, XCircle, Users, BarChart2, QrCode } from 'lucide-react';

export const MyEventsPage: React.FC = () => {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  const fetchEvents = async () => {
    try {
      setIsLoading(true);
      setErrorMsg(null);
      const data = await eventsApi.listMyEvents();
      setEvents(data);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load your events');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  const handlePublish = async (id: string) => {
    try {
      setActionLoadingId(id);
      await eventsApi.publish(id);
      fetchEvents();
    } catch (err: any) {
      alert(err.message || 'Failed to publish event');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleCancel = async (id: string) => {
    if (!window.confirm('Are you sure you want to cancel this event? New registrations will stop and tickets will become invalid for check-in.')) return;
    try {
      setActionLoadingId(id);
      await eventsApi.cancel(id);
      fetchEvents();
    } catch (err: any) {
      alert(err.message || 'Failed to cancel event');
    } finally {
      setActionLoadingId(null);
    }
  };

  if (isLoading) return <Spinner label="Loading your managed events..." />;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">My Managed Events</h1>
          <p className="text-sm text-slate-600">Create, publish, edit, and monitor your event roster</p>
        </div>
        <Link to="/organizer/events/new" className="btn btn-primary">
          <PlusCircle size={18} /> Create Event
        </Link>
      </div>

      {errorMsg && <ErrorAlert message={errorMsg} />}

      {events.length === 0 ? (
        <EmptyState
          title="No Events Created Yet"
          description="Start organizing by creating your first draft event."
          action={
            <Link to="/organizer/events/new" className="btn btn-primary">
              Create First Event
            </Link>
          }
        />
      ) : (
        <div className="table-container">
          <table className="table data-table--events">
            <thead>
              <tr>
                <th>Event Title</th>
                <th>Category</th>
                <th>Status</th>
                <th>Start Date</th>
                <th>Active Registrations</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {events.map((e) => (
                <tr key={e.id}>
                  <td>
                    <div className="flex flex-col">
                      <Link to={`/events/${e.id}`} className="font-bold text-slate-900 hover:text-indigo-600">
                        {e.title}
                      </Link>
                      <span className="text-xs text-slate-500">{e.location}</span>
                    </div>
                  </td>
                  <td>{e.category?.name || 'General'}</td>
                  <td><EventStatusBadge status={e.status} /></td>
                  <td className="text-xs">{new Date(e.startDate).toLocaleString()}</td>
                  <td className="font-semibold">{e.activeRegistrationsCount || 0} / {e.capacity}</td>
                  <td>
                    <div className="flex items-center gap-2 flex-wrap">
                      {e.status === 'DRAFT' && (
                        <Button
                          variant="primary"
                          size="sm"
                          isLoading={actionLoadingId === e.id}
                          onClick={() => handlePublish(e.id)}
                        >
                          <Send size={14} /> Publish
                        </Button>
                      )}

                      <Link to={`/organizer/events/${e.id}/edit`} className="btn btn-secondary btn-sm">
                        <Edit3 size={14} /> Edit
                      </Link>

                      <Link to={`/organizer/events/${e.id}/attendees`} className="btn btn-secondary btn-sm">
                        <Users size={14} /> Attendees
                      </Link>

                      <Link to={`/organizer/events/${e.id}/summary`} className="btn btn-secondary btn-sm">
                        <BarChart2 size={14} /> Metrics
                      </Link>

                      {e.status === 'PUBLISHED' && (
                        <Button
                          variant="danger"
                          size="sm"
                          isLoading={actionLoadingId === e.id}
                          onClick={() => handleCancel(e.id)}
                        >
                          <XCircle size={14} /> Cancel
                        </Button>
                      )}
                    </div>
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

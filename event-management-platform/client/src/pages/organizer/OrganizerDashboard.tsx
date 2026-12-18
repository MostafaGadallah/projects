import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { eventsApi } from '../../api/events.api';
import { EventItem } from '../../types';
import { Spinner } from '../../components/common/Spinner';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { EventStatusBadge } from '../../components/common/Badge';
import { Calendar, PlusCircle, QrCode, Users, CheckCircle2, ArrowRight } from 'lucide-react';

export const OrganizerDashboard: React.FC = () => {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        setIsLoading(true);
        setErrorMsg(null);
        const data = await eventsApi.listMyEvents();
        setEvents(data);
      } catch (err: any) {
        setErrorMsg(err.message || 'Failed to load organizer metrics');
      } finally {
        setIsLoading(false);
      }
    };
    fetchDashboard();
  }, []);

  if (isLoading) return <Spinner label="Loading organizer dashboard..." />;

  const publishedCount = events.filter((e) => e.status === 'PUBLISHED').length;
  const draftCount = events.filter((e) => e.status === 'DRAFT').length;
  const totalRegistrations = events.reduce((acc, e) => acc + (e.activeRegistrationsCount || 0), 0);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Organizer Dashboard</h1>
          <p className="text-sm text-slate-600">Overview of your events, registrations, and check-in metrics</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/organizer/scanner" className="btn btn-secondary">
            <QrCode size={18} /> Check-In Scanner
          </Link>
          <Link to="/organizer/events/new" className="btn btn-primary">
            <PlusCircle size={18} /> Create New Event
          </Link>
        </div>
      </div>

      {errorMsg && <ErrorAlert message={errorMsg} />}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card p-5 border-l-4 border-l-indigo-600">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Total Events</span>
            <Calendar size={20} className="text-indigo-600" />
          </div>
          <span className="text-3xl font-extrabold text-slate-900">{events.length}</span>
        </div>

        <div className="card p-5 border-l-4 border-l-emerald-500">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Published Events</span>
            <CheckCircle2 size={20} className="text-emerald-500" />
          </div>
          <span className="text-3xl font-extrabold text-slate-900">{publishedCount}</span>
        </div>

        <div className="card p-5 border-l-4 border-l-amber-500">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Draft Events</span>
            <Calendar size={20} className="text-amber-500" />
          </div>
          <span className="text-3xl font-extrabold text-slate-900">{draftCount}</span>
        </div>

        <div className="card p-5 border-l-4 border-l-sky-500">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Total Active Registrations</span>
            <Users size={20} className="text-sky-500" />
          </div>
          <span className="text-3xl font-extrabold text-slate-900">{totalRegistrations}</span>
        </div>
      </div>

      {/* Recent Events Table / List */}
      <div className="card p-6 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-slate-900">Your Managed Events</h3>
          <Link to="/organizer/events" className="text-xs font-bold text-indigo-600 hover:underline flex items-center gap-1">
            View All Events <ArrowRight size={14} />
          </Link>
        </div>

        {events.length === 0 ? (
          <p className="text-sm text-slate-500 py-4 text-center">No events created yet. Click "Create New Event" to get started.</p>
        ) : (
          <div className="table-container">
            <table className="table data-table--events">
              <thead>
                <tr>
                  <th>Event Title</th>
                  <th>Category</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th>Registrations</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {events.slice(0, 5).map((e) => (
                  <tr key={e.id}>
                    <td className="font-bold text-slate-900">{e.title}</td>
                    <td>{e.category?.name || 'General'}</td>
                    <td><EventStatusBadge status={e.status} /></td>
                    <td className="text-xs">{new Date(e.startDate).toLocaleDateString()}</td>
                    <td className="font-semibold">{e.activeRegistrationsCount || 0} / {e.capacity}</td>
                    <td>
                      <div className="flex items-center gap-2">
                        <Link to={`/organizer/events/${e.id}/summary`} className="btn btn-secondary btn-sm">
                          Metrics
                        </Link>
                        <Link to={`/organizer/events/${e.id}/attendees`} className="btn btn-primary btn-sm">
                          Attendees
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

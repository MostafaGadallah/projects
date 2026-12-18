import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { checkInApi } from '../../api/checkin.api';
import { CheckInSummary } from '../../types';
import { Spinner } from '../../components/common/Spinner';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { ArrowLeft, Users, CheckCircle2, Clock, QrCode, BarChart3 } from 'lucide-react';

export const CheckInSummaryPage: React.FC = () => {
  const { eventId } = useParams<{ eventId: string }>();
  const [summary, setSummary] = useState<CheckInSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchSummary = async () => {
    if (!eventId) return;
    try {
      setIsLoading(true);
      setErrorMsg(null);
      const data = await checkInApi.getSummary(eventId);
      setSummary(data);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load check-in summary metrics');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSummary();
  }, [eventId]);

  if (isLoading) return <Spinner label="Calculating live attendance metrics..." />;
  if (errorMsg || !summary) return <ErrorAlert message={errorMsg || 'Event not found'} />;

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto' }} className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <Link to="/organizer/events" className="link-row inline-flex items-center gap-1 text-sm font-semibold text-slate-600 hover:text-indigo-600">
          <ArrowLeft size={16} /> Back to My Events
        </Link>
        <Link to={`/organizer/scanner?eventId=${eventId}`} className="btn btn-primary btn-sm">
          <QrCode size={16} /> Open Check-In Portal
        </Link>
      </div>

      <div className="card p-8 flex flex-col gap-6">
        <div className="border-b border-slate-200 pb-4">
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded">
            Live Attendance Metrics
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900 mt-2">{summary.eventTitle}</h1>
        </div>

        {/* Occupancy Progress Meter */}
        <div className="bg-slate-50 p-6 rounded-xl border border-slate-200 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-slate-700">Check-In Progress Rate</span>
            <span className="text-xl font-extrabold text-indigo-600">{summary.occupancyRate}%</span>
          </div>
          <div className="w-full bg-slate-200 h-4 rounded-full overflow-hidden">
            <div
              className="bg-indigo-600 h-full transition-all duration-500"
              style={{ width: `${Math.min(100, summary.occupancyRate)}%` }}
            />
          </div>
          <span className="text-xs text-slate-500 text-right">
            {summary.checkedIn} checked in out of {summary.activeRegistrations} active registrations
          </span>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="card p-5 border-l-4 border-l-purple-600 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-slate-500 uppercase block">Checked-In Attendees</span>
              <span className="text-3xl font-extrabold text-slate-900">{summary.checkedIn}</span>
            </div>
            <CheckCircle2 size={32} className="text-purple-600" />
          </div>

          <div className="card p-5 border-l-4 border-l-amber-500 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-slate-500 uppercase block">Awaiting Check-In</span>
              <span className="text-3xl font-extrabold text-slate-900">{summary.notCheckedIn}</span>
            </div>
            <Clock size={32} className="text-amber-500" />
          </div>

          <div className="card p-5 border-l-4 border-l-indigo-600 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-slate-500 uppercase block">Active Registrations</span>
              <span className="text-3xl font-extrabold text-slate-900">{summary.activeRegistrations}</span>
            </div>
            <Users size={32} className="text-indigo-600" />
          </div>

          <div className="card p-5 border-l-4 border-l-slate-400 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-slate-500 uppercase block">Max Total Capacity</span>
              <span className="text-3xl font-extrabold text-slate-900">{summary.capacity}</span>
            </div>
            <BarChart3 size={32} className="text-slate-500" />
          </div>
        </div>

        <div className="flex gap-2 justify-end pt-4 border-t border-slate-200">
          <Link to={`/organizer/events/${eventId}/attendees`} className="btn btn-secondary">
            View Attendee List
          </Link>
        </div>
      </div>
    </div>
  );
};

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { eventsApi } from '../../api/events.api';
import { categoriesApi } from '../../api/categories.api';
import { EventItem, Category, PaginatedResult } from '../../types';
import { Spinner } from '../../components/common/Spinner';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { EmptyState } from '../../components/common/EmptyState';
import { EventStatusBadge } from '../../components/common/Badge';
import { Search, MapPin, Calendar, Users, Filter, ChevronLeft, ChevronRight } from 'lucide-react';

export const EventsPage: React.FC = () => {
  const [eventsResult, setEventsResult] = useState<PaginatedResult<EventItem> | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Filter States
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [page, setPage] = useState(1);

  const fetchEvents = async () => {
    try {
      setIsLoading(true);
      setErrorMsg(null);
      const data = await eventsApi.listPublic({
        page,
        limit: 6,
        search: search || undefined,
        categoryId: selectedCategory || undefined,
      });
      setEventsResult(data);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to fetch events');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const fetchCats = async () => {
      try {
        const cats = await categoriesApi.list();
        setCategories(cats);
      } catch (err) {
        // Fallback silently
      }
    };
    fetchCats();
  }, []);

  useEffect(() => {
    fetchEvents();
  }, [page, selectedCategory]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchEvents();
  };

  return (
    <div className="flex flex-col gap-8">
      {/* Hero Banner */}
      <div
        className="card p-8 text-white relative overflow-hidden"
        style={{
          background: 'linear-gradient(135deg, #4f46e5 0%, #3730a3 100%)',
          borderRadius: '1rem',
        }}
      >
        <div style={{ maxWidth: '640px' }}>
          <h1 style={{ color: '#ffffff', fontSize: '2.25rem', fontWeight: 800, marginBottom: '0.75rem' }}>
            Discover Extraordinary Events
          </h1>
          <p style={{ color: '#e0e7ff', fontSize: '1.125rem', marginBottom: '1.5rem' }}>
            Browse conferences, workshops, and tech summits. Register instantly and access your digital QR tickets.
          </p>
        </div>

        {/* Search Bar */}
        <form onSubmit={handleSearchSubmit} className="flex gap-2 max-w-xl">
          <div style={{ position: 'relative', flex: 1 }}>
            <Search
              size={18}
              style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }}
            />
            <input
              type="text"
              className="input"
              style={{ paddingLeft: '2.75rem', height: '3rem', fontSize: '1rem' }}
              placeholder="Search by title, topic, or location..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-secondary btn-lg" style={{ height: '3rem' }}>
            Search
          </button>
        </form>
      </div>

      {/* Category Pills Filter */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        <button
          onClick={() => {
            setSelectedCategory('');
            setPage(1);
          }}
          className={`btn btn-sm ${selectedCategory === '' ? 'btn-primary' : 'btn-secondary'}`}
        >
          All Categories
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => {
              setSelectedCategory(cat.id);
              setPage(1);
            }}
            className={`btn btn-sm ${selectedCategory === cat.id ? 'btn-primary' : 'btn-secondary'}`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {errorMsg && <ErrorAlert message={errorMsg} />}

      {/* Events Grid */}
      {isLoading ? (
        <Spinner label="Loading published events..." />
      ) : !eventsResult || eventsResult.items.length === 0 ? (
        <EmptyState
          title="No Published Events Found"
          description="We couldn't find any events matching your search filters. Try clearing your filters or check back later."
        />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {eventsResult.items.map((event) => {
              const startDateFormatted = new Date(event.startDate).toLocaleDateString('en-US', {
                weekday: 'short',
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              });

              const isFull = (event.availableCapacity || 0) <= 0;

              return (
                <div key={event.id} className="card card-interactive flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2 py-1 rounded">
                        {event.category?.name || 'General'}
                      </span>
                      <EventStatusBadge status={event.status} />
                    </div>

                    <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.5rem' }}>
                      {event.title}
                    </h3>

                    <p className="text-sm text-slate-600 line-clamp-2 mb-4" style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {event.description}
                    </p>

                    <div className="flex flex-col gap-2 text-xs text-slate-500 mb-4 border-t border-b border-slate-100 py-3">
                      <div className="flex items-center gap-2">
                        <Calendar size={14} className="text-indigo-500" />
                        <span>{startDateFormatted}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin size={14} className="text-rose-500" />
                        <span>{event.location}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Users size={14} className="text-emerald-500" />
                        <span>
                          {isFull ? (
                            <strong className="text-rose-600">Event Full ({event.capacity}/{event.capacity})</strong>
                          ) : (
                            <span>{event.availableCapacity} seats left of {event.capacity}</span>
                          )}
                        </span>
                      </div>
                    </div>
                  </div>

                  <Link to={`/events/${event.id}`} className="btn btn-outline w-full text-center">
                    View Details & Register
                  </Link>
                </div>
              );
            })}
          </div>

          {/* Pagination */}
          {eventsResult.pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-4 mt-6">
              <button
                className="btn btn-secondary btn-sm"
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
              >
                <ChevronLeft size={16} /> Previous
              </button>
              <span className="text-sm font-semibold text-slate-600">
                Page {eventsResult.pagination.page} of {eventsResult.pagination.totalPages}
              </span>
              <button
                className="btn btn-secondary btn-sm"
                disabled={page >= eventsResult.pagination.totalPages}
                onClick={() => setPage(page + 1)}
              >
                Next <ChevronRight size={16} />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

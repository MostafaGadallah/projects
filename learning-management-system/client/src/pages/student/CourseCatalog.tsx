import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { courseApi } from '../../api/course.api';
import { categoryApi } from '../../api/category.api';
import { enrollmentApi } from '../../api/enrollment.api';
import { Course, Category } from '../../types';
import { Spinner } from '../../components/Spinner';
import { Alert } from '../../components/Alert';
import { useAuth } from '../../context/AuthContext';
import { Search, Filter, BookOpen, ArrowRight } from 'lucide-react';

export const CourseCatalog: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [courses, setCourses] = useState<Course[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [enrollingId, setEnrollingId] = useState<string | null>(null);

  const fetchCourses = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await courseApi.getCourses({
        page,
        limit: 9,
        search: search || undefined,
        categoryId: selectedCategory || undefined,
        isPublished: true,
      });
      setCourses(data.items);
      if (data.pagination) {
        setTotalPages(data.pagination.totalPages);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load courses');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    categoryApi.getAll().then(setCategories).catch(console.error);
  }, []);

  useEffect(() => {
    fetchCourses();
  }, [page, selectedCategory]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchCourses();
  };

  const handleEnroll = async (courseId: string) => {
    if (!user) {
      navigate('/login');
      return;
    }
    setEnrollingId(courseId);
    try {
      await enrollmentApi.enroll(courseId);
      navigate(`/student/courses/${courseId}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Enrollment failed');
    } finally {
      setEnrollingId(null);
    }
  };

  return (
    <div>
      <div style={{ marginBottom: '2rem' }}>
        <h1>Course Catalog</h1>
        <p className="text-muted">Explore high-quality courses taught by expert instructors.</p>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}

      {/* Filter and Search Controls */}
      <div className="glass-card" style={{ marginBottom: '2rem', padding: '1.25rem' }}>
        <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: '240px', position: 'relative' }}>
            <input
              type="text"
              className="form-input"
              placeholder="Search courses by title or keyword..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: '2.5rem' }}
            />
            <Search size={18} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          </div>

          <div style={{ minWidth: '200px' }}>
            <select
              className="form-select"
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <button type="submit" className="btn btn-primary">
            <Filter size={18} />
            <span>Search</span>
          </button>
        </form>
      </div>

      {loading ? (
        <Spinner label="Searching courses..." />
      ) : courses.length === 0 ? (
        <div className="glass-card" style={{ textAlign: 'center', padding: '3rem 1.5rem' }}>
          <BookOpen size={48} className="text-muted" style={{ marginBottom: '1rem' }} />
          <h3>No courses found</h3>
          <p className="text-muted">Try adjusting your search terms or category filters.</p>
        </div>
      ) : (
        <>
          <div className="cards-grid">
            {courses.map((course) => (
              <div key={course.id} className="glass-card interactive" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                    <span className="badge badge-primary">{course.category?.name || 'Category'}</span>
                    <span className="text-muted" style={{ fontSize: '0.8rem' }}>
                      {course._count?.lessons || 0} Lessons
                    </span>
                  </div>

                  <h3 style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>{course.title}</h3>
                  <p className="text-muted" style={{ fontSize: '0.85rem', marginBottom: '1rem', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                    {course.description}
                  </p>
                </div>

                <div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
                    Instructor: {course.instructor?.name || 'Expert Instructor'}
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <Link to={`/courses/${course.id}`} className="btn btn-secondary btn-sm" style={{ flex: 1 }}>
                      Details
                    </Link>
                    {user?.role === 'STUDENT' && (
                      <button
                        onClick={() => handleEnroll(course.id)}
                        className="btn btn-primary btn-sm"
                        style={{ flex: 1 }}
                        disabled={enrollingId === course.id}
                      >
                        {enrollingId === course.id ? 'Enrolling...' : 'Enroll'}
                        <ArrowRight size={16} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', marginTop: '2rem' }}>
              <button
                className="btn btn-secondary btn-sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>
              <span className="text-muted" style={{ alignSelf: 'center', fontSize: '0.9rem', padding: '0 0.5rem' }}>
                Page {page} of {totalPages}
              </span>
              <button
                className="btn btn-secondary btn-sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

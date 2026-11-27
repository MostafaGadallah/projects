import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { courseApi } from '../../api/course.api';
import { lessonApi } from '../../api/lesson.api';
import { progressApi } from '../../api/progress.api';
import { assignmentApi } from '../../api/assignment.api';
import { quizApi } from '../../api/quiz.api';
import { Course, Lesson, CourseProgress, Assignment, Quiz } from '../../types';
import { Spinner } from '../../components/Spinner';
import { Alert } from '../../components/Alert';
import { CheckCircle, Circle, BookOpen, FileText, HelpCircle, ArrowLeft, ArrowRight } from 'lucide-react';

export const CoursePlayer: React.FC = () => {
  const { courseId } = useParams<{ courseId: string }>();

  const [course, setCourse] = useState<Course | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [progress, setProgress] = useState<CourseProgress | null>(null);

  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);

  const [activeTab, setActiveTab] = useState<'lesson' | 'assignments' | 'quizzes'>('lesson');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingProgress, setUpdatingProgress] = useState(false);

  useEffect(() => {
    if (!courseId) return;

    const loadCourseData = async () => {
      setLoading(true);
      setError(null);
      try {
        const [courseRes, lessonsRes, progressRes, assignmentsRes, quizzesRes] = await Promise.all([
          courseApi.getCourseById(courseId),
          lessonApi.getLessonsForCourse(courseId),
          progressApi.getCourseProgress(courseId),
          assignmentApi.getAssignmentsForCourse(courseId),
          quizApi.getQuizzesForCourse(courseId),
        ]);

        setCourse(courseRes);
        setLessons(lessonsRes);
        setProgress(progressRes);
        setAssignments(assignmentsRes);
        setQuizzes(quizzesRes);

        if (lessonsRes.length > 0) {
          setActiveLesson(lessonsRes[0] || null);
        }
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Failed to load course player');
      } finally {
        setLoading(false);
      }
    };

    loadCourseData();
  }, [courseId]);

  const handleMarkComplete = async () => {
    if (!activeLesson || !courseId) return;
    setUpdatingProgress(true);
    try {
      const res = await progressApi.markLessonProgress(activeLesson.id, true);
      setProgress(res.courseProgress);

      // Advance to next lesson if available
      const currentIndex = lessons.findIndex((l) => l.id === activeLesson.id);
      if (currentIndex !== -1 && currentIndex < lessons.length - 1) {
        setActiveLesson(lessons[currentIndex + 1] || null);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update lesson progress');
    } finally {
      setUpdatingProgress(false);
    }
  };

  if (loading) return <Spinner label="Loading learning workspace..." />;
  if (error || !course) return <Alert type="error" message={error || 'Course learning data unavailable'} />;

  const isCurrentCompleted = activeLesson && progress?.completedLessonIds?.includes(activeLesson.id);

  return (
    <div>
      {/* Back Header & Overall Course Progress */}
      <div style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <Link to="/student/enrollments" className="btn btn-secondary btn-sm" style={{ marginBottom: '0.5rem' }}>
            <ArrowLeft size={16} />
            <span>My Courses</span>
          </Link>
          <h2>{course.title}</h2>
        </div>

        <div className="glass-card" style={{ padding: '0.75rem 1.25rem', minWidth: '260px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '0.4rem', fontWeight: 600 }}>
            <span>Course Progress</span>
            <span className="text-accent">{progress ? Math.round(progress.percentComplete) : 0}%</span>
          </div>
          <div className="progress-container">
            <div className="progress-bar" style={{ width: `${progress ? progress.percentComplete : 0}%` }} />
          </div>
        </div>
      </div>

      {/* Main Split Player Layout */}
      <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: '1.5rem', alignItems: 'start' }}>
        {/* Left Navigation Sidebar */}
        <div className="glass-card" style={{ padding: '1rem' }}>
          <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
            <button
              onClick={() => setActiveTab('lesson')}
              className={`btn btn-sm ${activeTab === 'lesson' ? 'btn-primary' : 'btn-secondary'}`}
              style={{ flex: 1 }}
            >
              Lessons ({lessons.length})
            </button>
            <button
              onClick={() => setActiveTab('assignments')}
              className={`btn btn-sm ${activeTab === 'assignments' ? 'btn-primary' : 'btn-secondary'}`}
              style={{ flex: 1 }}
            >
              Tasks ({assignments.length})
            </button>
            <button
              onClick={() => setActiveTab('quizzes')}
              className={`btn btn-sm ${activeTab === 'quizzes' ? 'btn-primary' : 'btn-secondary'}`}
              style={{ flex: 1 }}
            >
              Quizzes ({quizzes.length})
            </button>
          </div>

          {activeTab === 'lesson' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              {lessons.map((lesson, index) => {
                const isCompleted = progress?.completedLessonIds?.includes(lesson.id);
                const isActive = activeLesson?.id === lesson.id;
                return (
                  <button
                    key={lesson.id}
                    onClick={() => setActiveLesson(lesson)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.75rem',
                      padding: '0.75rem',
                      borderRadius: 'var(--radius-md)',
                      background: isActive ? 'var(--primary-light)' : 'transparent',
                      border: isActive ? '1px solid var(--border-highlight)' : '1px solid transparent',
                      color: isActive ? 'var(--primary)' : 'var(--text-main)',
                      textAlign: 'left',
                      cursor: 'pointer',
                      fontSize: '0.9rem',
                    }}
                  >
                    {isCompleted ? (
                      <CheckCircle size={18} className="text-success" />
                    ) : (
                      <Circle size={18} className="text-muted" />
                    )}
                    <span style={{ flex: 1, fontWeight: isActive ? 600 : 400 }}>
                      {index + 1}. {lesson.title}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Main Content Viewer */}
        <div className="glass-card">
          {activeTab === 'lesson' && activeLesson ? (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem' }}>
                <div>
                  <span className="text-muted" style={{ fontSize: '0.85rem' }}>Lesson Content</span>
                  <h3>{activeLesson.title}</h3>
                </div>

                <button
                  onClick={handleMarkComplete}
                  className={`btn ${isCurrentCompleted ? 'btn-secondary' : 'btn-primary'}`}
                  disabled={updatingProgress}
                >
                  <CheckCircle size={18} />
                  <span>{isCurrentCompleted ? 'Completed ✓' : updatingProgress ? 'Saving...' : 'Mark as Complete'}</span>
                </button>
              </div>

              <div style={{ fontSize: '1rem', lineHeight: '1.8', color: 'var(--text-main)', whiteSpace: 'pre-line' }}>
                {activeLesson.content}
              </div>
            </div>
          ) : activeTab === 'assignments' ? (
            <div>
              <h3 style={{ marginBottom: '1rem' }}>Course Assignments</h3>
              {assignments.length === 0 ? (
                <p className="text-muted">No assignments created for this course.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {assignments.map((asgn) => (
                    <div key={asgn.id} style={{ padding: '1rem', background: 'var(--bg-input)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <h4>{asgn.title}</h4>
                        <p className="text-muted" style={{ fontSize: '0.85rem' }}>{asgn.description}</p>
                        <span className="badge badge-secondary" style={{ marginTop: '0.5rem' }}>Max Score: {asgn.maxPoints} pts</span>
                      </div>
                      <Link to={`/student/assignments/${asgn.id}`} className="btn btn-primary btn-sm">
                        View Assignment
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : activeTab === 'quizzes' ? (
            <div>
              <h3 style={{ marginBottom: '1rem' }}>Course Quizzes</h3>
              {quizzes.length === 0 ? (
                <p className="text-muted">No quizzes created for this course.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {quizzes.map((qz) => (
                    <div key={qz.id} style={{ padding: '1rem', background: 'var(--bg-input)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <h4>{qz.title}</h4>
                        <p className="text-muted" style={{ fontSize: '0.85rem' }}>{qz.description || 'Interactive Knowledge Check'}</p>
                        <span className="badge badge-warning" style={{ marginTop: '0.5rem' }}>Passing Score: {qz.passingScore}%</span>
                      </div>
                      <Link to={`/student/quizzes/${qz.id}`} className="btn btn-primary btn-sm">
                        Start Quiz
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <p className="text-muted">Select a lesson to start learning.</p>
          )}
        </div>
      </div>
    </div>
  );
};

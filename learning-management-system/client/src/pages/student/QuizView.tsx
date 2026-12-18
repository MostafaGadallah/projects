import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { quizApi } from '../../api/quiz.api';
import { Quiz, QuizAttempt } from '../../types';
import { Spinner } from '../../components/Spinner';
import { Alert } from '../../components/Alert';
import { HelpCircle, CheckCircle, XCircle, ArrowLeft, Award } from 'lucide-react';

export const QuizView: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [attemptResult, setAttemptResult] = useState<QuizAttempt | null>(null);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    quizApi
      .getQuizDetails(id)
      .then(setQuiz)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  const handleOptionChange = (questionId: string, option: string) => {
    setSelectedAnswers((prev) => ({
      ...prev,
      [questionId]: option,
    }));
  };

  const handleSubmitQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !quiz) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await quizApi.submitQuizAttempt(id, selectedAnswers);
      setAttemptResult(res);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Quiz evaluation failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Spinner label="Preparing quiz questions..." />;
  if (error || !quiz) return <Alert type="error" message={error || 'Quiz data unavailable'} />;

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto' }}>
      <button onClick={() => navigate(-1)} className="btn btn-secondary btn-sm" style={{ marginBottom: '1.5rem' }}>
        <ArrowLeft size={16} />
        <span>Back to Course</span>
      </button>

      {/* Result Card overlay upon attempt completion */}
      {attemptResult ? (
        <div className="glass-card" style={{ textAlign: 'center', padding: '3rem 2rem' }}>
          <div style={{ display: 'inline-flex', padding: '1rem', background: attemptResult.isPassed ? 'rgba(16, 185, 129, 0.15)' : 'rgba(244, 63, 94, 0.15)', borderRadius: 'var(--radius-full)', color: attemptResult.isPassed ? 'var(--accent-emerald)' : 'var(--accent-rose)', marginBottom: '1rem' }}>
            {attemptResult.isPassed ? <Award size={48} /> : <XCircle size={48} />}
          </div>

          <h2>{attemptResult.isPassed ? 'Congratulations! Quiz Passed' : 'Quiz Attempt Complete'}</h2>
          <p className="text-muted" style={{ margin: '0.5rem 0 1.5rem' }}>
            {attemptResult.isPassed
              ? `You passed with a score of ${attemptResult.percentage}% (Required: ${quiz.passingScore}%).`
              : `You scored ${attemptResult.percentage}%. The passing threshold is ${quiz.passingScore}%.`}
          </p>

          <div style={{ display: 'inline-flex', gap: '2rem', background: 'var(--bg-input)', padding: '1rem 2rem', borderRadius: 'var(--radius-md)', marginBottom: '2rem' }}>
            <div>
              <span className="text-muted" style={{ fontSize: '0.8rem', display: 'block' }}>Score Achieved</span>
              <strong>{attemptResult.score} / {attemptResult.maxScore} pts</strong>
            </div>
            <div style={{ borderLeft: '1px solid var(--border-color)', paddingLeft: '2rem' }}>
              <span className="text-muted" style={{ fontSize: '0.8rem', display: 'block' }}>Status</span>
              <span className={`badge ${attemptResult.isPassed ? 'badge-success' : 'badge-danger'}`}>
                {attemptResult.isPassed ? 'PASSED' : 'FAILED'}
              </span>
            </div>
          </div>

          <div>
            <button onClick={() => setAttemptResult(null)} className="btn btn-secondary" style={{ marginRight: '1rem' }}>
              Retake Quiz
            </button>
            <button onClick={() => navigate(-1)} className="btn btn-primary">
              Continue Course
            </button>
          </div>
        </div>
      ) : (
        <div className="glass-card">
          <div style={{ marginBottom: '1.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--primary-text)', marginBottom: '0.25rem' }}>
              <HelpCircle size={22} />
              <span className="badge badge-warning">Passing Threshold: {quiz.passingScore}%</span>
            </div>
            <h2>{quiz.title}</h2>
            {quiz.description && <p className="text-muted" style={{ marginTop: '0.5rem' }}>{quiz.description}</p>}
          </div>

          <form onSubmit={handleSubmitQuiz}>
            {quiz.questions && quiz.questions.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem', marginBottom: '2rem' }}>
                {quiz.questions.map((q, idx) => (
                  <div key={q.id} style={{ padding: '1.25rem', background: 'var(--bg-input)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                    <div style={{ fontWeight: 600, fontSize: '1rem', marginBottom: '1rem', display: 'flex', justifyContent: 'space-between' }}>
                      <span>Q{idx + 1}. {q.questionText}</span>
                      <span className="text-muted" style={{ fontSize: '0.85rem' }}>({q.points} pts)</span>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                      {q.options.map((opt, optIdx) => (
                        <label
                          key={optIdx}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.75rem',
                            padding: '0.65rem 1rem',
                            borderRadius: 'var(--radius-sm)',
                            background: selectedAnswers[q.id] === opt ? 'var(--primary-light)' : 'rgba(255, 255, 255, 0.03)',
                            border: selectedAnswers[q.id] === opt ? '1px solid var(--border-highlight)' : '1px solid transparent',
                            cursor: 'pointer',
                            fontSize: '0.9rem',
                          }}
                        >
                          <input
                            type="radio"
                            style={{ width: 18, height: 18, accentColor: 'var(--primary)' }}
                            name={`question-${q.id}`}
                            value={opt}
                            checked={selectedAnswers[q.id] === opt}
                            onChange={() => handleOptionChange(q.id, opt)}
                          />
                          <span>{opt}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted" style={{ marginBottom: '1.5rem' }}>No questions have been configured for this quiz yet.</p>
            )}

            {quiz.questions && quiz.questions.length > 0 && (
              <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submitting}>
                <CheckCircle size={18} />
                <span>{submitting ? 'Evaluating Quiz Answers...' : 'Submit Quiz Attempt'}</span>
              </button>
            )}
          </form>
        </div>
      )}
    </div>
  );
};

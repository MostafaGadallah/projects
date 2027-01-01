import React, { useEffect, useState } from 'react';
import { quizApi } from '../../api/quiz.api';
import { Quiz, Question } from '../../types';
import { Spinner } from '../../components/Spinner';
import { Alert } from '../../components/Alert';
import { PlusCircle, HelpCircle, X, CheckCircle } from 'lucide-react';

export const QuizManager: React.FC<{ courseId: string }> = ({ courseId }) => {
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Add Quiz State
  const [isAddQuizModalOpen, setIsAddQuizModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [passingScore, setPassingScore] = useState(70);
  const [savingQuiz, setSavingQuiz] = useState(false);

  // Add Question State
  const [selectedQuiz, setSelectedQuiz] = useState<Quiz | null>(null);
  const [questionText, setQuestionText] = useState('');
  const [opt1, setOpt1] = useState('');
  const [opt2, setOpt2] = useState('');
  const [opt3, setOpt3] = useState('');
  const [opt4, setOpt4] = useState('');
  const [correctAnswer, setCorrectAnswer] = useState('');
  const [points, setPoints] = useState(10);
  const [savingQuestion, setSavingQuestion] = useState(false);

  const fetchQuizzes = async () => {
    setLoading(true);
    try {
      const data = await quizApi.getQuizzesForCourse(courseId);
      setQuizzes(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load quizzes');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQuizzes();
  }, [courseId]);

  const handleCreateQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingQuiz(true);
    setError(null);
    try {
      const created = await quizApi.createQuiz(courseId, { title, description, passingScore });
      setQuizzes((prev) => [created, ...prev]);
      setIsAddQuizModalOpen(false);
      setTitle('');
      setDescription('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create quiz');
    } finally {
      setSavingQuiz(false);
    }
  };

  const handleAddQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedQuiz) return;
    setSavingQuestion(true);
    setError(null);
    try {
      const options = [opt1, opt2, opt3, opt4].filter(Boolean);
      await quizApi.addQuestion(selectedQuiz.id, {
        questionText,
        options,
        correctAnswer,
        points,
      });
      setSelectedQuiz(null);
      setQuestionText('');
      setOpt1('');
      setOpt2('');
      setOpt3('');
      setOpt4('');
      setCorrectAnswer('');
      fetchQuizzes();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to add question');
    } finally {
      setSavingQuestion(false);
    }
  };

  if (loading) return <Spinner label="Loading quizzes..." />;

  return (
    <div className="glass-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h3>Course Quizzes & Questions</h3>
          <p className="text-muted" style={{ fontSize: '0.85rem' }}>Author quizzes and multiple-choice questions with answer keys.</p>
        </div>

        <button onClick={() => setIsAddQuizModalOpen(true)} className="btn btn-primary btn-sm">
          <PlusCircle size={16} />
          <span>New Quiz</span>
        </button>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        {quizzes.length === 0 ? (
          <p className="text-muted" style={{ textAlign: 'center', padding: '1.5rem' }}>
            No quizzes created for this course yet.
          </p>
        ) : (
          quizzes.map((qz) => (
            <div
              key={qz.id}
              style={{
                padding: '1rem',
                background: 'var(--bg-input)',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-color)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div>
                <h4>{qz.title}</h4>
                <p className="text-muted" style={{ fontSize: '0.85rem' }}>{qz.description || 'Knowledge Check'}</p>
                <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                  <span className="badge badge-warning">Passing Threshold: {qz.passingScore}%</span>
                  <span className="badge badge-secondary">Questions: {qz._count?.questions || 0}</span>
                </div>
              </div>

              <button onClick={() => setSelectedQuiz(qz)} className="btn btn-secondary btn-sm">
                <PlusCircle size={14} />
                <span>Add Question</span>
              </button>
            </div>
          ))
        )}
      </div>

      {/* Add Quiz Modal */}
      {isAddQuizModalOpen && (
        <div className="modal-backdrop">
          <div className="modal-content">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3>Create Quiz</h3>
              <button onClick={() => setIsAddQuizModalOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateQuiz}>
              <div className="form-group">
                <label htmlFor="quizmanager-quiz-title" className="form-label">Quiz Title</label>
                <input id="quizmanager-quiz-title"
                  type="text"
                  className="form-input"
                  required
                  placeholder="e.g. Express & HTTP Fundamentals Check"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="quizmanager-passing-threshold-percentage" className="form-label">Passing Threshold Percentage (%)</label>
                <input id="quizmanager-passing-threshold-percentage"
                  type="number"
                  className="form-input"
                  required
                  min={0}
                  max={100}
                  value={passingScore}
                  onChange={(e) => setPassingScore(parseInt(e.target.value, 10))}
                />
              </div>

              <div className="form-group">
                <label htmlFor="quizmanager-description-optional" className="form-label">Description (Optional)</label>
                <textarea id="quizmanager-description-optional"
                  className="form-textarea"
                  placeholder="Overview of topics tested in this quiz..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
                <button type="button" onClick={() => setIsAddQuizModalOpen(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingQuiz}>
                  {savingQuiz ? 'Creating...' : 'Create Quiz'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Question Modal */}
      {selectedQuiz && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: '600px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3>Add Question to "{selectedQuiz.title}"</h3>
              <button onClick={() => setSelectedQuiz(null)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleAddQuestion}>
              <div className="form-group">
                <label htmlFor="quizmanager-question-text" className="form-label">Question Text</label>
                <input id="quizmanager-question-text"
                  type="text"
                  className="form-input"
                  required
                  placeholder="e.g. Which status code represents Unauthorized?"
                  value={questionText}
                  onChange={(e) => setQuestionText(e.target.value)}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div className="form-group">
                  <label htmlFor="quizmanager-option-a" className="form-label">Option A</label>
                  <input id="quizmanager-option-a" type="text" className="form-input" required placeholder="Option A text" value={opt1} onChange={(e) => setOpt1(e.target.value)} />
                </div>
                <div className="form-group">
                  <label htmlFor="quizmanager-option-b" className="form-label">Option B</label>
                  <input id="quizmanager-option-b" type="text" className="form-input" required placeholder="Option B text" value={opt2} onChange={(e) => setOpt2(e.target.value)} />
                </div>
                <div className="form-group">
                  <label htmlFor="quizmanager-option-c" className="form-label">Option C</label>
                  <input id="quizmanager-option-c" type="text" className="form-input" placeholder="Option C text (optional)" value={opt3} onChange={(e) => setOpt3(e.target.value)} />
                </div>
                <div className="form-group">
                  <label htmlFor="quizmanager-option-d" className="form-label">Option D</label>
                  <input id="quizmanager-option-d" type="text" className="form-input" placeholder="Option D text (optional)" value={opt4} onChange={(e) => setOpt4(e.target.value)} />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="quizmanager-secret-correct-answer-string-must-match-" className="form-label">Secret Correct Answer String (Must match an option exactly)</label>
                <input id="quizmanager-secret-correct-answer-string-must-match-"
                  type="text"
                  className="form-input"
                  required
                  placeholder="Exact string matching correct option text"
                  value={correctAnswer}
                  onChange={(e) => setCorrectAnswer(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="quizmanager-points-value" className="form-label">Points Value</label>
                <input id="quizmanager-points-value"
                  type="number"
                  className="form-input"
                  required
                  min={1}
                  value={points}
                  onChange={(e) => setPoints(parseInt(e.target.value, 10))}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
                <button type="button" onClick={() => setSelectedQuiz(null)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingQuestion}>
                  {savingQuestion ? 'Saving...' : 'Add Question'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

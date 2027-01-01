import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { assignmentApi } from '../../api/assignment.api';
import { Assignment, Submission } from '../../types';
import { Spinner } from '../../components/Spinner';
import { Alert } from '../../components/Alert';
import { FileText, Send, CheckCircle, ArrowLeft } from 'lucide-react';

export const AssignmentView: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [submission, setSubmission] = useState<Submission | null>(null);
  const [content, setContent] = useState('');

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const loadData = async () => {
      setLoading(true);
      try {
        // Attempt loading submission if already submitted
        try {
          const sub = await assignmentApi.getMySubmission(id);
          setSubmission(sub);
          setContent(sub.content);
        } catch {
          // No submission yet
        }
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Failed to load assignment');
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !content.trim()) return;
    setSubmitting(true);
    setError(null);
    setSuccess(null);
    try {
      const sub = await assignmentApi.submitAssignment(id, content);
      setSubmission(sub);
      setSuccess('Assignment submitted successfully!');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Spinner label="Loading assignment details..." />;

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto' }}>
      <button onClick={() => navigate(-1)} className="btn btn-secondary btn-sm" style={{ marginBottom: '1.5rem' }}>
        <ArrowLeft size={16} />
        <span>Back to Course</span>
      </button>

      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}
      {success && <Alert type="success" message={success} onClose={() => setSuccess(null)} />}

      <div className="glass-card" style={{ marginBottom: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
          <FileText size={24} className="text-accent" />
          <h2>Assignment Details</h2>
        </div>

        <p className="text-muted" style={{ marginBottom: '1.5rem', lineHeight: '1.7' }}>
          {assignment ? assignment.description : 'Complete the requested assignment tasks below and submit for evaluation.'}
        </p>

        {/* Grade Feedback Box */}
        {submission && submission.status === 'GRADED' && (
          <div style={{ padding: '1rem 1.25rem', background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.3)', borderRadius: 'var(--radius-md)', marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--accent-emerald)', fontWeight: 700, marginBottom: '0.5rem' }}>
              <CheckCircle size={20} />
              <span>Graded Submission</span>
            </div>
            <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)' }}>
              Score: {submission.score} / {assignment?.maxPoints || 100} pts
            </div>
            {submission.feedback && (
              <p className="text-muted" style={{ marginTop: '0.5rem', fontSize: '0.9rem' }}>
                <strong>Instructor Feedback:</strong> {submission.feedback}
              </p>
            )}
          </div>
        )}

        {/* Submission Form */}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="assignmentview-your-submission-content-link" className="form-label">Your Submission Content / Link</label>
            <textarea id="assignmentview-your-submission-content-link"
              className="form-textarea"
              placeholder="Paste your assignment submission text, code links, or solution documentation here..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              disabled={submission?.status === 'GRADED'}
            />
          </div>

          {submission?.status !== 'GRADED' && (
            <button type="submit" className="btn btn-primary" disabled={submitting || !content.trim()}>
              <Send size={18} />
              <span>{submitting ? 'Submitting...' : submission ? 'Update Submission' : 'Submit Assignment'}</span>
            </button>
          )}
        </form>
      </div>
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { assignmentApi } from '../../api/assignment.api';
import { Assignment, Submission } from '../../types';
import { Spinner } from '../../components/Spinner';
import { Alert } from '../../components/Alert';
import { PlusCircle, FileText, CheckCircle, X } from 'lucide-react';

export const AssignmentManager: React.FC<{ courseId: string }> = ({ courseId }) => {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [maxPoints, setMaxPoints] = useState(100);
  const [saving, setSaving] = useState(false);

  // Submission grading state
  const [selectedAssignment, setSelectedAssignment] = useState<Assignment | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [gradingSubmission, setGradingSubmission] = useState<Submission | null>(null);
  const [score, setScore] = useState<number>(0);
  const [feedback, setFeedback] = useState<string>('');
  const [grading, setGrading] = useState(false);

  const fetchAssignments = async () => {
    setLoading(true);
    try {
      const data = await assignmentApi.getAssignmentsForCourse(courseId);
      setAssignments(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load assignments');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssignments();
  }, [courseId]);

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const created = await assignmentApi.createAssignment(courseId, { title, description, maxPoints });
      setAssignments((prev) => [created, ...prev]);
      setIsAddModalOpen(false);
      setTitle('');
      setDescription('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create assignment');
    } finally {
      setSaving(false);
    }
  };

  const handleGradeSubmission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gradingSubmission) return;
    setGrading(true);
    setError(null);
    try {
      const graded = await assignmentApi.gradeSubmission(gradingSubmission.id, score, feedback);
      setSubmissions((prev) => prev.map((s) => (s.id === gradingSubmission.id ? graded : s)));
      setGradingSubmission(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to grade submission');
    } finally {
      setGrading(false);
    }
  };

  if (loading) return <Spinner label="Loading assignments..." />;

  return (
    <div className="glass-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h3>Course Assignments & Submissions</h3>
          <p className="text-muted" style={{ fontSize: '0.85rem' }}>Create assignments and review student submissions.</p>
        </div>

        <button onClick={() => setIsAddModalOpen(true)} className="btn btn-primary btn-sm">
          <PlusCircle size={16} />
          <span>New Assignment</span>
        </button>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        {assignments.length === 0 ? (
          <p className="text-muted" style={{ textAlign: 'center', padding: '1.5rem' }}>
            No assignments created for this course yet.
          </p>
        ) : (
          assignments.map((asgn) => (
            <div
              key={asgn.id}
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
                <h4>{asgn.title}</h4>
                <p className="text-muted" style={{ fontSize: '0.85rem' }}>{asgn.description}</p>
                <span className="badge badge-secondary" style={{ marginTop: '0.5rem' }}>
                  Max Points: {asgn.maxPoints} pts | Submissions: {asgn._count?.submissions || 0}
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add Assignment Modal */}
      {isAddModalOpen && (
        <div className="modal-backdrop">
          <div className="modal-content">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3>Create Assignment</h3>
              <button onClick={() => setIsAddModalOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateAssignment}>
              <div className="form-group">
                <label htmlFor="assignmentmanager-assignment-title" className="form-label">Assignment Title</label>
                <input id="assignmentmanager-assignment-title"
                  type="text"
                  className="form-input"
                  required
                  placeholder="e.g. Express Auth Middleware Implementation"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="assignmentmanager-maximum-points" className="form-label">Maximum Points</label>
                <input id="assignmentmanager-maximum-points"
                  type="number"
                  className="form-input"
                  required
                  min={1}
                  value={maxPoints}
                  onChange={(e) => setMaxPoints(parseInt(e.target.value, 10))}
                />
              </div>

              <div className="form-group">
                <label htmlFor="assignmentmanager-description-submission-instructions" className="form-label">Description & Submission Instructions</label>
                <textarea id="assignmentmanager-description-submission-instructions"
                  className="form-textarea"
                  required
                  placeholder="Provide detailed submission requirements..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
                <button type="button" onClick={() => setIsAddModalOpen(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Creating...' : 'Create Assignment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

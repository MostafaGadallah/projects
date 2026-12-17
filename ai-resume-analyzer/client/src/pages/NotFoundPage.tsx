import { Link } from 'react-router-dom';

const styles = {
  page: {
    minHeight: '100vh',
    background: '#f8fafc',
    color: '#0f172a',
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    textAlign: 'center',
    padding: '2rem 1.25rem',
  } as const,
  code: { fontSize: '0.8rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#64748b' } as const,
  title: { fontSize: 'clamp(1.6rem, 4vw, 2.25rem)', margin: '0.6rem 0 0.5rem', letterSpacing: '-0.01em' } as const,
  body: { margin: 0, color: '#475569', maxWidth: '420px', lineHeight: 1.6 } as const,
  actions: { display: 'flex', gap: '0.75rem', marginTop: '1.75rem', flexWrap: 'wrap', justifyContent: 'center' } as const,
  primary: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '44px',
    padding: '0 1.25rem',
    background: '#1d4ed8',
    color: '#ffffff',
    borderRadius: '10px',
    fontWeight: 600,
    textDecoration: 'none',
  } as const,
  secondary: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '44px',
    padding: '0 1.25rem',
    border: '1px solid #cbd5e1',
    color: '#0f172a',
    borderRadius: '10px',
    fontWeight: 600,
    textDecoration: 'none',
  } as const,
} as const;

export function NotFoundPage() {
  return (
    <div style={styles.page}>
      <div style={styles.code}>404</div>
      <h1 style={styles.title}>That page does not exist</h1>
      <p style={styles.body}>
        The link may be out of date. The analyzer is one click away, and it will not lose your resume.
      </p>
      <div style={styles.actions}>
        <Link to="/analyze" style={styles.primary}>Analyze a resume</Link>
        <Link to="/" style={styles.secondary}>Back to home</Link>
      </div>
    </div>
  );
}

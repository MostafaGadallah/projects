import { Link } from 'react-router-dom';

const styles = {
  page: {
    minHeight: '100vh',
    background: '#f8fafc',
    color: '#0f172a',
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    display: 'flex',
    justifyContent: 'center',
    padding: 'clamp(1.5rem, 4vw, 4rem) 1.25rem',
  } as const,
  column: { width: '100%', maxWidth: '860px' } as const,
  brand: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.6rem',
    fontSize: '0.95rem',
    fontWeight: 700,
    color: '#1d4ed8',
    letterSpacing: '0.01em',
  } as const,
  title: {
    fontSize: 'clamp(2rem, 5vw, 2.75rem)',
    lineHeight: 1.15,
    margin: '1.75rem 0 0.75rem',
    letterSpacing: '-0.02em',
  } as const,
  lede: {
    fontSize: '1.05rem',
    lineHeight: 1.6,
    color: '#475569',
    margin: 0,
    maxWidth: '640px',
  } as const,
  cta: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '48px',
    marginTop: '1.75rem',
    padding: '0 1.5rem',
    background: '#1d4ed8',
    color: '#ffffff',
    borderRadius: '10px',
    fontWeight: 600,
    textDecoration: 'none',
    fontSize: '1rem',
  } as const,
  note: { marginTop: '0.75rem', fontSize: '0.85rem', color: '#64748b' } as const,
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: '1rem',
    marginTop: '2.5rem',
  } as const,
  card: {
    background: '#ffffff',
    border: '1px solid #e2e8f0',
    borderRadius: '12px',
    padding: '1.25rem',
  } as const,
  cardTitle: { margin: '0 0 0.4rem', fontSize: '1rem', fontWeight: 700 } as const,
  cardBody: { margin: 0, fontSize: '0.92rem', lineHeight: 1.55, color: '#475569' } as const,
  steps: { marginTop: '2.5rem' } as const,
  stepsTitle: { fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#64748b' } as const,
  step: { display: 'flex', gap: '0.75rem', alignItems: 'baseline', marginTop: '0.6rem', fontSize: '0.95rem', color: '#334155' } as const,
  stepNum: { fontWeight: 700, color: '#1d4ed8', minWidth: '1.1rem' } as const,
} as const;

const CARDS = [
  {
    title: 'Skill alignment',
    body: 'The skills named in the job description that your resume already evidences, with the ones it is missing.',
  },
  {
    title: 'A heuristic match score',
    body: 'A transparent score built from skill overlap and requirement alignment, labelled as a heuristic rather than a hiring verdict.',
  },
  {
    title: 'What to do next',
    body: 'Section-level improvements, interview topics to prepare, and the areas worth learning before you apply.',
  },
];

export function HomePage() {
  return (
    <div style={styles.page}>
      <div style={styles.column}>
        <div style={styles.brand}>AI Resume Analyzer</div>
        <h1 style={styles.title}>See how your resume reads against the job you want.</h1>
        <p style={styles.lede}>
          Upload a PDF resume and paste the job description. You get the skills that line up, the ones that
          do not, a match score with its reasoning, and the gaps worth closing before you send it.
        </p>
        <Link to="/analyze" style={styles.cta}>Analyze a resume</Link>
        <p style={styles.note}>PDF only, up to 5 MB. The file is read in memory and never stored.</p>

        <div style={styles.grid}>
          {CARDS.map((c) => (
            <div key={c.title} style={styles.card}>
              <h2 style={styles.cardTitle}>{c.title}</h2>
              <p style={styles.cardBody}>{c.body}</p>
            </div>
          ))}
        </div>

        <div style={styles.steps}>
          <div style={styles.stepsTitle}>How it works</div>
          <div style={styles.step}><span style={styles.stepNum}>1</span><span>Drop in your resume as a PDF.</span></div>
          <div style={styles.step}><span style={styles.stepNum}>2</span><span>Paste the job description you are targeting.</span></div>
          <div style={styles.step}><span style={styles.stepNum}>3</span><span>Read the alignment, the gaps and the score.</span></div>
        </div>
      </div>
    </div>
  );
}

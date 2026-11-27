import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import { AnalyzePage } from './pages/AnalyzePage';

function HomePlaceholder() {
  return (
    <div style={{ padding: '2rem', fontFamily: 'system-ui, sans-serif', maxWidth: '600px', margin: '0 auto' }}>
      <h1>AI Resume Analyzer</h1>
      <p>Analyze your CV/Resume against job descriptions using advanced AI matching.</p>
      <Link to="/analyze" style={{ display: 'inline-block', marginTop: '1rem', padding: '0.75rem 1.5rem', backgroundColor: '#2563eb', color: '#fff', borderRadius: '8px', textDecoration: 'none', fontWeight: '600' }}>
        Start Resume Analysis
      </Link>
    </div>
  );
}

function NotFoundPlaceholder() {
  return (
    <div style={{ padding: '2rem', fontFamily: 'system-ui, sans-serif', textAlign: 'center' }}>
      <h1>404 - Page Not Found</h1>
      <Link to="/">Return to Home</Link>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePlaceholder />} />
        <Route path="/analyze" element={<AnalyzePage />} />
        <Route path="*" element={<NotFoundPlaceholder />} />
      </Routes>
    </BrowserRouter>
  );
}

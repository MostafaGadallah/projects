import React from 'react';
import type { AnalysisResponseData } from '../../types/analysis.types';
import { HeuristicScoreCard } from './HeuristicScoreCard';
import { AnalysisSummary } from './AnalysisSummary';
import { SkillsSection } from './SkillsSection';
import { ExperienceSection } from './ExperienceSection';
import { MatchingAreasSection } from './MatchingAreasSection';
import { MissingSkillsSection } from './MissingSkillsSection';
import { ImprovementsSection } from './ImprovementsSection';
import { InterviewTopicsSection } from './InterviewTopicsSection';
import { LearningAreasSection } from './LearningAreasSection';
import { formatFileSize } from '../../utils/file';

interface Props {
  data: AnalysisResponseData;
  onReset: () => void;
}

export function AnalysisDashboard({ data, onReset }: Props) {
  const { fileName, fileSize, analysis } = data;

  return (
    <div style={styles.container}>
      {/* Header bar with file info and Reset button */}
      <div style={styles.topBar}>
        <div style={styles.fileMetaHeader}>
          <div style={styles.fileIconBox}>
            <svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="#2563eb">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              />
            </svg>
          </div>
          <div>
            <h2 style={styles.dashboardTitle}>Analysis Results for {fileName}</h2>
            <span style={styles.fileSubtitle}>
              File Size: {formatFileSize(fileSize)} • PDF Document
            </span>
          </div>
        </div>

        <button onClick={onReset} style={styles.resetButton}>
          ← Analyze Another Resume
        </button>
      </div>

      {/* Score */}
      <HeuristicScoreCard score={analysis.heuristicMatchScore} />

      {/* Summary */}
      <AnalysisSummary summary={analysis.summary} />

      {/* Grid Layout for Sections */}
      <div style={styles.grid}>
        <SkillsSection skills={analysis.skills} />
        <MatchingAreasSection matchingAreas={analysis.matchingAreas} />
        <MissingSkillsSection missingSkills={analysis.missingSkills} />
        <ExperienceSection experience={analysis.relevantExperience} />
        <ImprovementsSection improvements={analysis.resumeImprovements} />
        <InterviewTopicsSection topics={analysis.interviewTopics} />
        <LearningAreasSection learningAreas={analysis.learningAreas} />
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    maxWidth: '900px',
    margin: '0 auto',
  },
  topBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '1rem',
    marginBottom: '1.5rem',
    flexWrap: 'wrap',
  },
  fileMetaHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
  },
  fileIconBox: {
    width: '42px',
    height: '42px',
    borderRadius: '10px',
    backgroundColor: '#eff6ff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    border: '1px solid #bfdbfe',
  },
  dashboardTitle: {
    fontSize: '1.35rem',
    fontWeight: '700',
    color: '#0f172a',
    margin: 0,
  },
  fileSubtitle: {
    fontSize: '0.85rem',
    color: '#64748b',
  },
  resetButton: {
    minHeight: '44px',
    padding: '0.6rem 1.1rem',
    fontSize: '0.9rem',
    fontWeight: '600',
    color: '#2563eb',
    backgroundColor: '#ffffff',
    border: '1px solid #cbd5e1',
    borderRadius: '8px',
    cursor: 'pointer',
    boxShadow: '0 1px 2px rgba(0, 0, 0, 0.05)',
  },
  grid: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
};

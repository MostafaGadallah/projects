import { ResumeAnalysis } from '../../types/analysis.types';

export interface AIService {
  /** Which engine produced the analysis, so a response says where it came from. */
  readonly engine: string;
  analyzeResume(resumeText: string, jobDescription: string): Promise<ResumeAnalysis>;
}

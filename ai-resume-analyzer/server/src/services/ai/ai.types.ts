import { ResumeAnalysis } from '../../types/analysis.types';

export interface AIService {
  analyzeResume(resumeText: string, jobDescription: string): Promise<ResumeAnalysis>;
}

export interface SkillItem {
  name: string;
  category?: string;
  evidence?: string;
}

export interface ExperienceItem {
  title?: string;
  company?: string;
  relevance: string;
  evidence?: string;
}

export interface RequirementItem {
  requirement: string;
  importance?: 'high' | 'medium' | 'low';
}

export interface MatchingAreaItem {
  area: string;
  explanation: string;
}

export interface MissingSkillItem {
  skill: string;
  importance?: 'high' | 'medium' | 'low';
  explanation: string;
}

export interface ImprovementItem {
  section: string;
  suggestion: string;
}

export interface LearningAreaItem {
  topic: string;
  reason: string;
}

export interface ResumeAnalysis {
  summary: string;
  skills: SkillItem[];
  relevantExperience: ExperienceItem[];
  jobRequirements: RequirementItem[];
  matchingAreas: MatchingAreaItem[];
  missingSkills: MissingSkillItem[];
  resumeImprovements: ImprovementItem[];
  interviewTopics: string[];
  learningAreas: LearningAreaItem[];
  heuristicMatchScore?: number;
}

export interface AnalysisResponseData {
  /** 'gemini' when a model key was configured, 'local' for the offline analysis. */
  engine: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  analysis: ResumeAnalysis;
}

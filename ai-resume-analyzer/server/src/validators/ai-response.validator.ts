import { z } from 'zod';
import { ResumeAnalysis } from '../types/analysis.types';
import { ApiError } from '../utils/apiError';

const skillItemSchema = z.object({
  name: z.string().default('Unspecified Skill'),
  category: z.string().optional().default('General'),
  evidence: z.string().optional(),
});

const experienceItemSchema = z.object({
  title: z.string().optional(),
  company: z.string().optional(),
  relevance: z.string().default('Relevant experience identified.'),
  evidence: z.string().optional(),
});

const requirementItemSchema = z.object({
  requirement: z.string().default('Requirement'),
  importance: z.enum(['high', 'medium', 'low']).optional().default('medium'),
});

const matchingAreaItemSchema = z.object({
  area: z.string().default('Matching Area'),
  explanation: z.string().default('Matching details based on resume evidence.'),
});

const missingSkillItemSchema = z.object({
  skill: z.string().default('Missing Skill'),
  importance: z.enum(['high', 'medium', 'low']).optional().default('medium'),
  explanation: z.string().default('Requirement not explicitly found in resume.'),
});

const improvementItemSchema = z.object({
  section: z.string().default('General'),
  suggestion: z.string().default('Consider adding more quantifiable metrics.'),
});

const learningAreaItemSchema = z.object({
  topic: z.string().default('Topic'),
  reason: z.string().default('Recommended for job alignment.'),
});

export const resumeAnalysisSchema = z.object({
  summary: z.string().default('Resume analysis completed.'),
  skills: z.array(skillItemSchema).default([]),
  relevantExperience: z.array(experienceItemSchema).default([]),
  jobRequirements: z.array(requirementItemSchema).default([]),
  matchingAreas: z.array(matchingAreaItemSchema).default([]),
  missingSkills: z.array(missingSkillItemSchema).default([]),
  resumeImprovements: z.array(improvementItemSchema).default([]),
  interviewTopics: z.array(z.string()).default([]),
  learningAreas: z.array(learningAreaItemSchema).default([]),
  heuristicMatchScore: z.number().min(0).max(100).optional().default(70),
});

export function validateAIResponse(rawAnalysis: unknown): ResumeAnalysis {
  const result = resumeAnalysisSchema.safeParse(rawAnalysis);

  if (!result.success) {
    console.error('[Zod AI Response Validation Error]:', result.error.format());
    throw new ApiError(
      502,
      'INVALID_AI_SCHEMA',
      'The AI response did not match the required analysis schema format.'
    );
  }

  return result.data;
}

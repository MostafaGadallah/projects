import { AIService } from './ai.types';
import { LocalAIService } from './local-ai.service';
import { ResumeAnalysis } from '../../types/analysis.types';
import { buildAnalysisPrompt } from './prompt.builder';
import { env } from '../../config/env';
import { ApiError } from '../../utils/apiError';

export class GeminiAIService implements AIService {
  public readonly engine = 'gemini';

  public async analyzeResume(
    resumeText: string,
    jobDescription: string
  ): Promise<ResumeAnalysis> {
    if (!env.AI_API_KEY) {
      throw new ApiError(
        500,
        'AI_CONFIG_ERROR',
        'AI service is not configured. Please configure AI_API_KEY in the server environment.'
      );
    }

    const prompt = buildAnalysisPrompt(resumeText, jobDescription);
    const model = env.AI_MODEL || 'gemini-2.5-flash';
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${env.AI_API_KEY}`;

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [{ text: prompt }],
            },
          ],
          generationConfig: {
            temperature: 0.2,
            responseMimeType: 'application/json',
          },
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`[AI Provider API Error ${response.status}]:`, errorText);
        if (response.status === 429) {
          throw new ApiError(
            429,
            'AI_RATE_LIMIT',
            'AI service rate limit reached. Please wait a moment and try again.'
          );
        }
        throw new ApiError(
          502,
          'AI_SERVICE_UNAVAILABLE',
          'AI analysis provider encountered an error. Please try again later.'
        );
      }

      const data = (await response.json()) as {
        candidates?: Array<{
          content?: {
            parts?: Array<{ text?: string }>;
          };
        }>;
      };

      const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) {
        throw new ApiError(
          502,
          'AI_EMPTY_RESPONSE',
          'AI analysis returned an empty response. Please try again.'
        );
      }

      // Strip potential markdown JSON code block markers
      const cleanedJsonText = rawText
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();

      try {
        return JSON.parse(cleanedJsonText) as ResumeAnalysis;
      } catch (parseErr) {
        console.error('[AI JSON Parse Error]:', parseErr, rawText);
        throw new ApiError(
          502,
          'AI_MALFORMED_JSON',
          'AI service returned an invalid JSON response structure.'
        );
      }
    } catch (err: unknown) {
      if (err instanceof ApiError) throw err;
      console.error('[AI Service Request Exception]:', err);
      throw new ApiError(
        502,
        'AI_SERVICE_FAILURE',
        'Unable to communicate with the AI analysis service.'
      );
    }
  }
}

// With no key configured the API still answers: it runs the offline analysis
// instead of failing, so the project works with one command and no account.
export const aiService: AIService = env.AI_API_KEY
  ? new GeminiAIService()
  : new LocalAIService();

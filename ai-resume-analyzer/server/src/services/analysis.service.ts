import { pdfService } from './pdf.service';
import { aiService } from './ai/ai.service';
import { validateAIResponse } from '../validators/ai-response.validator';
import { AnalysisResponseData } from '../types/analysis.types';

export class AnalysisService {
  /**
   * Orchestrates the complete end-to-end resume analysis pipeline:
   * 1. PDF Text Extraction
   * 2. Text Normalization & Safety Validation
   * 3. AI Service Prompting
   * 4. Zod Response Schema Validation & Normalization
   */
  public async analyze(
    file: Express.Multer.File,
    jobDescription: string
  ): Promise<AnalysisResponseData> {
    // 1. Extract text from PDF buffer
    const resumeText = await pdfService.extractText(file.buffer);

    // 2. Call AI Service abstraction
    const rawAnalysis = await aiService.analyzeResume(resumeText, jobDescription);

    // 3. Validate raw AI response structure via Zod
    const validatedAnalysis = validateAIResponse(rawAnalysis);

    return {
      engine: aiService.engine,
      fileName: file.originalname,
      fileSize: file.size,
      mimeType: file.mimetype,
      analysis: validatedAnalysis,
    };
  }
}

export const analysisService = new AnalysisService();

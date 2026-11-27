import { Response, NextFunction } from 'express';
import { z } from 'zod';
import { AuthenticatedRequest } from '../types/auth';
import { processAiStudyRequest } from '../services/ai.service';

const chatRequestSchema = z.object({
  message: z.string().min(1, 'Message is required'),
});

export async function chat(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const validated = chatRequestSchema.parse(req.body);
    const result = await processAiStudyRequest(userId, validated.message);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

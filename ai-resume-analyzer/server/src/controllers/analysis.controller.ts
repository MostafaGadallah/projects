import { Request, Response, NextFunction } from 'express';
import { validateAnalysisInput } from '../validators/analysis.validator';
import { analysisService } from '../services/analysis.service';

export const handleAnalysis = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { file, jobDescription } = validateAnalysisInput(
      req.file,
      req.body?.jobDescription
    );

    const result = await analysisService.analyze(file, jobDescription);

    res.status(200).json({
      success: true,
      message: 'Resume analysis completed successfully.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

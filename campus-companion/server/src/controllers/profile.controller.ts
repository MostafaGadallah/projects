import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../types/auth';
import { updateProfileValidationSchema } from '../validation/profile.validation';
import * as profileService from '../services/profile.service';

export async function getProfile(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const profile = await profileService.getProfile(userId);
    res.status(200).json({
      success: true,
      data: { profile },
    });
  } catch (error) {
    next(error);
  }
}

export async function updateProfile(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const validatedData = updateProfileValidationSchema.parse(req.body);
    const updatedProfile = await profileService.updateProfile(userId, validatedData);
    res.status(200).json({
      success: true,
      data: { profile: updatedProfile },
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteAccount(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const result = await profileService.deleteAccount(userId);
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

import { Request, Response } from 'express';
import { ReviewService } from '../services/review.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AuthenticatedRequest } from '../types/index.js';

export const getProductReviews = asyncHandler(async (req: Request, res: Response) => {
  const reviews = await ReviewService.getProductReviews(req.params.productId);
  res.status(200).json({
    success: true,
    data: reviews,
  });
});

export const createReview = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const review = await ReviewService.createReview(
    req.user!.id,
    req.params.productId,
    req.body
  );
  res.status(201).json({
    success: true,
    message: 'Review created successfully',
    data: review,
  });
});

export const updateReview = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const review = await ReviewService.updateReview(
    req.user!.id,
    req.params.id,
    req.body
  );
  res.status(200).json({
    success: true,
    message: 'Review updated successfully',
    data: review,
  });
});

export const deleteReview = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  await ReviewService.deleteReview(
    req.user!.id,
    req.user!.role,
    req.params.id
  );
  res.status(200).json({
    success: true,
    message: 'Review deleted successfully',
  });
});

import { Response } from 'express';
import { AnalyticsService, TimeRange } from '../services/analytics.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AuthenticatedRequest } from '../types/index.js';
import { ApiError } from '../utils/apiError.js';

const REVENUE_RANGES: TimeRange[] = ['7D', '30D', '90D', '1Y'];

export const getOverviewAnalytics = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const overview = await AnalyticsService.getOverview();
    res.status(200).json({
      success: true,
      data: overview,
    });
  }
);

export const getRevenueAnalytics = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const range = (req.query.range as string) || '30D';
    // An unknown range used to fall through to 30 days, so a typo quietly
    // answered for a window nobody asked for.
    if (!REVENUE_RANGES.includes(range as TimeRange)) {
      throw ApiError.badRequest(`range must be one of ${REVENUE_RANGES.join(', ')}`);
    }
    const revenueData = await AnalyticsService.getRevenueAnalytics(range as TimeRange);
    res.status(200).json({
      success: true,
      data: revenueData,
    });
  }
);

export const getTopProductsAnalytics = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 5;
    const topProducts = await AnalyticsService.getTopProducts(limit);
    res.status(200).json({
      success: true,
      data: topProducts,
    });
  }
);

export const getOrderStatusAnalytics = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const distribution = await AnalyticsService.getOrderStatusDistribution();
    res.status(200).json({
      success: true,
      data: distribution,
    });
  }
);

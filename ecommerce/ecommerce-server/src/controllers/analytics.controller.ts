import { Response } from 'express';
import { AnalyticsService, TimeRange } from '../services/analytics.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AuthenticatedRequest } from '../types/index.js';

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
    const range = (req.query.range as TimeRange) || '30D';
    const revenueData = await AnalyticsService.getRevenueAnalytics(range);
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

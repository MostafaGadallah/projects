import api from './api.config.js';

export interface OverviewAnalytics {
  totalRevenue: number;
  totalOrders: number;
  totalProducts: number;
  totalCustomers: number;
  averageOrderValue: number;
  statusCounts: {
    PENDING: number;
    CONFIRMED: number;
    PROCESSING: number;
    SHIPPED: number;
    DELIVERED: number;
    CANCELLED: number;
    [key: string]: number;
  };
}

export interface RevenuePoint {
  date: string;
  revenue: number;
  orders: number;
}

export interface TopProduct {
  productId: string;
  name: string;
  categoryName: string;
  imageUrl: string;
  unitsSold: number;
  revenue: number;
  ordersCount: number;
}

export type OrderStatusDistribution = Record<string, number>;

export const AnalyticsService = {
  getOverview: async (): Promise<OverviewAnalytics> => {
    const res = await api.get('/admin/analytics/overview');
    return res.data.data;
  },

  getRevenue: async (range: '7d' | '30d' | '90d' | '1y' = '30d'): Promise<RevenuePoint[]> => {
    const res = await api.get('/admin/analytics/revenue', { params: { range: range.toUpperCase() } });
    return res.data.data;
  },

  getTopProducts: async (limit = 5): Promise<TopProduct[]> => {
    const res = await api.get('/admin/analytics/top-products', { params: { limit } });
    return res.data.data;
  },

  getOrderStatus: async (): Promise<OrderStatusDistribution> => {
    const res = await api.get('/admin/analytics/order-status');
    return res.data.data;
  },
};

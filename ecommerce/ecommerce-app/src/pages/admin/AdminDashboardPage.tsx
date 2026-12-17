import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  DollarSign,
  ShoppingBag,
  Package,
  Users,
  TrendingUp,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import {
  AnalyticsService,
  OverviewAnalytics,
  RevenuePoint,
  TopProduct,
  OrderStatusDistribution,
} from '../../services/analytics.service.js';
import { formatCurrency, formatDate } from '../../utils/formatters.js';
import { Badge } from '../../components/common/Badge.js';
import { LoadingSpinner } from '../../components/common/LoadingSpinner.js';
import { RevenueChart } from '../../components/admin/RevenueChart.js';
import { OrderStatusChart } from '../../components/admin/OrderStatusChart.js';
import { TopProductsTable } from '../../components/admin/TopProductsTable.js';
import { orderService } from '../../services/order.service.js';
import { Order } from '../../types/index.js';

type DateRange = '7d' | '30d' | '90d' | '1y';

export const AdminDashboardPage: React.FC = () => {
  const [dateRange, setDateRange] = useState<DateRange>('30d');
  const [overview, setOverview] = useState<OverviewAnalytics | null>(null);
  const [revenueData, setRevenueData] = useState<RevenuePoint[]>([]);
  const [topProducts, setTopProducts] = useState<TopProduct[]>([]);
  const [statusDist, setStatusDist] = useState<OrderStatusDistribution>({});
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);

  const [loading, setLoading] = useState<boolean>(true);
  const [revenueLoading, setRevenueLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);

  const fetchDashboardData = async () => {
    setLoading(true);
    setError(null);
    setWarning(null);

    const results = await Promise.allSettled([
      AnalyticsService.getOverview(),
      AnalyticsService.getRevenue(dateRange),
      AnalyticsService.getTopProducts(5),
      AnalyticsService.getOrderStatus(),
      orderService.getAllOrdersAdmin(),
    ]);

    const [overviewRes, revenueRes, topProdRes, statusRes, ordersRes] = results;
    const failed = results.filter((r) => r.status === 'rejected');

    if (overviewRes.status === 'fulfilled') setOverview(overviewRes.value);
    if (revenueRes.status === 'fulfilled') setRevenueData(revenueRes.value);
    if (topProdRes.status === 'fulfilled') setTopProducts(topProdRes.value);
    if (statusRes.status === 'fulfilled') setStatusDist(statusRes.value);
    if (ordersRes.status === 'fulfilled') setRecentOrders(ordersRes.value.slice(0, 5));

    if (failed.length === results.length) {
      const first = failed[0] as PromiseRejectedResult;
      console.error('Failed to load admin analytics:', first.reason);
      setError(first.reason?.message || 'Failed to connect to analytics server');
    } else if (failed.length > 0) {
      console.error('Some analytics calls failed:', failed);
      setWarning(
        failed.length === 1
          ? 'One part of this page could not load. The rest is up to date.'
          : `${failed.length} parts of this page could not load. The rest is up to date.`
      );
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleRangeChange = async (range: DateRange) => {
    setDateRange(range);
    try {
      setRevenueLoading(true);
      const data = await AnalyticsService.getRevenue(range);
      setRevenueData(data);
    } catch (err: any) {
      console.error('Failed to fetch range data:', err);
    } finally {
      setRevenueLoading(false);
    }
  };

  if (loading) return <LoadingSpinner message="Aggregating store performance & analytics..." />;

  if (error) {
    return (
      <div className="bg-rose-50 border border-rose-200 rounded-xl p-6 text-center max-w-lg mx-auto my-12">
        <AlertCircle className="w-12 h-12 text-rose-500 mx-auto mb-3" />
        <h3 className="font-bold text-rose-800 text-lg">Analytics Error</h3>
        <p className="text-sm text-rose-600 mb-4">{error}</p>
        <button
          onClick={fetchDashboardData}
          className="inline-flex items-center gap-2 bg-rose-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-rose-700 transition"
        >
          <RefreshCw className="w-4 h-4" /> Retry Loading Analytics
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Date Range Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold" style={{ color: 'var(--color-text)' }}>Admin Analytics Dashboard</h1>
          <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>Real-time revenue metrics, order trends, and top performers</p>
        </div>

        <div className="flex items-center bg-gray-100 p-1 rounded-lg border border-gray-200 self-start sm:self-auto">
          {(['7d', '30d', '90d', '1y'] as DateRange[]).map((r) => (
            <button
              key={r}
              onClick={() => handleRangeChange(r)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition ${
                dateRange === r
                  ? 'bg-white text-indigo-600 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              {r.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {warning && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{warning}</span>
          <button
            onClick={fetchDashboardData}
            className="ml-auto inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-100"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Retry
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <DollarSign className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs text-gray-500">Total Revenue</span>
            <h3 className="text-lg font-bold text-gray-900">
              {formatCurrency(overview?.totalRevenue || 0)}
            </h3>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs text-gray-500">Total Orders</span>
            <h3 className="text-lg font-bold text-gray-900">{overview?.totalOrders || 0}</h3>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-cyan-50 text-cyan-600 flex items-center justify-center font-bold">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs text-gray-500">Total Customers</span>
            <h3 className="text-lg font-bold text-gray-900">{overview?.totalCustomers || 0}</h3>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
            <Package className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs text-gray-500">Total Products</span>
            <h3 className="text-lg font-bold text-gray-900">{overview?.totalProducts || 0}</h3>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs text-gray-500">Avg Order Value</span>
            <h3 className="text-lg font-bold text-gray-900">
              {formatCurrency(overview?.averageOrderValue || 0)}
            </h3>
          </div>
        </div>
      </div>

      {/* Main Analytics Visualizations */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <RevenueChart data={revenueData} loading={revenueLoading} />
        </div>
        <div>
          <OrderStatusChart distribution={statusDist} />
        </div>
      </div>

      {/* Top Products & Recent Orders Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <TopProductsTable products={topProducts} />

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold text-gray-900">Recent Customer Activity</h3>
              <p className="text-xs text-gray-500">Latest completed and active orders</p>
            </div>
            <Link to="/admin/orders" className="text-xs font-semibold text-indigo-600 hover:text-indigo-800">
              Manage All Orders →
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <div className="h-44 flex items-center justify-center text-gray-400 text-sm">
              No recent orders found
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-gray-100 text-gray-400 font-medium">
                    <th className="pb-3">Order ID</th>
                    <th className="pb-3">Customer</th>
                    <th className="pb-3">Date</th>
                    <th className="pb-3">Status</th>
                    <th className="pb-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {recentOrders.map((o) => (
                    <tr key={o.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="py-3 font-semibold text-gray-800">#{o.id.slice(0, 8)}</td>
                      <td className="py-3 text-gray-700">{o.user?.name || o.userId}</td>
                      <td className="py-3 text-gray-400">{formatDate(o.createdAt)}</td>
                      <td className="py-3">
                        <Badge status={o.status} />
                      </td>
                      <td className="py-3 text-right font-bold text-indigo-600">
                        {formatCurrency(o.totalAmount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

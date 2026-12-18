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
import { formatCurrency, formatOrderNumber, formatDate } from '../../utils/formatters.js';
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
      <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-6 text-center max-w-lg mx-auto my-12">
        <AlertCircle className="w-12 h-12 text-rose-300 mx-auto mb-3" />
        <h3 className="font-bold text-[var(--color-text)] text-lg">Analytics Error</h3>
        <p className="text-sm text-[var(--color-text-muted)] mb-4">{error}</p>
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

        <div className="flex items-center bg-[var(--color-surface)] p-1 rounded-lg border border-[var(--color-border)] self-start sm:self-auto">
          {(['7d', '30d', '90d', '1y'] as DateRange[]).map((r) => (
            <button
              key={r}
              onClick={() => handleRangeChange(r)}
              className={`px-3 min-h-[44px] text-xs font-semibold rounded-md transition ${
                dateRange === r
                  ? 'bg-[var(--color-primary)] text-white shadow-sm'
                  : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
              }`}
            >
              {r.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {warning && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{warning}</span>
          <button
            onClick={fetchDashboardData}
            className="ml-auto inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold text-amber-200 hover:bg-amber-500/20"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Retry
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-[var(--color-surface)] p-4 rounded-xl border border-[var(--color-border)] shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-500/10 text-emerald-300 flex items-center justify-center font-bold">
            <DollarSign className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs text-[var(--color-text-muted)]">Total Revenue</span>
            <h3 className="text-lg font-bold text-[var(--color-text)]">
              {formatCurrency(overview?.totalRevenue || 0)}
            </h3>
          </div>
        </div>

        <div className="bg-[var(--color-surface)] p-4 rounded-xl border border-[var(--color-border)] shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-indigo-500/10 text-indigo-300 flex items-center justify-center font-bold">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs text-[var(--color-text-muted)]">Total Orders</span>
            <h3 className="text-lg font-bold text-[var(--color-text)]">{overview?.totalOrders || 0}</h3>
          </div>
        </div>

        <div className="bg-[var(--color-surface)] p-4 rounded-xl border border-[var(--color-border)] shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-cyan-500/10 text-cyan-300 flex items-center justify-center font-bold">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs text-[var(--color-text-muted)]">Total Customers</span>
            <h3 className="text-lg font-bold text-[var(--color-text)]">{overview?.totalCustomers || 0}</h3>
          </div>
        </div>

        <div className="bg-[var(--color-surface)] p-4 rounded-xl border border-[var(--color-border)] shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-amber-500/10 text-amber-300 flex items-center justify-center font-bold">
            <Package className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs text-[var(--color-text-muted)]">Total Products</span>
            <h3 className="text-lg font-bold text-[var(--color-text)]">{overview?.totalProducts || 0}</h3>
          </div>
        </div>

        <div className="bg-[var(--color-surface)] p-4 rounded-xl border border-[var(--color-border)] shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-purple-500/10 text-purple-300 flex items-center justify-center font-bold">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs text-[var(--color-text-muted)]">Avg Order Value</span>
            <h3 className="text-lg font-bold text-[var(--color-text)]">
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

        <div className="bg-[var(--color-surface)] rounded-xl shadow-sm border border-[var(--color-border)] p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold text-[var(--color-text)]">Recent Customer Activity</h3>
              <p className="text-xs text-[var(--color-text-muted)]">Latest completed and active orders</p>
            </div>
            <Link to="/admin/orders" className="text-xs font-semibold text-[var(--color-link)] hover:underline">
              Manage All Orders →
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <div className="h-44 flex items-center justify-center text-[var(--color-text-muted)] text-sm">
              No recent orders found
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--color-border)] text-[var(--color-text-muted)] font-medium">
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
                      <td className="py-3 font-semibold text-[var(--color-text)]">{formatOrderNumber(o.id)}</td>
                      <td className="py-3 text-[var(--color-text-muted)]">{o.user?.name || o.userId}</td>
                      <td className="py-3 text-[var(--color-text-muted)]">{formatDate(o.createdAt)}</td>
                      <td className="py-3">
                        <Badge status={o.status} />
                      </td>
                      <td className="py-3 text-right font-bold text-[var(--color-link)]">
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

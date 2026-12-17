import React from 'react';

interface OrderStatusChartProps {
  distribution: Record<string, number>;
  loading?: boolean;
}

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  PENDING: { label: 'Pending', color: 'text-amber-600', bg: 'bg-amber-500' },
  CONFIRMED: { label: 'Confirmed', color: 'text-blue-600', bg: 'bg-blue-500' },
  PROCESSING: { label: 'Processing', color: 'text-indigo-600', bg: 'bg-indigo-500' },
  SHIPPED: { label: 'Shipped', color: 'text-purple-600', bg: 'bg-purple-500' },
  DELIVERED: { label: 'Delivered', color: 'text-emerald-600', bg: 'bg-emerald-500' },
  CANCELLED: { label: 'Cancelled', color: 'text-rose-600', bg: 'bg-rose-500' },
};

export const OrderStatusChart: React.FC<OrderStatusChartProps> = ({ distribution, loading }) => {
  if (loading) {
    return (
      <div className="h-64 flex items-center justify-center bg-gray-50 rounded-xl animate-pulse">
        <span className="text-gray-400 font-medium">Loading status distribution...</span>
      </div>
    );
  }

  const totalOrders = Object.values(distribution).reduce((a, b) => a + b, 0);

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-semibold text-gray-900">Order Status Distribution</h3>
          <p className="text-xs text-gray-500">Breakdown of orders by current status</p>
        </div>
        <span className="text-xs font-bold text-gray-700 bg-gray-100 px-2.5 py-1 rounded-full whitespace-nowrap shrink-0">
          {totalOrders} Total Orders
        </span>
      </div>

      {totalOrders === 0 ? (
        <div className="h-44 flex items-center justify-center text-gray-400 text-sm">
          No orders found in database
        </div>
      ) : (
        <div className="space-y-3.5 mt-2">
          {Object.entries(STATUS_CONFIG).map(([statusKey, config]) => {
            const count = distribution[statusKey] || 0;
            const percentage = totalOrders > 0 ? ((count / totalOrders) * 100).toFixed(1) : '0';

            return (
              <div key={statusKey} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className={`font-medium ${config.color}`}>{config.label}</span>
                  <span className="text-gray-600 font-medium">
                    {count} <span className="text-gray-400">({percentage}%)</span>
                  </span>
                </div>
                <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${config.bg} transition-all duration-500 rounded-full`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

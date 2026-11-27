import React from 'react';
import { TopProduct } from '../../services/analytics.service.js';

interface TopProductsTableProps {
  products: TopProduct[];
  loading?: boolean;
}

export const TopProductsTable: React.FC<TopProductsTableProps> = ({ products, loading }) => {
  if (loading) {
    return (
      <div className="h-64 flex items-center justify-center bg-gray-50 rounded-xl animate-pulse">
        <span className="text-gray-400 font-medium">Loading top products...</span>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-semibold text-gray-900">Top Performing Products</h3>
          <p className="text-xs text-gray-500">Best-selling items ranked by revenue & units sold</p>
        </div>
      </div>

      {!products || products.length === 0 ? (
        <div className="h-44 flex items-center justify-center text-gray-400 text-sm">
          No sales recorded yet
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-gray-100 text-gray-400 font-medium">
                <th className="pb-3 w-8">#</th>
                <th className="pb-3">Product</th>
                <th className="pb-3 text-right">Units Sold</th>
                <th className="pb-3 text-right">Orders</th>
                <th className="pb-3 text-right">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {products.map((item, index) => (
                <tr key={item.productId} className="hover:bg-gray-50/50 transition-colors">
                  <td className="py-3 font-semibold text-gray-400">{index + 1}</td>
                  <td className="py-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-9 h-9 object-cover rounded-lg bg-gray-100 flex-shrink-0"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src =
                            'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500';
                        }}
                      />
                      <div>
                        <div className="font-semibold text-gray-800 line-clamp-1">{item.name}</div>
                        <div className="text-gray-400 text-[10px]">{item.categoryName}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 text-right font-medium text-gray-700">{item.unitsSold}</td>
                  <td className="py-3 text-right font-medium text-gray-500">{item.ordersCount}</td>
                  <td className="py-3 text-right font-bold text-indigo-600">
                    ${item.revenue.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

import React from 'react';
import { TopProduct } from '../../services/analytics.service.js';

interface TopProductsTableProps {
  products: TopProduct[];
  loading?: boolean;
}

export const TopProductsTable: React.FC<TopProductsTableProps> = ({ products, loading }) => {
  if (loading) {
    return (
      <div className="h-64 flex items-center justify-center bg-[var(--color-surface)] rounded-xl animate-pulse">
        <span className="text-[var(--color-text-muted)] font-medium">Loading top products...</span>
      </div>
    );
  }

  return (
    <div className="bg-[var(--color-surface)] rounded-xl shadow-sm border border-[var(--color-border)] p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-semibold text-[var(--color-text)]">Top Performing Products</h3>
          <p className="text-xs text-[var(--color-text-muted)]">Best-selling items ranked by revenue & units sold</p>
        </div>
      </div>

      {!products || products.length === 0 ? (
        <div className="h-44 flex items-center justify-center text-[var(--color-text-muted)] text-sm">
          No sales recorded yet
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--color-border)] text-[var(--color-text-muted)] font-medium">
                <th className="pb-3 w-8">#</th>
                <th className="pb-3">Product</th>
                <th className="pb-3 text-right">Units Sold</th>
                <th className="pb-3 text-right">Orders</th>
                <th className="pb-3 text-right">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {products.map((item, index) => (
                <tr key={item.productId} className="hover:bg-[var(--color-surface-hover)] transition-colors">
                  <td className="py-3 font-semibold text-[var(--color-text-muted)]">{index + 1}</td>
                  <td className="py-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-9 h-9 object-cover rounded-lg bg-[var(--color-surface-hover)] flex-shrink-0"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src =
                            'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500';
                        }}
                      />
                      <div>
                        <div className="font-semibold text-[var(--color-text)] line-clamp-1">{item.name}</div>
                        <div className="text-[var(--color-text-muted)] text-[10px]">{item.categoryName}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 text-right font-medium text-[var(--color-text)]">{item.unitsSold}</td>
                  <td className="py-3 text-right font-medium text-[var(--color-text-muted)]">{item.ordersCount}</td>
                  <td className="py-3 text-right font-bold text-indigo-300">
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

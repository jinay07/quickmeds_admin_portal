"use client";
import React, { useMemo } from 'react';
import styles from './RecentOrdersTable.module.css';

interface TopProductsListProps {
  orders: any[];
}

export default function TopProductsList({ orders }: TopProductsListProps) {
  const topProducts = useMemo(() => {
    const map = new Map<string, { name: string, quantity: number, revenue: number }>();
    
    orders.forEach(order => {
      const s = (order.status || '').toLowerCase();
      if (!s.includes('cancel') && !s.includes('fail') && order.items) {
        order.items.forEach((item: any) => {
          if (!item.name) return;
          const current = map.get(item.name) || { name: item.name, quantity: 0, revenue: 0 };
          current.quantity += (item.quantity || 1);
          current.revenue += ((item.price || 0) * (item.quantity || 1));
          map.set(item.name, current);
        });
      }
    });

    return Array.from(map.values()).sort((a, b) => b.revenue - a.revenue).slice(0, 7);
  }, [orders]);

  return (
    <div className={styles.container} style={{ height: '100%' }}>
      <div className={styles.header}>
        <h3 className={styles.title}>Top Selling Products</h3>
      </div>
      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th className={styles.th}>Product Name</th>
              <th className={styles.th}>Revenue</th>
            </tr>
          </thead>
          <tbody>
            {topProducts.length === 0 ? (
              <tr>
                <td colSpan={2} style={{ padding: '24px', textAlign: 'center', color: 'var(--color-text-light)' }}>
                  No product data available.
                </td>
              </tr>
            ) : (
              topProducts.map((p, idx) => (
                <tr key={idx} className={styles.tr}>
                  <td className={styles.td}>
                    <span className={styles.boldText} style={{ whiteSpace: 'normal', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{p.name}</span>
                    <span className={styles.subText}>{p.quantity} units sold</span>
                  </td>
                  <td className={styles.td}>
                    <span className={styles.boldText} style={{ color: 'var(--color-primary)' }}>
                      ₹{p.revenue.toLocaleString()}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

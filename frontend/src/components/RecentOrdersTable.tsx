"use client";
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { getDocs, collection } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import styles from './RecentOrdersTable.module.css';
import OrderDetailsPanel from '@/components/OrderDetailsPanel';

interface RecentOrdersTableProps {
  orders: any[];
}

export default function RecentOrdersTable({ orders }: RecentOrdersTableProps) {
  const [pharmaciesMap, setPharmaciesMap] = useState<Record<string, any>>({});
  const [selectedOrder, setSelectedOrder] = useState<any>(null);

  useEffect(() => {
    const fetchPharmacies = async () => {
      try {
        const snap = await getDocs(collection(db, 'pharmacies'));
        const map: Record<string, any> = {};
        snap.forEach(doc => {
          map[doc.id] = doc.data();
        });
        setPharmaciesMap(map);
      } catch (e) {
        console.error("Failed to fetch pharmacies", e);
      }
    };
    fetchPharmacies();
  }, []);

  const getStatusClass = (status: string) => {
    const s = (status || '').toLowerCase();
    if (s.includes('transit') || s.includes('dispatch') || s.includes('pack')) return styles.statusTransit;
    if (s.includes('deliver')) return styles.statusDelivered;
    if (s.includes('cancel') || s.includes('fail')) return styles.statusCancelled;
    return styles.statusPending;
  };

  // We only want the latest 7 orders for this table
  const recentOrders = [...orders].sort((a, b) => {
    const aTime = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : 0;
    const bTime = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : 0;
    return bTime - aTime;
  }).slice(0, 7);

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h3 className={styles.title}>Recent Orders</h3>
        <Link href="/dashboard/orders" className={styles.viewAll}>
          View All
        </Link>
      </div>

      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th className={styles.th}>Order ID</th>
              <th className={styles.th}>Customer</th>
              <th className={styles.th}>Medicines</th>
              <th className={styles.th}>Pharmacy / Location</th>
              <th className={styles.th}>Date & Time</th>
              <th className={styles.th}>Amount</th>
              <th className={styles.th}>Status</th>
              <th className={styles.th}>Action</th>
            </tr>
          </thead>
          <tbody>
            {recentOrders.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ padding: '24px', textAlign: 'center', color: 'var(--color-text-light)' }}>
                  No recent orders found.
                </td>
              </tr>
            ) : (
              recentOrders.map((order) => {
                const date = order.createdAt?.toDate 
                  ? order.createdAt.toDate() 
                  : new Date(order.createdAt);
                  
                const totalItems = (order.items || []).reduce((acc: number, item: any) => acc + (item.quantity || 1), 0);
                  
                return (
                  <tr key={order.id} className={styles.tr}>
                    <td className={styles.td}>
                      <div className={styles.orderId}>#{order.id.slice(0, 8).toUpperCase()}</div>
                      <span className={styles.subText}>{totalItems} items</span>
                    </td>
                    <td className={styles.td}>
                      {order.userId ? (
                        <>
                          <Link href={`/dashboard/customers?highlight=${order.userId}`} style={{ textDecoration: 'none' }}>
                            <span className={styles.boldText} style={{ cursor: 'pointer' }}>
                              {order.deliveryAddress?.name || order.userId || 'Guest User'}
                            </span>
                          </Link>
                          <Link href={`/dashboard/customers?highlight=${order.userId}`} style={{ textDecoration: 'none' }}>
                            <span className={styles.subText} style={{fontSize: '10px', marginTop: '4px', cursor: 'pointer'}}>
                              ID: {order.userId}
                            </span>
                          </Link>
                        </>
                      ) : (
                        <>
                          <span className={styles.boldText}>{order.deliveryAddress?.name || 'Guest User'}</span>
                          <span className={styles.subText} style={{fontSize: '10px', marginTop: '4px'}}>ID: N/A</span>
                        </>
                      )}
                    </td>
                    <td className={styles.td}>
                      <span className={styles.boldText} style={{ maxWidth: '180px', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={(order.items || []).map((i: any) => i.name).join(', ')}>
                        {(order.items || []).map((i: any) => i.name).join(', ') || 'Unknown'}
                      </span>
                    </td>
                    <td className={styles.td}>
                      {order.pharmacyId ? (
                        <>
                          <Link href={`/dashboard/pharmacies?highlight=${order.pharmacyId}`} style={{ textDecoration: 'none' }}>
                            <span className={styles.boldText} style={{ cursor: 'pointer' }}>
                              {pharmaciesMap[order.pharmacyId]?.name || order.pharmacyName || 'QuickMeds Pharmacy'}
                            </span>
                          </Link>
                          <Link href={`/dashboard/pharmacies?highlight=${order.pharmacyId}`} style={{ textDecoration: 'none' }}>
                            <span className={styles.subText} style={{ cursor: 'pointer' }}>
                              Vendor ID: {order.pharmacyId.slice(-6)}
                            </span>
                          </Link>
                        </>
                      ) : (
                        <>
                          <span className={styles.boldText}>{order.pharmacyName || 'QuickMeds Pharmacy'}</span>
                          <span className={styles.subText}>Vendor ID: N/A</span>
                        </>
                      )}
                    </td>
                    <td className={styles.td}>
                      <span className={styles.boldText}>{date.toLocaleDateString()}</span>
                      <span className={styles.subText}>
                        {date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </td>
                    <td className={styles.td}>
                      <span className={styles.boldText}>₹{(order.totalAmount || 0).toLocaleString()}</span>
                      <span className={styles.subText}>{order.paymentMethod?.toUpperCase() || 'COD'}</span>
                    </td>
                    <td className={styles.td}>
                      <span className={`${styles.statusBadge} ${getStatusClass(order.status)}`}>
                        {order.status || 'Pending'}
                      </span>
                    </td>
                    <td className={styles.td}>
                      <button className={styles.btnAction} onClick={() => setSelectedOrder(order)}>
                        View Details
                      </button>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      <OrderDetailsPanel 
        isOpen={!!selectedOrder} 
        onClose={() => setSelectedOrder(null)} 
        order={selectedOrder} 
        pharmaciesMap={pharmaciesMap} 
      />
    </div>
  );
}

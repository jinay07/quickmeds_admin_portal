"use client";
import React, { useEffect, useState } from 'react';
import { collection, onSnapshot, query, orderBy, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Search } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import styles from './page.module.css';

import OrderDetailsPanel from '@/components/OrderDetailsPanel';

const FILTERS = ['All', 'Pending', 'In Transit', 'Delivered', 'Cancelled'];

export default function OrdersManagement() {
  const searchParams = useSearchParams();
  const highlightId = searchParams.get('highlight');
  
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');
  const [pharmaciesMap, setPharmaciesMap] = useState<Record<string, any>>({});
  const [selectedOrder, setSelectedOrder] = useState<any>(null);

  useEffect(() => {
    if (highlightId && orders.length > 0) {
      const target = orders.find(o => o.id === highlightId);
      if (target) {
        // Wait briefly for the page transition to settle
        setTimeout(() => {
          const row = document.getElementById(`order-row-${highlightId}`);
          if (row) {
            row.style.backgroundColor = 'var(--color-primary-light)';
            row.scrollIntoView({ behavior: 'smooth', block: 'center' });
            setTimeout(() => { row.style.backgroundColor = ''; }, 3000);
          }
        }, 800);
      }
    }
  }, [highlightId, orders]);

  useEffect(() => {
    // 1. Fetch Pharmacies for translating legacy IDs and enabling location search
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

    // 2. Listen to Orders in realtime
    const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q, (snapshot) => {
      const fetchedOrders = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setOrders(fetchedOrders);
      
      // Keep the selected order in sync with live updates (for the live tracking map)
      setSelectedOrder((prev: any) => {
        if (!prev) return null;
        return fetchedOrders.find(o => o.id === prev.id) || prev;
      });
      
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const getStatusCategory = (status: string) => {
    const s = (status || '').toLowerCase();
    if (s.includes('pending')) return 'Pending';
    if (s.includes('transit') || s.includes('dispatch') || s.includes('pack')) return 'In Transit';
    if (s.includes('deliver')) return 'Delivered';
    if (s.includes('cancel') || s.includes('fail')) return 'Cancelled';
    return 'Pending';
  };

  const getStatusClass = (status: string) => {
    const s = (status || '').toLowerCase();
    if (s.includes('transit') || s.includes('dispatch') || s.includes('pack')) return styles.statusTransit;
    if (s.includes('deliver')) return styles.statusDelivered;
    if (s.includes('cancel') || s.includes('fail')) return styles.statusCancelled;
    return styles.statusPending;
  };

  const filteredOrders = orders.filter(o => {
    // 1. Filter by Status Tab
    const cat = getStatusCategory(o.status);
    if (activeFilter !== 'All' && cat !== activeFilter) {
      return false;
    }
    
    // 2. Filter by Search Query
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const idMatch = o.id.toLowerCase().includes(q);
      const nameMatch = (o.userId || '').toLowerCase().includes(q);
      
      const pharmacyDoc = o.pharmacyId ? pharmaciesMap[o.pharmacyId] : null;
      const truePharmacyName = pharmacyDoc?.name || o.pharmacyName || '';
      const pharmacyMatch = truePharmacyName.toLowerCase().includes(q);
      
      const cityMatch = (pharmacyDoc?.city || '').toLowerCase().includes(q);
      const addressMatch = (pharmacyDoc?.address || '').toLowerCase().includes(q);
      const stateMatch = (pharmacyDoc?.state || '').toLowerCase().includes(q);
      
      if (!idMatch && !nameMatch && !pharmacyMatch && !cityMatch && !addressMatch && !stateMatch) return false;
    }
    return true;
  });

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Order Management {!loading && <span className="countBadge">{filteredOrders.length} Orders</span>}</h1>
          <p className={styles.subtitle}>
            Monitor and manage all customer prescriptions and OTC orders.
          </p>
        </div>
        <div className={styles.controls}>
          <div className={styles.searchBox}>
            <Search className={styles.searchIcon} size={18} />
            <input 
              type="text" 
              placeholder="Search Order ID, Customer, or Suburb..." 
              className={styles.searchInput}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className={styles.filterTabsWrapper}>
        <div className={styles.filterTabs}>
          {FILTERS.map(f => (
            <button 
              key={f}
              className={`${styles.filterTab} ${activeFilter === f ? styles.filterTabActive : ''}`}
              onClick={() => setActiveFilter(f)}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.tableCard}>
        {loading ? (
          <div className={styles.emptyState}>Loading orders...</div>
        ) : (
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
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={7} className={styles.emptyState} style={{ whiteSpace: 'normal', textAlign: 'center' }}>
                      No orders found matching the criteria.
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map(order => {
                    const date = order.createdAt?.toDate 
                      ? order.createdAt.toDate() 
                      : new Date(order.createdAt);
                      
                    const totalItems = (order.items || []).reduce((acc: number, item: any) => acc + (item.quantity || 1), 0);
                      
                    return (
                      <tr 
                        key={order.id} 
                        id={`order-row-${order.id}`} 
                        className={`${styles.tr} ${order.id === highlightId ? styles.highlightedRow : ''}`}
                      >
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
        )}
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

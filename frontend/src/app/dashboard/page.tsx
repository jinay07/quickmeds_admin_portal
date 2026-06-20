"use client";
import React, { useEffect, useState } from 'react';
import StatCard from '@/components/StatCard';
import DashboardCharts from '@/components/DashboardCharts';
import RecentOrdersTable from '@/components/RecentOrdersTable';
import { ShoppingBag, IndianRupee, Users, Bike } from 'lucide-react';
import { collection, onSnapshot, getCountFromServer, query, where, Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import styles from './page.module.css';

export default function Dashboard() {
  const [orders, setOrders] = useState<any[]>([]);
  const [customerCount, setCustomerCount] = useState(0);
  const [partnerCount, setPartnerCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 1. Listen to Orders in realtime
    const ordersRef = collection(db, 'orders');
    const unsubOrders = onSnapshot(ordersRef, (snapshot) => {
      const fetchedOrders = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setOrders(fetchedOrders);
      setLoading(false);
    });

    // 2. Fetch Customer Count (one-time fetch for performance)
    const fetchCustomers = async () => {
      try {
        const snap = await getCountFromServer(collection(db, 'customers'));
        setCustomerCount(snap.data().count);
      } catch (e) {
        console.error("Failed to fetch customer count", e);
      }
    };

    // 3. Fetch Delivery Partners Count (one-time fetch for performance)
    const fetchPartners = async () => {
      try {
        const snap = await getCountFromServer(collection(db, 'deliveryPartners'));
        setPartnerCount(snap.data().count);
      } catch (e) {
        // May fail if collection doesn't exist yet, default to 0
        console.warn("Failed to fetch partner count", e);
      }
    };

    fetchCustomers();
    fetchPartners();

    return () => {
      unsubOrders();
    };
  }, []);

  // Calculate Aggregations
  const activeOrders = orders.filter(o => {
    const s = (o.status || '').toLowerCase();
    return !s.includes('cancel') && !s.includes('fail');
  });

  const totalRevenue = activeOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);

  // Time boundaries
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  
  const yesterdayStart = new Date(todayStart);
  yesterdayStart.setDate(yesterdayStart.getDate() - 1);
  
  const thisMonthStart = new Date();
  thisMonthStart.setDate(1);
  thisMonthStart.setHours(0, 0, 0, 0);
  
  const lastMonthStart = new Date(thisMonthStart);
  lastMonthStart.setMonth(lastMonthStart.getMonth() - 1);

  // Orders Today & Yesterday
  const ordersTodayList = orders.filter(o => {
    if (!o.createdAt) return false;
    const orderDate = o.createdAt.toDate ? o.createdAt.toDate() : new Date(o.createdAt);
    return orderDate >= todayStart;
  });
  const ordersYesterdayList = orders.filter(o => {
    if (!o.createdAt) return false;
    const orderDate = o.createdAt.toDate ? o.createdAt.toDate() : new Date(o.createdAt);
    return orderDate >= yesterdayStart && orderDate < todayStart;
  });
  
  const ordersToday = ordersTodayList.length;
  const ordersYesterday = ordersYesterdayList.length;
  const ordersTrend = ordersYesterday === 0 ? (ordersToday > 0 ? 100 : 0) : ((ordersToday - ordersYesterday) / ordersYesterday) * 100;
  
  // Revenue Today & Yesterday
  const todayRevenue = ordersTodayList.reduce((sum, o) => {
    const s = (o.status || '').toLowerCase();
    if (s.includes('cancel') || s.includes('fail')) return sum;
    return sum + (o.totalAmount || 0);
  }, 0);
  const yesterdayRevenue = ordersYesterdayList.reduce((sum, o) => {
    const s = (o.status || '').toLowerCase();
    if (s.includes('cancel') || s.includes('fail')) return sum;
    return sum + (o.totalAmount || 0);
  }, 0);
  const todayRevenueTrend = yesterdayRevenue === 0 ? (todayRevenue > 0 ? 100 : 0) : ((todayRevenue - yesterdayRevenue) / yesterdayRevenue) * 100;

  // Revenue This Month & Last Month
  const thisMonthRevenue = activeOrders.filter(o => {
    if (!o.createdAt) return false;
    const orderDate = o.createdAt.toDate ? o.createdAt.toDate() : new Date(o.createdAt);
    return orderDate >= thisMonthStart;
  }).reduce((sum, o) => sum + (o.totalAmount || 0), 0);
  
  const lastMonthRevenue = activeOrders.filter(o => {
    if (!o.createdAt) return false;
    const orderDate = o.createdAt.toDate ? o.createdAt.toDate() : new Date(o.createdAt);
    return orderDate >= lastMonthStart && orderDate < thisMonthStart;
  }).reduce((sum, o) => sum + (o.totalAmount || 0), 0);
  
  const totalRevenueTrend = lastMonthRevenue === 0 ? (thisMonthRevenue > 0 ? 100 : 0) : ((thisMonthRevenue - lastMonthRevenue) / lastMonthRevenue) * 100;

  // Active Customers Trend (unique ordering users this month vs last month)
  const activeCustomersThisMonth = new Set(orders.filter(o => {
    if (!o.createdAt || !o.userId) return false;
    const orderDate = o.createdAt.toDate ? o.createdAt.toDate() : new Date(o.createdAt);
    return orderDate >= thisMonthStart;
  }).map(o => o.userId)).size;

  const activeCustomersLastMonth = new Set(orders.filter(o => {
    if (!o.createdAt || !o.userId) return false;
    const orderDate = o.createdAt.toDate ? o.createdAt.toDate() : new Date(o.createdAt);
    return orderDate >= lastMonthStart && orderDate < thisMonthStart;
  }).map(o => o.userId)).size;

  const activeCustomersTrend = activeCustomersLastMonth === 0 ? (activeCustomersThisMonth > 0 ? 100 : 0) : ((activeCustomersThisMonth - activeCustomersLastMonth) / activeCustomersLastMonth) * 100;

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', color: 'var(--color-primary)' }}>
        <h2>Loading Live Data...</h2>
      </div>
    );
  }

  return (
    <div>
      <div className={styles.header}>
        <h1 className={styles.title}>System Overview</h1>
        <p className={styles.subtitle}>Welcome back, Super Admin. Here is your live operations data.</p>
      </div>

      <div className={styles.statsGrid}>
        <StatCard 
          title="Total Revenue" 
          value={`₹${totalRevenue.toLocaleString()}`} 
          icon={IndianRupee} 
          trend={parseFloat(totalRevenueTrend.toFixed(1))}
          trendLabel="vs last month"
        />
        <StatCard 
          title="Today's Revenue" 
          value={`₹${todayRevenue.toLocaleString()}`} 
          icon={IndianRupee} 
          trend={parseFloat(todayRevenueTrend.toFixed(1))}
          trendLabel="vs yesterday"
        />
        <StatCard 
          title="Orders Today" 
          value={ordersToday.toString()} 
          icon={ShoppingBag} 
          trend={parseFloat(ordersTrend.toFixed(1))}
          trendLabel="vs yesterday"
        />
        <StatCard 
          title="Active Customers" 
          value={customerCount.toLocaleString()} 
          icon={Users} 
          trend={parseFloat(activeCustomersTrend.toFixed(1))}
          trendLabel="vs last month"
        />
      </div>

      <DashboardCharts orders={orders} />
      
      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        <RecentOrdersTable orders={orders} />
      </div>
    </div>
  );
}

"use client";
import React, { useMemo } from 'react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, PieChart, Pie, Cell, Legend
} from 'recharts';
import styles from './DashboardCharts.module.css';

interface DashboardChartsProps {
  orders: any[];
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0];
    const isCurrency = data.dataKey === 'revenue' || data.dataKey === 'sales';
    const valText = isCurrency ? `₹${data.value.toLocaleString()}` : `${data.value} Orders`;

    return (
      <div className="custom-tooltip">
        <p className="label">{label || data.name}</p>
        <p className="value" style={{ color: data.payload?.fill || 'var(--color-primary)' }}>{valText}</p>
      </div>
    );
  }
  return null;
};

export default function DashboardCharts({ orders }: DashboardChartsProps) {
  // Aggregate Revenue by Day (Last 7 Days)
  const revenueData = useMemo(() => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const map = new Map<string, number>();
    
    // Initialize last 7 days to 0
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      map.set(days[d.getDay()], 0);
    }

    orders.forEach(order => {
      const s = (order.status || '').toLowerCase();
      if (!s.includes('cancel') && !s.includes('fail') && order.createdAt) {
        const orderDate = order.createdAt.toDate ? order.createdAt.toDate() : new Date(order.createdAt);
        const dayName = days[orderDate.getDay()];
        if (map.has(dayName)) {
          map.set(dayName, (map.get(dayName) || 0) + (order.totalAmount || 0));
        }
      }
    });

    return Array.from(map.entries()).map(([name, revenue]) => ({ name, revenue }));
  }, [orders]);

  // Aggregate Sales by Category
  const categoryData = useMemo(() => {
    const map = new Map<string, number>();

    orders.forEach(order => {
      if (order.items && Array.isArray(order.items)) {
        order.items.forEach((item: any) => {
          const cat = item.category || 'Uncategorized';
          const itemTotal = (item.price || 0) * (item.quantity || 1);
          map.set(cat, (map.get(cat) || 0) + itemTotal);
        });
      }
    });

    const arr = Array.from(map.entries()).map(([name, sales]) => ({ name, sales }));
    return arr.sort((a, b) => b.sales - a.sales).slice(0, 5); // Top 5 categories
  }, [orders]);

  // Aggregate Orders by Payment Method
  const paymentData = useMemo(() => {
    const map = new Map<string, number>();
    orders.forEach(order => {
      let pm = (order.paymentMethod || 'COD').toUpperCase();
      if (pm === 'CASH ON DELIVERY' || pm === 'CASH') pm = 'COD';
      map.set(pm, (map.get(pm) || 0) + 1);
    });
    
    const colors = ['#8b5cf6', '#ec4899', '#14b8a6', '#f59e0b', '#3b82f6'];
    return Array.from(map.entries())
      .map(([name, value], idx) => ({ name, value, color: colors[idx % colors.length] }))
      .filter(d => d.value > 0);
  }, [orders]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', marginBottom: '32px', marginTop: '32px' }}>
      {/* Row 1: Revenue and Status */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '24px' }}>
        
        {/* Area Chart: Revenue */}
        <div className={styles.chartCard}>
          <div className={styles.chartHeader}>
            <div>
              <h3 className={styles.chartTitle}>Revenue Overview</h3>
              <p className={styles.chartSubtitle}>Gross volume over the last 7 days</p>
            </div>
          </div>
          <div className={styles.chartContainer}>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={revenueData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-primary)" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="var(--color-primary)" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border)" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: 'var(--color-text-light)', fontSize: 12 }} 
                  dy={10}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: 'var(--color-text-light)', fontSize: 12 }}
                  tickFormatter={(value) => `₹${value/1000}k`}
                />
                <Tooltip content={<CustomTooltip />} />
                <Area 
                  type="monotoneX" 
                  dataKey="revenue" 
                  stroke="var(--color-primary)" 
                  strokeWidth={3}
                  fillOpacity={1} 
                  fill="url(#colorRev)" 
                  activeDot={{ r: 6, strokeWidth: 0, fill: "var(--color-primary)" }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Pie Chart: Payment Methods */}
        <div className={styles.chartCard}>
          <div className={styles.chartHeader}>
            <div>
              <h3 className={styles.chartTitle}>Payment Methods</h3>
              <p className={styles.chartSubtitle}>Order distribution</p>
            </div>
          </div>
          <div className={styles.chartContainer}>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={paymentData}
                  cx="50%"
                  cy="45%"
                  innerRadius={65}
                  outerRadius={105}
                  paddingAngle={5}
                  dataKey="value"
                  stroke="none"
                >
                  {paymentData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend verticalAlign="bottom" height={36} iconType="circle" iconSize={9} wrapperStyle={{ fontSize: '13px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* Row 2: Categories */}
      <div className={styles.chartCard}>
        <div className={styles.chartHeader}>
          <div>
            <h3 className={styles.chartTitle}>Sales by Category</h3>
            <p className={styles.chartSubtitle}>Top performing segments</p>
          </div>
        </div>
        <div className={styles.chartContainer}>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={categoryData} margin={{ top: 10, right: 10, left: 0, bottom: 45 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border)" />
              <XAxis 
                dataKey="name" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: 'var(--color-text-light)', fontSize: 11 }} 
                dy={15}
                angle={-15}
                textAnchor="end"
              />
              <YAxis 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: 'var(--color-text-light)', fontSize: 12 }}
                tickFormatter={(value) => `₹${value/1000}k`}
              />
              <Tooltip cursor={{ fill: 'transparent' }} content={<CustomTooltip />} />
              <Bar 
                dataKey="sales" 
                fill="var(--color-accent)" 
                radius={[6, 6, 0, 0]} 
                barSize={32}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

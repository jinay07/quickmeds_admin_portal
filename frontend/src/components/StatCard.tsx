"use client";
import React from 'react';
import { LucideIcon, TrendingUp, TrendingDown } from 'lucide-react';
import styles from './StatCard.module.css';

interface StatCardProps {
  title: string;
  value: string;
  icon: LucideIcon;
  trend?: number;
  trendLabel?: string;
}

export default function StatCard({ title, value, icon: Icon, trend, trendLabel }: StatCardProps) {
  const isPositive = trend && trend > 0;
  
  const [displayValue, setDisplayValue] = React.useState(value);

  React.useEffect(() => {
    const numericMatch = value.match(/[\d,.]+/);
    if (!numericMatch) {
      setDisplayValue(value);
      return;
    }
    
    const targetNumber = parseFloat(numericMatch[0].replace(/,/g, ''));
    if (isNaN(targetNumber) || targetNumber === 0) {
      setDisplayValue(value);
      return;
    }

    const prefix = value.substring(0, numericMatch.index);
    const suffix = value.substring(numericMatch.index! + numericMatch[0].length);
    
    let startTimestamp: number | null = null;
    const duration = 1200; // 1.2s animation

    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      
      const easeProgress = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      const currentNumber = targetNumber * easeProgress;
      
      let formattedNumber = '';
      if (Number.isInteger(targetNumber)) {
        // Use Math.round instead of floor so it reaches the final integer slightly earlier,
        // making small integer animations (like 1 or 2) actually visible.
        formattedNumber = Math.round(currentNumber).toLocaleString('en-IN');
      } else {
        formattedNumber = currentNumber.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      }
      
      setDisplayValue(`${prefix}${formattedNumber}${suffix}`);
      
      if (progress < 1) {
        window.requestAnimationFrame(step);
      } else {
        setDisplayValue(value);
      }
    };
    
    window.requestAnimationFrame(step);
  }, [value]);
  
  return (
    <div className={styles.card}>
      <div className={styles.cardHeader}>
        <span className={styles.title}>{title}</span>
        <div className={styles.iconWrapper}>
          <Icon size={20} strokeWidth={2.5} />
        </div>
      </div>
      
      <div className={styles.value}>{displayValue}</div>
      
      {trend !== undefined && (
        <div className={styles.trendContainer}>
          {isPositive ? (
            <TrendingUp size={16} className={styles.trendUp} />
          ) : (
            <TrendingDown size={16} className={styles.trendDown} />
          )}
          <span className={isPositive ? styles.trendUp : styles.trendDown}>
            {Math.abs(trend)}%
          </span>
          {trendLabel && <span className={styles.trendLabel}>{trendLabel}</span>}
        </div>
      )}
    </div>
  );
}

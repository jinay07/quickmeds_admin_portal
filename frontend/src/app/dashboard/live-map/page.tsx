"use client";
import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import dynamic from 'next/dynamic';
import styles from './page.module.css';

// Dynamically import the map to avoid SSR issues with Leaflet
const GlobalPartnerMap = dynamic(() => import('@/components/GlobalPartnerMap'), { 
  ssr: false, 
  loading: () => <div className={styles.loadingMap}>Loading Live Map...</div> 
});

export default function LiveMapDashboard() {
  const [onlinePartners, setOnlinePartners] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Listen to all online partners
    const q = query(
      collection(db, 'deliveryPartners'), 
      where('isOnline', '==', true),
      where('approvalStatus', '==', 'approved')
    );
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));
      setOnlinePartners(data);
      setLoading(false);
    }, (error) => {
      console.error('Error fetching online partners:', error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Live Fleet Map</h1>
          <p className={styles.subtitle}>Track all your active delivery partners in real-time.</p>
        </div>
        <div className={styles.statsBadge}>
          <div className={styles.pulseIndicator}></div>
          <span>{onlinePartners.length} Partners Online</span>
        </div>
      </div>

      <div className={styles.mapContainer}>
        <GlobalPartnerMap partners={onlinePartners} />
      </div>
    </div>
  );
}

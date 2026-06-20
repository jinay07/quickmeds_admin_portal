"use client";
import React, { useState } from 'react';
import SidePanel from './SidePanel';
import styles from './PharmacyDetailsPanel.module.css';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';

interface DeliveryPartnerDetailsPanelProps {
  isOpen: boolean;
  onClose: () => void;
  partner: any;
}

export default function DeliveryPartnerDetailsPanel({ isOpen, onClose, partner }: DeliveryPartnerDetailsPanelProps) {
  const [updating, setUpdating] = useState(false);
  const partnerRef = React.useRef(partner);
  
  React.useEffect(() => {
    if (partner) partnerRef.current = partner;
  }, [partner]);

  const displayPartner = partner || partnerRef.current;
  if (!displayPartner) return null;

  const handleStatusChange = async (newStatus: string) => {
    try {
      setUpdating(true);
      const ref = doc(db, 'deliveryPartners', displayPartner.id);
      await updateDoc(ref, { status: newStatus });
    } catch (e) {
      console.error('Failed to update status', e);
      alert('Failed to update status. See console for details.');
    } finally {
      setUpdating(false);
      onClose(); // Optional: close panel on success
    }
  };

  const getStatusClass = (status: string) => {
    const s = (status || '').toLowerCase();
    if (['active', 'online', 'approved'].includes(s)) return styles.statusDelivered;
    if (['suspended', 'rejected'].includes(s)) return styles.statusCancelled;
    if (['offline'].includes(s)) return styles.statusPending; // using pending color as neutral
    return styles.statusPending;
  };

  return (
    <SidePanel isOpen={isOpen} onClose={onClose} title="Partner Details">
      <div className={styles.section}>
        <h3 className={styles.sectionTitle}>Basic Information</h3>
        <div className={styles.grid}>
          <div className={styles.field}>
            <span className={styles.label}>Full Name</span>
            <span className={styles.value}>{displayPartner.name || 'N/A'}</span>
          </div>
          <div className={styles.field}>
            <span className={styles.label}>Partner ID</span>
            <span className={styles.value}>{displayPartner.id || 'N/A'}</span>
          </div>
          <div className={styles.field}>
            <span className={styles.label}>Phone Number</span>
            <span className={styles.value}>{displayPartner.mobile || displayPartner.phone || 'N/A'}</span>
          </div>
          <div className={styles.field}>
            <span className={styles.label}>Email Address</span>
            <span className={styles.value}>{displayPartner.email || 'N/A'}</span>
          </div>
        </div>
      </div>

      <div className={styles.section}>
        <h3 className={styles.sectionTitle}>Vehicle & License</h3>
        <div className={styles.grid}>
          <div className={styles.field}>
            <span className={styles.label}>Vehicle Number</span>
            <span className={styles.value}>{displayPartner.vehicleNumber || 'N/A'}</span>
          </div>
          <div className={styles.field}>
            <span className={styles.label}>Vehicle Type</span>
            <span className={styles.value}>{displayPartner.vehicleType || 'N/A'}</span>
          </div>
          <div className={styles.field}>
            <span className={styles.label}>Driving License</span>
            <span className={styles.value}>{displayPartner.drivingLicense || 'N/A'}</span>
          </div>
          <div className={styles.field}>
            <span className={styles.label}>Aadhar/Govt ID</span>
            <span className={styles.value}>{displayPartner.aadharNumber || 'N/A'}</span>
          </div>
        </div>
      </div>

      <div className={styles.statusContainer}>
        <div className={styles.statusHeader}>
          <span className={styles.label}>Current Status</span>
          <span className={`${styles.statusBadge} ${getStatusClass(displayPartner.status)}`}>
            {displayPartner.status || 'Pending'}
          </span>
        </div>
        
        <div className={styles.statusActions}>
          <button 
            className={`${styles.actionBtn} ${styles.btnApprove}`}
            onClick={() => handleStatusChange('Approved')}
            disabled={updating || displayPartner.status === 'Approved'}
          >
            {updating ? 'Updating...' : 'Approve'}
          </button>
          
          <button 
            className={`${styles.actionBtn} ${styles.btnSuspend}`}
            onClick={() => handleStatusChange('Suspended')}
            disabled={updating || displayPartner.status === 'Suspended'}
          >
            {updating ? 'Updating...' : 'Suspend'}
          </button>
        </div>
      </div>
    </SidePanel>
  );
}

/* eslint-disable @next/next/no-img-element */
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
      await updateDoc(ref, { approvalStatus: newStatus.toLowerCase(), status: newStatus });
      
      // Notify the partner
      const { setDoc, serverTimestamp, collection: fsCollection } = require('firebase/firestore');
      const notifRef = doc(fsCollection(db, 'notifications'));
      await setDoc(notifRef, {
        title: `Account ${newStatus}`,
        body: `Your delivery partner account has been ${newStatus.toLowerCase()}.`,
        target: `Specific Partner (${displayPartner.id})`,
        partnerId: displayPartner.id, // helpful for querying specifically
        status: 'Sent',
        createdAt: serverTimestamp()
      });
    } catch (e) {
      console.error('Failed to update status', e);
      alert('Failed to update status. See console for details.');
    } finally {
      setUpdating(false);
      onClose(); // Optional: close panel on success
    }
  };

  const currentStatus = displayPartner.approvalStatus ? displayPartner.approvalStatus.charAt(0).toUpperCase() + displayPartner.approvalStatus.slice(1) : (displayPartner.status || 'Pending');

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
            <span className={styles.label}>DOB & Gender</span>
            <span className={styles.value}>
              {displayPartner.dob ? `${displayPartner.dob}` : 'N/A'} 
              {displayPartner.gender ? ` (${displayPartner.gender})` : ''}
            </span>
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
          <div className={styles.field}>
            <span className={styles.label}>Average Rating</span>
            <span className={styles.value}>
              <span style={{ color: '#FF9800', marginRight: 4 }}>★</span>
              {displayPartner.averageRating ? displayPartner.averageRating.toFixed(1) : 'New'} 
              <span style={{ fontSize: '0.8em', color: '#666', marginLeft: 4 }}>({displayPartner.ratingCount || 0} reviews)</span>
            </span>
          </div>
        </div>
      </div>

      <div className={styles.section}>
        <h3 className={styles.sectionTitle}>Vehicle Information</h3>
        <div className={styles.grid}>
          <div className={styles.field}>
            <span className={styles.label}>Vehicle Number</span>
            <span className={styles.value}>{displayPartner.vehicleNumber || 'N/A'}</span>
          </div>
          <div className={styles.field}>
            <span className={styles.label}>Vehicle Type</span>
            <span className={styles.value}>{displayPartner.vehicleType || 'N/A'}</span>
          </div>
        </div>
      </div>

      <div className={styles.section}>
        <h3 className={styles.sectionTitle}>KYC Documents</h3>
        <div className={styles.grid}>
          <div className={styles.field}>
            <span className={styles.label}>Selfie Verification</span>
            <span className={styles.value}>
              {displayPartner.profileImageUri ? (
                <a href={displayPartner.profileImageUri} target="_blank" rel="noopener noreferrer">
                  <img src={displayPartner.profileImageUri} alt="Selfie" style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 8, marginTop: 4, border: '1px solid #ddd' }} />
                </a>
              ) : 'N/A'}
            </span>
          </div>
          <div className={styles.field}>
            <span className={styles.label}>Aadhaar/Govt ID</span>
            <span className={styles.value}>
              {displayPartner.aadhaarCardUri ? (
                <a href={displayPartner.aadhaarCardUri} target="_blank" rel="noopener noreferrer">
                  <img src={displayPartner.aadhaarCardUri} alt="Aadhaar" style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 8, marginTop: 4, border: '1px solid #ddd' }} />
                </a>
              ) : (displayPartner.aadharNumber || 'N/A')}
            </span>
          </div>
          <div className={styles.field}>
            <span className={styles.label}>Driving License</span>
            <span className={styles.value}>
              {displayPartner.drivingLicenseUri ? (
                <a href={displayPartner.drivingLicenseUri} target="_blank" rel="noopener noreferrer">
                  <img src={displayPartner.drivingLicenseUri} alt="Driving License" style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 8, marginTop: 4, border: '1px solid #ddd' }} />
                </a>
              ) : (displayPartner.vehicleType !== 'Bicycle' ? 'N/A' : 'Not Required')}
            </span>
          </div>
        </div>
      </div>

      <div className={styles.statusContainer}>
        <div className={styles.statusHeader}>
          <span className={styles.label}>Current Status</span>
          <span className={`${styles.statusBadge} ${getStatusClass(currentStatus)}`}>
            {currentStatus}
          </span>
        </div>
        
        <div className={styles.statusActions}>
          {currentStatus !== 'Approved' && (
            <button 
              className={`${styles.actionBtn} ${styles.btnApprove}`}
              onClick={() => handleStatusChange('Approved')}
              disabled={updating}
            >
              {updating ? 'Updating...' : 'Approve'}
            </button>
          )}
          
          {currentStatus !== 'Suspended' && (
            <button 
              className={`${styles.actionBtn} ${styles.btnSuspend}`}
              onClick={() => handleStatusChange('Suspended')}
              disabled={updating}
            >
              {updating ? 'Updating...' : 'Suspend'}
            </button>
          )}

          {currentStatus !== 'Rejected' && (
            <button 
              className={`${styles.actionBtn} ${styles.btnSuspend}`}
              style={{ backgroundColor: '#dc3545', color: '#fff' }}
              onClick={() => handleStatusChange('Rejected')}
              disabled={updating}
            >
              {updating ? 'Updating...' : 'Reject'}
            </button>
          )}
        </div>
      </div>
    </SidePanel>
  );
}

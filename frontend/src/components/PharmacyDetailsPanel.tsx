"use client";
import React, { useState } from 'react';
import SidePanel from './SidePanel';
import styles from './PharmacyDetailsPanel.module.css';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { logAuditAction } from '@/lib/audit';

interface PharmacyDetailsPanelProps {
  isOpen: boolean;
  onClose: () => void;
  pharmacy: any;
}

export default function PharmacyDetailsPanel({ isOpen, onClose, pharmacy }: PharmacyDetailsPanelProps) {
  const [updating, setUpdating] = useState(false);
  const pharmacyRef = React.useRef(pharmacy);
  
  React.useEffect(() => {
    if (pharmacy) pharmacyRef.current = pharmacy;
  }, [pharmacy]);

  const displayPharmacy = pharmacy || pharmacyRef.current;
  if (!displayPharmacy) return null;

  const handleStatusChange = async (newStatus: string) => {
    try {
      setUpdating(true);
      const ref = doc(db, 'pharmacies', displayPharmacy.id);
      await updateDoc(ref, { status: newStatus });
      await logAuditAction(`Pharmacy Status Changed to ${newStatus}`, displayPharmacy.id, `Admin changed pharmacy status to ${newStatus}`);
      // The parent component listens to onSnapshot, so the UI will update automatically
    } catch (e) {
      console.error("Failed to update status", e);
      alert("Failed to update status. Please check your permissions.");
    } finally {
      setUpdating(false);
    }
  };

  const getStatusCategory = (status: string) => {
    const s = (status || '').toLowerCase();
    if (s === 'draft') return 'Draft';
    if (s === 'submitted') return 'Submitted';
    if (s === 'under review') return 'Under Review';
    if (s === 'approved' || s === 'active') return 'Approved';
    if (s === 'suspended') return 'Suspended';
    if (s === 'rejected') return 'Rejected';
    return 'Pending Approval'; // Fallback
  };

  const getStatusClass = (category: string) => {
    if (category === 'Pending Approval') return styles.statusPending;
    if (category === 'Approved') return styles.statusApproved;
    if (category === 'Suspended') return styles.statusSuspended;
    if (category === 'Rejected') return styles.statusRejected;
    return styles.statusPending;
  };

  const currentCategory = getStatusCategory(displayPharmacy.status);

  return (
    <SidePanel isOpen={isOpen} onClose={onClose} title="Pharmacy Details">
      <div className={styles.section}>
        <h3 className={styles.sectionTitle}>Basic Information</h3>
        <div className={styles.grid}>
          <div className={styles.field}>
            <span className={styles.label}>Store Name</span>
            <span className={styles.value}>{displayPharmacy.name || 'N/A'}</span>
          </div>
          <div className={styles.field}>
            <span className={styles.label}>Owner Name</span>
            <span className={styles.value}>{displayPharmacy.ownerName || 'N/A'}</span>
          </div>
          <div className={styles.field}>
            <span className={styles.label}>Phone Number</span>
            <span className={styles.value}>{displayPharmacy.phone || 'N/A'}</span>
          </div>
          <div className={styles.field}>
            <span className={styles.label}>Email</span>
            <span className={styles.value}>{displayPharmacy.email || 'N/A'}</span>
          </div>
        </div>
      </div>

      <div className={styles.section}>
        <h3 className={styles.sectionTitle}>Legal & Operations</h3>
        <div className={styles.grid}>
          <div className={styles.field}>
            <span className={styles.label}>GST Number</span>
            <span className={styles.value}>{displayPharmacy.gstNumber || 'N/A'}</span>
          </div>
          <div className={styles.field}>
            <span className={styles.label}>Drug License</span>
            <span className={styles.value}>{displayPharmacy.drugLicense || 'N/A'}</span>
          </div>
          <div className={styles.field}>
            <span className={styles.label}>Opening Hours</span>
            <span className={styles.value}>{displayPharmacy.openingHours || 'N/A'}</span>
          </div>
          <div className={styles.field}>
            <span className={styles.label}>Closing Hours</span>
            <span className={styles.value}>{displayPharmacy.closingHours || 'N/A'}</span>
          </div>
          <div className={styles.field}>
            <span className={styles.label}>Home Delivery</span>
            <span className={styles.value}>{displayPharmacy.homeDelivery ? 'Enabled' : 'Disabled'}</span>
          </div>
          <div className={styles.field}>
            <span className={styles.label}>Emergency Delivery</span>
            <span className={styles.value}>{displayPharmacy.emergencyDelivery ? 'Enabled' : 'Disabled'}</span>
          </div>
        </div>
      </div>

      <div className={styles.section}>
        <h3 className={styles.sectionTitle}>Location</h3>
        <div className={styles.field} style={{ marginBottom: '16px' }}>
          <span className={styles.label}>Full Address</span>
          <span className={styles.value}>{displayPharmacy.address || 'N/A'}</span>
        </div>
        <div className={styles.grid}>
          <div className={styles.field}>
            <span className={styles.label}>City</span>
            <span className={styles.value}>{displayPharmacy.city || 'N/A'}</span>
          </div>
          <div className={styles.field}>
            <span className={styles.label}>State</span>
            <span className={styles.value}>{displayPharmacy.state || 'N/A'}</span>
          </div>
          <div className={styles.field}>
            <span className={styles.label}>Pincode</span>
            <span className={styles.value}>{displayPharmacy.pincode || 'N/A'}</span>
          </div>
          <div className={styles.field}>
            <span className={styles.label}>Coordinates</span>
            <span className={styles.value}>
              {displayPharmacy.location?.lat ? `${displayPharmacy.location.lat.toFixed(4)}, ${displayPharmacy.location.lng.toFixed(4)}` : 'N/A'}
            </span>
          </div>
        </div>
      </div>

      <div className={styles.statusContainer}>
        <div className={styles.statusHeader}>
          <span className={styles.label}>Current Status</span>
          <span className={`${styles.statusBadge} ${getStatusClass(currentCategory)}`}>
            {currentCategory}
          </span>
        </div>
        
        <div className={styles.statusActions}>
          {currentCategory === 'Submitted' && (
            <button 
              className={`${styles.actionBtn} ${styles.btnApprove}`}
              style={{ backgroundColor: '#f59e0b', color: 'white', borderColor: '#f59e0b' }}
              onClick={() => handleStatusChange('Under Review')}
              disabled={updating}
            >
              Begin Review
            </button>
          )}
          {(currentCategory === 'Under Review' || currentCategory === 'Pending Approval') && (
            <>
              <button 
                className={`${styles.actionBtn} ${styles.btnApprove}`}
                onClick={() => handleStatusChange('Approved')}
                disabled={updating}
              >
                Approve Pharmacy
              </button>
              <button 
                className={`${styles.actionBtn} ${styles.btnReject}`}
                onClick={() => handleStatusChange('Rejected')}
                disabled={updating}
              >
                Reject Pharmacy
              </button>
            </>
          )}
          {currentCategory === 'Approved' && (
            <button 
              className={`${styles.actionBtn} ${styles.btnSuspend}`}
              onClick={() => handleStatusChange('Suspended')}
              disabled={updating}
            >
              Suspend Account
            </button>
          )}
          {currentCategory === 'Suspended' && (
            <button 
              className={`${styles.actionBtn} ${styles.btnApprove}`}
              onClick={() => handleStatusChange('Approved')}
              disabled={updating}
            >
              Re-Approve
            </button>
          )}
          {currentCategory === 'Draft' && (
            <div style={{ fontSize: '0.875rem', color: '#64748b' }}>
              Vendor has not submitted documents yet.
            </div>
          )}
        </div>
      </div>
    </SidePanel>
  );
}

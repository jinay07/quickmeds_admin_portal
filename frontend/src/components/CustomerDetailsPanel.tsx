"use client";
import React, { useState } from 'react';
import SidePanel from './SidePanel';
import styles from './OrderDetailsPanel.module.css';

interface CustomerDetailsPanelProps {
  isOpen: boolean;
  onClose: () => void;
  customer: any;
}

export default function CustomerDetailsPanel({ isOpen, onClose, customer }: CustomerDetailsPanelProps) {
  const customerRef = React.useRef(customer);
  
  React.useEffect(() => {
    if (customer) customerRef.current = customer;
  }, [customer]);

  const displayCustomer = customer || customerRef.current;
  if (!displayCustomer) return null;

  return (
    <SidePanel isOpen={isOpen} onClose={onClose} title="Customer Profile">
      <div className={styles.section}>
        <h3 className={styles.sectionTitle}>Basic Information</h3>
        <div className={styles.grid}>
          <div className={styles.field}>
            <span className={styles.label}>Full Name</span>
            <span className={styles.value}>{displayCustomer.name || 'N/A'}</span>
          </div>
          <div className={styles.field}>
            <span className={styles.label}>Customer ID</span>
            <span className={styles.value}>{displayCustomer.id || 'N/A'}</span>
          </div>
          <div className={styles.field}>
            <span className={styles.label}>Phone Number</span>
            <span className={styles.value}>{displayCustomer.mobile || displayCustomer.phone || 'N/A'}</span>
          </div>
          <div className={styles.field}>
            <span className={styles.label}>Email Address</span>
            <span className={styles.value}>{displayCustomer.email || 'N/A'}</span>
          </div>
        </div>
      </div>

      <div className={styles.section}>
        <h3 className={styles.sectionTitle}>Account Details</h3>
        <div className={styles.grid}>
          <div className={styles.field}>
            <span className={styles.label}>Date Joined</span>
            <span className={styles.value}>
              {displayCustomer.createdAt?.toDate 
                ? displayCustomer.createdAt.toDate().toLocaleString() 
                : displayCustomer.createdAt 
                  ? new Date(displayCustomer.createdAt).toLocaleString()
                  : 'N/A'}
            </span>
          </div>
          <div className={styles.field}>
            <span className={styles.label}>FCM Token Present</span>
            <span className={styles.value}>{displayCustomer.fcmToken ? 'Yes' : 'No'}</span>
          </div>
        </div>
      </div>
    </SidePanel>
  );
}

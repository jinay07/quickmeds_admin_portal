"use client";
import React, { useState, useEffect } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import styles from './page.module.css';

export default function SettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');
  
  // Settings State
  const [formData, setFormData] = useState<any>({
    deliveryRadiusKm: 10,
    freeDeliveryAbove: 800,
    minimumOrderAmount: 99,
    supportEmail: 'support@quickmeds.com',
    supportPhone: '+91-80000-00000',
  });

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const docRef = doc(db, 'settings', 'global');
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
          const data = docSnap.data();
          setFormData({
            deliveryRadiusKm: data.deliveryRadiusKm ?? 10,
            freeDeliveryAbove: data.freeDeliveryAbove ?? 800,
            minimumOrderAmount: data.minimumOrderAmount ?? 99,
            supportEmail: data.supportEmail ?? 'support@quickmeds.com',
            supportPhone: data.supportPhone ?? '+91-80000-00000',
          });
        }
      } catch (error) {
        console.error("Error fetching settings:", error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchSettings();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type } = e.target;
    setFormData((prev: any) => ({
      ...prev,
      [name]: type === 'number' ? (value === '' ? '' : Number(value)) : value
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    
    try {
      const docRef = doc(db, 'settings', 'global');
      await setDoc(docRef, {
        ...formData,
        id: 'global',
        updatedAt: new Date().toLocaleString('en-US', { 
          month: 'long', day: 'numeric', year: 'numeric', 
          hour: 'numeric', minute: 'numeric', second: 'numeric', 
          hour12: true, timeZoneName: 'short' 
        })
      }, { merge: true });
      
      showToast('Settings successfully updated!');
    } catch (error) {
      console.error("Error saving settings:", error);
      showToast('Error updating settings. Check permissions.');
    } finally {
      setSaving(false);
    }
  };

  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => setToast(''), 3000);
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', color: 'var(--color-primary)' }}>
        <h2>Loading Settings...</h2>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Global Settings</h1>
          <p className={styles.subtitle}>Configure operational parameters for the QuickMeds platform</p>
        </div>
      </div>

      <div className={styles.card}>
        <form className={styles.formGrid} onSubmit={handleSave}>
          
          <h2 className={styles.sectionTitle}>Delivery & Order Rules</h2>
          
          <div className={styles.fieldGroup}>
            <label className={styles.label}>Minimum Order Amount (₹)</label>
            <input 
              type="number" 
              name="minimumOrderAmount"
              value={formData.minimumOrderAmount}
              onChange={handleChange}
              className={styles.input}
              required
            />
          </div>

          <div className={styles.fieldGroup}>
            <label className={styles.label}>Free Delivery Above (₹)</label>
            <input 
              type="number" 
              name="freeDeliveryAbove"
              value={formData.freeDeliveryAbove}
              onChange={handleChange}
              className={styles.input}
              required
            />
          </div>

          <div className={styles.fieldGroup}>
            <label className={styles.label}>Max Delivery Radius (Km)</label>
            <input 
              type="number" 
              name="deliveryRadiusKm"
              value={formData.deliveryRadiusKm}
              onChange={handleChange}
              className={styles.input}
              required
            />
          </div>

          <div className={styles.divider}></div>

          <h2 className={styles.sectionTitle}>Customer Support</h2>

          <div className={styles.fieldGroup}>
            <label className={styles.label}>Support Email</label>
            <input 
              type="email" 
              name="supportEmail"
              value={formData.supportEmail}
              onChange={handleChange}
              className={styles.input}
              required
            />
          </div>

          <div className={styles.fieldGroup}>
            <label className={styles.label}>Support Phone</label>
            <input 
              type="text" 
              name="supportPhone"
              value={formData.supportPhone}
              onChange={handleChange}
              className={styles.input}
              required
            />
          </div>

          <div className={styles.actions}>
            <button type="submit" className={styles.btnSave} disabled={saving}>
              {saving ? 'Saving...' : 'Save Settings'}
            </button>
          </div>

        </form>
      </div>

      {toast && (
        <div className={styles.toast}>
          {toast}
        </div>
      )}
    </div>
  );
}

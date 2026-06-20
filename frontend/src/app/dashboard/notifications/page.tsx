"use client";
import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, doc, setDoc, serverTimestamp, query, orderBy, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import SidePanel from '@/components/SidePanel';
import styles from './page.module.css';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  
  const [audienceType, setAudienceType] = useState('All Customers');
  const [targetId, setTargetId] = useState('');
  const [entityList, setEntityList] = useState<any[]>([]);
  
  const [formData, setFormData] = useState({ 
    title: '', 
    body: ''
  });

  useEffect(() => {
    const notifRef = collection(db, 'notifications');
    const q = query(notifRef, orderBy('createdAt', 'desc'));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetched = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as any));
      setNotifications(fetched);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    // Fetch specific entities when selected
    const fetchEntities = async (collectionName: string) => {
      const q = query(collection(db, collectionName));
      const snap = await getDocs(q);
      setEntityList(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    };

    if (audienceType === 'Specific Customer') fetchEntities('customers');
    else if (audienceType === 'Specific Pharmacy') fetchEntities('pharmacies');
    else if (audienceType === 'Specific Delivery Partner') fetchEntities('deliveryPartners');
    else setEntityList([]);
    setTargetId('');
  }, [audienceType]);

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.body) return;
    
    let finalTarget = audienceType;
    if (audienceType.startsWith('Specific') && targetId) {
      const selected = entityList.find(e => e.id === targetId);
      finalTarget = selected ? `${audienceType} (${selected.name || selected.firstName || selected.id})` : audienceType;
    }

    setSubmitting(true);
    try {
      const docRef = doc(collection(db, 'notifications'));
      await setDoc(docRef, {
        title: formData.title,
        body: formData.body,
        target: finalTarget,
        status: 'Sent',
        createdAt: serverTimestamp()
      });
      setIsModalOpen(false);
      setFormData({ title: '', body: '' });
      setAudienceType('All Customers');
      setTargetId('');
    } catch (e) {
      console.error("Error creating notification:", e);
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (ts: any) => {
    if (!ts) return 'Just now';
    const date = ts.toDate ? ts.toDate() : new Date(ts);
    return date.toLocaleString('en-US', { 
      month: 'short', day: 'numeric', 
      hour: 'numeric', minute: 'numeric', hour12: true 
    });
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', color: 'var(--color-primary)' }}>
        <h2>Loading Notifications...</h2>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Broadcast Notifications {!loading && <span className="countBadge">{notifications.length} Notifications</span>}</h1>
          <p className={styles.subtitle}>Send push announcements to users, pharmacies, or delivery partners.</p>
        </div>
        <button className={styles.btnAdd} onClick={() => setIsModalOpen(true)}>
          + Compose Message
        </button>
      </div>

      <div className={styles.tableCard}>
        <div className={styles.tableWrapper}>
          {notifications.length === 0 ? (
            <div className={styles.emptyState}>No notifications have been sent yet.</div>
          ) : (
            <table className={styles.table}>
              <thead>
                <tr>
                  <th className={styles.th}>Message Details</th>
                  <th className={styles.th}>Target Audience</th>
                  <th className={styles.th}>Sent Date</th>
                  <th className={styles.th}>Status</th>
                </tr>
              </thead>
              <tbody>
                {notifications.map((notif) => (
                  <tr key={notif.id} className={styles.tr}>
                    <td className={styles.td}>
                      <span className={styles.boldText}>{notif.title}</span>
                      <span className={styles.subText}>{notif.body}</span>
                    </td>
                    <td className={styles.td}>
                      <span className={styles.targetBadge}>{notif.target}</span>
                    </td>
                    <td className={styles.td}>
                      <span className={styles.subText}>{formatDate(notif.createdAt)}</span>
                    </td>
                    <td className={styles.td}>
                      <span className={styles.boldText} style={{ color: '#22c55e' }}>{notif.status || 'Sent'}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <SidePanel isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Compose Notification">
        <form onSubmit={handleAddSubmit}>
          
          <div className={styles.formGroup}>
            <label className={styles.label}>Target Audience</label>
            <select 
              className={styles.select}
              value={audienceType}
              onChange={(e) => setAudienceType(e.target.value)}
            >
              <option value="All Customers">All Customers</option>
              <option value="Specific Customer">Specific Customer</option>
              <option value="All Pharmacies">All Pharmacies</option>
              <option value="Specific Pharmacy">Specific Pharmacy</option>
              <option value="All Delivery Partners">All Delivery Partners</option>
              <option value="Specific Delivery Partner">Specific Delivery Partner</option>
            </select>
          </div>

          {entityList.length > 0 && (
            <div className={styles.formGroup}>
              <label className={styles.label}>Select Specific Target</label>
              <select 
                className={styles.select}
                value={targetId}
                onChange={(e) => setTargetId(e.target.value)}
                required
              >
                <option value="">-- Choose from list --</option>
                {entityList.map(entity => (
                  <option key={entity.id} value={entity.id}>
                    {entity.name || `${entity.firstName || ''} ${entity.lastName || ''}` || entity.id}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className={styles.formGroup}>
            <label className={styles.label}>Notification Title</label>
            <input 
              type="text" 
              value={formData.title}
              onChange={(e) => setFormData({...formData, title: e.target.value})}
              className={styles.input}
              placeholder="e.g. Free Delivery Weekend!"
              required 
            />
          </div>

          <div className={styles.formGroup}>
            <label className={styles.label}>Message Body</label>
            <textarea 
              value={formData.body}
              onChange={(e) => setFormData({...formData, body: e.target.value})}
              className={`${styles.input} ${styles.textarea}`}
              placeholder="Enter the main message text here..."
              required 
            />
          </div>

          <div className={styles.modalActions}>
            <button type="button" className={styles.btnCancel} onClick={() => setIsModalOpen(false)}>Cancel</button>
            <button type="submit" className={styles.btnSubmit} disabled={submitting}>
              {submitting ? 'Sending...' : 'Send Broadcast'}
            </button>
          </div>
        </form>
      </SidePanel>
    </div>
  );
}

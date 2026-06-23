"use client";
import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, doc, updateDoc, serverTimestamp, query, orderBy, addDoc, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { logAuditAction } from '@/lib/audit';
import { Search } from 'lucide-react';
import styles from './page.module.css';

export default function PrescriptionsPage() {
  const [prescriptions, setPrescriptions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');
  const [selectedRx, setSelectedRx] = useState<any>(null);
  const [adminNotes, setAdminNotes] = useState('');
  const [isClosing, setIsClosing] = useState(false);
  const [customersMap, setCustomersMap] = useState<Record<string, string>>({});

  const FILTERS = ['All', 'Pending Review', 'Approved', 'Rejected'];

  // Fetch all customer names once so we can show "Name (ID)" in the table
  useEffect(() => {
    const fetchCustomers = async () => {
      try {
        const snap = await getDocs(collection(db, 'customers'));
        const map: Record<string, string> = {};
        snap.forEach(d => {
          const data = d.data();
          const name = data.displayName || data.name || data.fullName || '';
          if (name) map[d.id] = name;
        });
        setCustomersMap(map);
      } catch (e) {
        console.error('Failed to fetch customers', e);
      }
    };
    fetchCustomers();
  }, []);

  useEffect(() => {
    const rxRef = collection(db, 'prescriptions');
    const q = query(rxRef, orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetched = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setPrescriptions(fetched);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleClosePanel = () => {
    setIsClosing(true);
    setTimeout(() => {
      setSelectedRx(null);
      setIsClosing(false);
    }, 250);
  };

  const handleStatusChange = async (newStatus: string) => {
    if (!selectedRx) return;
    try {
      // 1. Update the Prescription Document
      await updateDoc(doc(db, 'prescriptions', selectedRx.id), {
        status: newStatus,
        notes: adminNotes,
        reviewedAt: serverTimestamp(),
        reviewedBy: 'Admin'
      });
      
      // 2. Update the related order based on the new prescription status
      if (selectedRx.orderId) {
        if (newStatus === 'Rejected') {
          await updateDoc(doc(db, 'orders', selectedRx.orderId), {
            status: 'Cancelled',
            cancelReason: `Prescription rejected: ${adminNotes || 'Invalid document'}`,
            cancelledAt: serverTimestamp()
          });
        } else if (newStatus === 'Approved') {
          await updateDoc(doc(db, 'orders', selectedRx.orderId), {
            status: 'pending', // Move out of 'Pending Verification'
          });
        }
      }
      
      // Write to Audit Logs
      await addDoc(collection(db, 'auditLogs'), {
        action: `Prescription ${newStatus}`,
        adminEmail: 'admin@quickmeds.com',
        targetId: selectedRx.id,
        details: `Customer: ${selectedRx.userId || 'Unknown'}. Notes: ${adminNotes || 'None'}`,
        createdAt: serverTimestamp()
      });

      alert(`Prescription marked as ${newStatus}`);
      handleClosePanel();
      setAdminNotes('');
    } catch (e: any) {
      console.error("Error updating prescription:", e);
      alert("Update failed: " + e.message);
    }
  };

  const filteredPrescriptions = prescriptions.filter(rx => {
    if (activeFilter !== 'All' && rx.status !== activeFilter) return false;
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    const userName = customersMap[rx.userId] || '';
    return (
      (rx.userId || '').toLowerCase().includes(q) ||
      (rx.id || '').toLowerCase().includes(q) ||
      userName.toLowerCase().includes(q)
    );
  });

  const getStatusClass = (status: string) => {
    switch (status) {
      case 'Approved': return styles.statusActive;
      case 'Rejected': return styles.statusRejected;
      default: return styles.statusPending;
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', color: 'var(--color-primary)' }}>
        <h2>Loading Prescriptions...</h2>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Prescription Verification Engine {!loading && <span className="countBadge">{filteredPrescriptions.length} Prescriptions</span>}</h1>
          <p className={styles.subtitle}>
            Review uploaded medical prescriptions for legal compliance.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: '#9ca3af' }} />
            <input 
              type="text" 
              placeholder="Search by Name, User ID or Rx ID..." 
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              style={{ padding: '10px 10px 10px 36px', borderRadius: '20px', border: '1px solid #e0e0e0', outline: 'none', width: '300px' }}
            />
          </div>
        </div>
      </div>

      <div className={styles.filterTabsWrapper}>
        <div className={styles.filterTabs}>
          {FILTERS.map(f => (
            <button 
              key={f}
              className={`${styles.filterTab} ${activeFilter === f ? styles.filterTabActive : ''}`}
              onClick={() => setActiveFilter(f)}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.tableCard}>
        <div className={styles.tableWrapper}>
          {filteredPrescriptions.length === 0 ? (
            <div className={styles.emptyState}>No prescriptions found.</div>
          ) : (
            <table className={styles.table}>
              <thead>
                <tr>
                  <th className={styles.th}>Rx ID</th>
                  <th className={styles.th}>Customer</th>
                  <th className={styles.th}>Uploaded Date</th>
                  <th className={styles.th}>OCR Status</th>
                  <th className={styles.th}>Status</th>
                  <th className={styles.th}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredPrescriptions.map((rx) => {
                  const userName = customersMap[rx.userId] || '';
                  return (
                    <tr key={rx.id} className={styles.tr}>
                      <td className={styles.td}>
                        <span className={styles.primaryText}>#{rx.id.slice(0, 8).toUpperCase()}</span>
                      </td>
                      <td className={styles.td}>
                        {userName && (
                          <span className={styles.boldText} style={{ display: 'block' }}>{userName}</span>
                        )}
                        <span className={styles.subText} style={{ fontSize: '11px', color: '#64748b' }}>
                          ID: {rx.userId || 'Unknown'}
                        </span>
                      </td>
                      <td className={styles.td}>
                        <span className={styles.boldText}>
                          {rx.createdAt?.toDate ? rx.createdAt.toDate().toLocaleDateString() : 'N/A'}
                        </span>
                      </td>
                      <td className={styles.td}>
                        {rx.ocrConfidence ? (
                          <div style={{ display: 'flex', flexDirection: 'column' }}>
                            <span style={{ fontWeight: 'bold', color: rx.ocrConfidence >= 85 ? '#16a34a' : '#ea580c' }}>
                              {rx.ocrConfidence}% Confidence
                            </span>
                            <span className={styles.subText} style={{ marginTop: 2 }}>
                              {rx.ocrConfidence >= 85 ? 'Auto-Approved' : 'Needs Review'}
                            </span>
                          </div>
                        ) : (
                          <span className={styles.subText}>Not Scanned</span>
                        )}
                      </td>
                      <td className={styles.td}>
                        <span className={`${styles.statusBadge} ${getStatusClass(rx.status)}`}>
                          {rx.status || 'Pending Review'}
                        </span>
                      </td>
                      <td className={styles.td}>
                        <button className={styles.btnAction} onClick={() => {
                          setSelectedRx(rx);
                          setAdminNotes(rx.notes || '');
                        }}>
                          Review
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {selectedRx && (
        <div className={`${styles.modalOverlay} ${isClosing ? styles.modalOverlayClosing : ''}`} onClick={handleClosePanel}>
          <div className={`${styles.modal} ${isClosing ? styles.modalClosing : ''}`} style={{ maxWidth: '600px' }} onClick={e => e.stopPropagation()}>
            <h2 className={styles.modalTitle}>Prescription Review</h2>
            
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={{ backgroundColor: '#f8fafc', padding: '16px', borderRadius: '12px', textAlign: 'center' }}>
                {(selectedRx.fileUrl || selectedRx.imageUrl) ? (
                  <img src={(selectedRx.fileUrl || selectedRx.imageUrl).replace('http://', 'https://')} alt="Prescription" style={{ maxHeight: '400px', maxWidth: '100%', objectFit: 'contain' }} />
                ) : (
                  <div style={{ padding: '40px', color: '#64748b' }}>No image provided</div>
                )}
              </div>

              {/* Customer Info */}
              <div style={{ backgroundColor: '#f0f9ff', padding: '12px', borderRadius: '8px', fontSize: '0.85rem' }}>
                <div style={{ marginBottom: '4px' }}>
                  <strong style={{ color: '#0369a1' }}>Customer Name:</strong>{' '}
                  <span style={{ color: '#0c4a6e' }}>{customersMap[selectedRx.userId] || 'Unknown'}</span>
                </div>
                <div>
                  <strong style={{ color: '#0369a1' }}>User ID:</strong>{' '}
                  <span style={{ color: '#64748b', fontFamily: 'monospace', fontSize: '0.8rem' }}>{selectedRx.userId || 'N/A'}</span>
                </div>
              </div>

              <div>
                <h4 style={{ marginBottom: '8px', fontSize: '0.9rem', color: '#334155' }}>Customer Cart Items</h4>
                <div style={{ backgroundColor: '#fdf4ff', padding: '12px', borderRadius: '8px', fontSize: '0.85rem', color: '#86198f', fontWeight: '500' }}>
                  {selectedRx.cartMedicines && selectedRx.cartMedicines.length > 0 
                    ? selectedRx.cartMedicines.join(', ') 
                    : 'No specific medicines recorded.'}
                </div>
              </div>

              <div>
                <h4 style={{ marginBottom: '8px', fontSize: '0.9rem', color: '#334155' }}>Extracted Prescription Data</h4>
                <div style={{ backgroundColor: '#f0fdf4', padding: '12px', borderRadius: '8px', fontSize: '0.85rem' }}>
                  <div style={{ marginBottom: '8px' }}><strong style={{ color: '#166534' }}>Doctor Name:</strong> {selectedRx.ocrDoctorName || 'Not found'}</div>
                  <div style={{ marginBottom: '8px' }}><strong style={{ color: '#166534' }}>Date:</strong> {selectedRx.ocrDate || 'Not found'}</div>
                  <div><strong style={{ color: '#166534' }}>Medicines Found:</strong> 
                    <span style={{ marginLeft: '4px', color: '#15803d' }}>
                      {selectedRx.ocrMedicinesFound && selectedRx.ocrMedicinesFound.length > 0 
                        ? selectedRx.ocrMedicinesFound.join(', ') 
                        : 'None clearly identified.'}
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <h4 style={{ marginBottom: '8px', fontSize: '0.9rem', color: '#334155' }}>Raw OCR Text</h4>
                <div style={{ backgroundColor: '#f1f5f9', padding: '12px', borderRadius: '8px', fontSize: '0.8rem', fontFamily: 'monospace', whiteSpace: 'pre-wrap' }}>
                  {selectedRx.ocrText || 'No text extracted.'}
                </div>
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label}>Admin Notes (Visible to Customer if Rejected)</label>
                <textarea 
                  className={styles.input} 
                  rows={3} 
                  value={adminNotes} 
                  onChange={e => setAdminNotes(e.target.value)} 
                  placeholder="e.g. Image is too blurry to read." 
                  disabled={selectedRx.status !== 'Pending Review'}
                />
              </div>

              <div style={{ flex: 1 }}></div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '20px' }}>
                {selectedRx.status === 'Pending Review' ? (
                  <>
                    <button 
                      onClick={() => handleStatusChange('Approved')}
                      style={{ width: '100%', backgroundColor: '#10b981', color: 'white', padding: '12px', borderRadius: '8px', fontWeight: 600, border: 'none', cursor: 'pointer' }}
                    >
                      Approve Prescription
                    </button>
                    <button 
                      onClick={() => handleStatusChange('Rejected')}
                      style={{ width: '100%', backgroundColor: '#ef4444', color: 'white', padding: '12px', borderRadius: '8px', fontWeight: 600, border: 'none', cursor: 'pointer' }}
                    >
                      Reject &amp; Cancel Related Orders
                    </button>
                  </>
                ) : (
                  <div style={{ padding: '12px', backgroundColor: '#f1f5f9', borderRadius: '8px', textAlign: 'center', color: '#64748b', fontWeight: 500 }}>
                    This prescription has been {selectedRx.status}.
                  </div>
                )}
                <button 
                  onClick={handleClosePanel}
                  style={{ width: '100%', backgroundColor: 'transparent', color: '#64748b', padding: '12px', borderRadius: '8px', fontWeight: 600, border: '1px solid #cbd5e1', cursor: 'pointer' }}
                >
                  Close Panel (No Action)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

"use client";
import React, { useState } from 'react';
import SidePanel from './SidePanel';
import styles from './OrderDetailsPanel.module.css';
import { doc, updateDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import dynamic from 'next/dynamic';

const LiveTrackingMap = dynamic(() => import('./LiveTrackingMap'), { 
  ssr: false, 
  loading: () => <div style={{ height: '300px', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#f8fafc', borderRadius: '12px', marginTop: '16px' }}>Loading Map...</div> 
});

interface OrderDetailsPanelProps {
  isOpen: boolean;
  onClose: () => void;
  order: any;
  pharmaciesMap?: Record<string, any>;
}

export default function OrderDetailsPanel({ isOpen, onClose, order, pharmaciesMap = {} }: OrderDetailsPanelProps) {
  const orderRef = React.useRef(order);
  const [confirmModal, setConfirmModal] = useState<{type: 'Deliver' | 'Cancel'} | null>(null);
  const [prescriptionUrl, setPrescriptionUrl] = useState<string | null>(null);
  const [loadingPrescription, setLoadingPrescription] = useState(false);
  const [onlinePartners, setOnlinePartners] = useState<any[]>([]);

  React.useEffect(() => {
    // Fetch online delivery partners for assignment
    const fetchPartners = async () => {
      try {
        const q = query(collection(db, 'deliveryPartners'), where('isOnline', '==', true), where('approvalStatus', '==', 'approved'));
        const snap = await getDocs(q);
        const partners = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setOnlinePartners(partners);
      } catch (e) {
        console.error('Failed to fetch online partners', e);
      }
    };
    if (isOpen) {
      fetchPartners();
    }
  }, [isOpen]);
  
  React.useEffect(() => {
    if (order) {
      orderRef.current = order;
      if (order.requiresPrescription) {
        setLoadingPrescription(true);
        const fetchPrescription = async () => {
          try {
            const q = query(collection(db, 'prescriptions'), where('orderId', '==', order.id));
            const snap = await getDocs(q);
            if (!snap.empty) {
              const rxData = snap.docs[0].data();
              setPrescriptionUrl(rxData.fileUrl || rxData.imageUrl || null);
            } else {
              setPrescriptionUrl(null);
            }
          } catch (e) {
            console.error('Failed to fetch prescription', e);
          } finally {
            setLoadingPrescription(false);
          }
        };
        fetchPrescription();
      } else {
        setPrescriptionUrl(null);
      }
    }
  }, [order]);

  const displayOrder = order || orderRef.current;
  if (!displayOrder) return null;

  const getStatusClass = (status: string) => {
    const s = (status || '').toLowerCase();
    if (s.includes('transit')) return styles.statusTransit;
    if (s.includes('deliver')) return styles.statusDelivered;
    if (s.includes('cancel') || s.includes('fail')) return styles.statusCancelled;
    return styles.statusPending;
  };

  const truePharmacyName = displayOrder.pharmacyId && pharmaciesMap[displayOrder.pharmacyId] 
    ? pharmaciesMap[displayOrder.pharmacyId].name 
    : (displayOrder.pharmacyName || 'QuickMeds Pharmacy');
    
  const items = Array.isArray(displayOrder.items) ? displayOrder.items : [];
  
  const totalItems = items.reduce((acc: number, item: any) => acc + (item.quantity || 1), 0);
  
  // Calculate financials safely in case totalAmount wasn't directly stored
  const subtotal = items.reduce((sum: number, item: any) => sum + ((item.price || 0) * (item.quantity || 1)), 0);
  const total = displayOrder.totalAmount || subtotal;
  const fees = total - subtotal;

  const formatFullAddress = (addr: any) => {
    if (!addr) return 'Address not provided';
    const parts = [];
    if (addr.houseNo) parts.push(addr.houseNo);
    if (addr.street) parts.push(addr.street);
    if (addr.landmark) parts.push(addr.landmark);
    if (addr.locality) parts.push(addr.locality);
    if (addr.city) parts.push(addr.city);
    if (addr.state) parts.push(addr.state);
    if (addr.pincode) parts.push(addr.pincode);
    
    // Pick up any extra string fields just in case
    Object.keys(addr).forEach(k => {
      if (!['houseNo', 'street', 'landmark', 'locality', 'city', 'state', 'pincode', 'name', 'mobile', 'id', 'createdAt', 'userId', 'status', 'type'].includes(k)) {
        if (typeof addr[k] === 'string' && addr[k].trim() !== '') {
          parts.push(addr[k]);
        }
      }
    });
    return parts.filter(Boolean).join(', ') || 'Address not provided';
  };

  return (
    <SidePanel isOpen={isOpen} onClose={onClose} title="Order Details">
      
      <div className={styles.section}>
        <h3 className={styles.sectionTitle}>Order Information</h3>
        <div className={styles.grid}>
          <div className={styles.field}>
            <span className={styles.label}>Order ID</span>
            <span className={styles.value}>{displayOrder.id}</span>
          </div>
          <div className={styles.field}>
            <span className={styles.label}>Date Created</span>
            <span className={styles.value}>
              {displayOrder.createdAt?.toDate ? displayOrder.createdAt.toDate().toLocaleString() : new Date(displayOrder.createdAt).toLocaleString()}
            </span>
          </div>
          <div className={styles.field}>
            <span className={styles.label}>Fulfilling Pharmacy</span>
            <span className={styles.value}>{truePharmacyName}</span>
          </div>
          <div className={styles.field}>
            <span className={styles.label}>Pharmacy ID</span>
            <span className={styles.value}>{displayOrder.pharmacyId || 'N/A'}</span>
          </div>
        </div>
      </div>

      <div className={styles.section}>
        <h3 className={styles.sectionTitle}>Customer & Delivery</h3>
        <div className={styles.field} style={{ marginBottom: '16px' }}>
          <span className={styles.label}>Customer Name</span>
          <span className={styles.value}>{displayOrder.deliveryAddress?.name || 'N/A'}</span>
        </div>
        <div className={styles.field} style={{ marginBottom: '16px' }}>
          <span className={styles.label}>Customer ID</span>
          <span className={styles.value}>{displayOrder.userId || 'Guest'}</span>
        </div>
        <div className={styles.field} style={{ marginBottom: '16px' }}>
          <span className={styles.label}>Phone Number</span>
          <span className={styles.value}>{displayOrder.deliveryAddress?.mobile || 'N/A'}</span>
        </div>
        <div className={styles.field}>
          <span className={styles.label}>Delivery Address</span>
          <span className={styles.value} style={{ lineHeight: '1.4' }}>
            {formatFullAddress(displayOrder.deliveryAddress)}
          </span>
        </div>

        {displayOrder.status && (displayOrder.status.toLowerCase().includes('transit') || displayOrder.status.toLowerCase().includes('deliver') || displayOrder.status.toLowerCase().includes('pack')) && (
          <div style={{ marginTop: '24px' }}>
            <h4 style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-text)', marginBottom: '8px' }}>Live Tracking</h4>
            <LiveTrackingMap 
              customerLocation={displayOrder.deliveryAddress?.location} 
              pharmacyLocation={displayOrder.pharmacyId && pharmaciesMap[displayOrder.pharmacyId] ? pharmaciesMap[displayOrder.pharmacyId].location : undefined}
              partnerLocation={displayOrder.partnerLocation}
            />
          </div>
        )}
      </div>

      <div className={styles.section}>
        <h3 className={styles.sectionTitle}>Items Ordered ({totalItems})</h3>
        <div className={styles.itemList}>
          {items.map((item: any, idx: number) => (
            <div key={idx} className={styles.itemCard}>
              <div>
                <div className={styles.itemName}>{item.name}</div>
                <div className={styles.itemMeta}>Qty: {item.quantity || 1} • ₹{item.price || 0} each</div>
              </div>
              <div className={styles.itemTotal}>
                ₹{(item.price || 0) * (item.quantity || 1)}
              </div>
            </div>
          ))}
          {items.length === 0 && <div className={styles.itemMeta}>No items found in order.</div>}
        </div>

        <div className={styles.financials}>
          <div className={styles.finRow}>
            <span>Subtotal</span>
            <span>₹{subtotal.toFixed(2)}</span>
          </div>
          <div className={styles.finRow}>
            <span>Taxes & Fees</span>
            <span>₹{Math.max(0, fees).toFixed(2)}</span>
          </div>
          <div className={styles.finTotal}>
            <span>Total Amount</span>
            <span>₹{total.toFixed(2)}</span>
          </div>
        </div>
      </div>

      {displayOrder.payouts && (
        <div className={styles.section}>
          <h3 className={styles.sectionTitle}>Financial Splits</h3>
          <div className={styles.financials}>
            <div className={styles.finRow}>
              <span>Pharmacy Payout</span>
              <span style={{ fontWeight: '600', color: 'var(--color-text-dark)' }}>₹{displayOrder.payouts.pharmacy?.toFixed(2) || '0.00'}</span>
            </div>
            <div className={styles.finRow}>
              <span>Delivery Partner Payout</span>
              <span style={{ fontWeight: '600', color: 'var(--color-text-dark)' }}>₹{displayOrder.payouts.deliveryPartner?.toFixed(2) || '0.00'}</span>
            </div>
            <div className={styles.finTotal}>
              <span>QuickMeds Platform Revenue</span>
              <span style={{ color: 'var(--color-primary)' }}>₹{displayOrder.payouts.platform?.toFixed(2) || '0.00'}</span>
            </div>
          </div>
        </div>
      )}

      {displayOrder.requiresPrescription && (
        <div className={styles.section}>
          <h3 className={styles.sectionTitle}>Prescription Attached</h3>
          {loadingPrescription ? (
            <div style={{ color: '#64748b', fontSize: '0.9rem', padding: '16px', textAlign: 'center' }}>Loading prescription...</div>
          ) : prescriptionUrl ? (
            <div style={{ backgroundColor: '#f8fafc', padding: '12px', borderRadius: '8px', textAlign: 'center', border: '1px solid #e2e8f0' }}>
              <img 
                src={prescriptionUrl} 
                alt="Prescription" 
                style={{ maxHeight: '200px', maxWidth: '100%', objectFit: 'contain', borderRadius: '4px', cursor: 'pointer' }} 
                onClick={() => window.open(prescriptionUrl, '_blank')}
                title="Click to view full size"
              />
              <div style={{ marginTop: '8px', fontSize: '0.8rem', color: '#64748b' }}>Click image to open full size</div>
            </div>
          ) : (
            <div style={{ color: '#ef4444', fontSize: '0.9rem', padding: '12px', backgroundColor: '#fef2f2', borderRadius: '8px', border: '1px solid #fecaca' }}>
              ⚠️ Prescription required but not uploaded or found.
            </div>
          )}
        </div>
      )}

      <div className={styles.statusContainer}>
        <div className={styles.statusHeader}>
          <span className={styles.label}>Current Status</span>
          <span className={`${styles.statusBadge} ${getStatusClass(displayOrder.status)}`}>
            {displayOrder.status || 'Pending'}
          </span>
        </div>
        <div className={styles.field} style={{ marginBottom: '16px' }}>
          <span className={styles.label}>Payment Method</span>
          <span className={styles.value}>{displayOrder.paymentMethod || 'COD'}</span>
        </div>

        {/* Admin Actions */}
        <div className={styles.statusActions} style={{ marginTop: '16px', display: 'flex', gap: '8px', flexWrap: 'wrap', flexDirection: 'column' }}>
          {displayOrder.status !== 'Delivered' && !displayOrder.status?.toLowerCase().includes('cancel') && (
            <>
              {/* Partner Assignment UI */}
              <div style={{ padding: '12px', backgroundColor: '#f0f9ff', borderRadius: '8px', border: '1px solid #bae6fd', marginBottom: '8px' }}>
                <h4 style={{ fontSize: '0.875rem', fontWeight: 600, color: '#0369a1', marginBottom: '8px' }}>Assign Delivery Partner</h4>
                {displayOrder.deliveryPartnerId ? (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.875rem', color: '#0f172a' }}>Assigned Partner ID: <strong style={{ color: '#0369a1' }}>{displayOrder.deliveryPartnerId}</strong></span>
                    <button 
                      onClick={async () => {
                        await updateDoc(doc(db, 'orders', displayOrder.id), { deliveryPartnerId: null });
                      }}
                      style={{ padding: '4px 8px', fontSize: '0.75rem', backgroundColor: '#fef2f2', color: '#ef4444', border: '1px solid #fca5a5', borderRadius: '4px', cursor: 'pointer' }}
                    >
                      Unassign
                    </button>
                  </div>
                ) : (
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <select 
                      style={{ flex: 1, padding: '8px', borderRadius: '4px', border: '1px solid #cbd5e1', fontSize: '0.875rem' }}
                      id={`partner-select-${displayOrder.id}`}
                      defaultValue=""
                    >
                      <option value="" disabled>Select an online partner...</option>
                      {onlinePartners.map((p: any) => (
                        <option key={p.id} value={p.id}>{p.name} ({p.vehicleType})</option>
                      ))}
                    </select>
                    <button 
                      onClick={async () => {
                        const select = document.getElementById(`partner-select-${displayOrder.id}`) as HTMLSelectElement;
                        if (select && select.value) {
                          await updateDoc(doc(db, 'orders', displayOrder.id), { 
                            deliveryPartnerId: select.value,
                            status: 'Assigned'
                          });
                        } else {
                          alert('Please select a partner first');
                        }
                      }}
                      style={{ padding: '8px 16px', backgroundColor: '#0284c7', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '0.875rem', fontWeight: 500 }}
                    >
                      Assign
                    </button>
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button 
                  className={styles.actionBtn}
                  style={{ backgroundColor: '#10b981', color: 'white', border: 'none', padding: '8px 16px', borderRadius: '4px', cursor: 'pointer', fontWeight: 500, flex: 1 }}
                  onClick={() => setConfirmModal({ type: 'Deliver' })}
                >
                  Force Deliver
                </button>
                <button 
                  className={styles.actionBtn}
                  style={{ backgroundColor: '#ef4444', color: 'white', border: 'none', padding: '8px 16px', borderRadius: '4px', cursor: 'pointer', fontWeight: 500, flex: 1 }}
                  onClick={() => setConfirmModal({ type: 'Cancel' })}
                >
                  Force Cancel
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Confirmation Modal */}
      {confirmModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalCard}>
            <h3 className={styles.modalTitle}>
              {confirmModal.type === 'Deliver' ? 'Force Deliver Order?' : 'Force Cancel Order?'}
            </h3>
            <p className={styles.modalText}>
              Are you sure you want to manually mark this order as <strong>{confirmModal.type === 'Deliver' ? 'Delivered' : 'Cancelled'}</strong>?
              <br />This action cannot be undone.
            </p>
            <div className={styles.modalActions}>
              <button 
                className={styles.modalConfirmBtn} 
                style={{ backgroundColor: confirmModal.type === 'Deliver' ? '#10b981' : '#ef4444' }}
                onClick={async () => {
                  try {
                    const ref = doc(db, 'orders', displayOrder.id);
                    await updateDoc(ref, { status: confirmModal.type === 'Deliver' ? 'Delivered' : 'Cancelled' });
                    setConfirmModal(null);
                  } catch (e) {
                    console.error(e);
                    alert(`Failed to ${confirmModal.type === 'Deliver' ? 'deliver' : 'cancel'} order`);
                  }
                }}
              >
                Yes, {confirmModal.type === 'Deliver' ? 'Deliver' : 'Cancel'} Order
              </button>
              <button 
                className={styles.modalCancelBtn} 
                onClick={() => setConfirmModal(null)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </SidePanel>
  );
}

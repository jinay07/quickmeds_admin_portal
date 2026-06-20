"use client";
import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, doc, updateDoc, serverTimestamp, query, orderBy, limit, addDoc, getDocs, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Search, Wallet, ArrowUpRight, ArrowDownLeft } from 'lucide-react';
import styles from './page.module.css';

export default function WalletsPage() {
  const [wallets, setWallets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  const [selectedWallet, setSelectedWallet] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loadingTx, setLoadingTx] = useState(false);
  
  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState(false);
  const [adjustAmount, setAdjustAmount] = useState('');
  const [adjustType, setAdjustType] = useState('credit');
  const [adjustReason, setAdjustReason] = useState('');

  useEffect(() => {
    const wRef = collection(db, 'wallets');
    const unsubscribe = onSnapshot(wRef, (snapshot) => {
      const fetched = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setWallets(fetched);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const loadTransactions = async (walletId: string) => {
    setLoadingTx(true);
    try {
      const q = query(collection(db, 'transactions'), where('walletId', '==', walletId), orderBy('createdAt', 'desc'), limit(50));
      const snap = await getDocs(q);
      setTransactions(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (e) {
      console.error("Error loading transactions:", e);
    } finally {
      setLoadingTx(false);
    }
  };

  const handleAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWallet || !adjustAmount || !adjustReason) return;
    
    const amount = Number(adjustAmount);
    if (isNaN(amount) || amount <= 0) return;

    try {
      // 1. Create transaction
      await addDoc(collection(db, 'transactions'), {
        walletId: selectedWallet.id,
        userId: selectedWallet.userId,
        amount: adjustType === 'credit' ? amount : -amount,
        type: adjustType,
        reason: adjustReason,
        createdAt: serverTimestamp(),
        createdBy: 'Admin'
      });

      // 2. Update wallet balance
      const newBalance = adjustType === 'credit' 
        ? (selectedWallet.balance || 0) + amount 
        : (selectedWallet.balance || 0) - amount;
        
      await updateDoc(doc(db, 'wallets', selectedWallet.id), {
        balance: newBalance,
        updatedAt: serverTimestamp()
      });

      // Write to Audit Logs
      await addDoc(collection(db, 'auditLogs'), {
        action: `Wallet Adjustment`,
        adminEmail: 'admin@quickmeds.com',
        targetId: selectedWallet.id,
        details: `${adjustType === 'credit' ? 'Added' : 'Deducted'} ₹${amount}. Reason: ${adjustReason}`,
        createdAt: serverTimestamp()
      });

      alert(`Successfully adjusted wallet balance by ₹${amount}`);
      setSelectedWallet(null);
      setIsAdjustModalOpen(false);
      setAdjustAmount('');
      setAdjustReason('');
      loadTransactions(selectedWallet.id); // reload tx
    } catch (e: any) {
      console.error("Adjustment failed:", e);
      alert("Failed: " + e.message);
    }
  };

  const filteredWallets = wallets.filter(w => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      (w.userId || '').toLowerCase().includes(q) ||
      (w.id || '').toLowerCase().includes(q)
    );
  });

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', color: 'var(--color-primary)' }}>
        <h2>Loading Wallets...</h2>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Wallet Management {!loading && <span className="countBadge">{filteredWallets.length} Wallets</span>}</h1>
          <p className={styles.subtitle}>Monitor balances and manage refunds or adjustments.</p>
        </div>
        <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: '#9ca3af' }} />
            <input 
              type="text" 
              placeholder="Search by User ID..." 
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              style={{ padding: '10px 10px 10px 36px', borderRadius: '20px', border: '1px solid #e0e0e0', outline: 'none', width: '250px' }}
            />
          </div>
        </div>
      </div>

      <div className={styles.tableCard}>
        <div className={styles.tableWrapper}>
          {filteredWallets.length === 0 ? (
            <div className={styles.emptyState}>No wallets found.</div>
          ) : (
            <table className={styles.table}>
              <thead>
                <tr>
                  <th className={styles.th}>Wallet ID</th>
                  <th className={styles.th}>User ID</th>
                  <th className={styles.th}>Role</th>
                  <th className={styles.th}>Current Balance</th>
                  <th className={styles.th}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredWallets.map((w) => (
                  <tr key={w.id} className={styles.tr}>
                    <td className={styles.td}>
                      <span className={styles.primaryText}><Wallet size={14} style={{ marginRight: '6px', verticalAlign: 'middle' }}/> {w.id.slice(0, 8).toUpperCase()}</span>
                    </td>
                    <td className={styles.td}>
                      <span className={styles.boldText}>{w.userId || 'Unknown'}</span>
                    </td>
                    <td className={styles.td}>
                      <span className={`${styles.statusBadge} ${w.role === 'partner' ? styles.statusSuspended : styles.statusActive}`}>
                        {w.role ? w.role.toUpperCase() : 'CUSTOMER'}
                      </span>
                    </td>
                    <td className={styles.td}>
                      <span className={styles.boldText} style={{ fontSize: '1.1rem', color: (w.balance || 0) < 0 ? '#ef4444' : '#10b981' }}>
                        ₹{(w.balance || 0).toFixed(2)}
                      </span>
                    </td>
                    <td className={styles.td}>
                      <button className={styles.btnAction} onClick={() => {
                        setSelectedWallet(w);
                        loadTransactions(w.id);
                      }}>
                        View Transactions
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {selectedWallet && !isAdjustModalOpen && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal} style={{ maxWidth: '600px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <h2 className={styles.modalTitle} style={{ marginBottom: 0 }}>Wallet History</h2>
              <button className={styles.btnAdd} onClick={() => setIsAdjustModalOpen(true)}>Manual Adjustment</button>
            </div>
            
            <div style={{ backgroundColor: '#f8fafc', padding: '16px', borderRadius: '12px', marginBottom: '20px', display: 'flex', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontSize: '0.75rem', color: '#64748b' }}>User ID</div>
                <div style={{ fontWeight: 600 }}>{selectedWallet.userId}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Current Balance</div>
                <div style={{ fontWeight: 700, fontSize: '1.25rem', color: (selectedWallet.balance || 0) < 0 ? '#ef4444' : '#10b981' }}>
                  ₹{(selectedWallet.balance || 0).toFixed(2)}
                </div>
              </div>
            </div>

            <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '12px' }}>Recent Transactions</h3>
            
            <div style={{ flex: 1, overflowY: 'auto', border: '1px solid #e2e8f0', borderRadius: '12px' }}>
              {loadingTx ? (
                <div style={{ padding: '20px', textAlign: 'center' }}>Loading...</div>
              ) : transactions.length === 0 ? (
                <div style={{ padding: '20px', textAlign: 'center', color: '#64748b' }}>No transactions found.</div>
              ) : (
                transactions.map((tx: any) => (
                  <div key={tx.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '16px', borderBottom: '1px solid #e2e8f0', alignItems: 'center' }}>
                    <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                      <div style={{ 
                        backgroundColor: tx.type === 'credit' ? '#dcfce7' : '#fee2e2', 
                        color: tx.type === 'credit' ? '#166534' : '#991b1b',
                        padding: '8px', borderRadius: '50%'
                      }}>
                        {tx.type === 'credit' ? <ArrowDownLeft size={16} /> : <ArrowUpRight size={16} />}
                      </div>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{tx.reason || 'Transaction'}</div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                          {tx.createdAt?.toDate ? tx.createdAt.toDate().toLocaleString() : 'N/A'}
                        </div>
                      </div>
                    </div>
                    <div style={{ fontWeight: 700, color: tx.type === 'credit' ? '#10b981' : '#ef4444' }}>
                      {tx.type === 'credit' ? '+' : '-'}₹{Math.abs(tx.amount || 0).toFixed(2)}
                    </div>
                  </div>
                ))
              )}
            </div>

            <div style={{ marginTop: '20px' }}>
              <button 
                onClick={() => setSelectedWallet(null)}
                style={{ width: '100%', backgroundColor: 'transparent', color: '#64748b', padding: '12px', borderRadius: '8px', fontWeight: 600, border: '1px solid #cbd5e1', cursor: 'pointer' }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {isAdjustModalOpen && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal} style={{ maxWidth: '450px' }}>
            <h2 className={styles.modalTitle}>Manual Adjustment</h2>
            <p style={{ marginBottom: '20px', fontSize: '0.875rem', color: '#64748b' }}>
              Add or deduct funds directly from this wallet. This action will be recorded in the audit log.
            </p>
            
            <form onSubmit={handleAdjustSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px', flex: 1 }}>
              <div className={styles.formGroup}>
                <label className={styles.label}>Adjustment Type</label>
                <div style={{ display: 'flex', gap: '12px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                    <input type="radio" name="type" checked={adjustType === 'credit'} onChange={() => setAdjustType('credit')} />
                    Credit (Add Funds)
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                    <input type="radio" name="type" checked={adjustType === 'debit'} onChange={() => setAdjustType('debit')} />
                    Debit (Deduct Funds)
                  </label>
                </div>
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label}>Amount (₹) *</label>
                <input 
                  type="number" 
                  className={styles.input} 
                  value={adjustAmount} 
                  onChange={e => setAdjustAmount(e.target.value)} 
                  placeholder="e.g. 500" 
                  required 
                  min="1"
                />
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label}>Reason / Reference *</label>
                <input 
                  type="text" 
                  className={styles.input} 
                  value={adjustReason} 
                  onChange={e => setAdjustReason(e.target.value)} 
                  placeholder="e.g. Refund for Order #12345" 
                  required 
                />
              </div>

              <div style={{ flex: 1 }}></div>

              <div className={styles.modalActions}>
                <button type="button" className={styles.btnCancel} onClick={() => setIsAdjustModalOpen(false)}>Cancel</button>
                <button type="submit" className={styles.btnSubmit}>
                  Confirm Adjustment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

"use client";
import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, doc, updateDoc, serverTimestamp, query, orderBy, getDocs, addDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Search } from 'lucide-react';
import Link from 'next/link';
import SidePanel from '@/components/SidePanel';
import styles from './page.module.css';

export default function ComplaintsPage() {
  const [complaints, setComplaints] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('Open');
  const [selectedComplaint, setSelectedComplaint] = useState<any>(null);
  const [adminReply, setAdminReply] = useState('');
  const [userNames, setUserNames] = useState<Record<string, string>>({});

  const FILTERS = ['Open', 'Investigating', 'Resolved'];

  useEffect(() => {
    // Fetch all user names across collections
    const fetchNames = async () => {
      try {
        const [custSnap, partSnap, pharmSnap] = await Promise.all([
          getDocs(collection(db, 'customers')),
          getDocs(collection(db, 'deliveryPartners')),
          getDocs(collection(db, 'pharmacies'))
        ]);
        
        const map: Record<string, string> = {};
        custSnap.docs.forEach(doc => map[doc.id] = doc.data().name || 'Customer');
        partSnap.docs.forEach(doc => map[doc.id] = doc.data().name || 'Delivery Partner');
        pharmSnap.docs.forEach(doc => map[doc.id] = doc.data().name || 'Pharmacy');
        
        setUserNames(map);
      } catch (e) {
        console.log("Error fetching names for complaints", e);
      }
    };
    fetchNames();

    const q = query(collection(db, 'complaints'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetched = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setComplaints(fetched);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleStatusChange = async (newStatus: string) => {
    if (!selectedComplaint) return;
    if (!adminReply.trim()) {
      alert("Please provide an Admin Response before changing the status.");
      return;
    }
    try {
      await updateDoc(doc(db, 'complaints', selectedComplaint.id), {
        status: newStatus,
        adminReply,
        updatedAt: serverTimestamp()
      });

      // Write to Audit Logs
      await addDoc(collection(db, 'auditLogs'), {
        action: `Complaint Marked as ${newStatus}`,
        adminEmail: 'admin@quickmeds.com', // Placeholder for logged-in admin email
        targetId: selectedComplaint.id,
        details: `Subject: ${selectedComplaint.subject || 'N/A'}`,
        createdAt: serverTimestamp()
      });

      alert(`Complaint marked as ${newStatus}`);
      setSelectedComplaint(null);
    } catch (e: any) {
      console.error("Error updating complaint:", e);
      alert("Update failed: " + e.message);
    }
  };

  const filteredComplaints = complaints.filter(c => {
    if (activeFilter !== 'All' && (c.status || 'Open') !== activeFilter) return false;
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      (c.userId || '').toLowerCase().includes(q) ||
      (c.id || '').toLowerCase().includes(q) ||
      (c.subject || '').toLowerCase().includes(q)
    );
  });

  const getStatusClass = (status: string) => {
    switch (status) {
      case 'Resolved': return styles.statusActive;
      case 'Investigating': return styles.statusPending;
      default: return styles.statusRejected; // Open
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', color: 'var(--color-primary)' }}>
        <h2>Loading Complaints...</h2>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Support Tickets & Complaints {!loading && <span className="countBadge">{filteredComplaints.length} Tickets</span>}</h1>
          <p className={styles.subtitle}>Manage issues raised by Customers, Pharmacies, and Partners.</p>
        </div>
        <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: '#9ca3af' }} />
            <input 
              type="text" 
              placeholder="Search Subject or User ID..." 
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              style={{ padding: '10px 10px 10px 36px', borderRadius: '20px', border: '1px solid #e0e0e0', outline: 'none', width: '300px' }}
            />
          </div>
        </div>
      </div>

      <div className={styles.filterTabsWrapper}>
        <div className={styles.filterTabs} style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
          <button 
            onClick={() => setActiveFilter('All')}
            className={`${styles.filterTab} ${activeFilter === 'All' ? styles.filterTabActive : ''}`}
          >
            All
          </button>
          {FILTERS.map(f => (
            <button 
              key={f}
              onClick={() => setActiveFilter(f)}
              className={`${styles.filterTab} ${activeFilter === f ? styles.filterTabActive : ''}`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.tableCard}>
        <div className={styles.tableWrapper}>
          {filteredComplaints.length === 0 ? (
            <div className={styles.emptyState}>No complaints found.</div>
          ) : (
            <table className={styles.table}>
              <thead>
                <tr>
                  <th className={styles.th}>Ticket ID</th>
                  <th className={styles.th}>User ID / Type</th>
                  <th className={styles.th}>Subject</th>
                  <th className={styles.th}>Date</th>
                  <th className={styles.th}>Status</th>
                  <th className={styles.th}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredComplaints.map((c) => (
                  <tr key={c.id} className={styles.tr}>
                    <td className={styles.td}>
                      <span className={styles.primaryText}>#{c.id.slice(0, 8).toUpperCase()}</span>
                    </td>
                    <td className={styles.td}>
                      {c.userId ? (
                        <Link href={`/dashboard/customers?highlight=${c.userId}`} style={{ textDecoration: 'none' }}>
                          <span className={styles.boldText} style={{ color: 'var(--color-primary)', cursor: 'pointer' }}>
                            {userNames[c.userId] || c.userId}
                          </span>
                        </Link>
                      ) : (
                        <span className={styles.boldText}>Unknown</span>
                      )}
                      <span className={styles.subText}>{c.userType || 'Customer'} - {c.userId?.slice(0, 8)}...</span>
                    </td>
                    <td className={styles.td}>
                      <span className={styles.boldText}>{c.subject || 'No Subject'}</span>
                    </td>
                    <td className={styles.td}>
                      <span className={styles.boldText}>
                        {c.createdAt?.toDate ? c.createdAt.toDate().toLocaleDateString() : 'N/A'}
                      </span>
                    </td>
                    <td className={styles.td}>
                      <span className={`${styles.statusBadge} ${getStatusClass(c.status || 'Open')}`} style={{ backgroundColor: (c.status||'Open')==='Open' ? '#fee2e2' : ((c.status||'Open')==='Investigating' ? '#fef3c7' : '#dcfce7'), color: (c.status||'Open')==='Open' ? '#991b1b' : ((c.status||'Open')==='Investigating' ? '#92400e' : '#166534') }}>
                        {c.status || 'Open'}
                      </span>
                    </td>
                    <td className={styles.td}>
                      <button className={styles.btnAction} onClick={() => {
                        setSelectedComplaint(c);
                        setAdminReply(c.adminReply || '');
                      }}>
                        Review Ticket
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <SidePanel
        isOpen={!!selectedComplaint}
        onClose={() => setSelectedComplaint(null)}
        title={selectedComplaint ? `Support Ticket #${selectedComplaint.id.slice(0,8).toUpperCase()}` : ''}
      >
        {selectedComplaint && (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '24px', paddingRight: '4px' }}>
              
              {/* User Issue Bubble */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Customer Issue</span>
                <div style={{ backgroundColor: '#f1f5f9', padding: '16px', borderRadius: '16px', borderBottomLeftRadius: '4px' }}>
                  <h4 style={{ marginBottom: '8px', fontSize: '1rem', color: '#0f172a', fontWeight: 700 }}>{selectedComplaint.subject}</h4>
                  <div style={{ fontSize: '0.9rem', color: '#334155', lineHeight: '1.5', whiteSpace: 'pre-wrap' }}>
                    {selectedComplaint.description || 'No description provided.'}
                  </div>
                </div>
              </div>

              {/* Admin Response Section */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#1d9c93', textTransform: 'uppercase', letterSpacing: '0.5px', textAlign: 'right' }}>Admin Response</span>
                
                {selectedComplaint.status === 'Resolved' ? (
                  /* Read-only Bubble for Resolved */
                  <div style={{ backgroundColor: '#e6f4ea', padding: '16px', borderRadius: '16px', borderBottomRightRadius: '4px', alignSelf: 'flex-end', width: '90%' }}>
                    <div style={{ fontSize: '0.9rem', color: '#137333', lineHeight: '1.5', whiteSpace: 'pre-wrap' }}>
                      {adminReply || 'No response recorded.'}
                    </div>
                  </div>
                ) : (
                  /* Editable Textarea for Open/Investigating */
                  <div className={styles.formGroup} style={{ marginBottom: 0 }}>
                    <textarea 
                      className={styles.input} 
                      rows={4} 
                      value={adminReply} 
                      onChange={e => setAdminReply(e.target.value)} 
                      placeholder="Draft your reply to the user... (Required)" 
                      style={{ borderBottomRightRadius: '4px' }}
                    />
                  </div>
                )}
              </div>

              <div style={{ flex: 1 }}></div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '20px' }}>
                <div style={{ display: 'flex', gap: '12px' }}>
                  {(selectedComplaint.status !== 'Resolved') && (
                    <button 
                      onClick={() => handleStatusChange('Resolved')}
                      style={{ flex: 1, backgroundColor: '#10b981', color: 'white', padding: '12px', borderRadius: '8px', fontWeight: 600, border: 'none', cursor: 'pointer', opacity: !adminReply.trim() ? 0.6 : 1 }}
                    >
                      Mark as Resolved
                    </button>
                  )}
                  {(selectedComplaint.status !== 'Investigating' && selectedComplaint.status !== 'Resolved') && (
                    <button 
                      onClick={() => handleStatusChange('Investigating')}
                      style={{ flex: 1, backgroundColor: '#f59e0b', color: 'white', padding: '12px', borderRadius: '8px', fontWeight: 600, border: 'none', cursor: 'pointer', opacity: !adminReply.trim() ? 0.6 : 1 }}
                    >
                      Mark Investigating
                    </button>
                  )}
                </div>
                <button 
                  onClick={() => setSelectedComplaint(null)}
                  style={{ width: '100%', backgroundColor: 'transparent', color: '#64748b', padding: '12px', borderRadius: '8px', fontWeight: 600, border: '1px solid #cbd5e1', cursor: 'pointer' }}
                >
                  Cancel / Close
                </button>
              </div>
            </div>
        )}
      </SidePanel>
    </div>
  );
}

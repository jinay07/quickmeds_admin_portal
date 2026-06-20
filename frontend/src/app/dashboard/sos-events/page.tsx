"use client";
import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, doc, updateDoc, serverTimestamp, query, orderBy, where, addDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { AlertTriangle, MapPin, Phone } from 'lucide-react';
import styles from './page.module.css';

export default function SOSEventsPage() {
  const [sosEvents, setSosEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState<any>(null);
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [activeTab, setActiveTab] = useState('Active'); // Active vs Resolved

  useEffect(() => {
    const q = query(collection(db, 'sosEvents'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetched = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setSosEvents(fetched);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleResolve = async () => {
    if (!selectedEvent || !resolutionNotes) {
      alert("Please enter resolution notes.");
      return;
    }
    try {
      await updateDoc(doc(db, 'sosEvents', selectedEvent.id), {
        status: 'Resolved',
        resolutionNotes,
        resolvedAt: serverTimestamp(),
        resolvedBy: 'Admin'
      });
      
      // Write to Audit Logs
      await addDoc(collection(db, 'auditLogs'), {
        action: `SOS Incident Resolved`,
        adminEmail: 'admin@quickmeds.com', // Placeholder for MVP
        targetId: selectedEvent.id,
        details: `Partner: ${selectedEvent.partnerId}. Resolution: ${resolutionNotes.slice(0, 50)}`,
        createdAt: serverTimestamp()
      });

      setSelectedEvent(null);
      setResolutionNotes('');
    } catch (e: any) {
      console.error("Error resolving SOS:", e);
      alert("Failed to resolve: " + e.message);
    }
  };

  const filteredEvents = sosEvents.filter(e => {
    if (activeTab === 'Active') return e.status !== 'Resolved';
    return e.status === 'Resolved';
  });

  const activeAlerts = sosEvents.filter(e => e.status !== 'Resolved');

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', color: 'var(--color-primary)' }}>
        <h2>Loading SOS Events...</h2>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title} style={{ color: activeAlerts.length > 0 ? '#ef4444' : 'inherit' }}>SOS Monitoring {!loading && <span className="countBadge">{filteredEvents.length} Events</span>}</h1>
          <p className={styles.subtitle}>Monitor and resolve emergency alerts from Delivery Partners.</p>
        </div>
      </div>

      {activeAlerts.length > 0 && (
        <div style={{ backgroundColor: '#fef2f2', border: '2px solid #ef4444', borderRadius: '12px', padding: '24px', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '20px', animation: 'pulse 2s infinite' }}>
          <AlertTriangle size={48} color="#ef4444" />
          <div>
            <h2 style={{ color: '#991b1b', margin: 0, fontSize: '1.5rem', fontWeight: 800 }}>ACTIVE EMERGENCY: {activeAlerts.length} PARTNER(S) REQUIRE IMMEDIATE ASSISTANCE!</h2>
            <p style={{ color: '#ef4444', margin: '4px 0 0 0', fontWeight: 600 }}>Please review the active alerts below and dispatch help immediately.</p>
          </div>
          <style>{`
            @keyframes pulse {
              0% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.4); }
              70% { box-shadow: 0 0 0 20px rgba(239, 68, 68, 0); }
              100% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0); }
            }
          `}</style>
        </div>
      )}

      <div className={styles.filterTabsWrapper}>
        <div className={styles.filterTabs}>
          {['Active', 'Resolved'].map(f => (
            <button 
              key={f}
              onClick={() => setActiveTab(f)}
              className={`${styles.filterTab} ${activeTab === f ? styles.filterTabActive : ''}`}
              style={f === 'Active' && activeAlerts.length > 0 && activeTab === f ? { backgroundColor: '#ef4444', color: 'white' } : {}}
            >
              {f} ({sosEvents.filter(e => f === 'Active' ? e.status !== 'Resolved' : e.status === 'Resolved').length})
            </button>
          ))}
        </div>
      </div>

      <div className={styles.tableCard}>
        <div className={styles.tableWrapper}>
          {filteredEvents.length === 0 ? (
            <div className={styles.emptyState}>No {activeTab.toLowerCase()} SOS events.</div>
          ) : (
            <table className={styles.table}>
              <thead>
                <tr>
                  <th className={styles.th}>Partner ID</th>
                  <th className={styles.th}>Triggered At</th>
                  <th className={styles.th}>Location</th>
                  <th className={styles.th}>Status</th>
                  <th className={styles.th}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredEvents.map((ev) => (
                  <tr key={ev.id} className={styles.tr}>
                    <td className={styles.td}>
                      <span className={styles.primaryText}>{ev.partnerId || 'Unknown'}</span>
                      <span className={styles.subText}>Phone: {ev.partnerPhone || 'N/A'}</span>
                    </td>
                    <td className={styles.td}>
                      <span className={styles.boldText}>
                        {ev.createdAt?.toDate ? ev.createdAt.toDate().toLocaleString() : 'N/A'}
                      </span>
                    </td>
                    <td className={styles.td}>
                      {ev.location ? (
                        <a href={`https://www.google.com/maps/search/?api=1&query=${ev.location.lat},${ev.location.lng}`} target="_blank" rel="noreferrer" style={{ color: '#3b82f6', textDecoration: 'underline', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <MapPin size={14} /> View on Map
                        </a>
                      ) : 'Location unavailable'}
                    </td>
                    <td className={styles.td}>
                      <span className={`${styles.statusBadge} ${ev.status === 'Resolved' ? styles.statusActive : styles.statusRejected}`} style={{ backgroundColor: ev.status === 'Resolved' ? '#dcfce7' : '#fee2e2', color: ev.status === 'Resolved' ? '#166534' : '#991b1b' }}>
                        {ev.status || 'Active'}
                      </span>
                    </td>
                    <td className={styles.td}>
                      <button className={styles.btnAction} onClick={() => {
                        setSelectedEvent(ev);
                        setResolutionNotes(ev.resolutionNotes || '');
                      }}>
                        {ev.status === 'Resolved' ? 'View Details' : 'Resolve Incident'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {selectedEvent && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal} style={{ maxWidth: '500px' }}>
            <h2 className={styles.modalTitle} style={{ color: selectedEvent.status === 'Resolved' ? 'var(--color-primary)' : '#ef4444' }}>
              {selectedEvent.status === 'Resolved' ? 'Incident Report' : 'Resolve Emergency'}
            </h2>
            
            <div style={{ backgroundColor: '#f8fafc', padding: '16px', borderRadius: '12px', marginBottom: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                <span style={{ color: '#64748b', fontSize: '0.875rem' }}>Partner ID:</span>
                <span style={{ fontWeight: 600 }}>{selectedEvent.partnerId}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                <span style={{ color: '#64748b', fontSize: '0.875rem' }}>Phone:</span>
                <span style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Phone size={14}/> {selectedEvent.partnerPhone || 'N/A'}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#64748b', fontSize: '0.875rem' }}>Time:</span>
                <span style={{ fontWeight: 600 }}>{selectedEvent.createdAt?.toDate ? selectedEvent.createdAt.toDate().toLocaleString() : 'N/A'}</span>
              </div>
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>Resolution Notes & Actions Taken {selectedEvent.status !== 'Resolved' && '*'}</label>
              <textarea 
                className={styles.input} 
                rows={5} 
                value={resolutionNotes} 
                onChange={e => setResolutionNotes(e.target.value)} 
                placeholder="Describe how the emergency was handled..." 
                disabled={selectedEvent.status === 'Resolved'}
              />
            </div>

            <div style={{ flex: 1 }}></div>

            <div className={styles.modalActions}>
              <button type="button" className={styles.btnCancel} onClick={() => setSelectedEvent(null)}>Close</button>
              {selectedEvent.status !== 'Resolved' && (
                <button type="button" className={styles.btnSubmit} style={{ backgroundColor: '#10b981' }} onClick={handleResolve}>
                  Mark as Resolved
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

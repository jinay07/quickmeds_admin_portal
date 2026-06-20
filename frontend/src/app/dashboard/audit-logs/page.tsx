"use client";
import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, query, orderBy, limit } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Search, ShieldAlert, Clock, User, Activity } from 'lucide-react';
import styles from './page.module.css';

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    // Only fetch top 200 logs to prevent massive reads
    const q = query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'), limit(200));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetched = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setLogs(fetched);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const filteredLogs = logs.filter(l => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      (l.adminEmail || '').toLowerCase().includes(q) ||
      (l.action || '').toLowerCase().includes(q) ||
      (l.targetId || '').toLowerCase().includes(q)
    );
  });

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', color: 'var(--color-primary)' }}>
        <h2>Loading Security Audit Trail...</h2>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ShieldAlert size={28} /> Audit Logs {!loading && <span className="countBadge">{filteredLogs.length} Logs</span>}
          </h1>
          <p className={styles.subtitle}>A complete immutable history of all administrative actions taken on the portal.</p>
        </div>
        <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: '#9ca3af' }} />
            <input 
              type="text" 
              placeholder="Search admin, action, or target ID..." 
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              style={{ padding: '10px 10px 10px 36px', borderRadius: '20px', border: '1px solid #e0e0e0', outline: 'none', width: '300px' }}
            />
          </div>
        </div>
      </div>

      <div className={styles.tableCard}>
        <div className={styles.tableWrapper}>
          {filteredLogs.length === 0 ? (
            <div className={styles.emptyState}>No audit logs found matching your search.</div>
          ) : (
            <table className={styles.table}>
              <thead>
                <tr>
                  <th className={styles.th}>Timestamp</th>
                  <th className={styles.th}>Admin / Operator</th>
                  <th className={styles.th}>Action Performed</th>
                  <th className={styles.th}>Target Details</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.map((log) => (
                  <tr key={log.id} className={styles.tr}>
                    <td className={styles.td}>
                      <span className={styles.boldText} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Clock size={14} />
                        {log.createdAt?.toDate ? log.createdAt.toDate().toLocaleString() : 'N/A'}
                      </span>
                      <span className={styles.subText} style={{ fontSize: '10px' }}>ID: {log.id}</span>
                    </td>
                    <td className={styles.td}>
                      <span className={styles.primaryText} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <User size={14} />
                        {log.adminEmail || 'Unknown Admin'}
                      </span>
                    </td>
                    <td className={styles.td}>
                      <span className={styles.boldText} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Activity size={14} color={log.action?.toLowerCase().includes('delete') || log.action?.toLowerCase().includes('reject') ? '#ef4444' : '#10b981'} />
                        {log.action || 'Unknown Action'}
                      </span>
                    </td>
                    <td className={styles.td}>
                      <span className={styles.boldText}>Target: {log.targetId || 'N/A'}</span>
                      <span className={styles.subText} style={{ whiteSpace: 'normal', maxWidth: '300px' }}>
                        {log.details || 'No additional details provided.'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

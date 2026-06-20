"use client";
import React, { useState, useEffect } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Search } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import styles from './page.module.css';
import DeliveryPartnerDetailsPanel from '@/components/DeliveryPartnerDetailsPanel';

export default function DeliveryPartnersManagement() {
  const searchParams = useSearchParams();
  const highlightId = searchParams.get('highlight');
  const [partners, setPartners] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPartner, setSelectedPartner] = useState<any | null>(null);

  useEffect(() => {
    if (highlightId && partners.length > 0) {
      const target = partners.find(p => p.id === highlightId);
      if (target) {
        setTimeout(() => {
          const row = document.getElementById(`partner-row-${highlightId}`);
          if (row) {
            row.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }, 800);
      }
    }
  }, [highlightId, partners]);

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'deliveryPartners'), (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));
      
      data.sort((a, b) => {
        const timeA = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : a.createdAt || 0;
        const timeB = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : b.createdAt || 0;
        return timeB - timeA;
      });

      setPartners(data);
      
      // Update selected partner if currently open to reflect live status updates
      setSelectedPartner((prev: any) => {
        if (!prev) return null;
        return data.find((p: any) => p.id === prev.id) || prev;
      });
      
      setLoading(false);
    }, (error) => {
      console.error('Error fetching delivery partners:', error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const getStatusClass = (status: string) => {
    const s = (status || '').toLowerCase();
    if (['active', 'online', 'approved'].includes(s)) return styles.statusActive;
    if (['suspended', 'rejected'].includes(s)) return styles.statusSuspended;
    if (['offline'].includes(s)) return styles.statusOffline;
    return styles.statusPending;
  };

  const filteredPartners = partners.filter(p => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    const nameMatch = (p.name || '').toLowerCase().includes(q);
    const phoneMatch = (p.mobile || p.phone || '').toLowerCase().includes(q);
    const vehicleMatch = (p.vehicleNumber || '').toLowerCase().includes(q);
    const idMatch = (p.id || '').toLowerCase().includes(q);
    
    return nameMatch || phoneMatch || vehicleMatch || idMatch;
  });

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Delivery Partners {!loading && <span className="countBadge">{filteredPartners.length} Partners</span>}</h1>
          <p className={styles.subtitle}>Manage your delivery fleet and driver approvals</p>
        </div>
        <div className={styles.controls}>
          <div className={styles.searchBox}>
            <Search className={styles.searchIcon} size={18} />
            <input 
              type="text" 
              placeholder="Search by name, vehicle, phone..." 
              className={styles.searchInput}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className={styles.tableCard}>
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th className={styles.th}>Driver Info</th>
                <th className={styles.th}>Contact</th>
                <th className={styles.th}>Vehicle</th>
                <th className={styles.th}>Status</th>
                <th className={styles.th}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: '48px', color: 'var(--color-text-light)' }}>
                    Loading delivery partners...
                  </td>
                </tr>
              ) : filteredPartners.length === 0 ? (
                <tr>
                  <td colSpan={5} className={styles.emptyState}>
                    No delivery partners found matching the current criteria.
                  </td>
                </tr>
              ) : (
                filteredPartners.map(partner => (
                  <tr 
                    key={partner.id} 
                    id={`partner-row-${partner.id}`}
                    className={`${styles.tr} ${partner.id === highlightId ? styles.highlightedRow : ''}`}
                  >
                    <td className={styles.td}>
                      <span className={styles.primaryText}>{partner.name || 'Unknown Driver'}</span>
                      <span className={styles.subText} style={{fontSize: '10px', marginTop: '4px'}}>ID: {partner.id}</span>
                    </td>
                    <td className={styles.td}>
                      <span className={styles.boldText}>{partner.mobile || partner.phone || 'N/A'}</span>
                      <span className={styles.subText}>{partner.email || 'No email provided'}</span>
                    </td>
                    <td className={styles.td}>
                      <span className={styles.boldText}>{partner.vehicleNumber || 'Unassigned'}</span>
                      <span className={styles.subText}>{partner.vehicleType || 'N/A'}</span>
                    </td>
                    <td className={styles.td}>
                      <span className={`${styles.statusBadge} ${getStatusClass(partner.status)}`}>
                        {partner.status || 'Pending'}
                      </span>
                    </td>
                    <td className={styles.td}>
                      <button 
                        className={styles.btnAction}
                        onClick={() => setSelectedPartner(partner)}
                      >
                        Review Profile
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <DeliveryPartnerDetailsPanel 
        isOpen={!!selectedPartner} 
        onClose={() => setSelectedPartner(null)} 
        partner={selectedPartner} 
      />
    </div>
  );
}

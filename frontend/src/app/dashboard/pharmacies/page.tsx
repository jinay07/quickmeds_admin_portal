"use client";
import React, { useEffect, useState } from 'react';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Search, Store } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import styles from './page.module.css';

import PharmacyDetailsPanel from '@/components/PharmacyDetailsPanel';

const FILTERS = ['All', 'Submitted', 'Under Review', 'Approved', 'Suspended', 'Rejected', 'Draft'];

export default function PharmaciesManagement() {
  const searchParams = useSearchParams();
  const highlightId = searchParams.get('highlight');

  const [pharmacies, setPharmacies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');
  const [selectedPharmacy, setSelectedPharmacy] = useState<any>(null);

  useEffect(() => {
    if (highlightId && pharmacies.length > 0) {
      const target = pharmacies.find(p => p.id === highlightId);
      if (target) {
        setTimeout(() => {
          const row = document.getElementById(`pharmacy-row-${highlightId}`);
          if (row) {
            row.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }, 800);
      }
    }
  }, [highlightId, pharmacies]);

  // ... (keep useEffect and getStatusCategory the same)
  useEffect(() => {
    const q = query(collection(db, 'pharmacies')); 
    const unsub = onSnapshot(q, (snapshot) => {
      const fetched = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as any));
      fetched.sort((a, b) => {
        const timeA = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
        const timeB = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
        return timeB - timeA;
      });
      setPharmacies(fetched);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const getStatusCategory = (status: string) => {
    const s = (status || '').toLowerCase();
    if (s === 'draft') return 'Draft';
    if (s === 'submitted') return 'Submitted';
    if (s === 'under review') return 'Under Review';
    if (s === 'approved' || s === 'active') return 'Approved';
    if (s === 'suspended') return 'Suspended';
    if (s === 'rejected') return 'Rejected';
    return 'Pending Approval';
  };

  const getStatusClass = (category: string) => {
    if (category === 'Submitted' || category === 'Under Review' || category === 'Pending Approval') return styles.statusPending;
    if (category === 'Approved') return styles.statusApproved;
    if (category === 'Suspended') return styles.statusSuspended;
    if (category === 'Rejected') return styles.statusRejected;
    if (category === 'Draft') return styles.statusDraft || styles.statusPending;
    return styles.statusPending;
  };

  const filteredPharmacies = pharmacies.filter(p => {
    const cat = getStatusCategory(p.status);
    if (activeFilter !== 'All' && cat !== activeFilter) {
      return false;
    }
    
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const nameMatch = (p.name || '').toLowerCase().includes(q);
      const phoneMatch = (p.phone || '').toLowerCase().includes(q);
      const ownerMatch = (p.ownerName || '').toLowerCase().includes(q);
      const cityMatch = (p.city || '').toLowerCase().includes(q);
      const addressMatch = (p.address || '').toLowerCase().includes(q);
      const stateMatch = (p.state || '').toLowerCase().includes(q);
      const pincodeMatch = (p.pincode || '').toLowerCase().includes(q);
      
      if (!nameMatch && !phoneMatch && !ownerMatch && !cityMatch && !addressMatch && !stateMatch && !pincodeMatch) return false;
    }
    return true;
  });

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Pharmacy Management {!loading && <span className="countBadge">{filteredPharmacies.length} Pharmacies</span>}</h1>
          <p className={styles.subtitle}>
            Review vendor applications, monitor statuses, and manage the partner network.
          </p>
        </div>
        <div className={styles.controls}>
          <div className={styles.searchBox}>
            <Search className={styles.searchIcon} size={18} />
            <input 
              type="text" 
              placeholder="Search Store, Owner, or Phone..." 
              className={styles.searchInput}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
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
        {loading ? (
          <div className={styles.emptyState}>Loading pharmacies...</div>
        ) : (
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th className={styles.th}>Store Name</th>
                  <th className={styles.th}>Owner Name</th>
                  <th className={styles.th}>Phone Number</th>
                  <th className={styles.th}>Email</th>
                  <th className={styles.th}>GST Number</th>
                  <th className={styles.th}>Drug License</th>
                  <th className={styles.th}>Address</th>
                  <th className={styles.th}>Pincode</th>
                  <th className={styles.th}>City</th>
                  <th className={styles.th}>State</th>
                  <th className={styles.th}>Coordinates</th>
                  <th className={styles.th}>Store Photos</th>
                  <th className={styles.th}>Store Logo</th>
                  <th className={styles.th}>Opening Hours</th>
                  <th className={styles.th}>Closing Hours</th>
                  <th className={styles.th}>Home Delivery</th>
                  <th className={styles.th}>Emergency Delivery</th>
                  <th className={styles.th}>Status</th>
                  <th className={styles.th}>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredPharmacies.length === 0 ? (
                  <tr>
                    <td colSpan={19} className={styles.emptyState} style={{ whiteSpace: 'normal', textAlign: 'center' }}>
                      No pharmacies found matching the criteria.
                    </td>
                  </tr>
                ) : (
                  filteredPharmacies.map(pharmacy => {
                    const statusCat = getStatusCategory(pharmacy.status);
                    return (
                      <tr 
                        key={pharmacy.id} 
                        id={`pharmacy-row-${pharmacy.id}`} 
                        className={`${styles.tr} ${pharmacy.id === highlightId ? styles.highlightedRow : ''}`} 
                        style={{ transition: 'background-color 0.5s ease' }}
                      >
                        <td className={styles.td}>
                          <div className={styles.storeName}>
                            <Store size={16} />
                            {pharmacy.name || 'Unknown Store'}
                          </div>
                          <span className={styles.subText}>ID: {pharmacy.id.slice(-6).toUpperCase()}</span>
                        </td>
                        <td className={styles.td}>
                          <span className={styles.boldText}>{pharmacy.ownerName || 'Not Provided'}</span>
                        </td>
                        <td className={styles.td}>
                          <span className={styles.boldText}>{pharmacy.phone || 'N/A'}</span>
                        </td>
                        <td className={styles.td}>
                          <span className={styles.boldText}>{pharmacy.email || 'N/A'}</span>
                        </td>
                        <td className={styles.td}>
                          <span className={styles.boldText}>{pharmacy.gstNumber || 'N/A'}</span>
                        </td>
                        <td className={styles.td}>
                          <span className={styles.boldText}>{pharmacy.drugLicense || 'N/A'}</span>
                        </td>
                        <td className={styles.td}>
                          <span className={styles.boldText}>{pharmacy.address || 'N/A'}</span>
                        </td>
                        <td className={styles.td}>
                          <span className={styles.boldText}>{pharmacy.pincode || 'N/A'}</span>
                        </td>
                        <td className={styles.td}>
                          <span className={styles.boldText}>{pharmacy.city || 'N/A'}</span>
                        </td>
                        <td className={styles.td}>
                          <span className={styles.boldText}>{pharmacy.state || 'N/A'}</span>
                        </td>
                        <td className={styles.td}>
                          <span className={styles.boldText}>
                            {pharmacy.location?.lat ? `${pharmacy.location.lat.toFixed(4)}, ${pharmacy.location.lng.toFixed(4)}` : 'N/A'}
                          </span>
                        </td>
                        <td className={styles.td}>
                          <span className={styles.boldText}>{pharmacy.photos?.length ? `${pharmacy.photos.length} Photos` : 'None'}</span>
                        </td>
                        <td className={styles.td}>
                          <span className={styles.boldText}>{pharmacy.logo ? 'Yes' : 'No'}</span>
                        </td>
                        <td className={styles.td}>
                          <span className={styles.boldText}>{pharmacy.openingHours || 'N/A'}</span>
                        </td>
                        <td className={styles.td}>
                          <span className={styles.boldText}>{pharmacy.closingHours || 'N/A'}</span>
                        </td>
                        <td className={styles.td}>
                          <span className={styles.boldText}>{pharmacy.homeDelivery ? 'Yes' : 'No'}</span>
                        </td>
                        <td className={styles.td}>
                          <span className={styles.boldText}>{pharmacy.emergencyDelivery ? 'Yes' : 'No'}</span>
                        </td>
                        <td className={styles.td}>
                          <span className={`${styles.statusBadge} ${getStatusClass(statusCat)}`}>
                            {statusCat}
                          </span>
                        </td>
                        <td className={styles.td}>
                          <button className={styles.btnAction} onClick={() => setSelectedPharmacy(pharmacy)}>
                            Review
                          </button>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <PharmacyDetailsPanel 
        isOpen={!!selectedPharmacy} 
        onClose={() => setSelectedPharmacy(null)} 
        pharmacy={selectedPharmacy} 
      />
    </div>
  );
}

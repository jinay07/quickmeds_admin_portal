"use client";
import React, { useState, useEffect } from 'react';
import { collection, getDocs, orderBy, query, limit, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Search } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import styles from './page.module.css';
import CustomerDetailsPanel from '@/components/CustomerDetailsPanel';

export default function CustomersManagement() {
  const searchParams = useSearchParams();
  const highlightId = searchParams.get('highlight');

  const [customers, setCustomers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<any | null>(null);

  useEffect(() => {
    if (highlightId && customers.length > 0) {
      const target = customers.find(c => c.id === highlightId);
      if (target) {
        setTimeout(() => {
          const row = document.getElementById(`customer-row-${highlightId}`);
          if (row) {
            row.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }, 800);
      }
    }
  }, [highlightId, customers]);

  useEffect(() => {
    setLoading(true);
    const q = query(collection(db, 'customers'), limit(500));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));
      
      // Sort in memory by createdAt to avoid index requirement errors
      data.sort((a, b) => {
        const timeA = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : a.createdAt || 0;
        const timeB = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : b.createdAt || 0;
        return timeB - timeA;
      });

      setCustomers(data);
      setLoading(false);
    }, (error) => {
      console.error('Error listening to customers:', error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const filteredCustomers = customers.filter(c => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    const nameMatch = (c.name || '').toLowerCase().includes(q);
    const phoneMatch = (c.mobile || c.phone || '').toLowerCase().includes(q);
    const idMatch = (c.id || '').toLowerCase().includes(q);
    
    return nameMatch || phoneMatch || idMatch;
  });

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Customer Management {!loading && <span className="countBadge">{filteredCustomers.length} Customers</span>}</h1>
          <p className={styles.subtitle}>
            View and manage registered users
          </p>
        </div>
        <div className={styles.controls}>
          <div className={styles.searchBox}>
            <Search className={styles.searchIcon} size={18} />
            <input 
              type="text" 
              placeholder="Search by name, phone or ID..." 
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
                <th className={styles.th}>Customer</th>
                <th className={styles.th}>Contact Info</th>
                <th className={styles.th}>Joined Date</th>
                <th className={styles.th}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', padding: '48px', color: 'var(--color-text-light)' }}>
                    Loading customers...
                  </td>
                </tr>
              ) : filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan={4} className={styles.emptyState}>
                    No customers found matching the current criteria.
                  </td>
                </tr>
              ) : (
                filteredCustomers.map(customer => {
                  const date = customer.createdAt?.toDate 
                    ? customer.createdAt.toDate().toLocaleString()
                    : customer.createdAt 
                      ? new Date(customer.createdAt).toLocaleString()
                      : 'Unknown';

                  return (
                    <tr 
                      key={customer.id} 
                      id={`customer-row-${customer.id}`} 
                      className={`${styles.tr} ${customer.id === highlightId ? styles.highlightedRow : ''}`} 
                      style={{ transition: 'background-color 0.5s ease' }}
                    >
                      <td className={styles.td}>
                        <span className={styles.primaryText}>{customer.name || 'Guest User'}</span>
                        <span className={styles.subText} style={{fontSize: '10px', marginTop: '4px'}}>ID: {customer.id}</span>
                      </td>
                      <td className={styles.td}>
                        <span className={styles.boldText}>{customer.mobile || customer.phone || 'N/A'}</span>
                        <span className={styles.subText}>{customer.email || 'No email provided'}</span>
                      </td>
                      <td className={styles.td}>
                        <span className={styles.boldText}>{date.split(',')[0]}</span>
                        <span className={styles.subText}>{date.split(',')[1] || ''}</span>
                      </td>
                      <td className={styles.td}>
                        <button 
                          className={styles.btnAction}
                          onClick={() => setSelectedCustomer(customer)}
                        >
                          View Profile
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <CustomerDetailsPanel 
        isOpen={!!selectedCustomer} 
        onClose={() => setSelectedCustomer(null)} 
        customer={selectedCustomer} 
      />
    </div>
  );
}

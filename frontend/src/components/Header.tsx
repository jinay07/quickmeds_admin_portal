"use client";
import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { collection, query, getDocs, limit, onSnapshot, orderBy, updateDoc, doc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Search, Bell, Check, X } from 'lucide-react';
import styles from './Header.module.css';

const Header = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [results, setResults] = useState<{ type: string, id: string, name: string }[]>([]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const isNotifOpenRef = useRef(false);
  const router = useRouter();

  // Keep ref in sync with state
  useEffect(() => {
    isNotifOpenRef.current = isNotifOpen;
  }, [isNotifOpen]);

  const toggleNotif = () => {
    if (isNotifOpen) {
      closeNotif();
    } else {
      setIsNotifOpen(true);
    }
  };

  const closeNotif = () => {
    if (isNotifOpen) {
      setIsClosing(true);
    }
  };

  // Click outside to close
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        if (isNotifOpenRef.current) {
          setIsClosing(true);
        }
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Notifications logic
  useEffect(() => {
    const q = query(collection(db, 'admin_notifications'), orderBy('createdAt', 'desc'), limit(50));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const notifs = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as any));
      setNotifications(notifs);
      setUnreadCount(notifs.filter((n: any) => !n.isRead).length);
    });
    return () => unsubscribe();
  }, []);

  const handleNotifClick = async (notif: any) => {
    closeNotif();
    if (!notif.isRead) {
      await updateDoc(doc(db, 'admin_notifications', notif.id), { isRead: true });
    }
    if (notif.route) {
      router.push(notif.route);
    }
  };

  const markAllRead = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const unread = notifications.filter((n: any) => !n.isRead);
    for (const notif of unread) {
      await updateDoc(doc(db, 'admin_notifications', notif.id), { isRead: true });
    }
  };

  // Debounce logic
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedQuery(searchQuery), 300);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  // Fetch results
  useEffect(() => {
    if (!debouncedQuery.trim()) {
      setResults([]);
      setIsDropdownOpen(false);
      return;
    }

    const fetchResults = async () => {
      try {
        const queryLower = debouncedQuery.toLowerCase();
        let allResults: { type: string, id: string, name: string }[] = [];
        
        // 1. Customers
        const custSnap = await getDocs(query(collection(db, 'customers'), limit(100)));
        custSnap.forEach(doc => {
          const data = doc.data();
          const name = data.name || 'Guest User';
          const phone = data.mobile || data.phone || '';
          if (name.toLowerCase().includes(queryLower) || phone.includes(queryLower) || doc.id.toLowerCase().includes(queryLower)) {
            allResults.push({ type: 'Customer', id: doc.id, name: name });
          }
        });

        // 2. Pharmacies
        const pharmSnap = await getDocs(query(collection(db, 'pharmacies'), limit(100)));
        pharmSnap.forEach(doc => {
          const data = doc.data();
          const name = data.name || '';
          if (name.toLowerCase().includes(queryLower) || doc.id.toLowerCase().includes(queryLower)) {
            allResults.push({ type: 'Pharmacy', id: doc.id, name: name || doc.id });
          }
        });

        // 3. Orders
        const ordSnap = await getDocs(query(collection(db, 'orders'), limit(100)));
        ordSnap.forEach(doc => {
          const data = doc.data();
          const orderIdMatch = doc.id.toLowerCase().includes(queryLower);
          const customerMatch = data.deliveryAddress?.name?.toLowerCase().includes(queryLower);
          const itemMatch = Array.isArray(data.items) && data.items.some((item: any) => 
            item.name?.toLowerCase().includes(queryLower)
          );
          
          if (orderIdMatch || customerMatch || itemMatch) {
            let resultName = `Order #${doc.id.slice(-6).toUpperCase()}`;
            if (itemMatch) {
              const matchedItem = data.items.find((item: any) => item.name?.toLowerCase().includes(queryLower));
              if (matchedItem) resultName += ` (${matchedItem.name})`;
            } else if (customerMatch) {
              resultName += ` (${data.deliveryAddress.name})`;
            }
            allResults.push({ type: 'Order', id: doc.id, name: resultName });
          }
        });

        // 4. Service Areas
        const areaSnap = await getDocs(query(collection(db, 'serviceAreas'), limit(100)));
        areaSnap.forEach(doc => {
          const data = doc.data();
          const areaName = data.name || '';
          const pincode = data.pincode || '';
          if (areaName.toLowerCase().includes(queryLower) || pincode.includes(queryLower) || doc.id.toLowerCase().includes(queryLower)) {
            allResults.push({ type: 'Service Area', id: doc.id, name: `${areaName} (${pincode})` });
          }
        });

        // 5. Delivery Partners
        const partnerSnap = await getDocs(query(collection(db, 'deliveryPartners'), limit(100)));
        partnerSnap.forEach(doc => {
          const data = doc.data();
          const name = data.name || '';
          const phone = data.mobile || data.phone || '';
          if (name.toLowerCase().includes(queryLower) || phone.includes(queryLower) || doc.id.toLowerCase().includes(queryLower)) {
            allResults.push({ type: 'Delivery Partner', id: doc.id, name: name || doc.id });
          }
        });

        // 6. Medicines
        const medSnap = await getDocs(query(collection(db, 'medicines'), limit(100)));
        medSnap.forEach(doc => {
          const data = doc.data();
          const name = data.name || '';
          const brand = data.brand || data.company || '';
          if (name.toLowerCase().includes(queryLower) || brand.toLowerCase().includes(queryLower) || doc.id.toLowerCase().includes(queryLower)) {
            allResults.push({ type: 'Medicine', id: doc.id, name: `${name} ${brand ? `(${brand})` : ''}`.trim() });
          }
        });

        setResults(allResults.slice(0, 10));
        setIsDropdownOpen(true);
      } catch (e) {
        console.error("Search failed:", e);
      }
    };
    fetchResults();
  }, [debouncedQuery]);

  const handleResultClick = (result: { type: string, id: string }) => {
    setIsDropdownOpen(false);
    setSearchQuery('');
    if (result.type === 'Customer') router.push(`/dashboard/customers?highlight=${result.id}`);
    else if (result.type === 'Pharmacy') router.push(`/dashboard/pharmacies?highlight=${result.id}`);
    else if (result.type === 'Order') router.push(`/dashboard/orders?highlight=${result.id}`);
    else if (result.type === 'Service Area') router.push(`/dashboard/areas?highlight=${result.id}`);
    else if (result.type === 'Delivery Partner') router.push(`/dashboard/delivery-partners?highlight=${result.id}`);
    else if (result.type === 'Medicine') router.push(`/dashboard/medicines?highlight=${result.id}`);
  };

  return (
    <header className={styles.header}>
      <div className={styles.searchContainer}>
        <div className={styles.searchInputWrapper}>
          <Search className={styles.searchIcon} />
          <input 
            type="text" 
            placeholder="Search orders, customers, pharmacies, medicines, or areas..." 
            className={styles.searchInput}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => { if (results.length > 0 || searchQuery) setIsDropdownOpen(true); }}
            onBlur={() => setTimeout(() => setIsDropdownOpen(false), 200)}
          />
        </div>

        {isDropdownOpen && (
          <div className={styles.searchDropdown}>
            {results.length > 0 ? (
              results.map((r, i) => (
                <div 
                  key={i} 
                  className={styles.searchItem} 
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleResultClick(r);
                  }}
                >
                  <span className={styles.searchItemName}>{r.name}</span>
                  <span className={styles.searchItemType}>{r.type}</span>
                </div>
              ))
            ) : (
              <div className={styles.searchEmpty}>No results found for "{debouncedQuery}"</div>
            )}
          </div>
        )}
      </div>

      <div className={styles.actions}>
        <div style={{ position: 'relative' }} ref={notifRef}>
          <button className={styles.iconBtn} onClick={toggleNotif}>
            <Bell size={20} />
            {unreadCount > 0 && <span className={styles.badge}>{unreadCount > 9 ? '9+' : unreadCount}</span>}
          </button>
          
          {(isNotifOpen || isClosing) && (
            <div
              className={`${styles.notifDropdown} ${isClosing ? styles.animSlideUp : styles.animSlideDown}`}
              onAnimationEnd={() => {
                if (isClosing) {
                  setIsClosing(false);
                  setIsNotifOpen(false);
                }
              }}
            >
              <div className={styles.notifHeader}>
                <span style={{ fontWeight: 'bold' }}>Notifications</span>
                {unreadCount > 0 && (
                  <button onClick={markAllRead} className={styles.markReadBtn}>
                    <Check size={14} style={{ marginRight: 4 }} /> Mark all read
                  </button>
                )}
              </div>
              <div className={styles.notifList}>
                {notifications.length > 0 ? (
                  notifications.map((n) => (
                    <div 
                      key={n.id} 
                      className={`${styles.notifItem} ${!n.isRead ? styles.notifUnread : ''}`}
                      onClick={() => handleNotifClick(n)}
                    >
                      <div className={styles.notifIconWrapper}>
                        {n.type === 'Order' ? '📦' : n.type === 'Complaint' ? '⚠️' : n.type === 'Prescription' ? '📄' : '🔔'}
                      </div>
                      <div className={styles.notifContent}>
                        <div className={styles.notifTitle}>{n.title}</div>
                        <div className={styles.notifMessage}>{n.message}</div>
                        <div className={styles.notifTime}>
                          {n.createdAt?.toDate ? n.createdAt.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Just now'}
                        </div>
                      </div>
                      {!n.isRead && <div className={styles.unreadDot} />}
                    </div>
                  ))
                ) : (
                  <div className={styles.notifEmpty}>No notifications yet</div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className={styles.profileContainer}>
          <div className={styles.profileInfo}>
            <span className={styles.profileName}>Super Admin</span>
            <span className={styles.profileRole}>System Control</span>
          </div>
          <div className={styles.avatar}>
            SA
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;

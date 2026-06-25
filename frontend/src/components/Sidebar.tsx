"use client";
import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { 
  LayoutDashboard, 
  Users, 
  ShoppingBag, 
  FileText, 
  MapPin, 
  Bell, 
  Settings, 
  LogOut, 
  Store,
  Bike,
  Pill,
  Wallet,
  AlertTriangle,
  ShieldAlert,
  MessageSquare
} from 'lucide-react';
import { signOut } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import styles from './Sidebar.module.css';

const Sidebar = () => {
  const pathname = usePathname();
  const [isLogoutModalOpen, setIsLogoutModalOpen] = React.useState(false);
  const [currentUserEmail, setCurrentUserEmail] = React.useState('admin');

  React.useEffect(() => {
    const unsub = auth.onAuthStateChanged(user => {
      if (user && user.email) {
        setCurrentUserEmail(user.email);
      }
    });
    return () => unsub();
  }, []);

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const navGroups = [
    {
      title: "Overview",
      items: [
        { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
        { name: "Live Map", href: "/dashboard/live-map", icon: MapPin },
        { name: "Orders", href: "/dashboard/orders", icon: ShoppingBag },
        { name: "SOS Alerts", href: "/dashboard/sos-events", icon: AlertTriangle },
        { name: "Complaints", href: "/dashboard/complaints", icon: MessageSquare },
      ]
    },
    {
      title: "Management",
      items: [
        { name: "Customers", href: "/dashboard/customers", icon: Users },
        { name: "Pharmacies", href: "/dashboard/pharmacies", icon: Store },
        { name: "Delivery Partners", href: "/dashboard/delivery-partners", icon: Bike },
        { name: "Medicines", href: "/dashboard/medicines", icon: Pill },
      ]
    },
    {
      title: "System",
      items: [
        { name: "Prescriptions", href: "/dashboard/prescriptions", icon: FileText },
        { name: "Service Areas", href: "/dashboard/areas", icon: MapPin },
        { name: "Wallets", href: "/dashboard/wallets", icon: Wallet },
        { name: "Notifications", href: "/dashboard/notifications", icon: Bell },
        { name: "Audit Logs", href: "/dashboard/audit-logs", icon: ShieldAlert },
        { name: "Settings", href: "/dashboard/settings", icon: Settings },
      ]
    }
  ];

  return (
    <aside className={styles.sidebar}>
      <div className={styles.logoContainer}>
        <Image src="/logo_green.png" alt="QuickMeds" width={32} height={32} style={{ objectFit: 'contain' }} />
        <span className={styles.logoText}>QuickMeds</span>
      </div>

      <nav className={styles.navContainer}>
        {navGroups.map((group, idx) => (
          <div key={idx} className={styles.navGroup}>
            <h4 className={styles.navSectionTitle}>{group.title}</h4>
            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link 
                  href={item.href} 
                  key={item.name}
                  className={`${styles.navItem} ${isActive ? styles.navItemActive : ''}`}
                >
                  <Icon className={styles.icon} />
                  {item.name}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className={styles.logoutContainer}>
        <button className={styles.logoutBtn} onClick={() => setIsLogoutModalOpen(true)}>
          <LogOut className={styles.icon} />
          Logout
        </button>
      </div>

      {isLogoutModalOpen && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalCard}>
            <h3 className={styles.modalTitle}>Are you sure you want to log out?</h3>
            <p className={styles.modalText}>
              Log out of QuickMeds Admin Portal as<br/>{currentUserEmail}?
            </p>
            <div className={styles.modalActions}>
              <button 
                className={styles.modalConfirmBtn} 
                onClick={handleLogout}
              >
                Log out
              </button>
              <button 
                className={styles.modalCancelBtn} 
                onClick={() => setIsLogoutModalOpen(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
};

export default Sidebar;

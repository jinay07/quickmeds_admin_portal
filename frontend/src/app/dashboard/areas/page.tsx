"use client";
import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, doc, setDoc, deleteDoc, serverTimestamp, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import SidePanel from '@/components/SidePanel';
import ConfirmModal from '@/components/ConfirmModal';
import styles from './page.module.css';
import { useSearchParams } from 'next/navigation';

export default function AreasPage() {
  const searchParams = useSearchParams();
  const highlightId = searchParams.get('highlight');

  const [areas, setAreas] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [areaToDelete, setAreaToDelete] = useState<any>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({ name: '', pincode: '', deliveryFee: '' as number | string });

  useEffect(() => {
    const areasRef = collection(db, 'serviceAreas');
    const unsubscribe = onSnapshot(areasRef, (snapshot) => {
      const fetched = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setAreas(fetched);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleToggleStatus = async (area: any) => {
    try {
      const docRef = doc(db, 'serviceAreas', area.id);
      await setDoc(docRef, { isActive: !area.isActive }, { merge: true });
    } catch (e) {
      console.error("Error updating area:", e);
    }
  };

  const handleDelete = (area: any) => {
    setAreaToDelete(area);
  };

  const confirmDelete = async () => {
    if (!areaToDelete) return;
    try {
      await deleteDoc(doc(db, 'serviceAreas', areaToDelete.id));
      setAreaToDelete(null);
    } catch (e: any) {
      console.error("Error deleting area:", e);
      alert("Delete failed: " + e.message);
    }
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.pincode) return;

    try {
      if (editingId) {
        const docRef = doc(db, 'serviceAreas', editingId);
        await setDoc(docRef, {
          name: formData.name,
          pincode: formData.pincode,
          deliveryFee: Number(formData.deliveryFee) || 0,
          updatedAt: serverTimestamp()
        }, { merge: true });
      } else {
        const docRef = doc(collection(db, 'serviceAreas'));
        await setDoc(docRef, {
          name: formData.name,
          pincode: formData.pincode,
          deliveryFee: Number(formData.deliveryFee) || 0,
          isActive: true,
          createdAt: serverTimestamp()
        });
      }
      setIsModalOpen(false);
      setEditingId(null);
      setFormData({ name: '', pincode: '', deliveryFee: '' });
    } catch (e) {
      console.error("Error saving area:", e);
    }
  };

  const openEditModal = (area: any) => {
    setFormData({
      name: area.name || '',
      pincode: area.pincode || '',
      deliveryFee: area.deliveryFee || ''
    });
    setEditingId(area.id);
    setIsModalOpen(true);
  };

  const openAddModal = () => {
    setEditingId(null);
    setFormData({ name: '', pincode: '', deliveryFee: '' });
    setIsModalOpen(true);
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', color: 'var(--color-primary)' }}>
        <h2>Loading Service Areas...</h2>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Service Areas {!loading && <span className="countBadge">{areas.length} Areas</span>}</h1>
          <p className={styles.subtitle}>
            Manage operational regions and pincodes.
          </p>
        </div>
        <button className={styles.btnAdd} onClick={openAddModal}>
          + Add New Area
        </button>
      </div>

      <div className={styles.tableCard}>
        <div className={styles.tableWrapper}>
          {areas.length === 0 ? (
            <div className={styles.emptyState}>No service areas defined. Add one to start.</div>
          ) : (
            <table className={styles.table}>
              <thead>
                <tr>
                  <th className={styles.th}>Area Details</th>
                  <th className={styles.th}>Pincodes</th>
                  <th className={styles.th}>Delivery Fee</th>
                  <th className={styles.th}>Status</th>
                  <th className={styles.th}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {areas.map((area) => (
                  <tr key={area.id} className={`${styles.tr} ${area.id === highlightId ? styles.highlightedRow : ''}`}>
                    <td className={styles.td}>
                      <span className={styles.primaryText}>{area.name}</span>
                    </td>
                    <td className={styles.td}>
                      <span className={styles.boldText}>{area.pincode}</span>
                    </td>
                    <td className={styles.td}>
                      <span className={styles.boldText}>₹{area.deliveryFee || 0}</span>
                    </td>
                    <td className={styles.td}>
                      <span className={`${styles.statusBadge} ${area.isActive ? styles.statusActive : styles.statusInactive}`}>
                        {area.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className={styles.td}>
                      <button 
                        className={styles.btnAction} 
                        onClick={() => openEditModal(area)}
                      >
                        Edit
                      </button>
                      <button 
                        className={styles.btnAction} 
                        onClick={() => handleToggleStatus(area)}
                        style={{ marginLeft: '8px' }}
                      >
                        {area.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                      <button 
                        className={styles.btnDelete} 
                        onClick={() => handleDelete(area)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <ConfirmModal
        isOpen={!!areaToDelete}
        title="Confirm Delete"
        message={<>Are you sure you want to delete <strong>{areaToDelete?.name}</strong>? This action cannot be undone.</>}
        onConfirm={confirmDelete}
        onCancel={() => setAreaToDelete(null)}
      />

      <SidePanel 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        title={editingId ? "Edit Service Area" : "Add New Service Area"}
      >
        <form onSubmit={handleAddSubmit}>
          <div className={styles.formGroup}>
            <label className={styles.label}>City / Region Name</label>
            <input 
              type="text" 
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
              className={styles.input}
              placeholder="e.g. Mumbai South"
              required 
            />
          </div>
          <div className={styles.formGroup}>
            <label className={styles.label}>Pincode(s) (comma separated)</label>
            <input 
              type="text" 
              value={formData.pincode}
              onChange={(e) => setFormData({...formData, pincode: e.target.value})}
              className={styles.input}
              placeholder="e.g. 400077, 400086"
              required 
            />
          </div>
          <div className={styles.formGroup}>
            <label className={styles.label}>Base Delivery Fee (₹)</label>
            <input 
              type="number" 
              value={formData.deliveryFee}
              onChange={(e) => setFormData({...formData, deliveryFee: e.target.value === '' ? '' : Number(e.target.value)})}
              className={styles.input}
              placeholder="e.g. 40"
              min="0"
              required 
            />
          </div>
          <div className={styles.modalActions}>
            <button type="button" className={styles.btnCancel} onClick={() => setIsModalOpen(false)}>Cancel</button>
            <button type="submit" className={styles.btnSubmit}>{editingId ? "Update Area" : "Add Area"}</button>
          </div>
        </form>
      </SidePanel>
    </div>
  );
}

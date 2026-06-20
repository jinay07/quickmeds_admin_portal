"use client";
import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, doc, setDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import ConfirmModal from '@/components/ConfirmModal';
import SidePanel from '@/components/SidePanel';
import { Search } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import styles from './page.module.css';

export default function MedicinesPage() {
  const searchParams = useSearchParams();
  const highlightId = searchParams.get('highlight');

  const [medicines, setMedicines] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [medToDelete, setMedToDelete] = useState<any>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [oldCategory, setOldCategory] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  
  const [formData, setFormData] = useState({ 
    name: '', 
    company: '', 
    category: '', 
    requiresPrescription: false,
    description: '',
    packSize: '',
    mrp: '' as number | string
  });

  useEffect(() => {
    const medsRef = collection(db, 'medicines');
    const unsubscribe = onSnapshot(medsRef, (snapshot) => {
      const fetched = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setMedicines(fetched);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (highlightId && medicines.length > 0) {
      setTimeout(() => {
        const row = document.getElementById(`med-row-${highlightId}`);
        if (row) {
          row.style.backgroundColor = 'var(--color-primary-light)';
          row.scrollIntoView({ behavior: 'smooth', block: 'center' });
          setTimeout(() => { row.style.backgroundColor = ''; }, 3000);
        }
      }, 800);
    }
  }, [highlightId, medicines]);

  const handleDelete = (med: any) => {
    setMedToDelete(med);
  };

  const confirmDelete = async () => {
    if (!medToDelete) return;
    try {
      await deleteDoc(doc(db, 'medicines', medToDelete.id));
      setMedToDelete(null);
    } catch (e: any) {
      console.error("Error deleting medicine:", e);
      alert("Delete failed: " + e.message);
    }
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.category) return;

    try {
      const data = {
        name: formData.name,
        company: formData.company,
        category: formData.category,
        requiresPrescription: formData.requiresPrescription,
        description: formData.description,
        packSize: formData.packSize,
        mrp: Number(formData.mrp) || 0,
        updatedAt: serverTimestamp()
      };

      if (editingId) {
        const docRef = doc(db, 'medicines', editingId);
        await setDoc(docRef, data, { merge: true });
      } else {
        const docRef = doc(collection(db, 'medicines'));
        const newData = { ...data, createdAt: serverTimestamp() };
        await setDoc(docRef, newData);
      }
      
      setIsModalOpen(false);
      setEditingId(null);
      setFormData({ name: '', company: '', category: '', requiresPrescription: false, description: '', packSize: '', mrp: '' });
      setOldCategory('');
    } catch (e) {
      console.error("Error saving medicine:", e);
      alert("Save failed.");
    }
  };

  const openEditModal = (med: any) => {
    setFormData({
      name: med.name || '',
      company: med.company || '',
      category: med.category || '',
      requiresPrescription: med.requiresPrescription || false,
      description: med.description || '',
      packSize: med.packSize || '',
      mrp: med.mrp || ''
    });
    setEditingId(med.id);
    setOldCategory(med.category || '');
    setIsModalOpen(true);
  };

  const openAddModal = () => {
    setEditingId(null);
    setOldCategory('');
    setFormData({ name: '', company: '', category: '', requiresPrescription: false, description: '', packSize: '', mrp: '' });
    setIsModalOpen(true);
  };

  const filteredMedicines = medicines.filter(m => {
    if (filterCategory && m.category !== filterCategory) return false;
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      (m.name || '').toLowerCase().includes(q) ||
      (m.company || '').toLowerCase().includes(q) ||
      (m.category || '').toLowerCase().includes(q)
    );
  });

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', color: 'var(--color-primary)' }}>
        <h2>Loading Medicine Catalog...</h2>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Medicine Catalog {!loading && <span className="countBadge">{filteredMedicines.length} Medicines</span>}</h1>
          <p className={styles.subtitle}>
            Manage your central inventory of medicines
          </p>
        </div>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <select 
            value={filterCategory} 
            onChange={(e) => setFilterCategory(e.target.value)}
            className="customSelect"
          >
            <option value="">All Categories</option>
            {Array.from(new Set(medicines.map(m => m.category).filter(Boolean))).sort().map(cat => (
              <option key={cat as string} value={cat as string}>{cat as string}</option>
            ))}
          </select>
          <div style={{ position: 'relative', width: '250px' }}>
            <Search className={styles.searchIcon} size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#999' }} />
            <input 
              type="text" 
              placeholder="Search catalog..." 
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              style={{ width: '100%', padding: '10px 10px 10px 36px', borderRadius: '20px', border: '1px solid #e0e0e0', outline: 'none' }}
            />
          </div>
          <button className={styles.btnAdd} onClick={openAddModal}>
            + Add Medicine
          </button>
        </div>
      </div>

      <div className={styles.tableCard}>
        <div className={styles.tableWrapper}>
          {filteredMedicines.length === 0 ? (
            <div className={styles.emptyState}>No medicines found.</div>
          ) : (
            <table className={styles.table}>
              <thead>
                <tr>
                  <th className={styles.th}>Medicine Details</th>
                  <th className={styles.th}>Category</th>
                  <th className={styles.th}>Pack Size</th>
                  <th className={styles.th}>Base MRP</th>
                  <th className={styles.th}>Rx Required</th>
                  <th className={styles.th}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredMedicines.map((med) => (
                  <tr key={med.id} id={`med-row-${med.id}`} className={`${styles.tr} ${med.id === highlightId ? styles.highlightedRow : ''}`}>
                    <td className={styles.td}>
                      <span className={styles.primaryText}>{med.name}</span>
                      <span className={styles.subText}>{med.company || 'N/A'}</span>
                    </td>
                    <td className={styles.td}>
                      <span className={styles.boldText}>{med.category || 'Uncategorized'}</span>
                    </td>
                    <td className={styles.td}>
                      <span className={styles.boldText}>{med.packSize || 'N/A'}</span>
                    </td>
                    <td className={styles.td}>
                      <span className={styles.boldText}>₹{med.mrp || 0}</span>
                    </td>
                    <td className={styles.td}>
                      <span className={`${styles.statusBadge} ${med.requiresPrescription ? styles.statusRejected : styles.statusActive}`}>
                        {med.requiresPrescription ? 'Yes' : 'No'}
                      </span>
                    </td>
                    <td className={styles.td}>
                      <button className={styles.btnAction} onClick={() => openEditModal(med)}>Edit</button>
                      <button className={styles.btnDelete} onClick={() => handleDelete(med)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <ConfirmModal
        isOpen={!!medToDelete}
        title="Confirm Delete"
        message={<>Are you sure you want to delete <strong>{medToDelete?.name}</strong>? This action cannot be undone.</>}
        onConfirm={confirmDelete}
        onCancel={() => setMedToDelete(null)}
      />

      <SidePanel
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingId ? 'Edit Medicine' : 'Add New Medicine'}
      >
            
            <form onSubmit={handleAddSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px', flex: 1 }}>
              <div className={styles.formGroup}>
                <label className={styles.label}>Medicine Name *</label>
                <input 
                  type="text" 
                  className={styles.input} 
                  value={formData.name} 
                  onChange={e => setFormData({...formData, name: e.target.value})} 
                  placeholder="e.g. Paracetamol 500mg" 
                  required 
                />
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label}>Company / Brand</label>
                <input 
                  type="text" 
                  className={styles.input} 
                  value={formData.company} 
                  onChange={e => setFormData({...formData, company: e.target.value})} 
                  placeholder="e.g. GSK" 
                />
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label}>Category *</label>
                <input 
                  type="text" 
                  className={styles.input} 
                  value={formData.category} 
                  onChange={e => setFormData({...formData, category: e.target.value})} 
                  placeholder="e.g. Pain Relief" 
                  required 
                />
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label}>Pack Size</label>
                <input 
                  type="text" 
                  className={styles.input} 
                  value={formData.packSize} 
                  onChange={e => setFormData({...formData, packSize: e.target.value})} 
                  placeholder="e.g. 10 Tablets" 
                />
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label}>Base MRP (₹)</label>
                <input 
                  type="number" 
                  className={styles.input} 
                  value={formData.mrp} 
                  onChange={e => setFormData({...formData, mrp: e.target.value})} 
                  placeholder="e.g. 150" 
                />
              </div>

              <label className={styles.checkboxLabel} style={{ marginLeft: '8px' }}>
                <input 
                  type="checkbox" 
                  checked={formData.requiresPrescription} 
                  onChange={e => setFormData({...formData, requiresPrescription: e.target.checked})} 
                />
                Requires Prescription (Rx)
              </label>

              <div style={{ flex: 1 }}></div>

              <div className={styles.modalActions}>
                <button type="button" className={styles.btnCancel} onClick={() => setIsModalOpen(false)}>Cancel</button>
                <button type="submit" className={styles.btnSubmit}>
                  {editingId ? 'Save Changes' : 'Create Medicine'}
                </button>
              </div>
            </form>
          </SidePanel>
    </div>
  );
}

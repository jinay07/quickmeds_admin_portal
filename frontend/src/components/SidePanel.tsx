"use client";
import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import styles from './SidePanel.module.css';

interface SidePanelProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

export default function SidePanel({ isOpen, onClose, title, children }: SidePanelProps) {
  const [isRendered, setIsRendered] = useState(isOpen);
  const [isClosing, setIsClosing] = useState(false);

  // Prevent body scroll when panel is open
  useEffect(() => {
    if (isOpen) {
      setIsRendered(true);
      setIsClosing(false);
      document.body.style.overflow = 'hidden';
    } else if (isRendered) {
      // If isOpen turns false from external state, trigger closing animation
      setIsClosing(true);
      document.body.style.overflow = 'unset';
      const timer = setTimeout(() => {
        setIsRendered(false);
        setIsClosing(false);
      }, 300); // matches CSS animation duration
      return () => clearTimeout(timer);
    } else {
      document.body.style.overflow = 'unset';
    }
  }, [isOpen, isRendered]);

  const handleClose = () => {
    setIsClosing(true);
    onClose(); // Parent state change will trigger the useEffect above
  };

  if (!isRendered) return null;

  return (
    <div className={`${styles.overlay} ${isClosing ? styles.overlayClosing : ''}`} onClick={handleClose}>
      <div 
        className={`${styles.panel} ${isClosing ? styles.panelClosing : ''}`} 
        onClick={(e) => e.stopPropagation()} // Prevent clicks inside panel from closing it
      >
        <div className={styles.header}>
          <h2 className={styles.title}>{title}</h2>
          <button className={styles.closeBtn} onClick={onClose} aria-label="Close panel">
            <X size={20} />
          </button>
        </div>
        <div className={styles.content}>
          {children}
        </div>
      </div>
    </div>
  );
}

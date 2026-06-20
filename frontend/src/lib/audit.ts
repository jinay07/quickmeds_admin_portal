import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db, auth } from './firebase';

export async function logAuditAction(action: string, targetId: string, details: string) {
  try {
    const user = auth.currentUser;
    const adminEmail = user?.email || 'System / Unauthenticated';
    
    await addDoc(collection(db, 'auditLogs'), {
      action,
      targetId,
      details,
      adminEmail,
      createdAt: serverTimestamp()
    });
  } catch (error) {
    console.error("Failed to write audit log:", error);
    // We don't throw here to prevent blocking the main action if audit fails,
    // though in a strict system you might want to.
  }
}

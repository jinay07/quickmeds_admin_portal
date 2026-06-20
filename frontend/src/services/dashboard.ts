import { collection, query, where, getCountFromServer, getDocs, Timestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";

export async function getDashboardStats() {
  try {
    // We will query the collections according to the frozen architecture.

    // 1. Active Pharmacies
    const activePharmaciesQuery = query(
      collection(db, "pharmacies"),
      where("approvalStatus", "==", "approved")
    );
    const activeSnapshot = await getCountFromServer(activePharmaciesQuery);
    const activePharmacies = activeSnapshot.data().count;

    // 2. Pending Approvals
    const pendingPharmaciesQuery = query(
      collection(db, "pharmacies"),
      where("approvalStatus", "==", "pending")
    );
    const pendingSnapshot = await getCountFromServer(pendingPharmaciesQuery);
    const pendingApprovals = pendingSnapshot.data().count;

    // 3. Orders Today & Revenue Today
    // Since we may not have actual live data today, we'll try to fetch all orders for today.
    // If none exist, we'll return 0s instead of crashing.
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const ordersQuery = query(
      collection(db, "orders"),
      where("createdAt", ">=", Timestamp.fromDate(today))
    );
    
    const ordersSnapshot = await getDocs(ordersQuery);
    const ordersToday = ordersSnapshot.size;
    
    let revenueToday = 0;
    ordersSnapshot.forEach((doc) => {
      const data = doc.data();
      revenueToday += data.totalAmount || 0;
    });

    return {
      ordersToday,
      revenueToday,
      activePharmacies,
      pendingApprovals
    };
  } catch (error) {
    console.error("Error fetching dashboard stats:", error);
    // Return fallback zeroes if the user hasn't set up index or data properly
    return {
      ordersToday: 0,
      revenueToday: 0,
      activePharmacies: 0,
      pendingApprovals: 0
    };
  }
}

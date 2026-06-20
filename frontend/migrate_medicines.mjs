import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, doc, setDoc, deleteDoc } from 'firebase/firestore';
import * as dotenv from 'dotenv';
dotenv.config({ path: '.env.local' }); 

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const CATEGORIES = [
  'Ayurvedic Products', 'Diabetic Care', 'Fitness Supplements', 
  'Health Foods', 'Homeopathy Care', 'Medicines', 
  'Skin Care', 'Sports Nutrition'
];

async function migrateMedicines() {
  console.log("Starting Migration: Moving medicines from nested categories to flat root collection...");
  let totalMigrated = 0;

  for (const category of CATEGORIES) {
    console.log(`Checking category: ${category}`);
    const subCollRef = collection(db, 'medicines', 'categories', category);
    const snap = await getDocs(subCollRef);
    
    if (snap.empty) {
      console.log(`  - No medicines found in ${category}.`);
      continue;
    }

    console.log(`  - Found ${snap.size} medicines in ${category}. Migrating...`);
    
    for (const docSnap of snap.docs) {
      const data = docSnap.data();
      const id = docSnap.id;
      
      // Ensure category field is present in data
      const migratedData = { ...data, category: data.category || category };
      
      // 1. Write to flat root collection
      await setDoc(doc(db, 'medicines', id), migratedData, { merge: true });
      
      // 2. Delete from subcollection
      await deleteDoc(doc(db, 'medicines', 'categories', category, id));
      
      totalMigrated++;
    }
  }

  console.log(`\n✅ Migration completed successfully! Total medicines migrated: ${totalMigrated}`);
  process.exit(0);
}

migrateMedicines().catch(err => {
  console.error("Error during migration:", err);
  process.exit(1);
});

import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, doc, setDoc } from 'firebase/firestore';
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

async function extractServiceAreas() {
  console.log("Fetching pharmacies from Firestore...");
  const snap = await getDocs(collection(db, 'pharmacies'));
  const uniqueAreas = new Map();
  
  let i = 1;
  snap.forEach(docSnap => {
    const data = docSnap.data();
    const address = data.address || '';
    const parts = address.split(',');
    
    // Attempt to extract suburb from address "..., Suburb, Mumbai"
    let suburb = 'Unknown Area';
    if (parts.length >= 2) {
        // If it ends in Mumbai, the one before it is the suburb
        const lastPart = parts[parts.length - 1].trim().toLowerCase();
        if (lastPart === 'mumbai' && parts.length >= 3) {
            suburb = parts[parts.length - 2].trim();
        } else {
            suburb = parts[parts.length - 1].trim();
        }
    } else {
        // fallback to extracting from name, e.g. "Goregaon City Meds"
        suburb = data.name.split(' ')[0];
    }

    if (suburb && suburb !== 'Unknown Area' && suburb.toLowerCase() !== 'mumbai') {
      const key = suburb.toLowerCase();
      if (!uniqueAreas.has(key)) {
        uniqueAreas.set(key, {
          name: suburb,
          pincode: `4000${i.toString().padStart(2, '0')}`, // Generate a dummy mumbai pincode
          isActive: true,
          createdAt: new Date()
        });
        i++;
      }
    }
  });

  console.log(`Found ${uniqueAreas.size} unique service areas. Seeding into serviceAreas collection...`);
  
  for (const [key, area] of uniqueAreas.entries()) {
    const docRef = doc(collection(db, 'serviceAreas'));
    await setDoc(docRef, area);
    console.log(`Added Service Area: ${area.name} (Pincode: ${area.pincode})`);
  }
  
  console.log("✅ Extraction and seeding completed successfully!");
  process.exit(0);
}

extractServiceAreas().catch(err => {
  console.error("Error:", err);
  process.exit(1);
});

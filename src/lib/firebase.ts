import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import { getFirestore, Firestore } from 'firebase/firestore';

export interface FirebaseCustomConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId?: string;
}

const ENV_CONFIG: FirebaseCustomConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || '',
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || '',
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || '',
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || '',
};

let cachedDb: Firestore | null = null;

export function getActiveFirebaseConfig(): FirebaseCustomConfig | null {
  if (ENV_CONFIG.apiKey && ENV_CONFIG.projectId) {
    return ENV_CONFIG;
  }
  if (typeof window !== 'undefined') {
    try {
      const saved = localStorage.getItem('textil_firebase_config');
      if (saved) {
        const parsed = JSON.parse(saved) as FirebaseCustomConfig;
        if (parsed.apiKey && parsed.projectId) {
          return parsed;
        }
      }
    } catch {
      // ignore
    }
  }
  return null;
}

export function getFirestoreDb(): { db: Firestore | null; isConfigured: boolean; projectId?: string } {
  const config = getActiveFirebaseConfig();
  if (!config || !config.apiKey || !config.projectId) {
    return { db: null, isConfigured: false };
  }

  try {
    if (cachedDb) {
      return { db: cachedDb, isConfigured: true, projectId: config.projectId };
    }
    let app: FirebaseApp;
    if (!getApps().length) {
      app = initializeApp(config);
    } else {
      app = getApps()[0];
    }
    cachedDb = getFirestore(app);
    return { db: cachedDb, isConfigured: true, projectId: config.projectId };
  } catch (err) {
    console.error('Error initializing Firestore:', err);
    return { db: null, isConfigured: false };
  }
}

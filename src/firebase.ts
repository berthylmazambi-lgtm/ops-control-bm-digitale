import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import { 
  initializeFirestore, 
  persistentLocalCache, 
  persistentMultipleTabManager,
  getFirestore,
  Firestore
} from 'firebase/firestore';
import { getAuth, Auth } from 'firebase/auth';

// Read configuration strictly from Vite environment variables
const apiKey = import.meta.env.VITE_FIREBASE_API_KEY;
const authDomain = import.meta.env.VITE_FIREBASE_AUTH_DOMAIN;
const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID;
const storageBucket = import.meta.env.VITE_FIREBASE_STORAGE_BUCKET;
const messagingSenderId = import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID;
const appId = import.meta.env.VITE_FIREBASE_APP_ID;
const databaseId = import.meta.env.VITE_FIREBASE_DATABASE_ID;

// Fallback configuration for AI Studio preview environment
const defaultAIStudioConfig = {
  apiKey: "AIzaSyBdJ6zdKf2NzoFn20zNuAspLUiyNX4Fy74",
  authDomain: "gen-lang-client-0461318550.firebaseapp.com",
  projectId: "gen-lang-client-0461318550",
  storageBucket: "gen-lang-client-0461318550.firebasestorage.app",
  messagingSenderId: "758656433805",
  appId: "1:758656433805:web:06f3c6266649c15af0acc4",
  firestoreDatabaseId: "ai-studio-smartbusinessman-721fd66e-ddca-4616-b50c-f3d6406aca66"
};

const resolvedApiKey = apiKey || defaultAIStudioConfig.apiKey;
const resolvedAuthDomain = authDomain || defaultAIStudioConfig.authDomain;
const resolvedProjectId = projectId || defaultAIStudioConfig.projectId;
const resolvedStorageBucket = storageBucket || defaultAIStudioConfig.storageBucket;
const resolvedMessagingSenderId = messagingSenderId || defaultAIStudioConfig.messagingSenderId;
const resolvedAppId = appId || defaultAIStudioConfig.appId;
const resolvedDatabaseId = databaseId || defaultAIStudioConfig.firestoreDatabaseId || '(default)';

export const isFirebaseConfigured = Boolean(resolvedApiKey && resolvedProjectId);

let app: FirebaseApp | undefined = undefined;
let db: Firestore | undefined = undefined;
let auth: Auth | undefined = undefined;

if (!resolvedApiKey || !resolvedProjectId) {
  console.error("Configuration Firebase manquante. Vérifiez les Environment Variables sur Vercel.");
} else {
  try {
    const firebaseConfig = {
      apiKey: resolvedApiKey,
      authDomain: resolvedAuthDomain,
      projectId: resolvedProjectId,
      storageBucket: resolvedStorageBucket,
      messagingSenderId: resolvedMessagingSenderId,
      appId: resolvedAppId,
    };

    app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

    try {
      db = initializeFirestore(app, {
        localCache: persistentLocalCache({
          tabManager: persistentMultipleTabManager()
        })
      }, resolvedDatabaseId);
      console.log('Firestore initialisé avec succès (cache persistent activé).');
    } catch (err) {
      console.warn('Echec initialisation cache persistent, utilisation du Firestore standard:', err);
      db = getFirestore(app);
    }

    auth = getAuth(app);
  } catch (error) {
    console.error("Erreur d'initialisation Firebase:", error);
  }
}

export { app, db, auth };

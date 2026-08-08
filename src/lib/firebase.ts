import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, collection, doc, setDoc, getDoc, updateDoc, deleteDoc, onSnapshot, query, orderBy, addDoc, getDocFromServer } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

// Enable robust native persistent local cache (IndexedDB) for Firestore.
// This caches all queries offline, syncs writes automatically, and dramatically reduces read quota consumption.
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({
    tabManager: persistentMultipleTabManager()
  })
}, firebaseConfig.firestoreDatabaseId || '(default)');

export const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errorMessage = error instanceof Error ? error.message : String(error);
  const isQuotaError = errorMessage.includes('Quota exceeded');
  const isNetworkOrUnavailable = errorMessage.includes('unavailable') || 
                                 errorMessage.includes('Failed to get document') || 
                                 errorMessage.includes('Could not reach') ||
                                 errorMessage.includes('network') ||
                                 errorMessage.includes('offline') ||
                                 errorMessage.includes('Failed to fetch') ||
                                 errorMessage.includes('Unexpected token') ||
                                 errorMessage.includes('is not valid JSON') ||
                                 errorMessage.includes('doctype') ||
                                 errorMessage.includes('Connection failed');
  
  const errInfo: FirestoreErrorInfo = {
    error: isQuotaError 
      ? "Batas kuota harian Cloud Firestore (Spark Plan) telah tercapai. Data tidak dapat dibaca atau ditulis hingga kuota direset besok pagi (tengah malam waktu Pasifik)." 
      : isNetworkOrUnavailable
        ? "Koneksi database offline atau tidak stabil. Perangkat beralih ke mode penyimpanan lokal secara otomatis."
        : errorMessage,
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  }
  
  if (isQuotaError) {
    if (!(window as any)._quotaErrorLogged) {
      console.warn('Firestore Quota Exceeded (Daily Limit). System is running in local fallback mode.');
      (window as any)._quotaErrorLogged = true;
    }
  } else if (isNetworkOrUnavailable) {
    console.warn(`Firestore Offline/Connection Status: ${errorMessage} during ${operationType} on ${path}`);
  } else {
    console.error('Firestore Error: ', JSON.stringify(errInfo));
  }
  
  // Log permission or other fatal errors instead of throwing to avoid crashing the whole React applet UI.
  // This allows the local cache and offline mechanisms to continue functioning seamlessly.
  if (!isQuotaError && !isNetworkOrUnavailable) {
    console.warn(`Firestore Fatal/Permission Issue: ${errorMessage} during ${operationType} on ${path}. Falling back to local offline states.`);
  }
}

// Connection test
export async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    console.log("Firestore connection successful");
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('Quota exceeded')) {
      console.error("Firestore Quota Exceeded. The free tier limit has been reached. Quota will reset tomorrow.");
    }
    handleFirestoreError(error, OperationType.GET, 'test/connection');
    return false;
  }
}

import {
  collection, doc, addDoc, updateDoc, deleteDoc, getDocs, getDoc, setDoc,
  query, where, orderBy, onSnapshot,
  type QueryConstraint,
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { db, storage } from './firebase';

// --- Generic helpers ---
export async function addDocument<T extends object>(col: string, data: T): Promise<string> {
  const ref2 = await addDoc(collection(db, col), {
    ...data,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });
  return ref2.id;
}

export async function updateDocument(col: string, id: string, data: Partial<Record<string, unknown>>) {
  await updateDoc(doc(db, col, id), { ...data, updatedAt: new Date().toISOString() });
}

export async function deleteDocument(col: string, id: string) {
  await deleteDoc(doc(db, col, id));
}

export async function getDocuments<T>(col: string, constraints: QueryConstraint[] = []): Promise<T[]> {
  const q = constraints.length ? query(collection(db, col), ...constraints) : collection(db, col);
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as T));
}

export async function getDocument<T>(col: string, id: string): Promise<T | null> {
  const snap = await getDoc(doc(db, col, id));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() } as T;
}

// Upsert a document with a specific ID (merge: true preserves existing fields)
export async function setDocument<T extends object>(col: string, id: string, data: T): Promise<void> {
  await setDoc(doc(db, col, id), { ...data, updatedAt: new Date().toISOString() }, { merge: true });
}

export function subscribeToCollection<T>(
  col: string,
  constraints: QueryConstraint[],
  callback: (data: T[]) => void
) {
  const q = constraints.length ? query(collection(db, col), ...constraints) : collection(db, col);
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => ({ id: d.id, ...d.data() } as T)));
  });
}

export function subscribeToDocument<T>(col: string, id: string, callback: (data: T | null) => void) {
  return onSnapshot(doc(db, col, id), (snap) => {
    if (snap.exists()) callback({ id: snap.id, ...snap.data() } as T);
    else callback(null);
  });
}

// --- Storage helpers ---
export async function uploadFile(path: string, file: File): Promise<string> {
  const storageRef = ref(storage, path);
  await uploadBytes(storageRef, file);
  return getDownloadURL(storageRef);
}

export async function deleteFile(url: string) {
  try {
    const storageRef = ref(storage, url);
    await deleteObject(storageRef);
  } catch {
    // ignore if file doesn't exist
  }
}

// --- Tournaments ---
export const tournamentsCol = 'tournaments';
export const teamsCol = 'teams';
export const playersCol = 'players';
export const fixturesCol = 'fixtures';
export const liveScoresCol = 'live_scores';
export const matchResultsCol = 'match_results';
export const sponsorsCol = 'sponsors';
export const templatesCol = 'templates';
export const lineupsCol = 'lineups';
// One document per (tournamentId + sport) — holds activeMatchId for the permanent sport overlay URL
export const sportOverlaysCol = 'sport_overlays';

export { where, orderBy };

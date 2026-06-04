import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { auth, db } from './firebase';
import type { SportType, UserRole } from '../types';

interface ScorerAccount {
  email: string;
  password: string;
  displayName: string;
  sport: SportType;
}

const SCORER_ACCOUNTS: ScorerAccount[] = [
  { email: 'pickleball.scorer@pcl.com', password: 'pickleball@123', displayName: 'Pickleball Scorer', sport: 'pickleball' },
  { email: 'badminton.scorer@pcl.com',  password: 'badminton@123',  displayName: 'Badminton Scorer',  sport: 'badminton'  },
  { email: 'squash.scorer@pcl.com',     password: 'squash@123',     displayName: 'Squash Scorer',     sport: 'squash'     },
  { email: 'tabletennis.scorer@pcl.com',password: 'tabletennis@123',displayName: 'Table Tennis Scorer',sport: 'table_tennis'},
  { email: 'tennis.scorer@pcl.com',     password: 'tennis@123',     displayName: 'Tennis Scorer',     sport: 'tennis'     },
  { email: 'swimming.scorer@pcl.com',   password: 'swimming@123',   displayName: 'Swimming Scorer',   sport: 'swimming'   },
  { email: 'snooker.scorer@pcl.com',    password: 'snooker@123',    displayName: 'Snooker Scorer',    sport: 'snooker'    },
];

export interface SeedResult {
  email: string;
  sport: SportType;
  status: 'created' | 'exists' | 'error';
  message?: string;
}

export async function seedScorerAccounts(): Promise<SeedResult[]> {
  // Remember current user so we can restore session after seeding
  const currentUser = auth.currentUser;
  const results: SeedResult[] = [];

  for (const account of SCORER_ACCOUNTS) {
    try {
      // Try to sign in first to check if account already exists
      try {
        const cred = await signInWithEmailAndPassword(auth, account.email, account.password);
        // Account exists — make sure Firestore profile is up to date
        const profileRef = doc(db, 'users', cred.user.uid);
        const snap = await getDoc(profileRef);
        if (!snap.exists()) {
          await setDoc(profileRef, {
            uid: cred.user.uid,
            email: account.email,
            displayName: account.displayName,
            role: 'scorer' as UserRole,
            assignedSport: account.sport,
            createdAt: new Date().toISOString(),
          });
        }
        results.push({ email: account.email, sport: account.sport, status: 'exists' });
        continue;
      } catch {
        // Account doesn't exist — create it
      }

      const cred = await createUserWithEmailAndPassword(auth, account.email, account.password);
      await updateProfile(cred.user, { displayName: account.displayName });
      await setDoc(doc(db, 'users', cred.user.uid), {
        uid: cred.user.uid,
        email: account.email,
        displayName: account.displayName,
        role: 'scorer' as UserRole,
        assignedSport: account.sport,
        createdAt: new Date().toISOString(),
      });
      results.push({ email: account.email, sport: account.sport, status: 'created' });
    } catch (err) {
      results.push({
        email: account.email,
        sport: account.sport,
        status: 'error',
        message: err instanceof Error ? err.message : String(err),
      });
    }
  }

  // Re-sign in as the original admin user if we had one and the session drifted
  if (currentUser?.email) {
    try {
      await signInWithEmailAndPassword(auth, currentUser.email, '');
    } catch {
      // Restoring the original session requires the password which we don't store —
      // the admin will need to re-login if their session was interrupted.
    }
  }

  return results;
}

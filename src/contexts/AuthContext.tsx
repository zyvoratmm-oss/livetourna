import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  onAuthStateChanged,
  updateProfile,
  type User as FirebaseUser,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import type { User, UserRole, SportType } from '../types';

interface AuthContextType {
  currentUser: FirebaseUser | null;
  userProfile: User | null;
  role: UserRole | null;
  assignedSport: SportType | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string, role?: UserRole) => Promise<void>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

// Maps email local-part prefix to sport for sport-specific scorer accounts
const SCORER_EMAIL_SPORT_MAP: Record<string, SportType> = {
  'pickleball.scorer': 'pickleball',
  'badminton.scorer': 'badminton',
  'squash.scorer': 'squash',
  'tabletennis.scorer': 'table_tennis',
  'tennis.scorer': 'tennis',
  'swimming.scorer': 'swimming',
  'snooker.scorer': 'snooker',
};

function inferRole(email: string): UserRole {
  if (email.includes('superadmin')) return 'super_admin';
  if (email.includes('admin')) return 'tournament_admin';
  return 'scorer';
}

function inferAssignedSport(email: string): SportType | undefined {
  const localPart = email.split('@')[0].toLowerCase();
  return SCORER_EMAIL_SPORT_MAP[localPart];
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [userProfile, setUserProfile] = useState<User | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [assignedSport, setAssignedSport] = useState<SportType | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setCurrentUser(null);
        setUserProfile(null);
        setRole(null);
        setAssignedSport(null);
        setLoading(false);
        return;
      }

      // Force token refresh so Firestore's internal auth state is ready
      // before we set loading=false and pages start subscribing
      try {
        await user.getIdToken(true);
      } catch {
        // token refresh failed (offline?) — proceed anyway
      }

      const quickRole = inferRole(user.email ?? '');
      const quickSport = inferAssignedSport(user.email ?? '') ?? null;
      setCurrentUser(user);
      setRole(quickRole);
      setAssignedSport(quickSport);
      setUserProfile({
        uid: user.uid,
        email: user.email ?? '',
        displayName: user.displayName ?? user.email?.split('@')[0] ?? '',
        role: quickRole,
        assignedSport: quickSport ?? undefined,
        createdAt: '',
      });
      setLoading(false);

      // Fetch real Firestore profile in background
      getDoc(doc(db, 'users', user.uid)).then((snap) => {
        if (snap.exists()) {
          const data = snap.data() as User;
          setUserProfile(data);
          setRole(data.role);
          setAssignedSport(data.assignedSport ?? null);
        } else {
          const profile: User = {
            uid: user.uid,
            email: user.email ?? '',
            displayName: user.displayName ?? user.email?.split('@')[0] ?? '',
            role: quickRole,
            assignedSport: quickSport ?? undefined,
            createdAt: new Date().toISOString(),
          };
          setDoc(doc(db, 'users', user.uid), profile).catch(() => {});
        }
      }).catch(() => {});
    });
    return unsub;
  }, []);

  async function login(email: string, password: string) {
    await signInWithEmailAndPassword(auth, email, password);
  }

  async function register(email: string, password: string, name: string, userRole: UserRole = 'scorer') {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(cred.user, { displayName: name });
    const sport = inferAssignedSport(email);
    const profile: User = {
      uid: cred.user.uid,
      email,
      displayName: name,
      role: userRole,
      assignedSport: sport,
      createdAt: new Date().toISOString(),
    };
    await setDoc(doc(db, 'users', cred.user.uid), profile);
    setUserProfile(profile);
    setRole(userRole);
    setAssignedSport(sport ?? null);
  }

  async function logout() {
    await signOut(auth);
  }

  async function resetPassword(email: string) {
    await sendPasswordResetEmail(auth, email);
  }

  return (
    <AuthContext.Provider value={{ currentUser, userProfile, role, assignedSport, loading, login, register, logout, resetPassword }}>
      {children}
    </AuthContext.Provider>
  );
}

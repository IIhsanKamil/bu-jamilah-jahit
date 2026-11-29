import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  auth,
  BOOTSTRAP_OWNER_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { sanitizeEmailKey } from '../lib/utils';
import type { StaffInvite, StaffUser } from '../types';

interface AuthContextValue {
  user: User | null;
  staffProfile: StaffUser | null;
  authLoading: boolean;
  isAuthorized: boolean;
  isOwner: boolean;
  isStaff: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [staffProfile, setStaffProfile] = useState<StaffUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const resolveStaffProfile = useCallback(async (firebaseUser: User) => {
    const email = (firebaseUser.email ?? '').toLowerCase();
    const isBootstrap =
      email === BOOTSTRAP_OWNER_EMAIL && firebaseUser.emailVerified;

    try {
      const staffRef = doc(db, 'staff_users', firebaseUser.uid);
      const snap = await getDoc(staffRef);
      if (snap.exists()) {
        const profile = snap.data() as StaffUser;
        if (!profile.isActive) {
          setStaffProfile(null);
          setAuthError('Akun Anda saat ini dinonaktifkan oleh Pemilik usaha.');
          return;
        }
        setStaffProfile(profile);
        setAuthError(null);
        return;
      }

      if (isBootstrap) {
        const newOwner: Omit<StaffUser, 'createdAt' | 'updatedAt'> & {
          createdAt: ReturnType<typeof serverTimestamp>;
          updatedAt: ReturnType<typeof serverTimestamp>;
        } = {
          uid: firebaseUser.uid,
          fullName: firebaseUser.displayName || 'Bu Jamilah (Pemilik)',
          email,
          role: 'owner',
          isActive: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        await setDoc(staffRef, newOwner);
        setStaffProfile({
          uid: firebaseUser.uid,
          fullName: newOwner.fullName,
          email,
          role: 'owner',
          isActive: true,
        });
        setAuthError(null);
        return;
      }

      if (email && firebaseUser.emailVerified) {
        const emailKey = sanitizeEmailKey(email);
        const inviteSnap = await getDoc(doc(db, 'staff_invites', emailKey));
        if (inviteSnap.exists()) {
          const invite = inviteSnap.data() as StaffInvite;
          if (invite.isActive) {
            await setDoc(staffRef, {
              uid: firebaseUser.uid,
              fullName: invite.fullName || firebaseUser.displayName || 'Staf',
              email,
              role: invite.role,
              isActive: true,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            setStaffProfile({
              uid: firebaseUser.uid,
              fullName: invite.fullName || firebaseUser.displayName || 'Staf',
              email,
              role: invite.role,
              isActive: true,
            });
            setAuthError(null);
            return;
          }
        }
      }

      setStaffProfile(null);
      setAuthError(
        'Akun ini belum terdaftar sebagai Pemilik atau Staf Bu Jamilah Jahit. Silakan hubungi Pemilik untuk didaftarkan.'
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `staff_users/${firebaseUser.uid}`);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (!firebaseUser) {
        setStaffProfile(null);
        setAuthLoading(false);
        return;
      }
      setAuthLoading(true);
      try {
        await resolveStaffProfile(firebaseUser);
      } catch {
        setStaffProfile(null);
        setAuthError('Gagal memverifikasi hak akses akun. Silakan coba masuk kembali.');
      } finally {
        setAuthLoading(false);
      }
    });
    return () => unsub();
  }, [resolveStaffProfile]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, provider);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/popup-closed-by-user') {
        setAuthError('Jendela login Google ditutup sebelum selesai.');
      } else {
        setAuthError('Gagal masuk dengan akun Google. Pastikan popup tidak diblokir browser.');
      }
    }
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    setAuthError(null);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/operation-not-allowed') {
        setAuthError(
          'Metode login Email & Kata Sandi belum diaktifkan di Firebase Console. Silakan masuk dengan Google atau ikuti panduan aktivasi di Pengaturan.'
        );
      } else if (
        code === 'auth/invalid-credential' ||
        code === 'auth/wrong-password' ||
        code === 'auth/user-not-found'
      ) {
        setAuthError('Email atau kata sandi tidak sesuai. Periksa kembali data masuk Anda.');
      } else {
        setAuthError('Gagal masuk dengan Email & Kata Sandi. Silakan coba lagi.');
      }
    }
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
    setStaffProfile(null);
    setAuthError(null);
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const isOwner = Boolean(staffProfile?.isActive && staffProfile.role === 'owner');
  const isStaff = Boolean(staffProfile?.isActive && staffProfile.role === 'staff');
  const isAuthorized = isOwner || isStaff;

  return (
    <AuthContext.Provider
      value={{
        user,
        staffProfile,
        authLoading,
        isAuthorized,
        isOwner,
        isStaff,
        authError,
        signInWithGoogle,
        signInWithEmail,
        logout,
        clearAuthError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth harus digunakan di dalam AuthProvider.');
  return ctx;
}

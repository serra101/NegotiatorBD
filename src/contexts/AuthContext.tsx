"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signOut,
  getAdditionalUserInfo,
  sendPasswordResetEmail,
  sendEmailVerification,
  type User,
} from "firebase/auth";
import { auth, googleProvider } from "@/lib/firebase";
import { TwoFactorPrompt } from "@/components/auth/TwoFactorPrompt";
import {
  getUserProfile,
  createUserProfile,
  updateUserProfile,
} from "@/lib/firestore";
import type { UserProfile } from "@/types";

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, displayName: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [is2faVerified, setIs2faVerified] = useState(false);

  const loadProfile = async (uid: string) => {
    const p = await getUserProfile(uid);
    setProfile(p);
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      if (u) {
        let p = await getUserProfile(u.uid);
        if (!p) {
          // If profile is missing for ANY reason (new user, legacy user, etc), create it!
          await createUserProfile(u.uid, {
            email: u.email ?? "",
            displayName: u.displayName ?? "New Member",
            avatarUrl: u.photoURL ?? "",
            coins: 500,
            revealedLocations: [],
            revealedPrices: [],
          });
          p = await getUserProfile(u.uid);
        } else if (p.coins === undefined) {
          await updateUserProfile(u.uid, { coins: 500, revealedLocations: [], revealedPrices: [] });
          p.coins = 500;
          p.revealedLocations = [];
          p.revealedPrices = [];
        }

        if (p?.isSuspended && (!p.suspendedUntil || p.suspendedUntil.getTime() > Date.now())) {
          await signOut(auth);
          setUser(null);
          setProfile(null);
        } else {
          // Sync photoURL if missing in profile
          if (u.photoURL && p && p.avatarUrl !== u.photoURL) {
            await updateUserProfile(u.uid, { avatarUrl: u.photoURL });
            p.avatarUrl = u.photoURL;
          }
          
          setUser(u);
          setProfile(p);
        }
      } else {
        setUser(null);
        setProfile(null);
      }
      setLoading(false);
    });
    return unsub;
  }, []);

  const login = async (email: string, password: string) => {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    const p = await getUserProfile(cred.user.uid);
    if (!p) {
      await signOut(auth);
      throw new Error("Your account has been deleted by an administrator.");
    }
    if (p?.isSuspended && (!p.suspendedUntil || p.suspendedUntil.getTime() > Date.now())) {
      await signOut(auth);
      throw new Error("Your account has been suspended by an administrator.");
    }
  };

  const register = async (
    email: string,
    password: string,
    displayName: string
  ) => {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await createUserProfile(cred.user.uid, { email, displayName, isEmailVerified: false });
    await sendEmailVerification(cred.user);
  };

  const loginWithGoogle = async () => {
    const cred = await signInWithPopup(auth, googleProvider);
    let p = await getUserProfile(cred.user.uid);
    
    if (!p) {
      const additionalInfo = getAdditionalUserInfo(cred);
      const isNewUser = additionalInfo?.isNewUser ?? true; // Default to true if missing to allow recreation
      
      if (isNewUser || !p) { // If profile doesn't exist, we just create it instead of hard blocking
          await createUserProfile(cred.user.uid, {
            email: cred.user.email ?? "",
            displayName: cred.user.displayName ?? "New Member",
            avatarUrl: cred.user.photoURL ?? "",
            isEmailVerified: true, // Google login is pre-verified
            coins: 500,
            revealedLocations: [],
            revealedPrices: [],
          });
          p = await getUserProfile(cred.user.uid);
        } else {
        await signOut(auth);
        throw new Error("Your account has been deleted by an administrator.");
      }
    }

    if (p?.isSuspended && (!p.suspendedUntil || p.suspendedUntil.getTime() > Date.now())) {
      await signOut(auth);
      throw new Error("Your account has been suspended by an administrator.");
    }
  };

  const resetPassword = async (email: string) => {
    await sendPasswordResetEmail(auth, email);
  };

  const resendVerificationEmail = async () => {
    if (user && !user.emailVerified) {
      await sendEmailVerification(user);
    }
  };

  const logout = async () => {
    setIs2faVerified(false);
    await signOut(auth);
  };

  const refreshProfile = async () => {
    if (user) await loadProfile(user.uid);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        login,
        register,
        loginWithGoogle,
        resetPassword,
        logout,
        refreshProfile,
        resendVerificationEmail,
      }}
    >
      {profile?.isTwoFactorEnabled && !is2faVerified ? (
        <TwoFactorPrompt 
          secret={profile.twoFactorSecret!} 
          onSuccess={() => setIs2faVerified(true)} 
          onCancel={logout} 
        />
      ) : (
        children
      )}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

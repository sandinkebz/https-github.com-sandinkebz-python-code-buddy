import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';

interface AuthContextType {
  user: User | null;
  profile: any | null;
  loading: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  updateProfile: (data: any) => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    return onAuthStateChanged(auth, async (user) => {
      setUser(user);
      if (user) {
        const fallbackProfile = {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
          photoURL: user.photoURL,
          role: 'user',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        try {
          const userDoc = await getDoc(doc(db, 'users', user.uid));
          if (userDoc.exists()) {
            setProfile(userDoc.data());
          } else {
            await setDoc(doc(db, 'users', user.uid), fallbackProfile);
            setProfile(fallbackProfile);
          }
        } catch (err) {
          console.warn('Firestore profile sync skipped (offline or unavailable):', err);
          setProfile((prev: any) => prev || fallbackProfile);
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });
  }, []);

  const signIn = async () => {
    const { signInWithGoogle } = await import('../lib/firebase');
    await signInWithGoogle();
  };

  const logout = () => auth.signOut();

  const updateProfile = async (data: any) => {
    if (!user) {
      setProfile((prev: any) => ({
        ...(prev || {
          uid: 'simulated-offline-id',
          email: 'anonymous@azania.ecosystem',
          displayName: 'Azania Citizen',
          role: 'user'
        }),
        ...data,
        updatedAt: new Date().toISOString()
      }));
      return;
    }
    const path = `users/${user.uid}`;
    try {
      const updated = {
        ...(profile || {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
          photoURL: user.photoURL,
          role: 'user',
          createdAt: new Date().toISOString()
        }),
        ...data,
        updatedAt: new Date().toISOString()
      };
      await setDoc(doc(db, 'users', user.uid), updated, { merge: true });
      setProfile(updated);
    } catch (error) {
      const errInfo = {
        error: error instanceof Error ? error.message : String(error),
        authInfo: {
          userId: auth.currentUser?.uid,
          email: auth.currentUser?.email,
          emailVerified: auth.currentUser?.emailVerified,
        },
        operationType: 'write',
        path
      };
      console.error('Firestore Error: ', JSON.stringify(errInfo));
      throw new Error(JSON.stringify(errInfo));
    }
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, signIn, signOut: logout, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);

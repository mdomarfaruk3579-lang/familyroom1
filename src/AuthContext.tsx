import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { auth, db } from './firebase';
import { onAuthStateChanged, signOut, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { User } from './types';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isAdmin: boolean;
  loginWithAdminCode: (code: string) => Promise<boolean>;
  grantAdminRole: () => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  isAdmin: false,
  loginWithAdminCode: async () => false,
  grantAdminRole: async () => {},
  signInWithGoogle: async () => {},
  logout: async () => {},
});

const safeGetStorage = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

const safeSetStorage = (key: string, value: string): void => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // ignore storage failures in private/sandboxed iframes
  }
};

const safeRemoveStorage = (key: string): void => {
  try {
    localStorage.removeItem(key);
  } catch {
    // ignore storage failures in private/sandboxed iframes
  }
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [adminUnlocked, setAdminUnlocked] = useState<boolean>(() => {
    return safeGetStorage('familyroom_admin_unlocked') === 'true';
  });

  const adminUnlockedRef = useRef(adminUnlocked);
  const lastSyncedUidRef = useRef<string | null>(null);

  useEffect(() => {
    adminUnlockedRef.current = adminUnlocked;
  }, [adminUnlocked]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        let role: 'admin' | 'user' = 'user';
        const isBootstrapAdmin = firebaseUser.email === 'mdomarfaruk3579@gmail.com';
        const needsAdminWrite = safeGetStorage('makeAdmin') === 'true' || adminUnlockedRef.current;

        if (isBootstrapAdmin || needsAdminWrite) {
          role = 'admin';
        }

        // Skip duplicate Firestore read/write if this UID was already synced this session and no admin promotion is pending
        if (lastSyncedUidRef.current !== firebaseUser.uid || safeGetStorage('makeAdmin') === 'true') {
          lastSyncedUidRef.current = firebaseUser.uid;
          const userDocRef = doc(db, 'users', firebaseUser.uid);

          try {
            const userDoc = await getDoc(userDocRef);

            if (safeGetStorage('makeAdmin') === 'true' || adminUnlockedRef.current) {
              role = 'admin';
              const existingRole = userDoc.exists() ? userDoc.data().role : null;
              if (existingRole !== 'admin') {
                try {
                  await setDoc(userDocRef, { email: firebaseUser.email, role: 'admin' }, { merge: true });
                } catch (err) {
                  console.warn("Could not set admin role document (quota/offline):", err);
                }
              }
              safeRemoveStorage('makeAdmin');
            } else if (userDoc.exists()) {
              role = userDoc.data().role;
            } else {
              try {
                await setDoc(userDocRef, { email: firebaseUser.email, role: role });
              } catch (err) {
                console.warn("Could not create user document (quota/offline):", err);
              }
            }
          } catch {
            // Gracefully fallback on quota limit or offline
            if (isBootstrapAdmin || adminUnlockedRef.current) {
              role = 'admin';
            }
          }
        }

        setUser({ uid: firebaseUser.uid, email: firebaseUser.email, role });
      } else {
        lastSyncedUidRef.current = null;
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const grantAdminRole = async () => {
    setAdminUnlocked(true);
    safeSetStorage('familyroom_admin_unlocked', 'true');
    if (user) {
      try {
        const userDocRef = doc(db, 'users', user.uid);
        await setDoc(userDocRef, { email: user.email, role: 'admin' }, { merge: true });
        setUser(prev => prev ? { ...prev, role: 'admin' } : null);
      } catch (err) {
        console.error("Error updating admin role:", err);
      }
    }
  };

  const loginWithAdminCode = async (code: string): Promise<boolean> => {
    if (code.trim() === 'familyroomadmin') {
      await grantAdminRole();
      return true;
    }
    return false;
  };

  const signInWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    safeSetStorage('makeAdmin', 'true');
    await signInWithPopup(auth, provider);
  };

  const logout = async () => {
    safeRemoveStorage('familyroom_admin_unlocked');
    safeRemoveStorage('makeAdmin');
    setAdminUnlocked(false);
    if (auth.currentUser) {
      await signOut(auth);
    }
    setUser(null);
  };

  const effectiveIsAdmin = adminUnlocked || user?.role === 'admin';

  return (
    <AuthContext.Provider value={{
      user,
      loading,
      isAdmin: effectiveIsAdmin,
      loginWithAdminCode,
      grantAdminRole,
      signInWithGoogle,
      logout,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);

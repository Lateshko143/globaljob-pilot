import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import { addGoogleConnectScopes, auth, googleProvider, isFirebaseConfigured } from '../config/firebase';
import { isAdminEmail, TRIAL_DURATION_DAYS } from '../config/billing';
import {
  buildDemoTrialProfile,
  buildSeedOwnerProfile,
  SEED_OWNER_UID,
  SEED_TRIAL_UID,
} from '../data/seedData';
import { loadUserProfile, saveUserProfile, subscribeToUserPlan } from '../services/storageService';
import type { UserProfile } from '../types';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  isDemoMode: boolean;
  gmailAccessToken: string | null;
  calendarAccessToken: string | null;
  calendarConnected: boolean;
  isAdmin: boolean;
  signInWithGoogle: (withGmailScopes?: boolean) => Promise<void>;
  connectGoogleServices: (opts: { gmail?: boolean; calendar?: boolean }) => Promise<void>;
  disconnectGoogleService: (service: 'gmail' | 'calendar') => void;
  switchDemoAccount: (mode: 'owner' | 'trial') => Promise<void>;
  signOut: () => Promise<void>;
  updateProfileLocal: (patch: Partial<UserProfile>) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const DEMO_ACCOUNT_KEY = 'globaljob_pilot_demo_account';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [gmailAccessToken, setGmailAccessToken] = useState<string | null>(null);
  const [calendarAccessToken, setCalendarAccessToken] = useState<string | null>(null);
  const [calendarConnected, setCalendarConnected] = useState<boolean>(false);

  const loadDemoAccount = useCallback(async (mode: 'owner' | 'trial') => {
    const uid = mode === 'owner' ? SEED_OWNER_UID : SEED_TRIAL_UID;
    const saved = await loadUserProfile(uid);
    const prof =
      saved || (mode === 'owner' ? buildSeedOwnerProfile() : buildDemoTrialProfile());
    // Ensure owner email always stays admin + lifetime_pro
    if (isAdminEmail(prof.email)) {
      prof.role = 'admin';
      prof.plan = 'lifetime_pro';
    }
    await saveUserProfile(prof);
    try {
      localStorage.setItem(DEMO_ACCOUNT_KEY, mode);
    } catch {
      // ignore
    }
    setUser(prof);
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      const savedMode =
        (typeof localStorage !== 'undefined' &&
          localStorage.getItem(DEMO_ACCOUNT_KEY)) === 'trial'
          ? 'trial'
          : 'owner';
      loadDemoAccount(savedMode).finally(() => setLoading(false));
      return;
    }

    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setUser(null);
        setLoading(false);
        return;
      }
      const existing = await loadUserProfile(fbUser.uid);
      const adminFlag = Boolean(fbUser.emailVerified && isAdminEmail(fbUser.email));
      if (existing) {
        const next: UserProfile = {
          ...existing,
          role: adminFlag ? 'admin' : existing.role,
          plan: adminFlag ? 'lifetime_pro' : existing.plan,
          photoURL: fbUser.photoURL || existing.photoURL,
        };
        setUser(next);
      } else {
        const isSeedOwner = adminFlag;
        const base = isSeedOwner ? buildSeedOwnerProfile() : buildDemoTrialProfile();
        const trialEnds = new Date(Date.now() + TRIAL_DURATION_DAYS * 86400000).toISOString();
        const created: UserProfile = {
          ...base,
          uid: fbUser.uid,
          fullName: fbUser.displayName || base.fullName,
          email: fbUser.email || '',
          ...(fbUser.photoURL ? { photoURL: fbUser.photoURL } : {}),
          role: adminFlag ? 'admin' : 'user',
          plan: adminFlag ? 'lifetime_pro' : 'trial',
          trialEndsAt: adminFlag
            ? new Date(Date.now() + 3650 * 86400000).toISOString()
            : trialEnds,
          onboardingComplete: isSeedOwner,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        await saveUserProfile(created);
        setUser(created);
      }
      setLoading(false);
    });

    return () => unsub();
  }, [loadDemoAccount]);

  // Real-time Firestore listener for plan upgrades / admin approvals
  useEffect(() => {
    if (!user?.uid || !isFirebaseConfigured) return;
    return subscribeToUserPlan(user.uid, (patch) => {
      setUser((prev) => (prev ? { ...prev, ...patch } : prev));
    });
  }, [user?.uid]);

  const connectGoogleServices = useCallback(
    async (opts: { gmail?: boolean; calendar?: boolean }) => {
      if (!isFirebaseConfigured || !auth) {
        if (opts.gmail) {
          setGmailAccessToken('demo-oauth-token');
          setUser((prev) =>
            prev ? { ...prev, gmailConnected: true, gmailEmail: prev.email } : prev,
          );
        }
        if (opts.calendar) {
          setCalendarAccessToken('demo-calendar-token');
          setCalendarConnected(true);
        }
        return;
      }
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      addGoogleConnectScopes(provider, opts);
      const result = await signInWithPopup(auth, provider);
      const cred = GoogleAuthProvider.credentialFromResult(result);
      if (cred?.accessToken) {
        if (opts.gmail) {
          setGmailAccessToken(cred.accessToken);
          const updated = {
            gmailConnected: true,
            gmailEmail: result.user.email || undefined,
            updatedAt: new Date().toISOString(),
          };
          setUser((prev) => (prev ? { ...prev, ...updated } : prev));
          if (result.user.uid) {
            const existing = await loadUserProfile(result.user.uid);
            if (existing) await saveUserProfile({ ...existing, ...updated });
          }
        }
        if (opts.calendar) {
          setCalendarAccessToken(cred.accessToken);
          setCalendarConnected(true);
          try {
            if (result.user.uid) {
              localStorage.setItem(`globaljob_pilot_v2_cal_${result.user.uid}`, '1');
            }
          } catch {
            // ignore
          }
        }
      }
    },
    [],
  );

  const disconnectGoogleService = useCallback(
    (service: 'gmail' | 'calendar') => {
      if (service === 'gmail') {
        setGmailAccessToken(null);
        setUser((prev) => {
          if (!prev) return prev;
          const next = { ...prev, gmailConnected: false, updatedAt: new Date().toISOString() };
          void saveUserProfile(next);
          return next;
        });
      } else {
        setCalendarAccessToken(null);
        setCalendarConnected(false);
        try {
          if (user?.uid) localStorage.removeItem(`globaljob_pilot_v2_cal_${user.uid}`);
        } catch {
          // ignore
        }
      }
    },
    [user?.uid],
  );

  const signInWithGoogle = useCallback(
    async (withGmailScopes = false) => {
      if (!isFirebaseConfigured || !auth) {
        await loadDemoAccount('owner');
        if (withGmailScopes) {
          setGmailAccessToken('demo-oauth-token');
          setUser((prev) =>
            prev ? { ...prev, gmailConnected: true, gmailEmail: prev.email } : prev,
          );
        }
        return;
      }
      if (withGmailScopes) {
        await connectGoogleServices({ gmail: true });
        return;
      }
      const result = await signInWithPopup(auth, googleProvider);
      if (result.user.uid) {
        const existing = await loadUserProfile(result.user.uid);
        if (existing) setUser(existing);
      }
    },
    [loadDemoAccount, connectGoogleServices],
  );

  const switchDemoAccount = useCallback(
    async (mode: 'owner' | 'trial') => {
      setGmailAccessToken(null);
      setCalendarAccessToken(null);
      setCalendarConnected(false);
      await loadDemoAccount(mode);
    },
    [loadDemoAccount],
  );

  const signOut = useCallback(async () => {
    setGmailAccessToken(null);
    setCalendarAccessToken(null);
    setCalendarConnected(false);
    if (isFirebaseConfigured && auth) {
      await firebaseSignOut(auth);
      setUser(null);
    } else {
      await loadDemoAccount('trial');
    }
  }, [loadDemoAccount]);

  const updateProfileLocal = useCallback(async (patch: Partial<UserProfile>) => {
    setUser((prev) => {
      if (!prev) return prev;
      // Protect role/plan from client self-elevation except owner whitelist
      const safePatch = { ...patch };
      if (!isAdminEmail(prev.email)) {
        delete safePatch.role;
      }
      const next: UserProfile = {
        ...prev,
        ...safePatch,
        updatedAt: new Date().toISOString(),
      };
      void saveUserProfile(next);
      return next;
    });
  }, []);

  const isAdmin = useMemo(() => Boolean(user && isAdminEmail(user.email)), [user]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      isDemoMode: !isFirebaseConfigured,
      gmailAccessToken,
      calendarAccessToken,
      calendarConnected,
      isAdmin,
      signInWithGoogle,
      connectGoogleServices,
      disconnectGoogleService,
      switchDemoAccount,
      signOut,
      updateProfileLocal,
    }),
    [
      user,
      loading,
      gmailAccessToken,
      calendarAccessToken,
      calendarConnected,
      isAdmin,
      signInWithGoogle,
      connectGoogleServices,
      disconnectGoogleService,
      switchDemoAccount,
      signOut,
      updateProfileLocal,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

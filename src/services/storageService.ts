import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  setDoc,
  Timestamp,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { ref, uploadBytes } from 'firebase/storage';
import { db, isFirebaseConfigured, storage } from '../config/firebase';
import type {
  ActivityEvent,
  EmailMessage,
  JobListing,
  ManagedUserRecord,
  PaymentSubmission,
  PlanId,
  UserProfile,
  VaultDocument,
} from '../types';

const LS_PREFIX = 'globaljob_pilot_v2_';

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(`${LS_PREFIX}${key}`);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    localStorage.setItem(`${LS_PREFIX}${key}`, JSON.stringify(value));
  } catch {
    // Ignore quota errors gracefully
  }
}

export async function loadUserProfile(uid: string): Promise<UserProfile | null> {
  if (isFirebaseConfigured && db) {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const raw = snap.data() as Record<string, unknown>;
    return {
      ...(raw as unknown as UserProfile),
      trialEndsAt: toIsoString(raw.trialEndsAt),
      ...(raw.planExpiresAt ? { planExpiresAt: toIsoString(raw.planExpiresAt) } : {}),
      createdAt: toIsoString(raw.createdAt),
      updatedAt: toIsoString(raw.updatedAt),
    };
  }
  return safeRead<UserProfile | null>(`profile_${uid}`, null);
}

export async function saveUserProfile(profile: UserProfile): Promise<void> {
  if (isFirebaseConfigured && db) {
    const clean = Object.fromEntries(
      Object.entries(profile).filter(([, v]) => v !== undefined),
    );
    const trialDate = new Date(profile.trialEndsAt);
    const payload = {
      ...clean,
      trialEndsAt: Number.isNaN(trialDate.getTime())
        ? Timestamp.fromMillis(Date.now() + 14 * 86400000)
        : Timestamp.fromDate(trialDate),
    };
    await setDoc(doc(db, 'users', profile.uid), payload, { merge: true });
    return;
  }
  safeWrite(`profile_${profile.uid}`, profile);
}

/** Webhook-ready real-time Firestore listener for plan upgrades/approvals */
export function subscribeToUserPlan(
  uid: string,
  onChange: (profile: Partial<UserProfile>) => void,
): Unsubscribe {
  if (isFirebaseConfigured && db) {
    return onSnapshot(doc(db, 'users', uid), (snap) => {
      if (snap.exists()) {
        const d = snap.data() as Record<string, unknown>;
        onChange({
          plan: d.plan as PlanId,
          role: d.role as UserProfile['role'],
          planExpiresAt: d.planExpiresAt ? toIsoString(d.planExpiresAt) : undefined,
          trialEndsAt: toIsoString(d.trialEndsAt),
        });
      }
    });
  }
  return () => {};
}

export function loadUserCollection<T>(uid: string, name: string, fallback: T[]): T[] {
  return safeRead<T[]>(`${uid}_${name}`, fallback);
}

export async function saveUserCollection<T extends { id: string }>(
  uid: string,
  name: string,
  items: T[],
): Promise<void> {
  safeWrite(`${uid}_${name}`, items);
  const remoteDb = db;
  if (isFirebaseConfigured && remoteDb) {
    try {
      await Promise.all(
        items.slice(0, 40).map((item) =>
          setDoc(doc(remoteDb, 'users', uid, name, item.id), item, { merge: true }),
        ),
      );
    } catch {
      // Keep local state resilient if offline
    }
  }
}

export async function fetchUserCollectionRemote<T>(uid: string, name: string): Promise<T[] | null> {
  if (!isFirebaseConfigured || !db) return null;
  try {
    const snap = await getDocs(collection(db, 'users', uid, name));
    if (snap.empty) return null;
    return snap.docs.map((d) => d.data() as T);
  } catch {
    return null;
  }
}

export async function uploadVaultFile(
  uid: string,
  file: File,
): Promise<{ storagePath?: string; localPreviewUrl?: string }> {
  if (isFirebaseConfigured && storage) {
    const safeName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const path = `users/${uid}/vault/${safeName}`;
    const storageRef = ref(storage, path);
    await uploadBytes(storageRef, file, { contentType: file.type || 'application/octet-stream' });
    return { storagePath: path };
  }
  return { localPreviewUrl: URL.createObjectURL(file) };
}

export function loadPaymentSubmissions(fallback: PaymentSubmission[]): PaymentSubmission[] {
  return safeRead<PaymentSubmission[]>('global_payment_submissions', fallback);
}

export async function submitPaymentProof(sub: PaymentSubmission): Promise<void> {
  if (isFirebaseConfigured && db) {
    await setDoc(doc(db, 'paymentSubmissions', sub.id), sub);
  }
  const existing = loadPaymentSubmissions([]);
  const next = [sub, ...existing.filter((p) => p.id !== sub.id)];
  safeWrite('global_payment_submissions', next);
}

export async function reviewPaymentSubmission(params: {
  submission: PaymentSubmission;
  decision: 'approved' | 'rejected';
  reviewerEmail: string;
  note?: string;
}): Promise<PaymentSubmission[]> {
  const reviewedAt = new Date().toISOString();
  const existing = loadPaymentSubmissions([]);
  const next = existing.map((p) =>
    p.id === params.submission.id
      ? {
          ...p,
          status: params.decision,
          reviewedAt,
          reviewerEmail: params.reviewerEmail,
          note: params.note || p.note,
        }
      : p,
  );
  safeWrite('global_payment_submissions', next);

  if (isFirebaseConfigured && db) {
    await updateDoc(doc(db, 'paymentSubmissions', params.submission.id), {
      status: params.decision,
      reviewedAt,
      reviewerEmail: params.reviewerEmail,
      note: params.note || '',
    });
    if (params.decision === 'approved') {
      const duration = params.submission.planId === 'saver_3m' ? 90 : 30;
      const planExpiresAt = new Date(Date.now() + duration * 86400000).toISOString();
      await updateDoc(doc(db, 'users', params.submission.userId), {
        plan: params.submission.planId as PlanId,
        planExpiresAt,
        updatedAt: reviewedAt,
      });
    }
  } else if (params.decision === 'approved') {
    const duration = params.submission.planId === 'saver_3m' ? 90 : 30;
    const planExpiresAt = new Date(Date.now() + duration * 86400000).toISOString();
    const userProf = safeRead<UserProfile | null>(`profile_${params.submission.userId}`, null);
    if (userProf) {
      safeWrite(`profile_${params.submission.userId}`, {
        ...userProf,
        plan: params.submission.planId as PlanId,
        planExpiresAt,
        updatedAt: reviewedAt,
      });
    }
  }

  return next;
}

export function loadManagedUsers(fallback: ManagedUserRecord[]): ManagedUserRecord[] {
  return safeRead<ManagedUserRecord[]>('global_managed_users', fallback);
}

export function saveManagedUsers(users: ManagedUserRecord[]): void {
  safeWrite('global_managed_users', users);
}

export type { JobListing, VaultDocument, EmailMessage, ActivityEvent };

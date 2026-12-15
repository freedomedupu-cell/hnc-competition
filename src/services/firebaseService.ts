import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  increment,
  Unsubscribe,
} from 'firebase/firestore';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as fbSignOut,
  onAuthStateChanged,
  sendPasswordResetEmail,
  GoogleAuthProvider,
  signInWithPopup,
  EmailAuthProvider,
  linkWithCredential,
  updatePassword,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  ConfirmationResult,
  User as FirebaseUser,
} from 'firebase/auth';
import { initializeApp, deleteApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { auth, db, firebaseConfig } from '../lib/firebase';
import {
  DbUser,
  DbStudent,
  DbAdmin,
  DbCompetition,
  DbResult,
  DbAttempt,
  DbPayment,
  DbVerificationPhoto,
  DbAnnouncement,
  DbMembership,
  DbMembershipPayment,
  MembershipSettings,
  PortalRole,
  CompetitionStatus,
  DbLiveProctorSession,
  ProctorWarning,
  DbAdvertisement,
  DbStudentFeedback,
} from '../types';
import {
  storeMediaInIndexedDB,
  deleteMediaFromIndexedDB,
  estimateObjectByteSize,
} from '../utils/mediaStorage';
import { detectStudentCurriculumPath } from '../lib/gradeUtils';

// -------------------------------------------------------------
// Authentication Functions & Resilient Security Helpers
// -------------------------------------------------------------

/**
 * Computes a secure SHA-256 hash with institutional salt for database-verified authentication
 */
async function hashCredential(password: string): Promise<string> {
  const enc = new TextEncoder();
  const data = enc.encode(`hnc_eduhub_salt_2026_${password}`);
  const hashBuf = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function isAuthUnavailableError(err: any): boolean {
  if (!err) return false;
  const code = err.code || '';
  const message = String(err.message || '');
  return (
    code === 'auth/operation-not-allowed' ||
    code === 'auth/configuration-not-found' ||
    code === 'auth/admin-restricted-operation' ||
    code === 'auth/network-request-failed' ||
    code === 'auth/internal-error' ||
    code === 'auth/timeout' ||
    code === 'auth/too-many-requests' ||
    message.includes('network-request-failed') ||
    message.includes('operation-not-allowed') ||
    message.includes('OPERATION_NOT_ALLOWED') ||
    message.includes('PASSWORD_LOGIN_DISABLED') ||
    message.includes('Failed to fetch')
  );
}

const OWNER_SESSION_KEY_V2 = 'hnc_verified_owner_session_v2';
const OWNER_SESSION_KEY_LEGACY = 'hnc_verified_owner_session';

let inMemoryVerifiedOwnerUid: string | null = null;
let inMemoryActiveUser: DbUser | null = null;

export function setVerifiedOwnerSessionMarker(uid: string): void {
  if (!uid) return;
  inMemoryVerifiedOwnerUid = uid;
  if (typeof window === 'undefined') return;
  const payload = JSON.stringify({
    uid,
    email: 'freedomedupu@gmail.com',
    verifiedAt: Date.now(),
  });
  try {
    window.sessionStorage?.setItem(OWNER_SESSION_KEY_LEGACY, uid);
    window.sessionStorage?.setItem(OWNER_SESSION_KEY_V2, payload);
  } catch {}
  try {
    window.localStorage?.setItem(OWNER_SESSION_KEY_LEGACY, uid);
    window.localStorage?.setItem(OWNER_SESSION_KEY_V2, payload);
  } catch {}
}

export function hasVerifiedOwnerSessionMarker(expectedUid?: string | null): boolean {
  if (!expectedUid) return false;
  if (inMemoryVerifiedOwnerUid === expectedUid) return true;
  if (typeof window === 'undefined') return false;
  const checkRaw = (raw: string | null | undefined): boolean => {
    if (!raw) return false;
    try {
      const parsed = JSON.parse(raw);
      return (
        Boolean(parsed) &&
        parsed.uid === expectedUid &&
        String(parsed.email || '').toLowerCase() === 'freedomedupu@gmail.com'
      );
    } catch {
      return raw === expectedUid;
    }
  };
  try {
    if (
      checkRaw(window.sessionStorage?.getItem(OWNER_SESSION_KEY_V2)) ||
      checkRaw(window.localStorage?.getItem(OWNER_SESSION_KEY_V2)) ||
      window.sessionStorage?.getItem(OWNER_SESSION_KEY_LEGACY) === expectedUid ||
      window.localStorage?.getItem(OWNER_SESSION_KEY_LEGACY) === expectedUid
    ) {
      inMemoryVerifiedOwnerUid = expectedUid;
      return true;
    }
  } catch {}
  return false;
}

export function saveActiveUser(user: DbUser | null): void {
  inMemoryActiveUser = user ? { ...user } : null;
  if (!user) {
    inMemoryVerifiedOwnerUid = null;
  }
  try {
    if (typeof window !== 'undefined') {
      if (user) {
        const { passwordHash: _ph, initialPassword: _ip, ...restUser } = user;
        const compactAvatar =
          typeof restUser.avatarUrl === 'string' && restUser.avatarUrl.length > 16384
            ? undefined
            : restUser.avatarUrl;
        const safeUser = { ...restUser, avatarUrl: compactAvatar };
        const serialized = JSON.stringify(safeUser);
        try {
          window.localStorage?.setItem('hnc_eduhub_active_user', serialized);
        } catch {
          // Fallback compact payload if localStorage is tight on quota
          try {
            window.localStorage?.setItem(
              'hnc_eduhub_active_user',
              JSON.stringify({
                uid: safeUser.uid,
                fullName: safeUser.fullName,
                email: safeUser.email,
                authEmail: safeUser.authEmail,
                role: safeUser.role,
                status: safeUser.status || 'active',
                studentId: safeUser.studentId,
                username: safeUser.username,
                grade: safeUser.grade,
                staffId: safeUser.staffId,
              })
            );
          } catch {}
        }
        try {
          window.sessionStorage?.setItem('hnc_eduhub_active_user', serialized);
        } catch {}
      } else {
        window.localStorage?.removeItem('hnc_eduhub_active_user');
        window.sessionStorage?.removeItem('hnc_eduhub_active_user');
        window.localStorage?.removeItem(OWNER_SESSION_KEY_LEGACY);
        window.localStorage?.removeItem(OWNER_SESSION_KEY_V2);
        window.sessionStorage?.removeItem(OWNER_SESSION_KEY_LEGACY);
        window.sessionStorage?.removeItem(OWNER_SESSION_KEY_V2);
      }
    }
  } catch {}
}

export function getSavedActiveUser(): DbUser | null {
  try {
    if (typeof window !== 'undefined') {
      const rawLocal = window.localStorage?.getItem('hnc_eduhub_active_user');
      if (rawLocal) {
        const parsed = JSON.parse(rawLocal);
        if (parsed && typeof parsed === 'object' && parsed.uid) {
          inMemoryActiveUser = parsed;
          return parsed;
        }
      }
      const rawSession = window.sessionStorage?.getItem('hnc_eduhub_active_user');
      if (rawSession) {
        const parsed = JSON.parse(rawSession);
        if (parsed && typeof parsed === 'object' && parsed.uid) {
          inMemoryActiveUser = parsed;
          return parsed;
        }
      }
    }
  } catch {}
  return inMemoryActiveUser;
}

/**
 * Authenticate Super Admin via Firebase Auth Google Sign-In so Firestore security rules
 * (isSuperAdmin()) receive a verified Firebase Auth ID token.
 */
export async function signInSuperAdminWithGoogle(options?: {
  preserveExistingSessionUid?: boolean;
}): Promise<{ firebaseUser: FirebaseUser; userProfile: DbUser }> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({
    prompt: 'select_account',
  });

  // Keep signInWithPopup as the very first await to preserve browser user-gesture activation
  const result = await signInWithPopup(auth, provider);
  const fbUser = result.user;
  const email = (fbUser.email || '').trim().toLowerCase();

  const isDesignatedSuperAdmin = email === 'freedomedupu@gmail.com';
  if (!isDesignatedSuperAdmin) {
    try {
      await fbSignOut(auth);
    } catch {}
    throw new Error('This Google account is not authorized for institutional portal access.');
  }

  let userProfile: DbUser | null = null;
  const targetRef = doc(db, 'users', fbUser.uid);

  try {
    const snap = await getDoc(targetRef);
    if (snap.exists()) {
      userProfile = snap.data() as DbUser;
    } else if (email) {
      const byEmailSnap = await getDocs(
        query(collection(db, 'users'), where('email', '==', email))
      );
      if (!byEmailSnap.empty) {
        userProfile = byEmailSnap.docs[0].data() as DbUser;
      }
    }
  } catch (err) {
    console.warn('Super Admin Google profile lookup notice:', err);
  }

  if (userProfile?.status === 'inactive') {
    try {
      await fbSignOut(auth);
    } catch {}
    throw new Error('This account is currently inactive.');
  }

  const existingSaved = options?.preserveExistingSessionUid ? getSavedActiveUser() : null;
  const firestoreProfile: DbUser = {
    ...(userProfile || {}),
    uid: fbUser.uid,
    fullName:
      userProfile?.fullName ||
      existingSaved?.fullName ||
      fbUser.displayName ||
      'Chief Academic Registrar (Super Admin)',
    email: email || 'freedomedupu@gmail.com',
    phone: userProfile?.phone || existingSaved?.phone || '+94 77 123 4567',
    role: 'super_admin',
    status: 'active',
    createdAt: userProfile?.createdAt || existingSaved?.createdAt || new Date().toISOString(),
  };

  try {
    await setDoc(targetRef, firestoreProfile, { merge: true });
  } catch (err) {
    console.warn('Super Admin profile sync notice:', err);
  }

  const activeProfile =
    existingSaved && existingSaved.role === 'super_admin'
      ? { ...existingSaved, email: firestoreProfile.email }
      : firestoreProfile;

  setVerifiedOwnerSessionMarker(activeProfile.uid);
  saveActiveUser(activeProfile);
  return { firebaseUser: fbUser, userProfile: activeProfile };
}

/**
 * Verify Google ownership (freedomedupu@gmail.com) and bind/update the Super Admin's
 * personal login password in Firebase Auth & salted Firestore credential storage.
 */
export async function configureSuperAdminPasswordWithGoogle(
  newPassword: string,
  options?: { skipPopupIfSignedIn?: boolean }
): Promise<{ firebaseUser: FirebaseUser | null; userProfile: DbUser }> {
  const cleanPass = newPassword.trim();
  if (cleanPass.length < 6) {
    throw new Error('Password must be at least 6 characters long.');
  }

  let fbUser: FirebaseUser | null = null;
  let userProfile: DbUser | null = null;

  if (
    options?.skipPopupIfSignedIn &&
    auth.currentUser &&
    auth.currentUser.email?.toLowerCase() === 'freedomedupu@gmail.com'
  ) {
    fbUser = auth.currentUser;
    const snap = await getDoc(doc(db, 'users', fbUser.uid));
    if (snap.exists()) {
      userProfile = snap.data() as DbUser;
    }
  } else {
    const authRes = await signInSuperAdminWithGoogle();
    fbUser = authRes.firebaseUser;
    userProfile = authRes.userProfile;
  }

  if (!fbUser || fbUser.email?.toLowerCase() !== 'freedomedupu@gmail.com') {
    throw new Error('Google account verification is required.');
  }

  // Bind or update Firebase Auth email/password credential when provider is enabled
  try {
    const emailCred = EmailAuthProvider.credential('freedomedupu@gmail.com', cleanPass);
    await linkWithCredential(fbUser, emailCred);
  } catch (linkErr: any) {
    if (
      linkErr?.code === 'auth/provider-already-linked' ||
      linkErr?.code === 'auth/credential-already-in-use' ||
      linkErr?.code === 'auth/email-already-in-use'
    ) {
      try {
        await updatePassword(fbUser, cleanPass);
      } catch (updErr: any) {
        console.warn('Firebase Auth updatePassword notice:', updErr?.code || updErr?.message);
      }
    } else {
      console.warn('Firebase Auth linkWithCredential notice:', linkErr?.code || linkErr?.message);
    }
  }

  const computedHash = await hashCredential(cleanPass);
  const nowIso = new Date().toISOString();

  const updatedProfile: DbUser = {
    ...(userProfile || {}),
    uid: fbUser.uid,
    fullName: userProfile?.fullName || fbUser.displayName || 'Chief Academic Registrar (Super Admin)',
    email: 'freedomedupu@gmail.com',
    phone: userProfile?.phone || '+94 77 123 4567',
    role: 'super_admin',
    status: 'active',
    createdAt: userProfile?.createdAt || nowIso,
    passwordHash: computedHash,
    customPasswordConfigured: true,
    passwordUpdatedAt: nowIso,
  };

  await setDoc(doc(db, 'users', fbUser.uid), updatedProfile, { merge: true });

  // Sync updated hash across any legacy email-matched doc (clears any old seed hash)
  try {
    const emailSnap = await getDocs(
      query(collection(db, 'users'), where('email', '==', 'freedomedupu@gmail.com'))
    );
    await Promise.all(
      emailSnap.docs.map((d) =>
        setDoc(
          d.ref,
          {
            passwordHash: computedHash,
            customPasswordConfigured: true,
            passwordUpdatedAt: nowIso,
          },
          { merge: true }
        )
      )
    );
  } catch {}

  setVerifiedOwnerSessionMarker(updatedProfile.uid);
  saveActiveUser(updatedProfile);
  return { firebaseUser: fbUser, userProfile: updatedProfile };
}

/**
 * Sign in existing user using Student ID, Username, or Email, and verify active status and role from Firestore
 */
export async function loginWithEmailPassword(
  identifierOrEmail: string,
  pass: string
): Promise<{ firebaseUser: FirebaseUser | null; userProfile: DbUser }> {
  const rawIdentifier = identifierOrEmail.trim();
  const rawPass = pass;
  const trimmedPass = pass.trim();
  const candidatePasswords =
    trimmedPass && trimmedPass !== rawPass ? [trimmedPass, rawPass] : [rawPass];
  const normalizedIdentifier = rawIdentifier.toLowerCase();
  let firebaseUser: FirebaseUser | null = null;

  // Never allow guessed shortcut username 'superadmin'
  if (normalizedIdentifier === 'superadmin') {
    throw new Error('No user account found with this Student ID or Username. Please verify and try again.');
  }

  // 1. Strict Verified Owner Email/Password Login (freedomedupu@gmail.com)
  // Requires genuine Firebase Auth password, configured server secret, OR owner-activated salted hash.
  if (normalizedIdentifier === 'freedomedupu@gmail.com') {
    if (!trimmedPass) {
      throw new Error('Invalid password. Please check your credentials.');
    }

    let firebaseVerified = false;
    for (const candidate of candidatePasswords) {
      try {
        const cred = await signInWithEmailAndPassword(auth, 'freedomedupu@gmail.com', candidate);
        firebaseUser = cred.user;
        firebaseVerified = true;
        break;
      } catch {
        firebaseVerified = false;
      }
    }

    // Check optional server-side SUPER_ADMIN_PASSCODE secret if configured
    let serverConfigured = false;
    let serverVerified = false;
    try {
      for (const candidate of candidatePasswords) {
        const controller = new AbortController();
        const tId = setTimeout(() => controller.abort(), 3000);
        const resp = await fetch('/api/auth/verify-superadmin', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: normalizedIdentifier, password: candidate }),
          signal: controller.signal,
        });
        clearTimeout(tId);
        if (resp.ok) {
          const data = await resp.json();
          serverConfigured = Boolean(data?.configured);
          serverVerified = Boolean(data?.verified);
          if (!serverConfigured || serverVerified) break;
        } else {
          break;
        }
      }
    } catch {}

    if (serverConfigured && !serverVerified && !firebaseVerified) {
      throw new Error('Invalid password. Please check your credentials.');
    }

    // Fetch existing Firestore Super Admin profile(s)
    let matchedProfile: DbUser | null = null;
    const ownerDocs: DbUser[] = [];
    let ownerLookupQuotaExceeded = false;
    try {
      if (firebaseUser) {
        const uidSnap = await getDoc(doc(db, 'users', firebaseUser.uid));
        if (uidSnap.exists()) {
          ownerDocs.push(uidSnap.data() as DbUser);
        }
      }
      const emailSnap = await getDocs(
        query(collection(db, 'users'), where('email', '==', 'freedomedupu@gmail.com'))
      );
      emailSnap.forEach((d) => {
        const data = d.data() as DbUser;
        if (!ownerDocs.some((x) => x.uid === data.uid)) {
          ownerDocs.push(data);
        }
      });
    } catch (err: any) {
      const msg = String(err?.message || '').toLowerCase();
      if (err?.code === 'resource-exhausted' || msg.includes('quota exceeded')) {
        ownerLookupQuotaExceeded = true;
      }
      console.warn('Owner profile lookup notice:', err);
    }

    if (ownerLookupQuotaExceeded && !firebaseVerified && !serverVerified) {
      throw new Error('QUOTA_EXCEEDED');
    }

    if (firebaseVerified || serverVerified) {
      matchedProfile = ownerDocs[0] || {
        uid: firebaseUser?.uid || 'sa_freedomedupu',
        fullName: firebaseUser?.displayName || 'Chief Academic Registrar (Super Admin)',
        email: 'freedomedupu@gmail.com',
        phone: '+94 77 123 4567',
        role: 'super_admin',
        status: 'active',
        createdAt: new Date().toISOString(),
      };
    } else {
      // Strictly ONLY accept passwords explicitly configured by the verified owner (never legacy seeds)
      const configuredDocs = ownerDocs.filter(
        (d) => d.customPasswordConfigured === true && Boolean(d.passwordHash)
      );
      if (configuredDocs.length > 0) {
        const candidateHashes = await Promise.all(candidatePasswords.map((p) => hashCredential(p)));
        const exactMatch = configuredDocs.find(
          (d) => Boolean(d.passwordHash) && candidateHashes.includes(d.passwordHash as string)
        );
        if (!exactMatch) {
          throw new Error('Invalid password. Please check your credentials.');
        }
        matchedProfile = exactMatch;
      } else {
        // Owner has not yet linked an email/password after Google registration
        throw new Error('OWNER_PASSWORD_NOT_LINKED');
      }
    }

    if (matchedProfile.status === 'inactive') {
      throw new Error('Your account is currently inactive or suspended. Please contact the administrator.');
    }

    const finalProfile: DbUser = {
      ...matchedProfile,
      uid: firebaseUser?.uid || matchedProfile.uid || 'sa_freedomedupu',
      email: 'freedomedupu@gmail.com',
      role: 'super_admin',
      status: 'active',
    };

    if (!firebaseUser && auth.currentUser && auth.currentUser.email?.toLowerCase() !== 'freedomedupu@gmail.com') {
      try {
        await fbSignOut(auth);
      } catch {}
    }
    setVerifiedOwnerSessionMarker(finalProfile.uid);
    saveActiveUser(finalProfile);
    return { firebaseUser, userProfile: finalProfile };
  }

  // 2. Candidate & Staff Look-up: Locate user account by Username, Student ID, Staff ID, or Email (Parallelized)
  let targetUserDoc: DbUser | null = null;
  let usedCachedFallback = false;

  try {
    const isEmail = normalizedIdentifier.includes('@');
    const isStudentId = normalizedIdentifier.startsWith('hnc-') || normalizedIdentifier.startsWith('std-');

    // Create a 10-second safety timeout promise to avoid infinite spinning on slow mobile links
    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Network lookup timed out. Please try again.')), 10000)
    );

    const lookupTask = (async () => {
      if (isEmail) {
        // Fast-path: Email lookup across users and admins in parallel
        const [usersSnap, adminsSnap] = await Promise.all([
          getDocs(query(collection(db, 'users'), where('email', '==', normalizedIdentifier))),
          getDocs(query(collection(db, 'admins'), where('email', '==', normalizedIdentifier))),
        ]);

        if (usersSnap.docs.length > 1) {
          throw new Error(
            'Multiple student accounts (siblings) are registered with this email address. Please sign in using your specific Student ID or Username.'
          );
        } else if (usersSnap.docs.length === 1) {
          return usersSnap.docs[0].data() as DbUser;
        }

        if (!adminsSnap.empty) {
          const adm = adminsSnap.docs[0].data() as DbAdmin;
          const uSnap = await getDoc(doc(db, 'users', adm.uid));
          if (uSnap.exists()) return uSnap.data() as DbUser;
        }
        return null;
      } else if (isStudentId) {
        // Fast-path: Student ID lookup in parallel across formats
        const [uSnapRaw, uSnapUpper, sSnapRaw] = await Promise.all([
          getDocs(query(collection(db, 'users'), where('studentId', '==', rawIdentifier))),
          getDocs(query(collection(db, 'users'), where('studentId', '==', rawIdentifier.toUpperCase()))),
          getDocs(query(collection(db, 'students'), where('studentId', '==', rawIdentifier.toUpperCase()))),
        ]);

        if (!uSnapUpper.empty) return uSnapUpper.docs[0].data() as DbUser;
        if (!uSnapRaw.empty) return uSnapRaw.docs[0].data() as DbUser;
        if (!sSnapRaw.empty) {
          const sData = sSnapRaw.docs[0].data() as DbStudent;
          const uDoc = await getDoc(doc(db, 'users', sData.uid));
          if (uDoc.exists()) return uDoc.data() as DbUser;
        }
        return null;
      } else {
        // Fast-path: Username and Staff ID lookup in parallel
        const [uSnapUser, sSnapUser, aSnapUser, aSnapStaff] = await Promise.all([
          getDocs(query(collection(db, 'users'), where('username', '==', normalizedIdentifier))),
          getDocs(query(collection(db, 'students'), where('username', '==', normalizedIdentifier))),
          getDocs(query(collection(db, 'admins'), where('username', '==', normalizedIdentifier))),
          getDocs(query(collection(db, 'admins'), where('staffId', '==', rawIdentifier.toUpperCase()))),
        ]);

        if (!uSnapUser.empty) return uSnapUser.docs[0].data() as DbUser;
        if (!sSnapUser.empty) {
          const sData = sSnapUser.docs[0].data() as DbStudent;
          const uDoc = await getDoc(doc(db, 'users', sData.uid));
          if (uDoc.exists()) return uDoc.data() as DbUser;
        }
        if (!aSnapUser.empty) {
          const aData = aSnapUser.docs[0].data() as DbAdmin;
          const uDoc = await getDoc(doc(db, 'users', aData.uid));
          if (uDoc.exists()) return uDoc.data() as DbUser;
        }
        if (!aSnapStaff.empty) {
          const aData = aSnapStaff.docs[0].data() as DbAdmin;
          const uDoc = await getDoc(doc(db, 'users', aData.uid));
          if (uDoc.exists()) return uDoc.data() as DbUser;
        }

        // Secondary fallback search for legacy mixed-case admin usernames or unprefixed Student IDs
        const fallbackQueries = [
          getDocs(query(collection(db, 'users'), where('studentId', '==', rawIdentifier))),
        ];
        if (rawIdentifier !== normalizedIdentifier) {
          fallbackQueries.push(
            getDocs(query(collection(db, 'users'), where('username', '==', rawIdentifier))),
            getDocs(query(collection(db, 'admins'), where('username', '==', rawIdentifier)))
          );
        }
        const [uSnapId, uSnapRawUser, aSnapRawUser] = await Promise.all(fallbackQueries);
        if (uSnapId && !uSnapId.empty) return uSnapId.docs[0].data() as DbUser;
        if (uSnapRawUser && !uSnapRawUser.empty) return uSnapRawUser.docs[0].data() as DbUser;
        if (aSnapRawUser && !aSnapRawUser.empty) {
          const aData = aSnapRawUser.docs[0].data() as DbAdmin;
          const uDoc = await getDoc(doc(db, 'users', aData.uid));
          if (uDoc.exists()) return uDoc.data() as DbUser;
        }

        return null;
      }
    })();

    targetUserDoc = await Promise.race([lookupTask, timeoutPromise]);
  } catch (lookupErr: any) {
    if (lookupErr?.message?.includes('Multiple student accounts')) {
      throw lookupErr;
    }
    console.warn('User lookup connectivity warning:', lookupErr);
    const cachedUser = getSavedActiveUser();
    if (
      cachedUser &&
      (cachedUser.email?.toLowerCase() === normalizedIdentifier ||
        cachedUser.username?.toLowerCase() === normalizedIdentifier ||
        cachedUser.studentId?.toLowerCase() === normalizedIdentifier)
    ) {
      targetUserDoc = cachedUser;
      usedCachedFallback = true;
    } else if (lookupErr?.code === 'resource-exhausted' || String(lookupErr?.message || '').toLowerCase().includes('quota exceeded')) {
      throw new Error('QUOTA_EXCEEDED');
    } else if (lookupErr?.code === 'unavailable' || String(lookupErr?.message || '').toLowerCase().includes('offline')) {
      throw new Error('Network offline. Please check your internet connection and try again.');
    } else {
      throw lookupErr;
    }
  }

  if (!targetUserDoc || targetUserDoc.role === 'super_admin') {
    throw new Error('No user account found with this Student ID or Username. Please verify and try again.');
  }

  if (targetUserDoc.status !== 'active') {
    throw new Error('Your account is currently inactive or suspended. Please contact the administrator.');
  }

  // 3. Authenticate candidate credentials strictly before persisting session
  const authEmailToUse =
    targetUserDoc.authEmail ||
    (targetUserDoc.username
      ? `${targetUserDoc.username.toLowerCase()}@student.hnceduhub.lk`
      : targetUserDoc.email);

  let authenticatedViaAuth = false;

  // Try Firebase Auth with internal auth email (and direct email fallback)
  for (const candidate of candidatePasswords) {
    try {
      const cred = await signInWithEmailAndPassword(auth, authEmailToUse, candidate);
      firebaseUser = cred.user;
      authenticatedViaAuth = true;
      break;
    } catch {
      if (targetUserDoc.email && targetUserDoc.email !== authEmailToUse) {
        try {
          const cred2 = await signInWithEmailAndPassword(auth, targetUserDoc.email, candidate);
          firebaseUser = cred2.user;
          authenticatedViaAuth = true;
          break;
        } catch {}
      }
    }
  }

  if (authenticatedViaAuth && firebaseUser) {
    if (targetUserDoc.role === 'student') {
      try {
        const sDoc = await getDoc(doc(db, 'students', targetUserDoc.uid));
        if (sDoc.exists()) {
          const sData = sDoc.data() as DbStudent;
          targetUserDoc = {
            ...targetUserDoc,
            referralPoints: sData.referralPoints !== undefined ? sData.referralPoints : (targetUserDoc.referralPoints ?? 25),
            totalReferrals: sData.totalReferrals !== undefined ? sData.totalReferrals : (targetUserDoc.totalReferrals ?? 0),
            sharesCount: sData.sharesCount !== undefined ? sData.sharesCount : (targetUserDoc.sharesCount ?? 0),
            redeemedPerks: sData.redeemedPerks || targetUserDoc.redeemedPerks || [],
            referralCode: sData.referralCode || targetUserDoc.referralCode,
            grade: sData.grade || targetUserDoc.grade,
            school: sData.school || targetUserDoc.school,
            avatarUrl: sData.avatarUrl || targetUserDoc.avatarUrl || '',
          };
        }
      } catch {}
    }
    saveActiveUser(targetUserDoc);
    return { firebaseUser, userProfile: targetUserDoc };
  }

  // If Firestore lookup failed and fell back to sanitized local cache (which omits passwordHash),
  // report a network lookup error instead of falsely blaming the user's password.
  if (usedCachedFallback && !targetUserDoc.passwordHash) {
    throw new Error('Network lookup timed out. Please try again.');
  }

  // 4. Resilient Fallback: Verify password hash strictly against Firestore
  const candidateHashes = await Promise.all(candidatePasswords.map((p) => hashCredential(p)));
  if (!targetUserDoc.passwordHash || !candidateHashes.includes(targetUserDoc.passwordHash)) {
    throw new Error('Invalid password. Please check your credentials.');
  }

  if (targetUserDoc.role === 'student') {
    try {
      const sDoc = await getDoc(doc(db, 'students', targetUserDoc.uid));
      if (sDoc.exists()) {
        const sData = sDoc.data() as DbStudent;
        targetUserDoc = {
          ...targetUserDoc,
          referralPoints: sData.referralPoints !== undefined ? sData.referralPoints : (targetUserDoc.referralPoints ?? 25),
          totalReferrals: sData.totalReferrals !== undefined ? sData.totalReferrals : (targetUserDoc.totalReferrals ?? 0),
          sharesCount: sData.sharesCount !== undefined ? sData.sharesCount : (targetUserDoc.sharesCount ?? 0),
          redeemedPerks: sData.redeemedPerks || targetUserDoc.redeemedPerks || [],
          referralCode: sData.referralCode || targetUserDoc.referralCode,
          grade: sData.grade || targetUserDoc.grade,
          school: sData.school || targetUserDoc.school,
          avatarUrl: sData.avatarUrl || targetUserDoc.avatarUrl || '',
          lastSpinDate: sData.lastSpinDate || targetUserDoc.lastSpinDate || (typeof window !== 'undefined' ? localStorage.getItem(`hnc_spin_date_${targetUserDoc.uid}`) || localStorage.getItem('hnc_spin_date_last') || '' : ''),
        };
      }
    } catch {}
  }

  if (targetUserDoc.grade) {
    const curPath = detectStudentCurriculumPath(targetUserDoc.grade);
    targetUserDoc.curriculumPathId = curPath.id;
    targetUserDoc.curriculumPathTitle = curPath.titleTa;
  }

  if (!firebaseUser && auth.currentUser) {
    try {
      await fbSignOut(auth);
    } catch {}
  }
  saveActiveUser(targetUserDoc);
  return { firebaseUser: null, userProfile: targetUserDoc };
}

/**
 * Register a new Student using Firebase Auth and Firestore.
 * NOTE: Multiple children (siblings) can share the same parent email & phone number.
 * ONLY Username and Student ID must be unique across all students!
 */
export async function registerStudentAccount(data: {
  fullName: string;
  grade: string;
  dateOfBirth?: string;
  studentId: string;
  school: string;
  district?: string;
  address?: string;
  phone?: string;
  email: string;
  username: string;
  password: string;
  referralCode?: string;
  skipFirebaseAuthSignIn?: boolean;
}): Promise<{ firebaseUser: FirebaseUser | null; userProfile: DbUser }> {
  if (
    !data.fullName?.trim() ||
    !data.grade?.trim() ||
    !data.studentId?.trim() ||
    !data.school?.trim() ||
    !data.district?.trim() ||
    !data.email?.trim() ||
    !data.username?.trim() ||
    !data.password
  ) {
    throw new Error('INCOMPLETE_REGISTRATION_DETAILS');
  }

  const normalizedEmail = data.email.trim().toLowerCase();
  const normalizedUsername = data.username.trim().toLowerCase();
  const trimmedStudentId = data.studentId.trim();
  const computedHash = await hashCredential(data.password);
  const now = new Date().toISOString();
  let firebaseUser: FirebaseUser | null = null;
  let uid = `stu_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

  // 1. Check if Username is already taken (MUST be strictly unique per student)
  const usernameQuery = query(collection(db, 'users'), where('username', '==', normalizedUsername));
  const snapUsername = await getDocs(usernameQuery);
  if (!snapUsername.empty) {
    throw new Error(`Username "${data.username.trim()}" is already taken by another student. Please choose a different unique username.`);
  }

  // 2. Check if Student ID is already registered (MUST be strictly unique per student)
  let studentIdQuery = query(collection(db, 'students'), where('studentId', '==', trimmedStudentId));
  let snapStudentId = await getDocs(studentIdQuery);
  if (snapStudentId.empty) {
    studentIdQuery = query(collection(db, 'students'), where('studentId', '==', trimmedStudentId.toUpperCase()));
    snapStudentId = await getDocs(studentIdQuery);
  }
  if (snapStudentId.empty) {
    studentIdQuery = query(collection(db, 'users'), where('studentId', '==', trimmedStudentId));
    snapStudentId = await getDocs(studentIdQuery);
  }
  if (!snapStudentId.empty) {
    throw new Error(`Student ID "${trimmedStudentId}" is already registered. Please verify your Student ID or click Generate.`);
  }

  // 2b. Prevent exact duplicate registration (same full name + same email) while still permitting siblings
  try {
    const normFullName = data.fullName.trim().toLowerCase().replace(/\s+/g, ' ');
    const emailDupSnap = await getDocs(query(collection(db, 'students'), where('email', '==', normalizedEmail)));
    const exactSamePerson = emailDupSnap.docs.some((d) => {
      const sData = d.data() as DbStudent;
      const existingName = (sData.fullName || '').trim().toLowerCase().replace(/\s+/g, ' ');
      return existingName === normFullName;
    });
    if (exactSamePerson) {
      throw new Error(
        `A student named "${data.fullName.trim()}" is already registered with "${normalizedEmail}". Please sign in with your Student ID or Username instead.`
      );
    }
  } catch (dupErr: any) {
    if (dupErr?.message?.includes('already registered')) {
      throw dupErr;
    }
  }

  // 3. Create Firebase Auth account using a unique internal Auth email so siblings sharing the parent's email never collide!
  const internalAuthEmail = `${normalizedUsername}@student.hnceduhub.lk`;

  if (!data.skipFirebaseAuthSignIn) {
    try {
      const cred = await createUserWithEmailAndPassword(auth, internalAuthEmail, data.password);
      firebaseUser = cred.user;
      uid = cred.user.uid;
    } catch (err: any) {
      if (isAuthUnavailableError(err)) {
        console.warn('Firebase Auth email/password provider not enabled in console; saving student directly to Firestore.');
      } else if (err.code === 'auth/email-already-in-use') {
        // Internal auth email collided - fall back to resilient Firestore document
        console.warn('Internal auth email already exists, continuing with resilient Firestore candidate record.');
      } else {
        console.warn('Firebase Auth registration warning, continuing with Firestore storage:', err);
      }
    }
  }

  // 4. Referral points logic & generation
  const cleanId = trimmedStudentId.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const myReferralCode = cleanId.startsWith('HNC') ? cleanId : `HNC-${cleanId}`;
  let initialPoints = 0; // Standard registration without referral starts with 0 points
  let referredByCode: string | undefined = undefined;

  const rawEnteredRef = data.referralCode?.trim() || '';
  if (rawEnteredRef) {
    const refUpper = rawEnteredRef.toUpperCase();
    const refLower = rawEnteredRef.toLowerCase();
    const refClean = refUpper.replace(/[^A-Z0-9]/g, '');
    const refWithHnc = refUpper.startsWith('HNC-') ? refUpper : `HNC-${refClean}`;
    const refWithoutHnc = refUpper.replace(/^HNC-?/i, '');

    try {
      let referrerDocSnap: any = null;

      // 1. Search students collection
      const studentQueries = [
        query(collection(db, 'students'), where('referralCode', '==', refUpper)),
        query(collection(db, 'students'), where('referralCode', '==', refWithHnc)),
        query(collection(db, 'students'), where('referralCode', '==', `HNC-${refClean}`)),
        query(collection(db, 'students'), where('studentId', '==', refUpper)),
        query(collection(db, 'students'), where('studentId', '==', rawEnteredRef)),
        query(collection(db, 'students'), where('studentId', '==', refWithoutHnc)),
        query(collection(db, 'students'), where('username', '==', refLower)),
      ];

      for (const q of studentQueries) {
        const snap = await getDocs(q);
        if (!snap.empty) {
          referrerDocSnap = snap.docs[0];
          break;
        }
      }

      // 2. If not found in students, search users collection
      if (!referrerDocSnap) {
        const userQueries = [
          query(collection(db, 'users'), where('referralCode', '==', refUpper)),
          query(collection(db, 'users'), where('referralCode', '==', refWithHnc)),
          query(collection(db, 'users'), where('referralCode', '==', `HNC-${refClean}`)),
          query(collection(db, 'users'), where('studentId', '==', refUpper)),
          query(collection(db, 'users'), where('studentId', '==', rawEnteredRef)),
          query(collection(db, 'users'), where('studentId', '==', refWithoutHnc)),
          query(collection(db, 'users'), where('username', '==', refLower)),
        ];

        for (const q of userQueries) {
          const snap = await getDocs(q);
          if (!snap.empty) {
            referrerDocSnap = snap.docs[0];
            break;
          }
        }
      }

      if (referrerDocSnap) {
        const refData = referrerDocSnap.data() as any;
        const targetUid = refData.uid || refData.studentId || referrerDocSnap.id;
        const currentPoints = typeof refData.referralPoints === 'number' ? refData.referralPoints : 0;
        const currentTotal = typeof refData.totalReferrals === 'number' ? refData.totalReferrals : 0;

        // Reward referrer with +25 points and increment total referrals atomically
        const rewardData = {
          referralPoints: increment(25),
          totalReferrals: increment(1),
        };

        try {
          await setDoc(doc(db, 'students', targetUid), rewardData, { merge: true });
        } catch (e) {
          console.warn('Could not set referrer in students collection:', e);
        }

        try {
          await setDoc(doc(db, 'users', targetUid), rewardData, { merge: true });
        } catch (e) {
          console.warn('Could not set referrer in users collection:', e);
        }

        if (referrerDocSnap.id !== targetUid) {
          try {
            await setDoc(doc(db, 'students', referrerDocSnap.id), rewardData, { merge: true });
          } catch (_) {}
          try {
            await setDoc(doc(db, 'users', referrerDocSnap.id), rewardData, { merge: true });
          } catch (_) {}
        }

        // New student gets +25 Referral Bonus Points for using their friend's referral link!
        initialPoints = 25;
        referredByCode = refData.referralCode || refData.studentId || refUpper;
      } else {
        console.warn(`Referral code "${rawEnteredRef}" not found. Registering with 0 points.`);
      }
    } catch (e) {
      console.warn('Referral attribution notice:', e);
    }
  }

  // 5. Save to 'users' collection with parent's email & phone
  const userRecord: DbUser = {
    uid,
    fullName: data.fullName.trim(),
    email: normalizedEmail, // Parent's contact email
    authEmail: internalAuthEmail,
    phone: data.phone?.trim() || '', // Parent's contact phone
    role: 'student',
    status: 'active',
    createdAt: now,
    passwordHash: computedHash,
    grade: data.grade.trim(),
    school: data.school.trim(),
    studentId: trimmedStudentId,
    username: normalizedUsername,
    district: data.district?.trim() || '',
    address: data.address?.trim() || '',
    dateOfBirth: data.dateOfBirth?.trim() || '',
    referralCode: myReferralCode,
    referredBy: referredByCode,
    referralPoints: initialPoints,
    totalReferrals: 0,
    sharesCount: 0,
    redeemedPerks: [],
    curriculumPathId: detectStudentCurriculumPath(data.grade).id,
    curriculumPathTitle: detectStudentCurriculumPath(data.grade).titleTa,
  };
  await setDoc(doc(db, 'users', uid), userRecord);

  // 6. Save to 'students' collection
  const studentRecord: DbStudent = {
    uid,
    studentId: trimmedStudentId,
    username: normalizedUsername,
    fullName: data.fullName.trim(),
    email: normalizedEmail,
    authEmail: internalAuthEmail,
    phone: data.phone?.trim() || '',
    grade: data.grade.trim(),
    school: data.school.trim(),
    district: data.district?.trim() || '',
    address: data.address?.trim() || '',
    dateOfBirth: data.dateOfBirth?.trim() || '',
    status: 'active',
    createdAt: now,
    referralCode: myReferralCode,
    referredBy: referredByCode,
    referralPoints: initialPoints,
    totalReferrals: 0,
    sharesCount: 0,
    redeemedPerks: [],
  };
  await setDoc(doc(db, 'students', uid), studentRecord);

  if (!firebaseUser && auth.currentUser) {
    try {
      await fbSignOut(auth);
    } catch {}
  }
  saveActiveUser(userRecord);
  return { firebaseUser, userProfile: userRecord };
}

/**
 * Super Admin creates an Admin account without logging out of Super Admin session
 */
export async function createAdminAccountBySuperAdmin(data: {
  fullName: string;
  email: string;
  password: string;
  username?: string;
  phone?: string;
  department?: string;
  staffId?: string;
  adminType?: 'general' | 'subject_admin';
  assignedSubject?: string;
  assignedSubjects?: string[];
  assignedGrades?: string[];
}): Promise<DbAdmin> {
  const normalizedEmail = data.email.trim().toLowerCase();
  const normalizedUsername = (data.username || data.staffId || normalizedEmail.split('@')[0]).trim().toLowerCase();
  const cleanPassword = data.password.trim();
  const computedHash = await hashCredential(cleanPassword);
  const now = new Date().toISOString();
  let newUid = `adm_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

  // Check if admin email already registered in Firestore
  const existingQuery = query(collection(db, 'users'), where('email', '==', normalizedEmail));
  const existingSnap = await getDocs(existingQuery);
  if (!existingSnap.empty) {
    throw new Error(`An account with email "${normalizedEmail}" is already registered.`);
  }

  const secondaryAppName = `AdminCreator-${Date.now()}`;
  let secondaryApp: any = null;
  try {
    secondaryApp = initializeApp(firebaseConfig, secondaryAppName);
    const secondaryAuth = getAuth(secondaryApp);
    const cred = await createUserWithEmailAndPassword(secondaryAuth, normalizedEmail, cleanPassword);
    newUid = cred.user.uid;
    await fbSignOut(secondaryAuth);
  } catch (err: any) {
    if (isAuthUnavailableError(err)) {
      console.warn('Firebase Auth email/password provider not enabled in console; saving admin to Firestore.');
    } else {
      console.warn('Firebase Auth secondary creation notice:', err.message);
    }
  } finally {
    if (secondaryApp) {
      try {
        await deleteApp(secondaryApp);
      } catch {}
    }
  }

  // Save in users collection with role: 'admin'
  const userDoc: DbUser = {
    uid: newUid,
    fullName: data.fullName.trim(),
    email: normalizedEmail,
    username: normalizedUsername,
    phone: data.phone?.trim() || '',
    role: 'admin',
    status: 'active',
    createdAt: now,
    passwordHash: computedHash,
    initialPassword: cleanPassword,
    department: data.department?.trim() || 'General Academics',
    staffId: data.staffId?.trim() || `ADM-${Math.floor(1000 + Math.random() * 9000)}`,
    adminType: data.adminType || 'general',
    assignedSubject: data.assignedSubject?.trim() || '',
    assignedSubjects: data.assignedSubjects || (data.assignedSubject ? [data.assignedSubject.trim()] : []),
    assignedGrades: data.assignedGrades || [],
  };
  await setDoc(doc(db, 'users', newUid), userDoc);

  // Save in admins collection
  const adminDoc: DbAdmin = {
    uid: newUid,
    fullName: data.fullName.trim(),
    email: normalizedEmail,
    username: normalizedUsername,
    initialPassword: cleanPassword,
    phone: data.phone?.trim() || '',
    department: data.department?.trim() || 'General Academics',
    staffId: data.staffId?.trim() || `ADM-${Math.floor(1000 + Math.random() * 9000)}`,
    adminType: data.adminType || 'general',
    assignedSubject: data.assignedSubject?.trim() || '',
    assignedSubjects: data.assignedSubjects || (data.assignedSubject ? [data.assignedSubject.trim()] : []),
    assignedGrades: data.assignedGrades || [],
    status: 'active',
    createdAt: now,
  };
  await setDoc(doc(db, 'admins', newUid), adminDoc);

  return adminDoc;
}

export async function deleteAdminInFirestore(adminUid: string): Promise<void> {
  if (!adminUid) return;
  try {
    await deleteDoc(doc(db, 'admins', adminUid));
  } catch (e) {
    console.warn('Delete admin from admins collection notice:', e);
  }
  try {
    await deleteDoc(doc(db, 'users', adminUid));
  } catch (e) {
    console.warn('Delete admin from users collection notice:', e);
  }
}

/**
 * Sign out current user
 */
export async function logoutUserSession(): Promise<void> {
  try {
    await fbSignOut(auth);
  } catch (err) {
    console.warn('Firebase Auth logout notice:', err);
  }
  saveActiveUser(null);
}

// -------------------------------------------------------------
// Admin & Student Management
// -------------------------------------------------------------

export async function toggleAdminStatusInFirestore(
  adminUid: string,
  currentStatus: 'active' | 'inactive'
): Promise<'active' | 'inactive'> {
  const newStatus = currentStatus === 'active' ? 'inactive' : 'active';
  await updateDoc(doc(db, 'users', adminUid), { status: newStatus });
  await updateDoc(doc(db, 'admins', adminUid), { status: newStatus });
  return newStatus;
}

export async function updateAdminDetailsInFirestore(
  adminUid: string,
  data: Partial<DbAdmin>
): Promise<void> {
  const adminUpdates: Record<string, any> = {};
  Object.entries(data).forEach(([key, value]) => {
    if (value !== undefined) {
      adminUpdates[key] = value;
    }
  });

  const userUpdates: Record<string, any> = {};
  if (data.fullName !== undefined) userUpdates.fullName = data.fullName;
  if (data.phone !== undefined) userUpdates.phone = data.phone;
  if (data.department !== undefined) userUpdates.department = data.department;
  if (data.status !== undefined) userUpdates.status = data.status;
  if (data.adminType !== undefined) userUpdates.adminType = data.adminType;
  if (data.assignedSubject !== undefined) userUpdates.assignedSubject = data.assignedSubject;
  if (data.assignedSubjects !== undefined) userUpdates.assignedSubjects = data.assignedSubjects;
  if (data.assignedGrades !== undefined) userUpdates.assignedGrades = data.assignedGrades;
  if (data.username !== undefined) {
    const cleanUser = data.username.trim().toLowerCase();
    adminUpdates.username = cleanUser;
    userUpdates.username = cleanUser;
  }

  if (typeof data.initialPassword === 'string' && data.initialPassword.trim().length > 0) {
    const cleanPass = data.initialPassword.trim();
    const computedHash = await hashCredential(cleanPass);
    const updatedAt = new Date().toISOString();
    adminUpdates.initialPassword = cleanPass;
    adminUpdates.updatedAt = updatedAt;
    userUpdates.initialPassword = cleanPass;
    userUpdates.passwordHash = computedHash;
    userUpdates.updatedAt = updatedAt;
  }

  if (Object.keys(adminUpdates).length > 0) {
    await setDoc(doc(db, 'admins', adminUid), adminUpdates, { merge: true });
  }
  if (Object.keys(userUpdates).length > 0) {
    await setDoc(doc(db, 'users', adminUid), userUpdates, { merge: true });
  }
}

// -------------------------------------------------------------
// Competitions Operations
// -------------------------------------------------------------

export async function saveCompetitionToFirestore(
  competition: Partial<DbCompetition> & { competitionId?: string; id?: string }
): Promise<void> {
  const targetId = competition.competitionId || competition.id;
  if (!targetId) {
    throw new Error('Missing competitionId for Firestore save operation');
  }
  const compRef = doc(db, 'competitions', targetId);
  const existingSnap = await getDoc(compRef);
  const existingData = existingSnap.exists() ? (existingSnap.data() as DbCompetition) : null;
  const now = new Date().toISOString();

  // Clean and sanitize all questions to ensure Firestore compatibility (no undefined values)
  const rawQuestions = competition.questions || existingData?.questions || [];
  const sanitizedQuestions = rawQuestions.map((q, idx) => ({
    id: q.id || `q-${idx + 1}`,
    type: q.type || 'multiple_choice',
    questionText: (q.questionText || '').trim(),
    options: Array.isArray(q.options) ? q.options.map((o) => String(o || '').trim()).filter(Boolean) : [],
    correctAnswer: String(q.correctAnswer || '').trim(),
    marks: typeof q.marks === 'number' && !isNaN(q.marks) ? q.marks : 1,
    order: typeof q.order === 'number' ? q.order : idx + 1,
    imageUrl: q.imageUrl || '',
    explanation: q.explanation || '',
  }));

  const calculatedTotalMarks =
    typeof competition.totalMarks === 'number' && !isNaN(competition.totalMarks)
      ? competition.totalMarks
      : (existingData?.totalMarks ?? sanitizedQuestions.reduce((acc, q) => acc + (q.marks || 0), 0));

  const resolvedHasTimeLimit =
    competition.hasTimeLimit !== undefined
      ? competition.hasTimeLimit
      : competition.duration === 0
      ? false
      : existingData?.hasTimeLimit ?? (existingData?.duration === 0 ? false : true);

  const resolvedDuration = !resolvedHasTimeLimit
    ? 0
    : typeof competition.duration === 'number' && competition.duration > 0
    ? competition.duration
    : typeof existingData?.duration === 'number' && existingData.duration > 0
    ? existingData.duration
    : 60;

  const resolvedScheduleMode =
    competition.scheduleMode ?? existingData?.scheduleMode ?? 'scheduled';

  const record: DbCompetition = {
    competitionId: targetId,
    title: (competition.title ?? existingData?.title ?? 'Untitled Competition').trim(),
    description: (competition.description ?? existingData?.description ?? '').trim(),
    competitionType: competition.competitionType ?? existingData?.competitionType ?? 'Quiz',
    category: competition.category ?? existingData?.category ?? 'General Knowledge',
    grade: competition.grade ?? existingData?.grade ?? 'Open',
    language: competition.language ?? existingData?.language ?? 'English',
    duration: resolvedDuration,
    hasTimeLimit: resolvedHasTimeLimit,
    scheduleMode: resolvedScheduleMode,
    entryType: competition.entryType ?? existingData?.entryType ?? 'Free',
    entryFee: typeof competition.entryFee === 'number' ? competition.entryFee : (existingData?.entryFee ?? 0),
    prizesEnabled: competition.prizesEnabled ?? existingData?.prizesEnabled ?? true,
    prizeDetails: competition.prizeDetails ?? existingData?.prizeDetails ?? {
      firstPrize: 'Gold Medal & Trophy',
      secondPrize: 'Silver Medal',
      thirdPrize: 'Bronze Medal',
      participationCertificate: 'E-Certificate of Participation',
    },
    registrationStart: competition.registrationStart ?? existingData?.registrationStart ?? now,
    registrationEnd: competition.registrationEnd ?? existingData?.registrationEnd ?? now,
    competitionStart: competition.competitionStart ?? existingData?.competitionStart ?? now,
    competitionEnd: competition.competitionEnd ?? existingData?.competitionEnd ?? now,
    competitionStartTime: competition.competitionStartTime ?? existingData?.competitionStartTime ?? '09:00',
    competitionEndTime: competition.competitionEndTime ?? existingData?.competitionEndTime ?? '18:00',
    status: competition.status ?? existingData?.status ?? 'Draft',
    questions: sanitizedQuestions,
    questionsCount: sanitizedQuestions.length,
    totalMarks: calculatedTotalMarks,
    participants: competition.participants ?? existingData?.participants ?? [],
    enrolledCount: competition.enrolledCount ?? competition.participants?.length ?? existingData?.enrolledCount ?? 0,
    createdAt: existingData?.createdAt || now,
    code: competition.code ?? existingData?.code ?? `HNC-${targetId.slice(0, 6).toUpperCase()}`,
    leadAdminId: competition.leadAdminId ?? existingData?.leadAdminId ?? 'adm-system',
    leadAdminName: competition.leadAdminName ?? existingData?.leadAdminName ?? 'Academic Staff',
    requireCameraVerification: competition.requireCameraVerification ?? existingData?.requireCameraVerification ?? false,
    evaluationMode: competition.evaluationMode ?? existingData?.evaluationMode ?? 'Automated',
    membershipRequired: competition.membershipRequired ?? existingData?.membershipRequired ?? false,
    district: competition.district ?? existingData?.district ?? '',
    province: competition.province ?? existingData?.province ?? '',
    scope: competition.scope ?? existingData?.scope ?? 'all_island',
    gamingMode: competition.gamingMode ?? existingData?.gamingMode ?? 'standard',
    approvalStatus: competition.approvalStatus ?? existingData?.approvalStatus ?? 'approved',
    approvalComment: competition.approvalComment ?? existingData?.approvalComment ?? '',
    approvedBy: competition.approvedBy ?? existingData?.approvedBy ?? '',
    approvedByName: competition.approvedByName ?? existingData?.approvedByName ?? '',
    approvedAt: competition.approvedAt ?? existingData?.approvedAt ?? '',
    isAiGenerated: competition.isAiGenerated ?? existingData?.isAiGenerated ?? false,
    aiMode: competition.aiMode ?? existingData?.aiMode ?? 'quiz',
  };

  await setDoc(compRef, record, { merge: true });
}

export async function deleteCompetitionInFirestore(
  competitionId: string
): Promise<void> {
  if (!competitionId) return;
  const compRef = doc(db, 'competitions', competitionId);
  await deleteDoc(compRef);
}

export async function updateCompetitionStatusInFirestore(
  competitionId: string,
  status: CompetitionStatus
): Promise<void> {
  if (!competitionId) {
    console.warn('Cannot update status: missing competitionId');
    return;
  }
  const compRef = doc(db, 'competitions', competitionId);
  await updateDoc(compRef, { status });
}

// -------------------------------------------------------------
// Results Operations
// -------------------------------------------------------------

export async function saveResultToFirestore(
  result: DbResult
): Promise<void> {
  const resultRef = doc(db, 'results', result.resultId);
  await setDoc(resultRef, result, { merge: true });
}

export async function toggleResultPublishInFirestore(
  resultId: string,
  currentPublishStatus: string
): Promise<void> {
  const resultRef = doc(db, 'results', resultId);
  const newStatus = currentPublishStatus === 'published' ? 'draft' : 'published';
  await updateDoc(resultRef, { publishStatus: newStatus });
}

// -------------------------------------------------------------
// Realtime Subscriptions
// -------------------------------------------------------------

export function subscribeToCompetitions(
  callback: (competitions: DbCompetition[]) => void
): Unsubscribe {
  const compCol = collection(db, 'competitions');
  return onSnapshot(
    compCol,
    (snapshot) => {
      const items: DbCompetition[] = [];
      snapshot.forEach((docSnap) => {
        const raw = docSnap.data() as any;
        const validDocId = raw.competitionId || raw.id || docSnap.id;
        items.push({
          ...raw,
          competitionId: validDocId,
          id: validDocId,
        } as DbCompetition);
      });
      callback(items);
    },
    (error) => {
      console.warn('Competitions subscription notice:', error);
    }
  );
}

export function subscribeToResults(
  userRole: PortalRole,
  studentUid: string | undefined,
  callback: (results: DbResult[]) => void
): Unsubscribe {
  const resultsCol = collection(db, 'results');

  // If Student, enforce client-side matching query as required by security rules
  const q =
    userRole === 'student' && studentUid
      ? query(resultsCol, where('studentId', '==', studentUid))
      : resultsCol;

  return onSnapshot(
    q,
    (snapshot) => {
      const items: DbResult[] = [];
      snapshot.forEach((docSnap) => {
        items.push(docSnap.data() as DbResult);
      });
      callback(items);
    },
    (error) => {
      console.warn('Results subscription notice:', error);
    }
  );
}

export function subscribeToStudents(
  callback: (students: DbStudent[]) => void
): Unsubscribe {
  const studentsCol = collection(db, 'students');
  return onSnapshot(
    studentsCol,
    (snapshot) => {
      const items: DbStudent[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as DbStudent;
        items.push({
          ...data,
          uid: data.uid || docSnap.id,
        });
      });
      callback(items);
    },
    (error) => {
      console.warn('Students subscription notice:', error);
    }
  );
}

export function subscribeToAdmins(
  callback: (admins: DbAdmin[]) => void
): Unsubscribe {
  const adminsCol = collection(db, 'admins');
  return onSnapshot(
    adminsCol,
    (snapshot) => {
      const items: DbAdmin[] = [];
      snapshot.forEach((docSnap) => {
        items.push(docSnap.data() as DbAdmin);
      });
      callback(items);
    },
    (error) => {
      console.warn('Admins subscription notice:', error);
    }
  );
}

// -------------------------------------------------------------
// Student Attempts Operations (Phase 4)
// -------------------------------------------------------------

export async function saveAttemptToFirestore(attempt: DbAttempt): Promise<void> {
  const attemptRef = doc(db, 'attempts', attempt.attemptId);
  await setDoc(attemptRef, attempt, { merge: true });
}

export async function getStudentAttemptInFirestore(
  competitionId: string,
  studentId: string
): Promise<DbAttempt | null> {
  try {
    const attemptsCol = collection(db, 'attempts');
    const q = query(
      attemptsCol,
      where('competitionId', '==', competitionId),
      where('studentId', '==', studentId)
    );
    const snap = await getDocs(q);
    if (!snap.empty) {
      return snap.docs[0].data() as DbAttempt;
    }
  } catch (err) {
    console.warn('Get student attempt error:', err);
  }
  return null;
}

export function subscribeToStudentAttempts(
  studentId: string,
  callback: (attempts: DbAttempt[]) => void
): Unsubscribe {
  const attemptsCol = collection(db, 'attempts');
  const q = query(attemptsCol, where('studentId', '==', studentId));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: DbAttempt[] = [];
      snapshot.forEach((docSnap) => {
        items.push(docSnap.data() as DbAttempt);
      });
      callback(items);
    },
    (error) => {
      console.warn('Student attempts subscription notice:', error);
    }
  );
}

// -------------------------------------------------------------
// Competition Payments Operations (Phase 5)
// -------------------------------------------------------------

export async function savePaymentToFirestore(payment: DbPayment): Promise<void> {
  const payRef = doc(db, 'payments', payment.paymentId);
  await setDoc(payRef, payment, { merge: true });
}

export async function getStudentPaymentInFirestore(
  competitionId: string,
  studentId: string
): Promise<DbPayment | null> {
  try {
    const payCol = collection(db, 'payments');
    const q = query(
      payCol,
      where('competitionId', '==', competitionId),
      where('studentId', '==', studentId)
    );
    const snap = await getDocs(q);
    if (!snap.empty) {
      return snap.docs[0].data() as DbPayment;
    }
  } catch (err) {
    console.warn('Get student payment error:', err);
  }
  return null;
}

export async function updatePaymentStatusInFirestore(
  paymentId: string,
  status: 'completed' | 'pending' | 'rejected',
  notes?: string
): Promise<void> {
  const q = query(collection(db, 'payments'), where('paymentId', '==', paymentId));
  const snap = await getDocs(q);
  if (!snap.empty) {
    const docRef = snap.docs[0].ref;
    await updateDoc(docRef, { status, ...(notes ? { adminNotes: notes } : {}) });
  }
}

export function subscribeToPayments(
  userRole: PortalRole,
  studentUid: string | undefined,
  callback: (payments: DbPayment[]) => void
): Unsubscribe {
  const payCol = collection(db, 'payments');
  const q =
    userRole === 'student' && studentUid
      ? query(payCol, where('studentId', '==', studentUid))
      : payCol;

  return onSnapshot(
    q,
    (snapshot) => {
      const items: DbPayment[] = [];
      snapshot.forEach((docSnap) => {
        items.push(docSnap.data() as DbPayment);
      });
      callback(items);
    },
    (error) => {
      console.warn('Payments subscription notice:', error);
    }
  );
}

// -------------------------------------------------------------
// Exam Camera Verification Operations (Phase 5)
// -------------------------------------------------------------

export async function saveVerificationPhotoToFirestore(
  photo: DbVerificationPhoto
): Promise<void> {
  const photoRef = doc(db, 'verificationPhotos', photo.verificationId);
  await setDoc(photoRef, photo, { merge: true });
}

export async function getStudentVerificationPhotoInFirestore(
  competitionId: string,
  studentId: string
): Promise<DbVerificationPhoto | null> {
  try {
    const photoCol = collection(db, 'verificationPhotos');
    const q = query(
      photoCol,
      where('competitionId', '==', competitionId),
      where('studentId', '==', studentId)
    );
    const snap = await getDocs(q);
    if (!snap.empty) {
      return snap.docs[0].data() as DbVerificationPhoto;
    }
  } catch (err) {
    console.warn('Get verification photo error:', err);
  }
  return null;
}

export function subscribeToVerificationPhotos(
  userRole: PortalRole,
  studentUid: string | undefined,
  callback: (photos: DbVerificationPhoto[]) => void
): Unsubscribe {
  const photoCol = collection(db, 'verificationPhotos');
  const q =
    userRole === 'student' && studentUid
      ? query(photoCol, where('studentId', '==', studentUid))
      : photoCol;

  return onSnapshot(
    q,
    (snapshot) => {
      const items: DbVerificationPhoto[] = [];
      snapshot.forEach((docSnap) => {
        items.push(docSnap.data() as DbVerificationPhoto);
      });
      callback(items);
    },
    (error) => {
      console.warn('Verification photos subscription notice:', error);
    }
  );
}

// -------------------------------------------------------------
// Live Exam Proctoring Functions
// -------------------------------------------------------------

export async function upsertLiveProctorSession(
  session: Partial<DbLiveProctorSession> & { sessionId: string }
): Promise<void> {
  try {
    const sessionRef = doc(db, 'liveProctorSessions', session.sessionId);
    await setDoc(sessionRef, {
      ...session,
      lastPingAt: new Date().toISOString(),
    }, { merge: true });
  } catch (err) {
    console.warn('Live proctor session update note:', err);
  }
}

export function subscribeToLiveProctorSessions(
  callback: (sessions: DbLiveProctorSession[]) => void
): () => void {
  const colRef = collection(db, 'liveProctorSessions');
  return onSnapshot(
    colRef,
    (snapshot) => {
      const items: DbLiveProctorSession[] = [];
      snapshot.forEach((docSnap) => {
        items.push(docSnap.data() as DbLiveProctorSession);
      });
      items.sort((a, b) => {
        if (a.status === 'active' && b.status !== 'active') return -1;
        if (b.status === 'active' && a.status !== 'active') return 1;
        return new Date(b.lastPingAt || b.startedAt).getTime() - new Date(a.lastPingAt || a.startedAt).getTime();
      });
      callback(items);
    },
    (error) => {
      console.warn('Live proctor sessions subscription notice:', error);
    }
  );
}

export function subscribeToSingleProctorSession(
  sessionId: string,
  callback: (session: DbLiveProctorSession | null) => void
): () => void {
  const docRef = doc(db, 'liveProctorSessions', sessionId);
  return onSnapshot(
    docRef,
    (docSnap) => {
      if (docSnap.exists()) {
        callback(docSnap.data() as DbLiveProctorSession);
      } else {
        callback(null);
      }
    },
    (err) => console.warn('Single proctor session subscription notice:', err)
  );
}

export async function sendProctorWarningToSession(
  sessionId: string,
  warning: ProctorWarning
): Promise<void> {
  try {
    const docRef = doc(db, 'liveProctorSessions', sessionId);
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      const existing = (snap.data() as DbLiveProctorSession).warningsSent || [];
      await updateDoc(docRef, {
        warningsSent: [...existing, warning],
        lastPingAt: new Date().toISOString(),
      });
    }
  } catch (err) {
    console.warn('Error sending proctor warning:', err);
  }
}

export async function flagProctorSession(
  sessionId: string,
  isFlagged: boolean,
  flagReason?: string
): Promise<void> {
  try {
    const docRef = doc(db, 'liveProctorSessions', sessionId);
    await updateDoc(docRef, {
      isFlagged,
      flagReason: flagReason || '',
      status: isFlagged ? 'flagged' : 'active',
      lastPingAt: new Date().toISOString(),
    });
  } catch (err) {
    console.warn('Error flagging proctor session:', err);
  }
}

export async function closeLiveProctorSession(
  sessionId: string,
  finalStatus: 'completed' | 'timeout' = 'completed'
): Promise<void> {
  try {
    const docRef = doc(db, 'liveProctorSessions', sessionId);
    await updateDoc(docRef, {
      status: finalStatus,
      cameraActive: false,
      lastPingAt: new Date().toISOString(),
    });
  } catch (err) {
    console.warn('Error closing proctor session:', err);
  }
}

// -------------------------------------------------------------
// Production Data Verification & Initial Accounts Seeding
// -------------------------------------------------------------

/**
 * Ensures standard test accounts (Super Admin, Academic Admin, Student Candidate)
 * and initial academic competitions exist in Cloud Firestore.
 */
export async function seedInitialDataIfEmpty(): Promise<void> {
  try {
    // Purge legacy and sample demo data from Firestore (including demo ads)
    await purgeLegacyDemoFirestoreData();
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('hnc_seed_initialized', 'true');
    }
  } catch (err) {
    console.warn('Production initialization note:', err);
  }
}

/**
 * Removes all demo/sample competition IDs and test records from Firestore
 * so that students only see authentic competitions created by real administrators.
 */
export async function purgeLegacyDemoFirestoreData(): Promise<{ competitionsDeleted: number }> {

  // Always perform direct purge of student_kavitha_selvam, demo admins, and legacy demo records
  try {
    const kRef = doc(db, 'users', 'student_kavitha_selvam');
    await deleteDoc(kRef);
  } catch (_) {}
  try {
    const kSref = doc(db, 'students', 'student_kavitha_selvam');
    await deleteDoc(kSref);
  } catch (_) {}
  try {
    const adminDoc = doc(db, 'users', 'admin_dr_ananthi');
    await deleteDoc(adminDoc);
    const adminProf = doc(db, 'admins', 'admin_dr_ananthi');
    await deleteDoc(adminProf);
  } catch (_) {}

  // Purge demo advertisements from Firestore
  try {
    const demoAdIds = [
      'ad-ponder-sip-official',
      'ad-pondersip-official',
      'ad-hnc-scholarship',
      'ad-demo-1',
      'ad-demo-2',
    ];
    for (const adId of demoAdIds) {
      try {
        await deleteDoc(doc(db, 'advertisements', adId));
      } catch (_) {}
    }
  } catch (_) {}

  let competitionsDeleted = 0;
  try {
    const knownDemoCompIds = [
      'comp-101',
      'comp-102',
      'comp-103',
      'comp-104',
      'comp-105',
      'comp_demo_1',
      'comp-nat-math-olympiad-2026',
      'comp-sci-national-challenge-2026',
      'comp-gr6-math-challenge-2026',
      'comp-gr7-science-quiz-2026',
      'feat-math-2026',
      'feat-sci-2026',
      'feat-eng-2026',
      'feat-env-2026',
    ];

    const knownDemoCodes = new Set([
      'HNC-DEMO-01',
      'HNC-DEMO-02',
      'HNC-SAMPLE-01',
      'HNC-MATH-2026',
      'HNC-STEM-2026',
      'HNC-GR6-MATH-2026',
      'HNC-GR7-SCI-2026',
    ]);

    // Check if deep scan was already completed to prevent repetitive startup latency
    if (typeof window !== 'undefined' && localStorage.getItem('hnc_demo_scanned_v3')) {
      return { competitionsDeleted: 0 };
    }

    // 1. Parallel document deletion for known demo IDs (Single concurrent batch)
    await Promise.allSettled(
      knownDemoCompIds.map(async (id) => {
        try {
          await deleteDoc(doc(db, 'competitions', id));
          competitionsDeleted++;
        } catch (_) {}
      })
    );

    // 2. Fast scan competitions collection once
    try {
      const compColRef = collection(db, 'competitions');
      const compSnap = await getDocs(compColRef);
      const deletionPromises: Promise<void>[] = [];

      for (const d of compSnap.docs) {
        const data = d.data();
        const code = (data.code || '').toUpperCase();
        const title = (data.title || '').toLowerCase();
        const isDemoDoc =
          knownDemoCompIds.includes(d.id) ||
          knownDemoCodes.has(code) ||
          title.includes('demo competition') ||
          title.includes('sample competition') ||
          title.includes('test competition');

        if (isDemoDoc) {
          deletionPromises.push(deleteDoc(d.ref).then(() => { competitionsDeleted++; }).catch(() => {}));
        }
      }

      await Promise.allSettled(deletionPromises);
      if (typeof window !== 'undefined') {
        localStorage.setItem('hnc_demo_scanned_v3', 'true');
      }
    } catch (_) {}

    // 3. Purge legacy test results
    const legacyResIds = ['res-1', 'res-2', 'res-3', 'res-4', 'res-5', 'res-6', 'res-801', 'res-802', 'res-803', 'res-804'];
    for (const id of legacyResIds) {
      try {
        const resRef = doc(db, 'results', id);
        const snap = await getDoc(resRef);
        if (snap.exists()) {
          await deleteDoc(resRef);
        }
      } catch (_) {}
    }

    try {
      const resultsColRef = collection(db, 'results');
      const resultsSnap = await getDocs(resultsColRef);
      for (const d of resultsSnap.docs) {
        const rData = d.data();
        if (
          rData.studentId?.startsWith('std-') ||
          rData.studentId?.startsWith('sim-') ||
          rData.studentName?.includes('Alexander') ||
          rData.studentName?.includes('Elena Rostova') ||
          rData.studentName?.includes('David Oluwaseun') ||
          rData.studentName?.includes('Sophia Mei Lin') ||
          rData.studentName?.includes('Simulated')
        ) {
          await deleteDoc(d.ref);
        }
      }
    } catch (_) {}

    // 4. Purge legacy demo payments
    const legacyPaymentIds = ['PAY-SAMPLE-103'];
    for (const id of legacyPaymentIds) {
      try {
        const payRef = doc(db, 'payments', id);
        const snap = await getDoc(payRef);
        if (snap.exists()) {
          await deleteDoc(payRef);
        }
      } catch (_) {}
    }

    // 5. Purge demo student accounts
    const legacyUserIds = ['student_vimalan', 'student_kavitha_selvam'];
    for (const uid of legacyUserIds) {
      try {
        const uRef = doc(db, 'users', uid);
        const uSnap = await getDoc(uRef);
        if (uSnap.exists()) {
          await deleteDoc(uRef);
        }
        const sRef = doc(db, 'students', uid);
        const sSnap = await getDoc(sRef);
        if (sSnap.exists()) {
          await deleteDoc(sRef);
        }
      } catch (_) {}
    }

    try {
      const qUser = query(collection(db, 'users'), where('studentId', '==', 'STU-2026-1001'));
      const snapU = await getDocs(qUser);
      for (const d of snapU.docs) {
        await deleteDoc(d.ref);
      }
      const qStudent = query(collection(db, 'students'), where('studentId', '==', 'STU-2026-1001'));
      const snapS = await getDocs(qStudent);
      for (const d of snapS.docs) {
        await deleteDoc(d.ref);
      }
    } catch (_) {}

    // 6. Purge simulated and mock live proctoring feeds
    try {
      const collectionsToCheck = ['live_proctor_sessions', 'liveProctorSessions'];
      for (const colName of collectionsToCheck) {
        const proctorColRef = collection(db, colName);
        const proctorSnap = await getDocs(proctorColRef);
        for (const d of proctorSnap.docs) {
          const data = d.data();
          const sId = (data.sessionId || d.id || '').toLowerCase();
          const candId = (data.studentId || '').toLowerCase();
          const sName = (data.studentName || '').toLowerCase();
          if (
            d.id.startsWith('sim-') ||
            d.id.startsWith('mock_') ||
            sId.startsWith('sim-') ||
            sId.startsWith('mock_') ||
            candId.startsWith('sim-') ||
            sName.includes('simulated') ||
            sName.includes('kavishka silva') ||
            sName.includes('tharindu perera') ||
            sName.includes('priya ramanathan') ||
            sName.includes('ahmad rizwan') ||
            sName.includes('கவிநிலா') ||
            candId.includes('sim-cand')
          ) {
            await deleteDoc(d.ref);
          }
        }
      }
    } catch (_) {}

    // 7. Purge demo announcements
    try {
      await purgeDemoAnnouncementsFromFirestore();
    } catch (_) {}

    // 8. Purge demo audit trail events
    try {
      const auditColRef = collection(db, 'audit_logs');
      const auditSnap = await getDocs(auditColRef);
      for (const d of auditSnap.docs) {
        const aData = d.data();
        if (
          d.id.startsWith('log-sys-') ||
          aData.actorName?.includes('Sivalingam') ||
          aData.actorName?.includes('Dr. T. Rajan') ||
          aData.target?.includes('comp-math-2026') ||
          aData.target?.includes('res-sci-2026')
        ) {
          await deleteDoc(d.ref);
        }
      }
    } catch (_) {}
  } catch (err) {
    console.warn('Demo purge note:', err);
  }
  return { competitionsDeleted };
}

/**
 * Public alias to purge demo data, invoked directly or from the admin panel
 */
export async function purgeAllDemoCompetitions(): Promise<{ competitionsDeleted: number }> {
  return await purgeLegacyDemoFirestoreData();
}

/**
 * Delete a student account and related records from Firestore
 */
export async function deleteStudentAccountFromFirestore(studentUid: string): Promise<void> {
  if (!studentUid) return;

  if (!auth.currentUser) {
    throw new Error(
      'Permission denied: Please verify with Super Admin Google Sign-In (freedomedupu@gmail.com) to remove student registrations.'
    );
  }

  let permissionDeniedErr: any = null;

  // 1. Delete from 'students' collection (both direct doc ID and any docs matching uid)
  try {
    const sRef = doc(db, 'students', studentUid);
    await deleteDoc(sRef);
  } catch (err: any) {
    if (err?.code === 'permission-denied') permissionDeniedErr = err;
    else console.warn('Error deleting student record:', err);
  }

  try {
    const qStu = query(collection(db, 'students'), where('uid', '==', studentUid));
    const stuSnap = await getDocs(qStu);
    for (const d of stuSnap.docs) {
      await deleteDoc(d.ref);
    }
  } catch (err: any) {
    if (err?.code === 'permission-denied') permissionDeniedErr = err;
  }

  // 2. Delete from 'users' collection (both direct doc ID and any docs matching uid)
  try {
    const uRef = doc(db, 'users', studentUid);
    await deleteDoc(uRef);
  } catch (err: any) {
    if (err?.code === 'permission-denied') permissionDeniedErr = err;
    console.warn('Error deleting user record:', err);
  }

  try {
    const qUsr = query(collection(db, 'users'), where('uid', '==', studentUid));
    const usrSnap = await getDocs(qUsr);
    for (const d of usrSnap.docs) {
      await deleteDoc(d.ref);
    }
  } catch (err: any) {
    if (err?.code === 'permission-denied') permissionDeniedErr = err;
  }

  if (permissionDeniedErr) {
    throw new Error(
      'Permission denied: Please sign in as Super Admin (freedomedupu@gmail.com) to remove student registrations.'
    );
  }

  // 3. Clean up related attempts, memberships, and live proctor sessions
  try {
    const attemptsCol = collection(db, 'attempts');
    const q = query(attemptsCol, where('studentId', '==', studentUid));
    const snap = await getDocs(q);
    for (const d of snap.docs) {
      await deleteDoc(d.ref);
    }
  } catch (_) {}

  try {
    const memCol = collection(db, 'memberships');
    const qMem = query(memCol, where('studentId', '==', studentUid));
    const memSnap = await getDocs(qMem);
    for (const d of memSnap.docs) {
      await deleteDoc(d.ref);
    }
  } catch (_) {}

  try {
    const procCol = collection(db, 'liveProctorSessions');
    const qProc = query(procCol, where('studentId', '==', studentUid));
    const procSnap = await getDocs(qProc);
    for (const d of procSnap.docs) {
      await deleteDoc(d.ref);
    }
  } catch (_) {}
}

/**
 * Bulk-delete multiple duplicate student accounts from Firestore cleanly
 */
export async function deleteMultipleStudentAccountsFromFirestore(
  studentUids: string[]
): Promise<{ deletedUids: string[]; failedUids: string[]; error?: string }> {
  const uniqueUids = Array.from(new Set(studentUids.filter(Boolean)));
  const deletedUids: string[] = [];
  const failedUids: string[] = [];
  let firstError: string | undefined;

  for (const uid of uniqueUids) {
    try {
      await deleteStudentAccountFromFirestore(uid);
      deletedUids.push(uid);
    } catch (err: any) {
      failedUids.push(uid);
      if (!firstError) {
        firstError = err?.message || 'Failed to delete duplicate registration';
      }
    }
  }

  return { deletedUids, failedUids, error: firstError };
}

/**
 * Delete a competition result from Firestore
 */
export async function deleteResultFromFirestore(resultId: string): Promise<void> {
  try {
    const resRef = doc(db, 'results', resultId);
    await deleteDoc(resRef);
  } catch (err) {
    console.error('Error deleting result:', err);
    throw err;
  }
}

/**
 * Award points to student when sharing referral link or contest on WhatsApp/Social media
 */
export async function awardSharePointsInFirestore(studentUid: string): Promise<{ newPoints: number; newShares: number }> {
  try {
    const uRef = doc(db, 'users', studentUid);
    const uSnap = await getDoc(uRef);
    let pts = 0;
    let shares = 0;

    if (uSnap.exists()) {
      const uData = uSnap.data() as DbUser;
      pts = (uData.referralPoints || 0) + 10;
      shares = (uData.sharesCount || 0) + 1;
      await updateDoc(uRef, {
        referralPoints: pts,
        sharesCount: shares,
      });
    }

    try {
      const sRef = doc(db, 'students', studentUid);
      const sSnap = await getDoc(sRef);
      if (sSnap.exists()) {
        const sData = sSnap.data() as DbStudent;
        const sPts = (sData.referralPoints || 0) + 10;
        const sShares = (sData.sharesCount || 0) + 1;
        await updateDoc(sRef, {
          referralPoints: sPts,
          sharesCount: sShares,
        });
        pts = sPts;
        shares = sShares;
      }
    } catch {}

    return { newPoints: pts, newShares: shares };
  } catch (err) {
    console.warn('awardSharePoints error:', err);
    return { newPoints: 0, newShares: 0 };
  }
}

/**
 * Redeem referral points for perks (e.g. Free Competition Entry, Ambassador Certificate)
 */
export async function redeemPerkInFirestore(
  studentUid: string,
  perkId: string,
  cost: number
): Promise<{ success: boolean; newPoints: number; message?: string }> {
  try {
    const uRef = doc(db, 'users', studentUid);
    const uSnap = await getDoc(uRef);
    if (!uSnap.exists()) {
      return { success: false, newPoints: 0, message: 'User not found' };
    }
    const uData = uSnap.data() as DbUser;
    const currentPts = uData.referralPoints || 0;
    if (currentPts < cost) {
      return { success: false, newPoints: currentPts, message: 'Insufficient points' };
    }

    const currentPerks = uData.redeemedPerks || [];
    const newPerks = [...currentPerks, perkId];
    const newPts = currentPts - cost;

    await updateDoc(uRef, {
      referralPoints: newPts,
      redeemedPerks: newPerks,
    });

    try {
      const sRef = doc(db, 'students', studentUid);
      await updateDoc(sRef, {
        referralPoints: newPts,
        redeemedPerks: newPerks,
      });
    } catch {}

    return { success: true, newPoints: newPts };
  } catch (err: any) {
    return { success: false, newPoints: 0, message: err.message };
  }
}

/**
 * Adjust student reward points (Super Admin / Admin point management)
 */
export async function adjustStudentPointsInFirestore(
  studentUid: string,
  pointsDelta: number,
  _reason?: string,
  extraFields?: { lastSpinDate?: string; [key: string]: any }
): Promise<{ success: boolean; newPoints: number }> {
  try {
    if (!studentUid || studentUid === 'guest') {
      const stored = typeof window !== 'undefined'
        ? parseInt(localStorage.getItem('hnc_student_points_active') || '0', 10)
        : 0;
      const newPts = Math.max(0, stored + pointsDelta);
      if (typeof window !== 'undefined') {
        localStorage.setItem('hnc_student_points_active', newPts.toString());
        if (extraFields?.lastSpinDate) {
          localStorage.setItem('hnc_spin_date_last', extraFields.lastSpinDate);
          localStorage.setItem('hnc_spin_last_timestamp', String(Date.now()));
        }
      }
      return { success: true, newPoints: newPts };
    }

    let resolvedUserRef = doc(db, 'users', studentUid);
    let uSnap = await getDoc(resolvedUserRef);
    let currentPts = 0;

    if (uSnap.exists()) {
      const uData = uSnap.data() as DbUser;
      currentPts = Math.max(currentPts, uData.referralPoints || 0);
    } else {
      // Check if studentUid is studentId in users collection
      const qSnap = await getDocs(query(collection(db, 'users'), where('studentId', '==', studentUid)));
      if (!qSnap.empty) {
        resolvedUserRef = qSnap.docs[0].ref;
        currentPts = Math.max(currentPts, (qSnap.docs[0].data() as DbUser).referralPoints || 0);
      }
    }

    // Also check students collection to take the higher real points
    let resolvedStudentRef = doc(db, 'students', studentUid);
    try {
      const sSnap = await getDoc(resolvedStudentRef);
      if (sSnap.exists()) {
        const sData = sSnap.data();
        currentPts = Math.max(currentPts, sData.referralPoints || 0);
      } else {
        const sqSnap = await getDocs(query(collection(db, 'students'), where('studentId', '==', studentUid)));
        if (!sqSnap.empty) {
          resolvedStudentRef = sqSnap.docs[0].ref;
          currentPts = Math.max(currentPts, sqSnap.docs[0].data().referralPoints || 0);
        }
      }
    } catch {}

    // Check localStorage cache as well
    if (typeof window !== 'undefined') {
      const localCachedPts = parseInt(
        localStorage.getItem(`hnc_student_points_${studentUid}`) ||
        localStorage.getItem('hnc_student_points_active') ||
        '0',
        10
      );
      if (localCachedPts > currentPts) {
        currentPts = localCachedPts;
      }
    }

    const newPts = Math.max(0, currentPts + pointsDelta);
    const updatePayload: Record<string, any> = {
      referralPoints: newPts,
      ...(extraFields || {}),
    };

    // Save to users collection
    await setDoc(resolvedUserRef, updatePayload, { merge: true });

    // Save to students collection
    try {
      await setDoc(resolvedStudentRef, updatePayload, { merge: true });
    } catch (sErr) {
      console.warn('Students collection points update notice:', sErr);
    }

    // Immediate local storage backup
    if (typeof window !== 'undefined') {
      localStorage.setItem(`hnc_student_points_${studentUid}`, newPts.toString());
      localStorage.setItem('hnc_student_points_active', newPts.toString());
      if (extraFields?.lastSpinDate) {
        localStorage.setItem(`hnc_spin_date_${studentUid}`, extraFields.lastSpinDate);
        localStorage.setItem('hnc_spin_date_last', extraFields.lastSpinDate);
        localStorage.setItem('hnc_spin_last_timestamp', String(Date.now()));
      }
    }

    return { success: true, newPoints: newPts };
  } catch (err) {
    console.error('adjustStudentPoints error:', err);
    // Even if remote write errored, calculate optimistic new points from local cache
    const stored = typeof window !== 'undefined'
      ? parseInt(localStorage.getItem(`hnc_student_points_${studentUid}`) || localStorage.getItem('hnc_student_points_active') || '0', 10)
      : 0;
    const fallbackPts = Math.max(0, stored + pointsDelta);
    if (typeof window !== 'undefined') {
      localStorage.setItem(`hnc_student_points_${studentUid}`, fallbackPts.toString());
      localStorage.setItem('hnc_student_points_active', fallbackPts.toString());
      if (extraFields?.lastSpinDate) {
        localStorage.setItem(`hnc_spin_date_${studentUid}`, extraFields.lastSpinDate);
        localStorage.setItem('hnc_spin_date_last', extraFields.lastSpinDate);
        localStorage.setItem('hnc_spin_last_timestamp', String(Date.now()));
      }
    }
    return { success: true, newPoints: fallbackPts };
  }
}

/**
 * Record lucky spin wheel reward in Firestore with immediate point credit & spin date lockdown
 */
export async function recordStudentSpinWheelRewardInFirestore(
  studentUid: string,
  pointsWon: number,
  spinDate: string
): Promise<{ success: boolean; newPoints: number }> {
  return adjustStudentPointsInFirestore(
    studentUid,
    pointsWon,
    `Daily Lucky Spin Reward (+${pointsWon} PTS)`,
    { lastSpinDate: spinDate }
  );
}

// -------------------------------------------------------------
// Announcements & Points/Referral Broadcasts
// -------------------------------------------------------------

export const DEFAULT_ANNOUNCEMENTS: DbAnnouncement[] = [];

// -------------------------------------------------------------
// Firestore Error Handling (Structured JSON for Security Diagnostics)
// -------------------------------------------------------------

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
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
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

/**
 * Save new announcement to Firestore
 */
export async function saveAnnouncementToFirestore(
  data: Omit<DbAnnouncement, 'id'>
): Promise<string> {
  const path = 'announcements';
  try {
    const annCol = collection(db, 'announcements');
    const annDoc = doc(annCol);
    const annObj: DbAnnouncement = {
      ...data,
      id: annDoc.id,
    };
    await setDoc(annDoc, annObj);
    return annDoc.id;
  } catch (err: any) {
    console.error('saveAnnouncement error:', err);
    if (err?.code === 'permission-denied' || err?.message?.includes('Missing or insufficient permissions')) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
    throw err;
  }
}

/**
 * Update an existing announcement in Firestore
 */
export async function updateAnnouncementInFirestore(
  annId: string,
  updates: Partial<DbAnnouncement>
): Promise<void> {
  const path = `announcements/${annId}`;
  try {
    const annRef = doc(db, 'announcements', annId);
    await updateDoc(annRef, updates);
  } catch (err: any) {
    console.error('updateAnnouncement error:', err);
    if (err?.code === 'permission-denied' || err?.message?.includes('Missing or insufficient permissions')) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
    throw err;
  }
}

/**
 * Delete an announcement from Firestore
 */
export async function deleteAnnouncementFromFirestore(annId: string): Promise<void> {
  const path = `announcements/${annId}`;
  try {
    const annRef = doc(db, 'announcements', annId);
    await deleteDoc(annRef);
  } catch (err: any) {
    console.error('deleteAnnouncement error:', err);
    if (err?.code === 'permission-denied' || err?.message?.includes('Missing or insufficient permissions')) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
    throw err;
  }
}

/**
 * Realtime subscription to announcements - purely listens to Firestore (no dummy/demo data)
 */
export function subscribeToAnnouncements(
  callback: (announcements: DbAnnouncement[]) => void
): Unsubscribe {
  const annCol = collection(db, 'announcements');
  const q = query(annCol, orderBy('publishedAt', 'desc'));

  const unsub = onSnapshot(
    q,
    (snapshot) => {
      const list: DbAnnouncement[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          title: data.title || '',
          titleTa: data.titleTa,
          titleSi: data.titleSi,
          content: data.content || '',
          contentTa: data.contentTa,
          contentSi: data.contentSi,
          category: data.category || 'general',
          targetAudience: data.targetAudience || 'all',
          pointsReward: data.pointsReward,
          badgeText: data.badgeText,
          badgeTextTa: data.badgeTextTa,
          actionUrl: data.actionUrl,
          actionLabel: data.actionLabel,
          actionLabelTa: data.actionLabelTa,
          isPinned: !!data.isPinned,
          publishedAt: data.publishedAt || new Date().toISOString(),
          publishedBy: data.publishedBy || 'system',
          authorName: data.authorName || 'HNC Administration',
          expiresAt: data.expiresAt,
        };
      });

      callback(list);
    },
    (err) => {
      console.warn('Announcements subscription error:', err);
      callback([]);
    }
  );

  return unsub;
}

/**
 * Delete demo announcements from Firestore so only real official announcements remain
 */
export async function purgeDemoAnnouncementsFromFirestore(): Promise<number> {
  const path = 'announcements';
  try {
    const annCol = collection(db, 'announcements');
    const snapshot = await getDocs(annCol);
    let deletedCount = 0;

    const demoPatterns = [
      'ann-double-points-bonus',
      'ann-redeem-free-entry',
      'ann-ref-points-welcome',
      'ann-referral-launch',
      'ann-milestone-',
      'demo',
      'sample',
      'test',
    ];

    for (const d of snapshot.docs) {
      const data = d.data();
      const id = d.id.toLowerCase();
      const title = (data.title || '').toLowerCase();

      const isDemo =
        demoPatterns.some((pattern) => id.includes(pattern)) ||
        title.includes('double points') ||
        title.includes('demo') ||
        title.includes('sample') ||
        title.includes('test announcement') ||
        (id === 'ann-ref-points-welcome' && data.pointsReward === 50);

      if (isDemo) {
        await deleteDoc(doc(db, 'announcements', d.id));
        deletedCount++;
      }
    }
    return deletedCount;
  } catch (err: any) {
    console.error('purgeDemoAnnouncements error:', err);
    if (err?.code === 'permission-denied' || err?.message?.includes('Missing or insufficient permissions')) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
    throw err;
  }
}

/**
 * Seed or replace official announcements if requested
 */
export async function seedOfficialAnnouncementsToFirestore(): Promise<void> {
  return;
}

// =============================================================
// PHASE 07: MONTHLY MEMBERSHIP & PAYMENT FIRESTORE SERVICES
// =============================================================

/**
 * Save or update a student membership document in Firestore
 */
export async function saveMembershipInFirestore(membership: DbMembership): Promise<void> {
  const path = `memberships/${membership.studentId}`;
  try {
    const memRef = doc(db, 'memberships', membership.studentId);
    await setDoc(memRef, {
      ...membership,
      updatedAt: new Date().toISOString(),
    }, { merge: true });
  } catch (err: any) {
    console.error('Error saving membership:', err);
    if (err?.code === 'permission-denied') {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
    throw err;
  }
}

/**
 * Fetch a student's membership record from Firestore
 */
export async function getMembershipInFirestore(studentId: string): Promise<DbMembership | null> {
  if (!studentId || typeof studentId !== 'string') return null;
  try {
    const memRef = doc(db, 'memberships', studentId);
    const snap = await getDoc(memRef);
    if (snap.exists()) {
      return snap.data() as DbMembership;
    }
    return null;
  } catch (err: any) {
    const msg = String(err?.message || '').toLowerCase();
    if (err?.code === 'unavailable' || msg.includes('offline') || err?.code === 'failed-precondition') {
      console.warn('Firestore offline or reconnecting during membership lookup; returning null safely.');
    } else {
      console.warn('Notice fetching student membership record:', err?.message || err);
    }
    return null;
  }
}

/**
 * Fetch all memberships for Super Admin overview
 */
export async function getAllMembershipsInFirestore(): Promise<DbMembership[]> {
  try {
    const memCol = collection(db, 'memberships');
    const snap = await getDocs(memCol);
    return snap.docs.map((d) => d.data() as DbMembership);
  } catch (err: any) {
    const msg = String(err?.message || '').toLowerCase();
    if (err?.code === 'unavailable' || msg.includes('offline') || err?.code === 'failed-precondition') {
      console.warn('Firestore offline or reconnecting during all memberships lookup; returning empty list.');
    } else {
      console.warn('Notice fetching all memberships:', err?.message || err);
    }
    return [];
  }
}

/**
 * Submit a student membership payment request
 */
export async function submitMembershipPaymentInFirestore(payment: DbMembershipPayment): Promise<DbMembershipPayment> {
  const path = `membershipPayments/${payment.id}`;
  try {
    const payRef = doc(db, 'membershipPayments', payment.id);
    await setDoc(payRef, payment);

    // Also update student's membership status to 'pending'
    const memRef = doc(db, 'memberships', payment.studentId);
    const memSnap = await getDoc(memRef);
    const nowIso = new Date().toISOString();

    if (memSnap.exists()) {
      await updateDoc(memRef, {
        status: 'pending',
        paymentStatus: 'pending',
        paymentReference: payment.paymentReference,
        updatedAt: nowIso,
      });
    } else {
      const newMem: DbMembership = {
        id: payment.studentId,
        studentId: payment.studentId,
        studentName: payment.studentName,
        studentEmail: payment.studentEmail,
        status: 'pending',
        planName: 'Monthly Membership',
        monthlyFee: payment.amount,
        paymentStatus: 'pending',
        paymentReference: payment.paymentReference,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      await setDoc(memRef, newMem);
    }

    return payment;
  } catch (err: any) {
    console.error('Error submitting membership payment:', err);
    if (err?.code === 'permission-denied') {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
    throw err;
  }
}

/**
 * Get all membership payment records
 */
export async function getAllMembershipPaymentsInFirestore(): Promise<DbMembershipPayment[]> {
  try {
    const payCol = collection(db, 'membershipPayments');
    const snap = await getDocs(payCol);
    const payments = snap.docs.map((d) => d.data() as DbMembershipPayment);
    return payments.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (err: any) {
    const msg = String(err?.message || '').toLowerCase();
    if (err?.code === 'unavailable' || msg.includes('offline') || err?.code === 'failed-precondition') {
      console.warn('Firestore offline or reconnecting during membership payments lookup; returning empty list.');
    } else {
      console.warn('Notice fetching membership payments:', err?.message || err);
    }
    return [];
  }
}

/**
 * Review (Approve or Reject) a membership payment request by Super Admin
 */
export async function reviewMembershipPaymentInFirestore(
  paymentId: string,
  status: 'approved' | 'rejected',
  reviewerName: string,
  notes?: string
): Promise<void> {
  const path = `membershipPayments/${paymentId}`;
  try {
    const payRef = doc(db, 'membershipPayments', paymentId);
    const paySnap = await getDoc(payRef);
    if (!paySnap.exists()) {
      throw new Error('Payment record not found');
    }

    const payData = paySnap.data() as DbMembershipPayment;
    const now = new Date();
    const nowIso = now.toISOString();

    await updateDoc(payRef, {
      status,
      reviewedBy: reviewerName,
      reviewedAt: nowIso,
      notes: notes || '',
    });

    const memRef = doc(db, 'memberships', payData.studentId);
    const memSnap = await getDoc(memRef);

    if (status === 'approved') {
      // Calculate start and expiry dates (default 30 days)
      const durationDays = payData.membershipPeriodDays || 30;
      let startDate = now;

      // If existing membership is active and not expired, extend from existing expiry date
      if (memSnap.exists()) {
        const existingMem = memSnap.data() as DbMembership;
        if (existingMem.expiryDate && new Date(existingMem.expiryDate).getTime() > now.getTime()) {
          startDate = new Date(existingMem.expiryDate);
        }
      }

      const expiryDate = new Date(startDate.getTime() + durationDays * 24 * 60 * 60 * 1000);

      const historyItem = {
        id: `m-hist-${Date.now()}`,
        startDate: startDate.toISOString(),
        expiryDate: expiryDate.toISOString(),
        amount: payData.amount,
        paymentReference: payData.paymentReference,
        approvedAt: nowIso,
      };

      const existingHistory = memSnap.exists() ? (memSnap.data().history || []) : [];

      await setDoc(
        memRef,
        {
          id: payData.studentId,
          studentId: payData.studentId,
          studentName: payData.studentName,
          studentEmail: payData.studentEmail,
          status: 'active',
          planName: 'Monthly Membership',
          monthlyFee: payData.amount,
          startDate: startDate.toISOString(),
          expiryDate: expiryDate.toISOString(),
          paymentStatus: 'active',
          paymentReference: payData.paymentReference,
          updatedAt: nowIso,
          history: [historyItem, ...existingHistory],
        },
        { merge: true }
      );
    } else {
      // If rejected, set status back to inactive or keep expired
      if (memSnap.exists()) {
        const existingMem = memSnap.data() as DbMembership;
        const isCurrentlyActive =
          existingMem.expiryDate && new Date(existingMem.expiryDate).getTime() > now.getTime();
        await updateDoc(memRef, {
          status: isCurrentlyActive ? 'active' : 'inactive',
          paymentStatus: 'rejected',
          updatedAt: nowIso,
        });
      }
    }
  } catch (err: any) {
    console.error('Error reviewing membership payment:', err);
    if (err?.code === 'permission-denied') {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
    throw err;
  }
}

/**
 * Get Membership Settings from Firestore platform document
 */
export async function getMembershipSettingsInFirestore(): Promise<MembershipSettings> {
  const defaultSettings: MembershipSettings = {
    enabled: true,
    monthlyFeeLkr: 1500,
    durationDays: 30,
    accessRulesNote: 'Active monthly membership is required for premium competitions.',
  };

  try {
    const setRef = doc(db, 'settings', 'platform');
    const snap = await getDoc(setRef);
    if (snap.exists() && snap.data().membershipSettings) {
      return { ...defaultSettings, ...snap.data().membershipSettings };
    }
    return defaultSettings;
  } catch (err: any) {
    if (err?.code === 'unavailable' || String(err?.message || '').toLowerCase().includes('offline')) {
      console.warn('Firestore offline or reconnecting, applying default membership settings.');
    } else {
      console.error('Error fetching membership settings:', err);
    }
    return defaultSettings;
  }
}

/**
 * Save Membership Settings in Firestore platform document
 */
export async function saveMembershipSettingsInFirestore(settings: MembershipSettings): Promise<void> {
  const path = 'settings/platform';
  try {
    const setRef = doc(db, 'settings', 'platform');
    await setDoc(
      setRef,
      {
        membershipSettings: settings,
      },
      { merge: true }
    );
  } catch (err: any) {
    console.error('Error saving membership settings:', err);
    if (err?.code === 'permission-denied') {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
    throw err;
  }
}

/**
 * -------------------------------------------------------------
 * Advertisement & Sponsor Billboard Management
 * Super Admin & Admin managed sponsor campaigns
 * -------------------------------------------------------------
 */

export function subscribeToAdvertisements(
  callback: (ads: DbAdvertisement[]) => void
): Unsubscribe {
  const adCol = collection(db, 'advertisements');

  // Fetch all documents from 'advertisements' collection without composite index constraint
  const unsub = onSnapshot(
    adCol,
    (snapshot) => {
      const list: DbAdvertisement[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          brandName: data.brandName || 'Sponsor',
          title: data.title || '',
          tagline: data.tagline || '',
          description: data.description || '',
          badgeText: data.badgeText || 'SPONSORED',
          category: data.category || 'General',
          imageUrl: data.imageUrl || '',
          galleryImages: Array.isArray(data.galleryImages)
            ? data.galleryImages
            : (data.imageUrl ? [data.imageUrl] : []),
          videoUrl: data.videoUrl || '',
          mediaType: data.mediaType || (data.videoUrl ? 'video' : 'image'),
          promoCode: data.promoCode || '',
          discountPercentage: data.discountPercentage,
          actionButtonText: data.actionButtonText || 'Explore Offer',
          actionUrl: data.actionUrl || '',
          menuItems: Array.isArray(data.menuItems) ? data.menuItems : [],
          targetAudience: data.targetAudience || 'all',
          status: data.status || 'active',
          priority: data.priority ?? 1,
          startDate: data.startDate,
          endDate: data.endDate,
          createdAt: data.createdAt || new Date().toISOString(),
          updatedAt: data.updatedAt,
          createdBy: data.createdBy,
          clicksCount: data.clicksCount || 0,
        };
      });

      // Sort by createdAt descending in memory
      list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

      console.log(
        `[AD_DIAGNOSTIC_LOG] [${new Date().toISOString()}] Firestore 'advertisements' sync active. Total docs: ${list.length}. Active docs: ${list.filter((x) => x.status === 'active').length}`,
        list.map((ad) => ({ id: ad.id, brand: ad.brandName, status: ad.status, mediaType: ad.mediaType }))
      );

      callback(list);
    },
    (err) => {
      console.warn('[AD_DIAGNOSTIC_LOG] Advertisements subscription error:', err);
      callback([]);
    }
  );

  return unsub;
}

export async function saveAdvertisementToFirestore(ad: DbAdvertisement): Promise<void> {
  const path = 'advertisements';
  try {
    const adId = ad.id || `ad-${Date.now()}`;

    // 1. Offload large media data (videos or heavy images) to IndexedDB cache
    if (ad.videoUrl && ad.videoUrl.length > 50_000) {
      await storeMediaInIndexedDB(`ad_video_${adId}`, ad.videoUrl);
    }
    if (ad.imageUrl && ad.imageUrl.length > 400_000) {
      await storeMediaInIndexedDB(`ad_image_${adId}`, ad.imageUrl);
    }

    const cleanAd: DbAdvertisement = {
      ...ad,
      id: adId,
      updatedAt: new Date().toISOString(),
      createdAt: ad.createdAt || new Date().toISOString(),
    };

    // 2. Safeguard: Measure serialized payload size to never exceed Firestore 1MB limit (1,048,576 bytes)
    let payloadSize = estimateObjectByteSize(cleanAd);
    let docToWrite: DbAdvertisement = { ...cleanAd };

    // If payload exceeds 700KB, strip large Base64 media from cloud document
    if (payloadSize > 700_000) {
      if (docToWrite.videoUrl && docToWrite.videoUrl.length > 50_000) {
        docToWrite.videoUrl = `local-media:${adId}`;
      }
      payloadSize = estimateObjectByteSize(docToWrite);

      if (payloadSize > 700_000 && docToWrite.imageUrl && docToWrite.imageUrl.length > 100_000) {
        docToWrite.imageUrl = `local-media:${adId}`;
      }
    }

    try {
      await setDoc(doc(db, 'advertisements', adId), docToWrite, { merge: true });
    } catch (writeErr: any) {
      const msg = String(writeErr?.message || '');
      // Resilient fallback: If document size is still flagged by Firestore backend, strip heavy fields completely
      if (msg.includes('exceeds the maximum allowed size') || msg.includes('1,048,576 bytes')) {
        console.warn('Document payload exceeded Firestore 1MB limit. Offloading media to local vault...');
        const leanDoc: DbAdvertisement = {
          ...docToWrite,
          videoUrl: docToWrite.videoUrl?.startsWith('http') ? docToWrite.videoUrl : `local-media:${adId}`,
          imageUrl: docToWrite.imageUrl?.startsWith('http') ? docToWrite.imageUrl : `local-media:${adId}`,
        };
        await setDoc(doc(db, 'advertisements', adId), leanDoc, { merge: true });
      } else {
        throw writeErr;
      }
    }
  } catch (err: any) {
    console.error('saveAdvertisement error:', err);
    if (err?.code === 'permission-denied') {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
    throw err;
  }
}

export async function deleteAdvertisementInFirestore(adId: string): Promise<void> {
  const path = `advertisements/${adId}`;
  try {
    await deleteDoc(doc(db, 'advertisements', adId));
    // Also clean up any cached local media
    await deleteMediaFromIndexedDB(`ad_video_${adId}`);
    await deleteMediaFromIndexedDB(`ad_image_${adId}`);
  } catch (err: any) {
    console.error('deleteAdvertisement error:', err);
    if (err?.code === 'permission-denied') {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
    throw err;
  }
}

export async function toggleAdvertisementStatusInFirestore(
  adId: string,
  newStatus: 'active' | 'inactive'
): Promise<void> {
  const path = `advertisements/${adId}`;
  try {
    await updateDoc(doc(db, 'advertisements', adId), {
      status: newStatus,
      updatedAt: new Date().toISOString(),
    });
  } catch (err: any) {
    console.error('toggleAdvertisementStatus error:', err);
    if (err?.code === 'permission-denied') {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
    throw err;
  }
}

export async function incrementAdClicksInFirestore(adId: string): Promise<void> {
  try {
    const adRef = doc(db, 'advertisements', adId);
    const snap = await getDoc(adRef);
    if (snap.exists()) {
      const currentClicks = snap.data().clicksCount || 0;
      await updateDoc(adRef, { clicksCount: currentClicks + 1 });
    }
  } catch (err) {
    console.warn('incrementAdClicks error:', err);
  }
}

/**
 * Super Admin / Admin updates student password directly in Firestore
 */
export async function updateStudentPasswordInFirestore(
  studentUid: string,
  newPassword: string
): Promise<void> {
  const trimmedPass = newPassword.trim();
  if (!trimmedPass || trimmedPass.length < 4) {
    throw new Error('Password must be at least 4 characters long.');
  }

  const computedHash = await hashCredential(trimmedPass);
  const updatedAt = new Date().toISOString();

  // 1. Update in 'users' collection (authoritative for login verification)
  const userRef = doc(db, 'users', studentUid);
  await setDoc(
    userRef,
    {
      passwordHash: computedHash,
      initialPassword: trimmedPass,
      updatedAt,
    },
    { merge: true }
  );

  // 2. Update in 'students' collection
  try {
    const studentRef = doc(db, 'students', studentUid);
    await setDoc(
      studentRef,
      {
        passwordHash: computedHash,
        initialPassword: trimmedPass,
        updatedAt,
      },
      { merge: true }
    );
  } catch (err) {
    console.warn('Error updating password in students collection:', err);
  }
}

/**
 * Super Admin updates student registration details in Firestore (both 'students' and 'users' collections)
 */
export async function updateStudentDetailsInFirestore(
  studentUid: string,
  updatedData: {
    fullName?: string;
    studentId?: string;
    username?: string;
    email?: string;
    phone?: string;
    grade?: string;
    school?: string;
    district?: string;
    address?: string;
    dateOfBirth?: string;
    guardianName?: string;
    status?: 'active' | 'inactive' | 'suspended';
    referralPoints?: number;
    referralCode?: string;
    newPassword?: string;
    oldStudentId?: string;
  }
): Promise<void> {
  const updatedAt = new Date().toISOString();

  const studentPayload: Record<string, any> = { updatedAt };
  const userPayload: Record<string, any> = { updatedAt };

  if (updatedData.fullName !== undefined) {
    const trimmed = updatedData.fullName.trim();
    studentPayload.fullName = trimmed;
    userPayload.fullName = trimmed;
    userPayload.name = trimmed;
  }

  if (updatedData.studentId !== undefined) {
    const trimmed = updatedData.studentId.trim();
    studentPayload.studentId = trimmed;
    userPayload.studentId = trimmed;
  }

  if (updatedData.username !== undefined) {
    const trimmed = updatedData.username.trim().toLowerCase();
    studentPayload.username = trimmed;
    userPayload.username = trimmed;
  }

  if (updatedData.email !== undefined) {
    const trimmed = updatedData.email.trim().toLowerCase();
    studentPayload.email = trimmed;
    userPayload.email = trimmed;
  }

  if (updatedData.phone !== undefined) {
    const trimmed = updatedData.phone.trim();
    studentPayload.phone = trimmed;
    userPayload.phone = trimmed;
  }

  if (updatedData.grade !== undefined) {
    const trimmed = updatedData.grade.trim();
    studentPayload.grade = trimmed;
    userPayload.grade = trimmed;
  }

  if (updatedData.school !== undefined) {
    const trimmed = updatedData.school.trim();
    studentPayload.school = trimmed;
    userPayload.school = trimmed;
  }

  if (updatedData.district !== undefined) {
    const trimmed = updatedData.district.trim();
    studentPayload.district = trimmed;
    userPayload.district = trimmed;
  }

  if (updatedData.address !== undefined) {
    const trimmed = updatedData.address.trim();
    studentPayload.address = trimmed;
    userPayload.address = trimmed;
  }

  if (updatedData.dateOfBirth !== undefined) {
    const trimmed = updatedData.dateOfBirth.trim();
    studentPayload.dateOfBirth = trimmed;
    userPayload.dateOfBirth = trimmed;
  }

  if (updatedData.guardianName !== undefined) {
    const trimmed = updatedData.guardianName.trim();
    studentPayload.guardianName = trimmed;
    userPayload.guardianName = trimmed;
  }

  if (updatedData.status !== undefined) {
    studentPayload.status = updatedData.status === 'suspended' ? 'inactive' : updatedData.status;
    userPayload.status = updatedData.status;
  }

  if (updatedData.referralPoints !== undefined) {
    studentPayload.referralPoints = updatedData.referralPoints;
    userPayload.referralPoints = updatedData.referralPoints;
  }

  if (updatedData.referralCode !== undefined) {
    const trimmed = updatedData.referralCode.trim().toUpperCase();
    studentPayload.referralCode = trimmed;
    userPayload.referralCode = trimmed;
  }

  if (updatedData.newPassword && updatedData.newPassword.trim().length >= 4) {
    const pass = updatedData.newPassword.trim();
    const hash = await hashCredential(pass);
    studentPayload.passwordHash = hash;
    studentPayload.initialPassword = pass;
    studentPayload.password = pass;

    userPayload.passwordHash = hash;
    userPayload.initialPassword = pass;
    userPayload.password = pass;
  }

  // 1. Update in 'students' collection
  try {
    await setDoc(doc(db, 'students', studentUid), studentPayload, { merge: true });
  } catch (err) {
    console.warn('Error updating student in students collection:', err);
  }

  // 2. Update in 'users' collection
  try {
    await setDoc(doc(db, 'users', studentUid), userPayload, { merge: true });
  } catch (err) {
    console.warn('Error updating student in users collection:', err);
  }

  // 3. Keep results synchronized if name or school changed
  if (updatedData.fullName || updatedData.school) {
    try {
      const resultsCol = collection(db, 'results');
      const snap1 = await getDocs(query(resultsCol, where('studentId', '==', studentUid)));
      for (const d of snap1.docs) {
        const resUpdates: Record<string, any> = {};
        if (updatedData.fullName) resUpdates.studentName = updatedData.fullName.trim();
        if (updatedData.school) resUpdates.studentInstitution = updatedData.school.trim();
        await updateDoc(d.ref, resUpdates);
      }
      if (updatedData.oldStudentId && updatedData.oldStudentId !== studentUid) {
        const snap2 = await getDocs(query(resultsCol, where('studentId', '==', updatedData.oldStudentId)));
        for (const d of snap2.docs) {
          const resUpdates: Record<string, any> = {};
          if (updatedData.fullName) resUpdates.studentName = updatedData.fullName.trim();
          if (updatedData.school) resUpdates.studentInstitution = updatedData.school.trim();
          if (updatedData.studentId) resUpdates.studentId = updatedData.studentId.trim();
          await updateDoc(d.ref, resUpdates);
        }
      }
    } catch (err) {
      console.warn('Non-fatal: could not update companion results:', err);
    }
  }
}

export interface RecoveryLookupResult {
  uid: string;
  fullName: string;
  studentId?: string;
  username?: string;
  email: string;
  phone: string;
  maskedEmail: string;
  maskedPhone: string;
  normalizedPhoneE164: string | null;
}

export type RecoverySendResult =
  | {
      mode: 'server_otp';
      channel: 'email' | 'phone';
      challengeId: string;
      maskedTarget: string;
      expiresInSeconds: number;
    }
  | {
      mode: 'firebase_phone_otp';
      channel: 'phone';
      confirmationResult: ConfirmationResult;
      maskedTarget: string;
      expectedPhoneE164: string;
    }
  | {
      mode: 'firebase_reset_link';
      channel: 'email';
      maskedTarget: string;
    }
  | {
      mode: 'not_configured';
      channel: 'email' | 'phone';
      maskedTarget: string;
      reason?: string;
    };

function maskEmailAddress(email: string): string {
  const trimmed = (email || '').trim();
  const atIdx = trimmed.indexOf('@');
  if (atIdx <= 0) return '';
  const local = trimmed.slice(0, atIdx);
  const domain = trimmed.slice(atIdx + 1);
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}${'*'.repeat(Math.max(2, local.length - visible.length))}@${domain}`;
}

function maskPhoneNumber(phone: string): string {
  const digits = (phone || '').replace(/\D/g, '');
  if (digits.length < 6) return '';
  const last4 = digits.slice(-4);
  const prefix = phone.trim().startsWith('+') ? `+${digits.slice(0, 2)}` : digits.slice(0, 3);
  return `${prefix} ••• ••${last4}`;
}

export function normalizeSriLankaPhoneE164(phone: string): string | null {
  const cleaned = (phone || '').trim().replace(/[\s\-()]/g, '');
  if (!cleaned) return null;
  if (cleaned.startsWith('+') && /^\+\d{9,15}$/.test(cleaned)) {
    return cleaned;
  }
  const digits = cleaned.replace(/\D/g, '');
  if (digits.length === 10 && digits.startsWith('0')) {
    return `+94${digits.slice(1)}`;
  }
  if (digits.length === 9 && digits.startsWith('7')) {
    return `+94${digits}`;
  }
  if (digits.length === 11 && digits.startsWith('94')) {
    return `+${digits}`;
  }
  if (digits.length >= 10 && digits.length <= 15) {
    return `+${digits}`;
  }
  return null;
}

/**
 * Step 1 of Forgot Password Recovery: Locate student account (never exposes or resets admin accounts)
 */
export async function lookupStudentForRecovery(
  identifier: string
): Promise<RecoveryLookupResult> {
  const raw = identifier.trim();
  const normalized = raw.toLowerCase();
  if (!raw) {
    throw new Error('Please enter a Student ID, Username, or Email.');
  }

  if (normalized === 'freedomedupu@gmail.com' || normalized === 'superadmin') {
    throw new Error('No account found matching this Student ID, Username, or Email.');
  }

  let matchedUid = '';
  let userData: any = null;

  const isEmail = normalized.includes('@');
  if (isEmail) {
    const [uEmailSnap, sEmailSnap] = await Promise.all([
      getDocs(query(collection(db, 'users'), where('email', '==', normalized))),
      getDocs(query(collection(db, 'students'), where('email', '==', normalized))),
    ]);

    const candidateDocs = !uEmailSnap.empty ? uEmailSnap.docs : sEmailSnap.docs;
    const studentDocs = candidateDocs.filter((d) => {
      const data = d.data();
      return (
        data.role !== 'super_admin' &&
        data.role !== 'admin' &&
        String(data.email || '').toLowerCase() !== 'freedomedupu@gmail.com'
      );
    });

    if (studentDocs.length > 1) {
      throw new Error(
        'Multiple student accounts (siblings) are registered with this email address. Please enter your specific Student ID or Username.'
      );
    }
    if (studentDocs.length === 1) {
      matchedUid = studentDocs[0].id || studentDocs[0].data().uid;
      userData = studentDocs[0].data();
    }
  } else {
    const cleanUsername = normalized.replace(/[^a-z0-9_]/g, '');
    const idCandidates = Array.from(new Set([raw, raw.toUpperCase(), raw.toLowerCase()]));

    for (const idVal of idCandidates) {
      if (userData) break;
      const [uSnap, sSnap] = await Promise.all([
        getDocs(query(collection(db, 'users'), where('studentId', '==', idVal))),
        getDocs(query(collection(db, 'students'), where('studentId', '==', idVal))),
      ]);
      if (!uSnap.empty) {
        matchedUid = uSnap.docs[0].id || uSnap.docs[0].data().uid;
        userData = uSnap.docs[0].data();
      } else if (!sSnap.empty) {
        matchedUid = sSnap.docs[0].id || sSnap.docs[0].data().uid;
        userData = sSnap.docs[0].data();
      }
    }

    if (!userData) {
      const usernameCandidates = Array.from(new Set([normalized, cleanUsername].filter(Boolean)));
      for (const uVal of usernameCandidates) {
        if (userData) break;
        const [uSnap, sSnap] = await Promise.all([
          getDocs(query(collection(db, 'users'), where('username', '==', uVal))),
          getDocs(query(collection(db, 'students'), where('username', '==', uVal))),
        ]);
        if (!uSnap.empty) {
          matchedUid = uSnap.docs[0].id || uSnap.docs[0].data().uid;
          userData = uSnap.docs[0].data();
        } else if (!sSnap.empty) {
          matchedUid = sSnap.docs[0].id || sSnap.docs[0].data().uid;
          userData = sSnap.docs[0].data();
        }
      }
    }

    if (!userData && !raw.includes('/')) {
      const [uDocSnap, sDocSnap] = await Promise.all([
        getDoc(doc(db, 'users', raw)),
        getDoc(doc(db, 'students', raw)),
      ]);
      if (uDocSnap.exists()) {
        matchedUid = uDocSnap.id;
        userData = uDocSnap.data();
      } else if (sDocSnap.exists()) {
        matchedUid = sDocSnap.id;
        userData = sDocSnap.data();
      }
    }
  }

  if (!userData || !matchedUid) {
    throw new Error('No account found matching this Student ID, Username, or Email.');
  }

  const uid = userData.uid || matchedUid;

  if (
    userData.role === 'super_admin' ||
    userData.role === 'admin' ||
    String(userData.email || '').toLowerCase() === 'freedomedupu@gmail.com'
  ) {
    throw new Error('No account found matching this Student ID, Username, or Email.');
  }

  // Enrich missing email/phone from 'students' collection if found only in 'users'
  let email = String(userData.email || '').trim();
  let phone = String(userData.phone || '').trim();
  if (!email || !phone) {
    try {
      const sDoc = await getDoc(doc(db, 'students', uid));
      if (sDoc.exists()) {
        const sData = sDoc.data();
        if (!email && sData.email) email = String(sData.email).trim();
        if (!phone && sData.phone) phone = String(sData.phone).trim();
      }
    } catch {}
  }

  return {
    uid,
    fullName: userData.fullName || userData.name || 'Student Candidate',
    studentId: userData.studentId,
    username: userData.username,
    email,
    phone,
    maskedEmail: maskEmailAddress(email),
    maskedPhone: maskPhoneNumber(phone),
    normalizedPhoneE164: normalizeSriLankaPhoneE164(phone),
  };
}

let activeRecaptchaVerifier: RecaptchaVerifier | null = null;

/**
 * Step 2 of Forgot Password Recovery: Send 6-digit Email Verification Code or Phone SMS OTP
 */
export async function sendRecoveryVerificationCode(params: {
  account: RecoveryLookupResult;
  channel: 'email' | 'phone';
  recaptchaContainerId?: string;
}): Promise<RecoverySendResult> {
  const { account, channel, recaptchaContainerId = 'forgot-recaptcha-container' } = params;

  if (channel === 'email') {
    if (!account.email || !account.email.includes('@')) {
      throw new Error('NO_EMAIL_ON_ACCOUNT');
    }

    const resp = await fetch('/api/auth/forgot-password/send-code', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        uid: account.uid,
        channel: 'email',
        target: account.email,
        studentName: account.fullName,
      }),
    });

    const data = await resp.json().catch(() => ({}));
    if (resp.status === 429) {
      throw new Error(`RATE_LIMITED:${data?.waitSeconds || 30}`);
    }
    if (data?.sent && data?.challengeId) {
      return {
        mode: 'server_otp',
        channel: 'email',
        challengeId: data.challengeId,
        maskedTarget: account.maskedEmail || account.email,
        expiresInSeconds: data.expiresInSeconds || 600,
      };
    }

    if (data?.notConfigured) {
      // Optional Firebase password reset email fallback only if server Resend key is not yet set
      try {
        await sendPasswordResetEmail(auth, account.email);
        return {
          mode: 'firebase_reset_link',
          channel: 'email',
          maskedTarget: account.maskedEmail || account.email,
        };
      } catch {
        return {
          mode: 'not_configured',
          channel: 'email',
          maskedTarget: account.maskedEmail || account.email,
        };
      }
    }

    throw new Error(data?.error || 'EMAIL_DELIVERY_FAILED');
  }

  // Phone OTP Channel
  const phoneE164 = account.normalizedPhoneE164;
  if (!phoneE164) {
    throw new Error('NO_PHONE_ON_ACCOUNT');
  }

  // 1. Try server Twilio SMS OTP if configured
  try {
    const resp = await fetch('/api/auth/forgot-password/send-code', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        uid: account.uid,
        channel: 'phone',
        target: phoneE164,
        studentName: account.fullName,
      }),
    });
    const data = await resp.json().catch(() => ({}));
    if (resp.status === 429) {
      throw new Error(`RATE_LIMITED:${data?.waitSeconds || 30}`);
    }
    if (data?.sent && data?.challengeId) {
      return {
        mode: 'server_otp',
        channel: 'phone',
        challengeId: data.challengeId,
        maskedTarget: account.maskedPhone || phoneE164,
        expiresInSeconds: data.expiresInSeconds || 600,
      };
    }
  } catch (err: any) {
    if (String(err?.message || '').startsWith('RATE_LIMITED:')) {
      throw err;
    }
  }

  // 2. Fallback to Firebase Phone Auth SMS OTP (RecaptchaVerifier + signInWithPhoneNumber)
  try {
    if (activeRecaptchaVerifier) {
      try {
        activeRecaptchaVerifier.clear();
      } catch {}
      activeRecaptchaVerifier = null;
    }
    activeRecaptchaVerifier = new RecaptchaVerifier(auth, recaptchaContainerId, {
      size: 'invisible',
    });
    const confirmationResult = await signInWithPhoneNumber(auth, phoneE164, activeRecaptchaVerifier);
    return {
      mode: 'firebase_phone_otp',
      channel: 'phone',
      confirmationResult,
      maskedTarget: account.maskedPhone || phoneE164,
      expectedPhoneE164: phoneE164,
    };
  } catch (fbErr: any) {
    if (activeRecaptchaVerifier) {
      try {
        activeRecaptchaVerifier.clear();
      } catch {}
      activeRecaptchaVerifier = null;
    }
    const code = fbErr?.code || '';
    if (
      code === 'auth/operation-not-allowed' ||
      code === 'auth/configuration-not-found' ||
      code === 'auth/captcha-check-failed' ||
      code === 'auth/unauthorized-domain'
    ) {
      return {
        mode: 'not_configured',
        channel: 'phone',
        maskedTarget: account.maskedPhone || phoneE164,
        reason: code,
      };
    }
    throw fbErr;
  }
}

/**
 * Step 3 of Forgot Password Recovery: Verify OTP code and apply new student password
 */
export async function verifyRecoveryCodeAndResetPassword(params: {
  uid: string;
  mode: 'server_otp' | 'firebase_phone_otp';
  code: string;
  newPassword: string;
  challengeId?: string;
  confirmationResult?: ConfirmationResult;
  expectedPhoneE164?: string;
}): Promise<void> {
  const cleanCode = params.code.trim();
  const cleanPass = params.newPassword.trim();
  if (!/^\d{6}$/.test(cleanCode)) {
    throw new Error('INVALID_CODE_FORMAT');
  }
  if (cleanPass.length < 6) {
    throw new Error('PASSWORD_TOO_SHORT');
  }

  if (params.mode === 'server_otp') {
    if (!params.challengeId) {
      throw new Error('CODE_EXPIRED_OR_INVALID');
    }
    const resp = await fetch('/api/auth/forgot-password/verify-code', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        challengeId: params.challengeId,
        uid: params.uid,
        code: cleanCode,
      }),
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || !data?.verified) {
      throw new Error(data?.error || 'INCORRECT_CODE');
    }
  } else if (params.mode === 'firebase_phone_otp') {
    if (!params.confirmationResult) {
      throw new Error('CODE_EXPIRED_OR_INVALID');
    }
    const cred = await params.confirmationResult.confirm(cleanCode);
    const verifiedPhone = cred.user?.phoneNumber || '';
    if (params.expectedPhoneE164 && verifiedPhone && verifiedPhone !== params.expectedPhoneE164) {
      try {
        await fbSignOut(auth);
      } catch {}
      throw new Error('PHONE_MISMATCH');
    }
    // Sign out temporary phone-auth credential so student signs in cleanly with username/password
    try {
      await fbSignOut(auth);
    } catch {}
  }

  await updateStudentPasswordInFirestore(params.uid, cleanPass);
}

// -------------------------------------------------------------
// Student Feedback Operations
// -------------------------------------------------------------

export async function submitStudentFeedbackToFirestore(
  feedbackData: Omit<DbStudentFeedback, 'id' | 'createdAt' | 'status'>
): Promise<string> {
  const feedbackId = `fb_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const feedbackRecord: DbStudentFeedback = {
    ...feedbackData,
    id: feedbackId,
    status: 'pending',
    createdAt: new Date().toISOString(),
  };

  const docRef = doc(db, 'student_feedbacks', feedbackId);
  await setDoc(docRef, feedbackRecord);
  return feedbackId;
}

export function subscribeToAllFeedbacks(
  callback: (feedbacks: DbStudentFeedback[]) => void
): Unsubscribe {
  const feedbacksCol = collection(db, 'student_feedbacks');
  return onSnapshot(
    feedbacksCol,
    (snapshot) => {
      const items: DbStudentFeedback[] = [];
      snapshot.forEach((docSnap) => {
        items.push(docSnap.data() as DbStudentFeedback);
      });
      // Sort newest first
      items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      callback(items);
    },
    (err) => {
      console.warn('Feedback subscription notice:', err);
    }
  );
}

export function subscribeToStudentFeedbacks(
  studentId: string,
  callback: (feedbacks: DbStudentFeedback[]) => void
): Unsubscribe {
  const feedbacksCol = collection(db, 'student_feedbacks');
  const q = query(feedbacksCol, where('studentId', '==', studentId));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: DbStudentFeedback[] = [];
      snapshot.forEach((docSnap) => {
        items.push(docSnap.data() as DbStudentFeedback);
      });
      items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      callback(items);
    },
    (err) => {
      console.warn('Student feedbacks subscription notice:', err);
    }
  );
}

export async function updateFeedbackInFirestore(
  feedbackId: string,
  updates: Partial<DbStudentFeedback>
): Promise<void> {
  const docRef = doc(db, 'student_feedbacks', feedbackId);
  await updateDoc(docRef, updates);
}

export async function deleteFeedbackFromFirestore(feedbackId: string): Promise<void> {
  const docRef = doc(db, 'student_feedbacks', feedbackId);
  await deleteDoc(docRef);
}







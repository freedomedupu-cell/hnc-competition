import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { StudentUser } from '../../types';
import { Badge } from '../common/Badge';
import { Modal } from '../common/Modal';
import {
  GraduationCap,
  Search,
  School,
  Trophy,
  Mail,
  Phone,
  User,
  ShieldCheck,
  Eye,
  EyeOff,
  Trash2,
  AlertTriangle,
  Coins,
  Gift,
  Share2,
  Copy,
  Check,
  Plus,
  Sparkles,
  ArrowUpDown,
  Key,
  Lock,
  RotateCcw,
  Pencil,
  Filter,
  CheckCircle,
  Award,
  FileText,
  Calendar,
  Medal,
  ChevronLeft,
  ChevronRight,
  Users,
  CheckSquare,
  Square,
  CheckCircle2,
  X,
  RefreshCw,
  UserPlus,
} from 'lucide-react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../../lib/firebase';
import { registerStudentAccount, signInSuperAdminWithGoogle } from '../../services/firebaseService';
import { AVAILABLE_GRADES } from '../../lib/gradeUtils';
import { SRI_LANKA_DISTRICTS } from '../../data/sriLankaDistricts';
import { EditStudentModal } from './EditStudentModal';

const safeStr = (val: unknown): string => {
  if (val === null || val === undefined) return '';
  if (typeof val === 'string') return val;
  if (typeof val === 'number' || typeof val === 'boolean') return String(val);
  return '';
};

const formatDateLabel = (val: unknown): string => {
  if (!val) return '';
  if (typeof val === 'string') return val.includes('T') ? val.split('T')[0] : val;
  if (typeof val === 'number') {
    const d = new Date(val);
    return Number.isNaN(d.getTime()) ? '' : d.toISOString().split('T')[0];
  }
  if (typeof val === 'object') {
    const obj = val as any;
    if (typeof obj.toDate === 'function') {
      const d = obj.toDate();
      return Number.isNaN(d.getTime()) ? '' : d.toISOString().split('T')[0];
    }
    if (typeof obj.seconds === 'number') {
      const d = new Date(obj.seconds * 1000);
      return Number.isNaN(d.getTime()) ? '' : d.toISOString().split('T')[0];
    }
  }
  return '';
};

const toEpochMs = (val: unknown): number => {
  if (!val) return Number.MAX_SAFE_INTEGER;
  if (typeof val === 'object' && val !== null) {
    const obj = val as any;
    if (typeof obj.toDate === 'function') {
      const ms = obj.toDate().getTime();
      return Number.isNaN(ms) ? Number.MAX_SAFE_INTEGER : ms;
    }
    if (typeof obj.seconds === 'number') return obj.seconds * 1000;
  }
  const ms = new Date(val as any).getTime();
  return Number.isNaN(ms) ? Number.MAX_SAFE_INTEGER : ms;
};

export const StudentManagement: React.FC = () => {
  const {
    students,
    competitions,
    results,
    deleteStudentAccount,
    deleteDuplicateStudentAccounts,
    updateStudentPassword,
    updateStudentByAdmin,
    adjustStudentPoints,
    language,
  } = useApp();
  const tr = (ta: string, si: string, en: string) =>
    language === 'ta' ? ta : language === 'si' ? si : en;
  const [searchTerm, setSearchTerm] = useState('');
  const [gradeFilter, setGradeFilter] = useState('all');
  const [duplicateFilter, setDuplicateFilter] = useState<'all' | 'any_dup' | 'email_dup' | 'phone_dup' | 'identity_dup'>('all');
  const [sortBy, setSortBy] = useState<'default' | 'points_desc' | 'referrals_desc' | 'awards_desc' | 'name'>('default');
  const [selectedStudent, setSelectedStudent] = useState<StudentUser | null>(null);
  const [studentToEdit, setStudentToEdit] = useState<StudentUser | null>(null);
  const [studentToDelete, setStudentToDelete] = useState<StudentUser | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [editSuccessToast, setEditSuccessToast] = useState<string | null>(null);
  const [deleteErrorToast, setDeleteErrorToast] = useState<string | null>(null);
  const [deleteModalError, setDeleteModalError] = useState<string | null>(null);
  const [fbAuthEmail, setFbAuthEmail] = useState<string | null>(
    () => auth.currentUser?.email?.toLowerCase() || null
  );

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      setFbAuthEmail(fbUser?.email?.toLowerCase() || null);
    });
    return () => unsub();
  }, []);

  const isFirebaseSuperAdminVerified = fbAuthEmail === 'freedomedupu@gmail.com';

  // Bulk table selection & Duplicate Cleanup Manager states
  const [selectedRowIds, setSelectedRowIds] = useState<Set<string>>(new Set());
  const [showBulkDeleteConfirm, setShowBulkDeleteConfirm] = useState(false);
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);
  const [isDupModalOpen, setIsDupModalOpen] = useState(false);
  const [dupRemovalSelectedIds, setDupRemovalSelectedIds] = useState<Set<string>>(new Set());
  const [dupKeepOverrides, setDupKeepOverrides] = useState<Record<string, string>>({});
  const [dupModalConfirming, setDupModalConfirming] = useState(false);

  // Pagination states for high-performance rendering of any number of candidates
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);

  // Automatically reset to page 1 whenever any search or filter criteria changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, gradeFilter, duplicateFilter, sortBy, pageSize]);

  // Password change state in modal
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [passwordChangeToast, setPasswordChangeToast] = useState<string | null>(null);
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  // Bonus points adjustment state
  const [customPointsInput, setCustomPointsInput] = useState('');
  const [pointsReason, setPointsReason] = useState('');
  const [pointAdjustToast, setPointAdjustToast] = useState<string | null>(null);
  const [isAdjustingPoints, setIsAdjustingPoints] = useState(false);

  // Add New Student modal state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isCreatingStudent, setIsCreatingStudent] = useState(false);
  const [addStudentError, setAddStudentError] = useState<string | null>(null);
  const [addForm, setAddForm] = useState({
    fullName: '',
    studentId: '',
    username: '',
    email: '',
    phone: '',
    grade: 'Grade 10',
    school: '',
    district: 'Jaffna',
    password: '',
  });

  const openAddStudentModal = () => {
    const randNum = Math.floor(1000 + Math.random() * 9000);
    setAddForm({
      fullName: '',
      studentId: `STU-2026-${randNum}`,
      username: '',
      email: '',
      phone: '',
      grade: 'Grade 10',
      school: '',
      district: 'Jaffna',
      password: `HNC@${Math.floor(1000 + Math.random() * 9000)}`,
    });
    setAddStudentError(null);
    setIsAddModalOpen(true);
  };

  const fillSampleStudentForm = () => {
    const suffix = Math.floor(100 + Math.random() * 900);
    setAddForm({
      fullName: `${tr('மாதிரி மாணவர்', 'නියැදි ශිෂ්‍ය', 'Demo Candidate')} ${suffix}`,
      studentId: `STU-2026-${1000 + suffix}`,
      username: `demo_student_${suffix}`,
      email: `demo.student.${suffix}@example.com`,
      phone: `+94 77 ${Math.floor(100 + Math.random() * 900)} ${Math.floor(1000 + Math.random() * 9000)}`,
      grade: 'Grade 10',
      school: tr('யாழ்ப்பாணம் இந்துக் கல்லூரி', 'යාපනය හින්දු විද්‍යාලය', 'Jaffna Hindu College'),
      district: 'Jaffna',
      password: `HNC@${suffix}9`,
    });
    setAddStudentError(null);
  };

  const handleCreateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddStudentError(null);
    const fullName = addForm.fullName.trim();
    const studentId = addForm.studentId.trim();
    const username = addForm.username.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
    const email = addForm.email.trim();
    const school = addForm.school.trim();
    const password = addForm.password.trim();

    if (!fullName || !studentId || username.length < 3 || !email || !school || password.length < 4) {
      setAddStudentError(
        tr(
          'பெயர், மாணவர் எண், பயனர்பெயர் (குறைந்தது 3 எழுத்துகள்), மின்னஞ்சல், பாடசாலை மற்றும் கடவுச்சொல் (குறைந்தது 4 எழுத்துகள்) ஆகியவற்றைச் சரியாக நிரப்பவும்.',
          'නම, ශිෂ්‍ය අංකය, පරිශීලක නාමය (අවම අකුරු 3), විද්‍යුත් තැපෑල, පාසල සහ මුරපදය (අවම අකුරු 4) නිවැරදිව සම්පූර්ණ කරන්න.',
          'Please complete Name, Student ID, Username (min 3 chars), Email, School, and Password (min 4 chars).'
        )
      );
      return;
    }

    setIsCreatingStudent(true);
    try {
      await registerStudentAccount({
        fullName,
        studentId,
        username,
        email,
        phone: addForm.phone.trim(),
        grade: addForm.grade,
        school,
        district: addForm.district,
        password,
        skipFirebaseAuthSignIn: true,
      });
      setIsAddModalOpen(false);
      setEditSuccessToast(
        tr(
          `"${fullName}" (${studentId}) புதிய மாணவர் வெற்றிகரமாக சேர்க்கப்பட்டார்!`,
          `"${fullName}" (${studentId}) ශිෂ්‍යයා සාර්ථකව ලියාපදිංචි කරන ලදී!`,
          `Student "${fullName}" (${studentId}) registered successfully!`
        )
      );
      setTimeout(() => setEditSuccessToast(null), 4500);
    } catch (err: any) {
      setAddStudentError(err?.message || tr('மாணவரைச் சேர்க்க முடியவில்லை.', 'ශිෂ්‍යයා එක් කිරීමට අසමත් විය.', 'Failed to add student.'));
    } finally {
      setIsCreatingStudent(false);
    }
  };

  const handleCopyText = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleSaveStudentEdit = async (
    studentUid: string,
    updatedData: any
  ) => {
    await updateStudentByAdmin(studentUid, updatedData);
    setEditSuccessToast(
      tr(
        'மாணவர் விபரங்கள் வெற்றிகரமாகப் புதுப்பிக்கப்பட்டன!',
        'ශිෂ්‍ය තොරතුරු සාර්ථකව යාවත්කාලීන කරන ලදී!',
        'Student details updated successfully!'
      )
    );
    setTimeout(() => setEditSuccessToast(null), 4000);

    if (
      selectedStudent &&
      (selectedStudent.id === studentUid || selectedStudent.studentId === studentUid)
    ) {
      setSelectedStudent((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          name: updatedData.fullName || prev.name,
          fullName: updatedData.fullName || prev.fullName,
          studentId: updatedData.studentId || prev.studentId,
          username: updatedData.username || prev.username,
          institution: updatedData.school || prev.institution,
          school: updatedData.school || prev.school,
          gradeLevel: updatedData.grade || prev.gradeLevel,
          grade: updatedData.grade || prev.grade,
          district: updatedData.district || prev.district,
          address: updatedData.address || prev.address,
          dateOfBirth: updatedData.dateOfBirth || prev.dateOfBirth,
          guardianName: updatedData.guardianName || prev.guardianName,
          phone: updatedData.phone || prev.phone,
          status: updatedData.status || prev.status,
          referralPoints:
            updatedData.referralPoints !== undefined
              ? updatedData.referralPoints
              : prev.referralPoints,
          referralCode: updatedData.referralCode || prev.referralCode,
        };
      });
    }
  };

  const handleUpdateStudentPassword = async () => {
    if (!selectedStudent || !newPasswordInput.trim()) return;
    if (newPasswordInput.trim().length < 4) {
      setPasswordChangeToast(
        tr(
          'கடவுச்சொல் குறைந்தது 4 எழுத்துக்கள் இருக்க வேண்டும்.',
          'මුරපදය අවම වශයෙන් අකුරු 4ක් විය යුතුය.',
          'Password must be at least 4 characters.'
        )
      );
      return;
    }

    setIsChangingPassword(true);
    try {
      await updateStudentPassword(selectedStudent.id, newPasswordInput.trim());
      setSelectedStudent({
        ...selectedStudent,
        initialPassword: newPasswordInput.trim(),
      });
      setPasswordChangeToast(
        tr(
          'கடவுச்சொல் வெற்றிகரமாக மாற்றப்பட்டது!',
          'මුරපදය සාර්ථකව යාවත්කාලීන කරන ලදී!',
          'Password updated successfully!'
        )
      );
      setNewPasswordInput('');
      setTimeout(() => setPasswordChangeToast(null), 3500);
    } catch (err: any) {
      console.error('Password change error:', err);
      setPasswordChangeToast(err.message || tr('கடவுச்சொல்லைப் புதுப்பிக்க முடியவில்லை', 'මුරපදය යාවත්කාලීන කිරීමට අසමත් විය', 'Failed to update password'));
    } finally {
      setIsChangingPassword(false);
    }
  };

  const totalCirculatingPoints = students.reduce(
    (acc, s) => acc + (s?.referralPoints !== undefined && !Number.isNaN(Number(s.referralPoints)) ? Number(s.referralPoints) : 25),
    0
  );
  const totalReferralsCount = students.reduce((acc, s) => acc + (Number(s?.totalReferrals) || 0), 0);

  const handleAdjustPoints = async (studentId: string, delta: number, reason?: string) => {
    setIsAdjustingPoints(true);
    try {
      const newPts = await adjustStudentPoints(studentId, delta, reason);
      if (selectedStudent && selectedStudent.id === studentId) {
        setSelectedStudent({
          ...selectedStudent,
          referralPoints: newPts,
        });
      }
      setPointAdjustToast(
        language === 'ta'
          ? `புள்ளிகள் வெற்றிகரமாக மாற்றப்பட்டன! தற்போதைய இருப்பு: ${newPts} pts`
          : language === 'si'
          ? `ලකුණු යාවත්කාලීන කරන ලදී! නව ශේෂය: ${newPts} pts`
          : `Points adjusted successfully! Current balance: ${newPts} pts`
      );
      setTimeout(() => setPointAdjustToast(null), 3500);
      setCustomPointsInput('');
      setPointsReason('');
    } catch (err) {
      console.error('Failed to adjust points:', err);
    } finally {
      setIsAdjustingPoints(false);
    }
  };

  const formatAuthOrDeleteError = (err: any): string => {
    const code = err?.code || '';
    const rawMsg = err?.message || '';
    const currentHost = typeof window !== 'undefined' ? window.location.hostname : '';
    if (code === 'auth/unauthorized-domain' || rawMsg.includes('unauthorized-domain')) {
      return tr(
        `இந்த இணைய முகவரி (${currentHost}) Firebase Authorized Domains-இல் சேர்க்கப்படவில்லை. Firebase Console → Authentication → Settings → Authorized domains-இல் "${currentHost}" ஐச் சேர்க்கவும்.`,
        `මෙම වෙබ් ලිපිනය (${currentHost}) Firebase Authorized Domains හි එක් කර නැත. Firebase Console → Authentication → Settings → Authorized domains හි "${currentHost}" එක් කර නැවත උත්සාහ කරන්න.`,
        `Domain "${currentHost}" is not authorized in Firebase Console (Authentication → Settings → Authorized domains). Add "${currentHost}" and retry.`
      );
    }
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      return tr(
        'Google சரிபார்ப்பு ரத்து செய்யப்பட்டது. மாணவரை நீக்க freedomedupu@gmail.com கணக்கில் Google சரிபார்ப்பை முடிக்கவும்.',
        'Google සත්‍යාපන කවුළුව වසා දමන ලදී. ශිෂ්‍ය ලියාපදිංචි කිරීම් ඉවත් කිරීමට freedomedupu@gmail.com ලෙස Google පුරනය සම්පූර්ණ කරන්න.',
        'Google verification popup was closed. Please complete Google Sign-In as freedomedupu@gmail.com to delete student registrations.'
      );
    }
    if (code === 'auth/popup-blocked') {
      return tr(
        'உலாவி popup சாளரத்தைத் தடுத்துள்ளது. Popup-ஐ அனுமதித்து மீண்டும் முயற்சிக்கவும்.',
        'බ්‍රවුසරය Google පුරන popup කවුළුව අවහිර කර ඇත. මෙම අඩවිය සඳහා popups වලට ඉඩ දී නැවත උත්සාහ කරන්න.',
        'Browser blocked the Google sign-in popup. Allow popups for this site and click Retry.'
      );
    }
    return rawMsg || tr('மாணவர் கணக்கை நீக்க முடியவில்லை.', 'ශිෂ්‍ය ගිණුම ඉවත් කිරීමට අසමත් විය.', 'Failed to delete student account.');
  };

  const handleDeleteStudent = async () => {
    if (!studentToDelete) return;
    setIsDeleting(true);
    setDeleteErrorToast(null);
    setDeleteModalError(null);
    try {
      // Ensure Firebase Auth session holds Super Admin token before Firestore delete
      if (!auth.currentUser || auth.currentUser.email?.toLowerCase() !== 'freedomedupu@gmail.com') {
        await signInSuperAdminWithGoogle({ preserveExistingSessionUid: true });
      }
      await deleteStudentAccount(studentToDelete.id);
      if (selectedStudent?.id === studentToDelete.id) {
        setSelectedStudent(null);
      }
      setSelectedRowIds((prev) => {
        const next = new Set(prev);
        next.delete(studentToDelete.id);
        return next;
      });
      setDupRemovalSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(studentToDelete.id);
        return next;
      });
      setEditSuccessToast(
        tr(
          `"${studentToDelete.name}" பதிவு வெற்றிகரமாக நீக்கப்பட்டது.`,
          `"${studentToDelete.name}" ලියාපදිංචිය සාර්ථකව ඉවත් කරන ලදී.`,
          `Removed registration for "${studentToDelete.name}".`
        )
      );
      setTimeout(() => setEditSuccessToast(null), 4000);
      setStudentToDelete(null);
      setDeleteModalError(null);
    } catch (err: any) {
      console.warn('Student delete requires Super Admin verification:', err?.message || err);
      const msg = formatAuthOrDeleteError(err);
      setDeleteModalError(msg);
      setDeleteErrorToast(msg);
    } finally {
      setIsDeleting(false);
    }
  };

  // Pre-index exam results and honors by student identifiers for instant O(1) lookups
  const studentResultsStatsMap = useMemo(() => {
    const map = new Map<string, { examCount: number; medalsWon: number; avgPct: number }>();

    results.forEach((r) => {
      if (!r) return;
      const keys: string[] = [];
      const rSid = safeStr(r.studentId).trim();
      const rName = safeStr(r.studentName).toLowerCase().trim();
      if (rSid) keys.push(rSid);
      if (rName) keys.push(rName);

      const isMedal = r.award && r.award !== 'Participation';
      const pct = Number(r.percentile || r.score) || 0;

      keys.forEach((key) => {
        const existing = map.get(key) || ({ examCount: 0, medalsWon: 0, totalPct: 0 } as any);
        existing.examCount += 1;
        if (isMedal) existing.medalsWon += 1;
        existing.totalPct = (existing.totalPct || 0) + pct;
        existing.avgPct = Math.round(existing.totalPct / existing.examCount);
        map.set(key, existing);
      });
    });

    return map;
  }, [results]);

  // Pre-calculate duplicate maps & clustered duplicate groups
  const {
    emailMap,
    phoneMap,
    identityMap,
    studentIdDupMap,
    usernameDupMap,
    duplicateStudentsCount,
    emailDupCount,
    phoneDupCount,
    identityDupCount,
    duplicateGroups,
    totalExtraDuplicatesCount,
  } = useMemo(() => {
    const eMap = new Map<string, string[]>();
    const pMap = new Map<string, string[]>();
    const idnMap = new Map<string, string[]>();
    const sidMap = new Map<string, string[]>();
    const usrMap = new Map<string, string[]>();

    const normalizeName = (name?: unknown) =>
      safeStr(name).trim().toLowerCase().replace(/\s+/g, ' ');

    students.forEach((s) => {
      if (!s || !s.id) return;
      const emailStr = safeStr(s.email).trim();
      if (emailStr) {
        const normEmail = emailStr.toLowerCase();
        const list = eMap.get(normEmail) || [];
        list.push(s.id);
        eMap.set(normEmail, list);
      }

      const phoneStr = safeStr(s.phone).trim();
      if (phoneStr) {
        const digits = phoneStr.replace(/\D/g, '');
        if (digits.length >= 7) {
          const normPhone = digits.length >= 9 ? digits.slice(-9) : digits;
          const list = pMap.get(normPhone) || [];
          list.push(s.id);
          pMap.set(normPhone, list);
        }
      }

      const normName = normalizeName(s.name);
      const normGrade = safeStr(s.gradeLevel).trim().toLowerCase();
      if (normName && normGrade) {
        const identityKey = `${normName}|${normGrade}`;
        const list = idnMap.get(identityKey) || [];
        list.push(s.id);
        idnMap.set(identityKey, list);
      }

      const sidStr = safeStr(s.studentId).trim();
      if (sidStr) {
        const normSid = sidStr.toUpperCase();
        const list = sidMap.get(normSid) || [];
        list.push(s.id);
        sidMap.set(normSid, list);
      }

      const usrStr = safeStr(s.username).trim();
      if (usrStr) {
        const normUsr = usrStr.toLowerCase();
        const list = usrMap.get(normUsr) || [];
        list.push(s.id);
        usrMap.set(normUsr, list);
      }
    });

    let dupTotal = 0;
    let eDupTotal = 0;
    let pDupTotal = 0;
    let idnDupTotal = 0;

    students.forEach((s) => {
      if (!s || !s.id) return;
      let isEmailDup = false;
      let isPhoneDup = false;
      let isIdentityDup = false;

      const emailStr = safeStr(s.email).trim();
      if (emailStr) {
        const list = eMap.get(emailStr.toLowerCase());
        if (list && list.length > 1) {
          isEmailDup = true;
          eDupTotal++;
        }
      }

      const phoneStr = safeStr(s.phone).trim();
      if (phoneStr) {
        const digits = phoneStr.replace(/\D/g, '');
        if (digits.length >= 7) {
          const normPhone = digits.length >= 9 ? digits.slice(-9) : digits;
          const list = pMap.get(normPhone);
          if (list && list.length > 1) {
            isPhoneDup = true;
            pDupTotal++;
          }
        }
      }

      const normName = normalizeName(s.name);
      const normGrade = safeStr(s.gradeLevel).trim().toLowerCase();
      if (normName && normGrade) {
        const list = idnMap.get(`${normName}|${normGrade}`);
        if (list && list.length > 1) {
          isIdentityDup = true;
          idnDupTotal++;
        }
      }

      const sidStr = safeStr(s.studentId).trim();
      const usrStr = safeStr(s.username).trim();
      const sidDup = sidStr ? (sidMap.get(sidStr.toUpperCase())?.length || 0) > 1 : false;
      const usrDup = usrStr ? (usrMap.get(usrStr.toLowerCase())?.length || 0) > 1 : false;

      if (isEmailDup || isPhoneDup || isIdentityDup || sidDup || usrDup) {
        dupTotal++;
      }
    });

    // Build connected duplicate clusters via Union-Find (cycle & missing-key safe)
    const parent = new Map<string, string>();
    students.forEach((s) => {
      if (s && s.id) parent.set(s.id, s.id);
    });

    const find = (x: string): string => {
      if (!parent.has(x)) parent.set(x, x);
      let curr = x;
      let steps = 0;
      const limit = parent.size + 1;
      while (parent.has(curr) && parent.get(curr) !== curr && steps < limit) {
        const next = parent.get(curr);
        if (!next || next === curr) break;
        curr = next;
        steps++;
      }
      return curr;
    };
    const union = (a: string, b: string) => {
      const ra = find(a);
      const rb = find(b);
      if (ra !== rb) parent.set(rb, ra);
    };

    const connectBuckets = (map: Map<string, string[]>) => {
      map.forEach((ids) => {
        if (ids.length > 1) {
          for (let i = 1; i < ids.length; i++) {
            union(ids[0], ids[i]);
          }
        }
      });
    };

    connectBuckets(eMap);
    connectBuckets(pMap);
    connectBuckets(idnMap);
    connectBuckets(sidMap);
    connectBuckets(usrMap);

    const clustersMap = new Map<string, StudentUser[]>();
    students.forEach((s) => {
      if (!s || !s.id) return;
      const root = find(s.id);
      const arr = clustersMap.get(root) || [];
      arr.push(s);
      clustersMap.set(root, arr);
    });

    const studentScore = (std: StudentUser) => {
      const resStats =
        studentResultsStatsMap.get(safeStr(std.id)) ||
        studentResultsStatsMap.get(safeStr(std.studentId)) ||
        { examCount: 0, medalsWon: 0, avgPct: 0 };
      const pts = std.referralPoints !== undefined ? Number(std.referralPoints) || 0 : 0;
      const activeScore = std.status === 'active' ? 500 : 0;
      const createdTs = toEpochMs(std.createdAt);
      return {
        primaryScore: resStats.examCount * 10000 + activeScore + pts + (Number(std.totalReferrals) || 0) * 50,
        createdTs,
      };
    };

    const groups: Array<{
      groupId: string;
      members: StudentUser[];
      recommendedKeepId: string;
      reasons: string[];
      isLikelySameStudent: boolean;
      matchSummary: string;
    }> = [];

    let extraCount = 0;

    clustersMap.forEach((members, root) => {
      if (members.length <= 1) return;

      // Sort members so best/primary candidate appears first
      const sorted = [...members].sort((a, b) => {
        const sa = studentScore(a);
        const sb = studentScore(b);
        if (sb.primaryScore !== sa.primaryScore) return sb.primaryScore - sa.primaryScore;
        return sa.createdTs - sb.createdTs;
      });

      const emails = new Set(members.map((m) => safeStr(m.email).trim().toLowerCase()).filter(Boolean));
      const phones = new Set(
        members
          .map((m) => {
            const d = safeStr(m.phone).replace(/\D/g, '');
            return d.length >= 7 ? (d.length >= 9 ? d.slice(-9) : d) : '';
          })
          .filter(Boolean)
      );
      const names = new Set(members.map((m) => normalizeName(m.name)).filter(Boolean));
      const identKeys = new Set(
        members.map((m) => `${normalizeName(m.name)}|${safeStr(m.gradeLevel).trim().toLowerCase()}`).filter((k) => !k.startsWith('|'))
      );
      const sids = new Set(members.map((m) => safeStr(m.studentId).trim().toUpperCase()).filter(Boolean));
      const usrs = new Set(members.map((m) => safeStr(m.username).trim().toLowerCase()).filter(Boolean));

      const reasons: string[] = [];
      if (identKeys.size < members.length) reasons.push('Same Name & Grade');
      else if (names.size < members.length) reasons.push('Same Name');
      if (emails.size < members.length) reasons.push('Shared Email');
      if (phones.size < members.length) reasons.push('Shared Phone');
      if (sids.size < members.length) reasons.push('Duplicate Student ID');
      if (usrs.size < members.length) reasons.push('Duplicate Username');

      const isLikelySameStudent =
        identKeys.size < members.length ||
        names.size < members.length ||
        sids.size < members.length ||
        usrs.size < members.length;

      const sampleEmail = safeStr(members.find((m) => safeStr(m.email))?.email);
      const samplePhone = safeStr(members.find((m) => safeStr(m.phone))?.phone);
      const primary = sorted[0];
      const primaryName = safeStr(primary?.name) || 'Candidate';
      const primaryGrade = safeStr(primary?.gradeLevel);
      const matchSummary =
        reasons.includes('Same Name & Grade')
          ? `${primaryName}${primaryGrade ? ` (${primaryGrade})` : ''}`
          : reasons.includes('Shared Email')
          ? sampleEmail || primaryName
          : reasons.includes('Shared Phone')
          ? samplePhone || primaryName
          : primaryName;

      extraCount += sorted.length - 1;
      groups.push({
        groupId: root,
        members: sorted,
        recommendedKeepId: primary.id,
        reasons: reasons.length > 0 ? reasons : ['Matching Details'],
        isLikelySameStudent,
        matchSummary,
      });
    });

    // Sort likely same-student duplicates to the top
    groups.sort((a, b) => Number(b.isLikelySameStudent) - Number(a.isLikelySameStudent));

    return {
      emailMap: eMap,
      phoneMap: pMap,
      identityMap: idnMap,
      studentIdDupMap: sidMap,
      usernameDupMap: usrMap,
      duplicateStudentsCount: dupTotal,
      emailDupCount: eDupTotal,
      phoneDupCount: pDupTotal,
      identityDupCount: idnDupTotal,
      duplicateGroups: groups,
      totalExtraDuplicatesCount: extraCount,
    };
  }, [students, studentResultsStatsMap]);

  const getDuplicateStatus = (std: StudentUser) => {
    let isEmailDup = false;
    let emailClashCount = 0;
    const emailStr = safeStr(std?.email).trim();
    if (emailStr) {
      const normEmail = emailStr.toLowerCase();
      const list = emailMap.get(normEmail);
      if (list && list.length > 1) {
        isEmailDup = true;
        emailClashCount = list.length;
      }
    }

    let isPhoneDup = false;
    let phoneClashCount = 0;
    const phoneStr = safeStr(std?.phone).trim();
    if (phoneStr) {
      const digits = phoneStr.replace(/\D/g, '');
      if (digits.length >= 7) {
        const normPhone = digits.length >= 9 ? digits.slice(-9) : digits;
        const list = phoneMap.get(normPhone);
        if (list && list.length > 1) {
          isPhoneDup = true;
          phoneClashCount = list.length;
        }
      }
    }

    let isIdentityDup = false;
    let identityClashCount = 0;
    const normName = safeStr(std?.name).trim().toLowerCase().replace(/\s+/g, ' ');
    const normGrade = safeStr(std?.gradeLevel).trim().toLowerCase();
    if (normName && normGrade) {
      const list = identityMap.get(`${normName}|${normGrade}`);
      if (list && list.length > 1) {
        isIdentityDup = true;
        identityClashCount = list.length;
      }
    }

    const sidStr = safeStr(std?.studentId).trim();
    const usrStr = safeStr(std?.username).trim();
    const isStudentIdDup = sidStr ? (studentIdDupMap.get(sidStr.toUpperCase())?.length || 0) > 1 : false;
    const isUsernameDup = usrStr ? (usernameDupMap.get(usrStr.toLowerCase())?.length || 0) > 1 : false;

    return {
      isEmailDup,
      emailClashCount,
      isPhoneDup,
      phoneClashCount,
      isIdentityDup,
      identityClashCount,
      isStudentIdDup,
      isUsernameDup,
      isAnyDup: isEmailDup || isPhoneDup || isIdentityDup || isStudentIdDup || isUsernameDup,
    };
  };

  // Open Duplicate Removal Manager Modal and pre-select exact same-student duplicates
  const openDuplicateRemovalModal = (preselectMode: 'exact_only' | 'all_extras' = 'exact_only') => {
    const initialSelected = new Set<string>();
    const initialKeeps: Record<string, string> = {};

    duplicateGroups.forEach((grp) => {
      const keepId = dupKeepOverrides[grp.groupId] && grp.members.some((m) => m.id === dupKeepOverrides[grp.groupId])
        ? dupKeepOverrides[grp.groupId]
        : grp.recommendedKeepId;
      initialKeeps[grp.groupId] = keepId;

      if (preselectMode === 'all_extras' || grp.isLikelySameStudent) {
        grp.members.forEach((m) => {
          if (m.id !== keepId) {
            initialSelected.add(m.id);
          }
        });
      }
    });

    setDupKeepOverrides(initialKeeps);
    setDupRemovalSelectedIds(initialSelected);
    setDupModalConfirming(false);
    setIsDupModalOpen(true);
  };

  const handleAutoSelectDuplicatesInModal = (mode: 'exact_only' | 'all_extras') => {
    const next = new Set<string>();
    duplicateGroups.forEach((grp) => {
      const keepId = dupKeepOverrides[grp.groupId] || grp.recommendedKeepId;
      if (mode === 'all_extras' || grp.isLikelySameStudent) {
        grp.members.forEach((m) => {
          if (m.id !== keepId) {
            next.add(m.id);
          }
        });
      }
    });
    setDupRemovalSelectedIds(next);
    setDupModalConfirming(false);
  };

  const handleSetPrimaryKeepForGroup = (groupId: string, keepStudentId: string) => {
    setDupKeepOverrides((prev) => ({ ...prev, [groupId]: keepStudentId }));
    setDupRemovalSelectedIds((prev) => {
      const next = new Set(prev);
      next.delete(keepStudentId);
      const grp = duplicateGroups.find((g) => g.groupId === groupId);
      if (grp && grp.isLikelySameStudent) {
        grp.members.forEach((m) => {
          if (m.id !== keepStudentId) next.add(m.id);
        });
      }
      return next;
    });
    setDupModalConfirming(false);
  };

  const handleConfirmBulkRemove = async (uidsToRemove: string[], closeDupModalAfter = false) => {
    if (uidsToRemove.length === 0) return;
    setIsBulkDeleting(true);
    setDeleteErrorToast(null);
    setDeleteModalError(null);
    try {
      // Ensure Firebase Auth session holds Super Admin token before bulk Firestore delete
      if (!auth.currentUser || auth.currentUser.email?.toLowerCase() !== 'freedomedupu@gmail.com') {
        await signInSuperAdminWithGoogle({ preserveExistingSessionUid: true });
      }
      const res = await deleteDuplicateStudentAccounts(uidsToRemove);
      if (res.deletedCount > 0) {
        setEditSuccessToast(
          tr(
            `${res.deletedCount} நகல் மாணவர் பதிவுகள் வெற்றிகரமாக நீக்கப்பட்டன!`,
            `අනුපිටපත් ශිෂ්‍ය ලියාපදිංචි ${res.deletedCount}ක් සාර්ථකව ඉවත් කරන ලදී!`,
            `Successfully removed ${res.deletedCount} duplicate student registration(s)!`
          )
        );
        setTimeout(() => setEditSuccessToast(null), 5000);
      }
      if (res.failedCount > 0) {
        const msg =
          res.error ||
          tr(
            `${res.failedCount} கணக்குகளை நீக்க முடியவில்லை. Super Admin அனுமதியைச் சரிபார்க்கவும்.`,
            `ගිණුම් ${res.failedCount}ක් ඉවත් කළ නොහැකි විය. Super Admin අවසරයන් පරීක්ෂා කරන්න.`,
            `Could not remove ${res.failedCount} account(s). Please verify Super Admin permissions.`
          );
        setDeleteErrorToast(msg);
        setDeleteModalError(msg);
      }
      setSelectedRowIds((prev) => {
        const next = new Set(prev);
        uidsToRemove.forEach((id) => next.delete(id));
        return next;
      });
      setDupRemovalSelectedIds((prev) => {
        const next = new Set(prev);
        uidsToRemove.forEach((id) => next.delete(id));
        return next;
      });
      if (res.failedCount === 0) {
        setShowBulkDeleteConfirm(false);
        setDupModalConfirming(false);
        if (closeDupModalAfter) {
          setIsDupModalOpen(false);
        }
      }
    } catch (err: any) {
      const msg = formatAuthOrDeleteError(err);
      setDeleteModalError(msg);
      setDeleteErrorToast(msg);
    } finally {
      setIsBulkDeleting(false);
    }
  };

  const filteredStudents = useMemo(() => {
    return students
      .filter((std) => {
        if (!std) return false;
        const dup = getDuplicateStatus(std);

        // Apply duplicate filtering
        if (duplicateFilter === 'any_dup' && !dup.isAnyDup) return false;
        if (duplicateFilter === 'email_dup' && !dup.isEmailDup) return false;
        if (duplicateFilter === 'phone_dup' && !dup.isPhoneDup) return false;
        if (duplicateFilter === 'identity_dup' && !dup.isIdentityDup) return false;

        const term = searchTerm.toLowerCase().trim();
        if (!term && gradeFilter === 'all') return true;

        const matchesSearch =
          !term ||
          safeStr(std.name).toLowerCase().includes(term) ||
          safeStr(std.studentId).toLowerCase().includes(term) ||
          safeStr(std.username).toLowerCase().includes(term) ||
          safeStr(std.district).toLowerCase().includes(term) ||
          safeStr(std.institution).toLowerCase().includes(term) ||
          safeStr(std.email).toLowerCase().includes(term) ||
          safeStr(std.phone).toLowerCase().includes(term) ||
          safeStr(std.referralCode).toLowerCase().includes(term);

        const matchesGrade =
          gradeFilter === 'all' ? true : safeStr(std.gradeLevel).includes(gradeFilter);

        return matchesSearch && matchesGrade;
      })
      .sort((a, b) => {
        // If filtering by duplicates, group identical emails, phones, or names directly adjacent to each other!
        if (duplicateFilter !== 'all') {
          const aVal =
            duplicateFilter === 'email_dup'
              ? safeStr(a.email).toLowerCase()
              : duplicateFilter === 'phone_dup'
              ? (safeStr(a.phone) || safeStr(a.email)).toLowerCase()
              : duplicateFilter === 'identity_dup'
              ? safeStr(a.name).toLowerCase()
              : (safeStr(a.email) || safeStr(a.phone) || safeStr(a.name)).toLowerCase();
          const bVal =
            duplicateFilter === 'email_dup'
              ? safeStr(b.email).toLowerCase()
              : duplicateFilter === 'phone_dup'
              ? (safeStr(b.phone) || safeStr(b.email)).toLowerCase()
              : duplicateFilter === 'identity_dup'
              ? safeStr(b.name).toLowerCase()
              : (safeStr(b.email) || safeStr(b.phone) || safeStr(b.name)).toLowerCase();
          if (aVal !== bVal) return aVal.localeCompare(bVal);
        }

        if (sortBy === 'points_desc') {
          const ptsA = a.referralPoints !== undefined ? Number(a.referralPoints) || 0 : 25;
          const ptsB = b.referralPoints !== undefined ? Number(b.referralPoints) || 0 : 25;
          return ptsB - ptsA;
        }
        if (sortBy === 'referrals_desc') {
          return (Number(b.totalReferrals) || 0) - (Number(a.totalReferrals) || 0);
        }
        if (sortBy === 'awards_desc') {
          return (Number(b.awardsCount) || 0) - (Number(a.awardsCount) || 0);
        }
        if (sortBy === 'name') {
          return safeStr(a.name).localeCompare(safeStr(b.name));
        }
        return 0;
      });
  }, [students, duplicateFilter, searchTerm, gradeFilter, sortBy, emailMap, phoneMap, identityMap, studentIdDupMap, usernameDupMap]);

  // Compute pagination slices
  const totalPages = Math.max(1, Math.ceil(filteredStudents.length / pageSize));
  const paginatedStudents = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredStudents.slice(startIndex, startIndex + pageSize);
  }, [filteredStudents, currentPage, pageSize]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-blue-700" />
            <span>
              {language === 'ta'
                ? 'மாணவர் முகாமைத்துவம் & புள்ளிகள்'
                : language === 'si'
                ? 'ශිෂ්‍ය කළමනාකරණය සහ ලකුණු'
                : 'Student Management & Points Oversight'}
            </span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {language === 'ta'
              ? 'மாணவர் பதிவுகள், மொத்த வெகுமதி புள்ளிகள், பரிந்துரை புள்ளிவிவரங்கள் மற்றும் கல்வி சான்றளிப்பு.'
              : language === 'si'
              ? 'ශිෂ්‍ය ලියාපදිංචි කිරීම්, මුළු ත්‍යාග ලකුණු, යොමු දත්ත සහ සහතික කිරීම.'
              : 'Institutional verification, student total points balance, referral rewards stats, and academic dossiers.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            id="btn-add-student"
            type="button"
            onClick={openAddStudentModal}
            className="text-xs font-bold px-3.5 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white border border-blue-800 flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>{tr('+ புதிய மாணவர்', '+ නව ශිෂ්‍යයෙක්', '+ Add Student')}</span>
          </button>

          <span className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-blue-50 text-blue-800 border border-blue-200">
            {tr('மொத்த மாணவர்கள்: ', 'මුළු අපේක්ෂකයින්: ', 'Total Candidates: ')}
            <span className="font-bold">{students.length}</span>
          </span>

          {/* Duplicates Alert Quick Toggle */}
          <button
            type="button"
            onClick={() => setDuplicateFilter(duplicateFilter === 'all' ? 'any_dup' : 'all')}
            className={`text-xs font-bold px-3 py-1.5 rounded-lg border flex items-center gap-1.5 transition-all shadow-2xs ${
              duplicateStudentsCount > 0
                ? duplicateFilter !== 'all'
                  ? 'bg-rose-600 text-white border-rose-700 shadow-md ring-2 ring-rose-400'
                  : 'bg-rose-50 text-rose-800 border-rose-300 hover:bg-rose-100'
                : 'bg-slate-50 text-slate-600 border-slate-200'
            }`}
            title={tr('நகல் பதிவு வடிகட்டியை மாற்று', 'අනුපිටපත් ලියාපදිංචි පෙරහන මාරු කරන්න', 'Toggle duplicate registrations filter')}
          >
            <AlertTriangle className={`w-3.5 h-3.5 ${duplicateFilter !== 'all' ? 'text-white' : duplicateStudentsCount > 0 ? 'text-rose-600' : 'text-slate-400'}`} />
            <span>
              {tr('நகல் பதிவுகள்: ', 'අනුපිටපත්: ', 'Duplicates: ')}
              <span className="font-extrabold">{duplicateStudentsCount}</span>
            </span>
          </button>

          {/* Dedicated Duplicate Registration Removal Manager Trigger */}
          <button
            id="btn-open-duplicate-cleanup"
            type="button"
            onClick={() => openDuplicateRemovalModal('exact_only')}
            className={`text-xs font-bold px-3 py-1.5 rounded-lg border flex items-center gap-1.5 transition-all shadow-2xs cursor-pointer ${
              totalExtraDuplicatesCount > 0
                ? 'bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-700 hover:to-red-700 text-white border-rose-700 shadow-sm'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
            title={tr(
              'நகல் மாணவர் பதிவுகளை ஆய்வு செய்து நீக்குக',
              'අනුපිටපත් ශිෂ්‍ය ලියාපදිංචි සමාලෝචනය කර ඉවත් කරන්න',
              'Review and remove duplicate student registrations'
            )}
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>
              {tr('நகல் பதிவுகளை நீக்கு', 'අනුපිටපත් ඉවත් කරන්න', 'Remove Duplicates')}
              {totalExtraDuplicatesCount > 0 ? ` (${totalExtraDuplicatesCount})` : ''}
            </span>
          </button>

          <span className="text-xs font-bold px-3 py-1.5 rounded-lg bg-amber-50 text-amber-900 border border-amber-300 flex items-center gap-1.5 shadow-2xs">
            <Coins className="w-4 h-4 text-amber-500 fill-amber-400" />
            <span>
              {tr('சுழற்சியில் உள்ள புள்ளிகள்: ', 'සංසරණයේ ඇති ලකුණු: ', 'Points Circulating: ')}
              <span className="font-extrabold text-amber-800">{totalCirculatingPoints.toLocaleString()} {tr('புள்ளிகள்', 'ලකුණු', 'pts')}</span>
            </span>
          </span>

          <span className="text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center gap-1">
            <Share2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>{totalReferralsCount} {tr('பரிந்துரைகள்', 'යොමු කිරීම්', 'Referrals')}</span>
          </span>
        </div>
      </div>

      {editSuccessToast && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-300 rounded-xl text-xs font-bold text-emerald-900 flex items-center justify-between shadow-2xs">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600" />
            <span>{editSuccessToast}</span>
          </div>
          <button
            onClick={() => setEditSuccessToast(null)}
            className="text-emerald-700 hover:text-emerald-900 text-xs font-semibold"
          >
            ✕
          </button>
        </div>
      )}

      {deleteErrorToast && (
        <div className="p-3.5 bg-red-50 border border-red-300 rounded-xl text-xs font-bold text-red-900 flex items-center justify-between shadow-2xs">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{deleteErrorToast}</span>
          </div>
          <button
            onClick={() => setDeleteErrorToast(null)}
            className="text-red-700 hover:text-red-900 text-xs font-semibold"
          >
            ✕
          </button>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs flex flex-col lg:flex-row items-center justify-between gap-3">
        <div className="relative w-full lg:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            id="search-student"
            type="text"
            placeholder={tr(
              'மாணவர் பெயர், ஐடி, பாடசாலை அல்லது பரிந்துரைக் குறியீடு...',
              'ශිෂ්‍ය නාමය, අංකය, පාසල හෝ යොමු කේතය සොයන්න...',
              'Search student name, ID, school, or referral code...'
            )}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto justify-end">
          <div className="flex items-center gap-1.5 text-xs text-slate-600">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-[11px] font-medium text-slate-500">
              {tr('வரிசைப்படுத்து:', 'පෙළගස්වන්න:', 'Sort By:')}
            </span>
            <select
              id="sort-student-by"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="default">{tr('இயல்புநிலை', 'පෙරනිමි', 'Default')}</option>
              <option value="points_desc">
                🪙 {tr('அதிக புள்ளிகள்', 'වැඩිම ලකුණු', 'Highest Points (Top Earners)')}
              </option>
              <option value="referrals_desc">
                👥 {tr('அதிக பரிந்துரைகள்', 'වැඩිම යොමු කිරීම්', 'Most Referrals')}
              </option>
              <option value="awards_desc">
                🏆 {tr('அதிக விருதுகள்', 'වැඩිම සම්මාන', 'Most Honors / Awards')}
              </option>
              <option value="name">🔤 {tr('பெயர் (A-Z)', 'නම (A-Z)', 'Name (A-Z)')}</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-xs text-slate-500 font-medium">{tr('தரம்:', 'ශ්‍රේණිය:', 'Grade:')}</span>
            <select
              id="filter-student-grade"
              value={gradeFilter}
              onChange={(e) => setGradeFilter(e.target.value)}
              className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="all">{tr('அனைத்து தரங்கள்', 'සියලුම ශ්‍රේණි', 'All Grades')}</option>
              <option value="10">{tr('தரம் 10', '10 ශ්‍රේණිය', 'Grade 10')}</option>
              <option value="11">{tr('தரம் 11', '11 ශ්‍රේණිය', 'Grade 11')}</option>
              <option value="12">{tr('தரம் 12', '12 ශ්‍රේණිය', 'Grade 12')}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Dedicated Duplicate Filtering Segmented Controls */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1 shrink-0">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span>{tr('நகல் வடிகட்டி:', 'අනුපිටපත් පෙරහන:', 'Duplicate Filter:')}</span>
          </span>

          <div className="inline-flex bg-white p-0.5 rounded-lg border border-slate-200 text-xs shadow-2xs flex-wrap">
            <button
              type="button"
              onClick={() => setDuplicateFilter('all')}
              className={`px-3 py-1 rounded-md font-semibold transition-all ${
                duplicateFilter === 'all'
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tr('அனைத்து மாணவர்கள்', 'සියලුම සිසුන්', 'All Students')} ({students.length})
            </button>

            <button
              type="button"
              onClick={() => setDuplicateFilter('any_dup')}
              className={`px-2.5 py-1 rounded-md font-bold transition-all flex items-center gap-1.5 ${
                duplicateFilter === 'any_dup'
                  ? 'bg-rose-600 text-white shadow-2xs'
                  : duplicateStudentsCount > 0
                  ? 'text-rose-700 hover:bg-rose-50'
                  : 'text-slate-400'
              }`}
            >
              <AlertTriangle className="w-3 h-3" />
              <span>{tr('அனைத்து நகல்கள்', 'සියලුම අනුපිටපත්', 'All Duplicates')}</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                duplicateFilter === 'any_dup' ? 'bg-white/25 text-white' : 'bg-rose-100 text-rose-800'
              }`}>
                {duplicateStudentsCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setDuplicateFilter('email_dup')}
              className={`px-2.5 py-1 rounded-md font-bold transition-all flex items-center gap-1.5 ${
                duplicateFilter === 'email_dup'
                  ? 'bg-amber-600 text-white shadow-2xs'
                  : emailDupCount > 0
                  ? 'text-amber-800 hover:bg-amber-50'
                  : 'text-slate-400'
              }`}
            >
              <Mail className="w-3 h-3" />
              <span>{tr('மின்னஞ்சல் நகல்', 'අනුපිටපත් විද්‍යුත් තැපැල්', 'Duplicate Emails')}</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                duplicateFilter === 'email_dup' ? 'bg-white/25 text-white' : 'bg-amber-100 text-amber-900'
              }`}>
                {emailDupCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setDuplicateFilter('phone_dup')}
              className={`px-2.5 py-1 rounded-md font-bold transition-all flex items-center gap-1.5 ${
                duplicateFilter === 'phone_dup'
                  ? 'bg-purple-600 text-white shadow-2xs'
                  : phoneDupCount > 0
                  ? 'text-purple-800 hover:bg-purple-50'
                  : 'text-slate-400'
              }`}
            >
              <Phone className="w-3 h-3" />
              <span>{tr('தொலைபேசி நகல்', 'අනුපිටපත් දුරකථන', 'Duplicate Phones')}</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                duplicateFilter === 'phone_dup' ? 'bg-white/25 text-white' : 'bg-purple-100 text-purple-900'
              }`}>
                {phoneDupCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setDuplicateFilter('identity_dup')}
              className={`px-2.5 py-1 rounded-md font-bold transition-all flex items-center gap-1.5 ${
                duplicateFilter === 'identity_dup'
                  ? 'bg-indigo-600 text-white shadow-2xs'
                  : identityDupCount > 0
                  ? 'text-indigo-800 hover:bg-indigo-50'
                  : 'text-slate-400'
              }`}
            >
              <User className="w-3 h-3" />
              <span>{tr('பெயர் & வகுப்பு நகல்', 'එකම නම සහ ශ්‍රේණිය', 'Same Name & Grade')}</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                duplicateFilter === 'identity_dup' ? 'bg-white/25 text-white' : 'bg-indigo-100 text-indigo-900'
              }`}>
                {identityDupCount}
              </span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {duplicateFilter !== 'all' && (
            <button
              type="button"
              onClick={() => setDuplicateFilter('all')}
              className="text-xs font-semibold text-rose-700 hover:text-rose-900 hover:underline flex items-center gap-1"
            >
              <span>✕ {tr('வடிகட்டியை மீட்டமை', 'පෙරහන ඉවත් කරන්න', 'Clear Filter')}</span>
            </button>
          )}
          {totalExtraDuplicatesCount > 0 && (
            <button
              type="button"
              onClick={() => openDuplicateRemovalModal('exact_only')}
              className="px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-2xs flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{tr('நகல்களை அகற்று', 'අනුපිටපත් පිරිසිදු කරන්න', 'Clean Up Duplicates')} ({totalExtraDuplicatesCount})</span>
            </button>
          )}
        </div>
      </div>

      {/* Duplicate Filter Guidance Alert Banner */}
      {duplicateFilter !== 'all' && (
        <div className="p-3.5 bg-rose-50/90 border-2 border-rose-300 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-rose-950 shadow-2xs animate-in fade-in">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-extrabold text-rose-900 block">
                {tr(
                  `நகல் பதிவுகள் வடிகட்டப்பட்டுள்ளன (${filteredStudents.length} மாணவர்கள் கண்டறியப்பட்டனர்)`,
                  `අනුපිටපත් පෙරහන සක්‍රීයයි (අපේක්ෂකයින් ${filteredStudents.length}ක් පෙන්වයි)`,
                  `Duplicate Filter Active (${filteredStudents.length} Candidates Displayed)`
                )}
              </span>
              <span className="text-[11px] text-rose-800 mt-0.5 block leading-relaxed">
                {tr(
                  'ஒரே மின்னஞ்சல், தொலைபேசி அல்லது பெயர்-வகுப்பைப் பகிர்ந்துகொள்ளும் மாணவர்கள் பக்கத்துப்பக்கமாக தொகுக்கப்பட்டுள்ளனர். தேர்ந்தெடுத்து மொத்தமாகவோ அல்லது ஒவ்வொன்றாகவோ நகல்களை நீக்கலாம்.',
                  'එකම විද්‍යුත් තැපෑල, දුරකථන අංකය හෝ නම සහ ශ්‍රේණිය බෙදා ගන්නා අපේක්ෂකයින් එකට පෙන්වා ඇත. තොග වශයෙන් ඉවත් කිරීමට හෝ ස්මාර්ට් මෙවලම භාවිතා කිරීමට තෝරන්න.',
                  'Candidates sharing identical emails, phone numbers, or name & grade are clustered together. Select checkboxes to bulk remove or open the Smart Duplicate Cleanup Tool.'
                )}
              </span>
            </div>
          </div>

          {duplicateGroups.length > 0 && (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => openDuplicateRemovalModal('exact_only')}
                className="px-3 py-1.5 text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-lg shadow-2xs flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{tr('ஸ்மார்ட் நகல் நீக்கம்', 'ස්මාර්ට් අනුපිටපත් ඉවත්කරණය', 'Smart Duplicate Remover')}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Bulk Selection Action Bar */}
      {selectedRowIds.size > 0 && (
        <div className="p-3 bg-slate-900 text-white rounded-xl flex flex-wrap items-center justify-between gap-3 shadow-md border border-slate-700 animate-in fade-in">
          <div className="flex items-center gap-2.5 text-xs">
            <span className="w-6 h-6 rounded-lg bg-rose-600 text-white font-black flex items-center justify-center">
              {selectedRowIds.size}
            </span>
            <span className="font-bold">
              {tr(
                `${selectedRowIds.size} மாணவர் பதிவுகள் தேர்ந்தெடுக்கப்பட்டுள்ளன`,
                `ලියාපදිංචි කිරීම් ${selectedRowIds.size}ක් තෝරා ඇත`,
                `${selectedRowIds.size} registration(s) selected`
              )}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedRowIds(new Set())}
              className="px-3 py-1.5 text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg border border-slate-700 transition-colors cursor-pointer"
            >
              {tr('தேர்வை நீக்கு', 'තේරීම ඉවත් කරන්න', 'Clear Selection')}
            </button>
            <button
              id="btn-bulk-remove-selected"
              type="button"
              onClick={() => setShowBulkDeleteConfirm(true)}
              className="px-3.5 py-1.5 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-sm flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>
                {tr(
                  `தேர்ந்தெடுத்தவற்றை நீக்கு (${selectedRowIds.size})`,
                  `තෝරාගත් ඒවා ඉවත් කරන්න (${selectedRowIds.size})`,
                  `Remove Selected (${selectedRowIds.size})`
                )}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Students Table with Total Points and Referral metrics */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="pl-4 pr-2 py-3.5 w-8">
                  <button
                    type="button"
                    onClick={() => {
                      const pageIds = paginatedStudents.map((s) => s.id);
                      const allSelected = pageIds.length > 0 && pageIds.every((id) => selectedRowIds.has(id));
                      setSelectedRowIds((prev) => {
                        const next = new Set(prev);
                        if (allSelected) {
                          pageIds.forEach((id) => next.delete(id));
                        } else {
                          pageIds.forEach((id) => next.add(id));
                        }
                        return next;
                      });
                    }}
                    className="text-slate-400 hover:text-blue-600 transition-colors flex items-center justify-center cursor-pointer"
                    title={tr('தற்போதைய பக்கத்தில் அனைத்தையும் தேர்ந்தெடு / நீக்கு', 'වත්මන් පිටුවේ සියල්ල තෝරන්න / ඉවත් කරන්න', 'Select / Deselect all on current page')}
                  >
                    {paginatedStudents.length > 0 && paginatedStudents.every((s) => selectedRowIds.has(s.id)) ? (
                      <CheckSquare className="w-4 h-4 text-blue-600" />
                    ) : (
                      <Square className="w-4 h-4" />
                    )}
                  </button>
                </th>
                <th className="px-4 py-3.5">{tr('மாணவர் & அடையாள எண்', 'අපේක්ෂකයා සහ අංකය', 'Candidate & ID')}</th>
                <th className="px-5 py-3.5">{tr('கல்வி நிறுவனம் / பாடசாலை', 'අධ්‍යාපන ආයතනය', 'Educational Institution')}</th>
                <th className="px-5 py-3.5">{tr('வகுப்பு / தரம்', 'ශ්‍රේණි මට්ටම', 'Grade Level')}</th>
                <th className="px-5 py-3.5 text-center">
                  <div className="flex items-center justify-center gap-1">
                    <Coins className="w-3.5 h-3.5 text-amber-500" />
                    <span>{tr('மொத்த புள்ளிகள் & பரிந்துரைகள்', 'මුළු ලකුණු සහ යොමු කිරීම්', 'Total Points & Referrals')}</span>
                  </div>
                </th>
                <th className="px-5 py-3.5 text-center">
                  {tr('பரீட்சைகள் (முடிந்தது/பதிவு)', 'විභාග (අවසන්/ලියාපදිංචි)', 'Exams (Done/Enrolled)')}
                </th>
                <th className="px-5 py-3.5 text-center">
                  {tr('கௌரவங்கள் / பதக்கங்கள்', 'ගෞරව / පදක්කම්', 'Honors / Medals')}
                </th>
                <th className="px-5 py-3.5">{tr('நிலை', 'තත්ත්වය', 'Status')}</th>
                <th className="px-5 py-3.5 text-right">{tr('செயல்கள்', 'ක්‍රියාමාර්ග', 'Actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-5 py-8 text-center text-slate-400">
                    {duplicateFilter !== 'all'
                      ? tr('தேர்ந்தெடுக்கப்பட்ட வகைக்குரிய நகல் பதிவுகள் எதுவும் இல்லை.', 'තෝරාගත් පෙරහන සඳහා අනුපිටපත් වාර්තා හමු නොවීය.', 'No duplicate records found for the selected filter.')
                      : tr('உங்கள் தேடலுக்குப் பொருந்தும் மாணவர் பதிவுகள் எதுவும் இல்லை.', 'ඔබගේ සෙවුමට ගැලපෙන ශිෂ්‍ය වාර්තා නොමැත.', 'No student records match your query.')}
                  </td>
                </tr>
              ) : (
                paginatedStudents.map((std) => {
                  const points = std.referralPoints !== undefined && !Number.isNaN(Number(std.referralPoints)) ? Number(std.referralPoints) : 25;
                  const dup = getDuplicateStatus(std);
                  const isRowSelected = selectedRowIds.has(std.id);

                  return (
                    <tr
                      key={std.id}
                      className={`transition-colors ${
                        isRowSelected
                          ? 'bg-blue-50/70'
                          : dup.isAnyDup
                          ? 'bg-rose-50/40 hover:bg-rose-50/70 border-l-4 border-l-rose-500'
                          : 'hover:bg-slate-50/70'
                      }`}
                    >
                      <td className="pl-4 pr-2 py-3.5 align-top">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedRowIds((prev) => {
                              const next = new Set(prev);
                              if (next.has(std.id)) next.delete(std.id);
                              else next.add(std.id);
                              return next;
                            });
                          }}
                          className="mt-1 text-slate-400 hover:text-blue-600 transition-colors cursor-pointer"
                          aria-label={`Select ${std.name}`}
                        >
                          {isRowSelected ? (
                            <CheckSquare className="w-4 h-4 text-blue-600" />
                          ) : (
                            <Square className="w-4 h-4" />
                          )}
                        </button>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-start gap-3">
                          <div
                            className={`w-8 h-8 rounded-full border font-bold text-xs flex items-center justify-center shrink-0 mt-0.5 ${
                              dup.isAnyDup
                                ? 'bg-rose-100 border-rose-300 text-rose-900 shadow-2xs'
                                : 'bg-slate-100 border-slate-300 text-slate-800'
                            }`}
                          >
                            {(safeStr(std.name).trim() || 'S').charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <p className="font-bold text-slate-900">{safeStr(std.name) || tr('பெயரிடப்படாத மாணவர்', 'නමක් නැති ශිෂ්‍යයා', 'Unnamed Student')}</p>
                              {dup.isAnyDup && (
                                <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase text-rose-700 bg-rose-100/90 px-1.5 py-0.2 rounded border border-rose-300">
                                  <AlertTriangle className="w-2.5 h-2.5 text-rose-600" />
                                  <span>
                                    {dup.isIdentityDup
                                      ? tr('ஒரே பெயர் & வகுப்பு', 'එකම නම සහ ශ්‍රේණිය', 'Same Name & Grade')
                                      : tr('நகல் பதிவு', 'අනුපිටපත් සටහන', 'Duplicate Entry')}
                                  </span>
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] font-mono text-slate-500">
                              {std.studentId} {std.username ? `(@${std.username})` : ''}
                            </p>

                            {/* Contact Badges with Instant Duplicate Detection Highlights */}
                            <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                              {std.email && (
                                dup.isEmailDup ? (
                                  <span
                                    className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-800 bg-rose-100/90 px-1.5 py-0.5 rounded border border-rose-300 shadow-2xs"
                                    title={tr(
                                      `${dup.emailClashCount} மாணவர் பதிவுகளில் ஒரே மின்னஞ்சல் கண்டறியப்பட்டது`,
                                      `අපේක්ෂක ලියාපදිංචි කිරීම් ${dup.emailClashCount}ක අනුපිටපත් විද්‍යුත් තැපෑලක් හමු විය`,
                                      `Duplicate email detected across ${dup.emailClashCount} candidate registrations`
                                    )}
                                  >
                                    <Mail className="w-3 h-3 text-rose-600 shrink-0" />
                                    <span className="truncate max-w-[150px]">{std.email}</span>
                                    <span className="bg-rose-200 text-rose-950 px-1 rounded text-[9px] font-black">
                                      {dup.emailClashCount}x {tr('மின்னஞ்சல்', 'වි.තැපෑල', 'Email')}
                                    </span>
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-[10px] text-slate-500">
                                    <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                                    <span className="truncate max-w-[150px]">{std.email}</span>
                                  </span>
                                )
                              )}

                              {std.phone && (
                                dup.isPhoneDup ? (
                                  <span
                                    className="inline-flex items-center gap-1 text-[10px] font-bold text-purple-900 bg-purple-100/90 px-1.5 py-0.5 rounded border border-purple-300 font-mono shadow-2xs"
                                    title={tr(
                                      `${dup.phoneClashCount} மாணவர் பதிவுகளில் ஒரே தொலைபேசி எண் கண்டறியப்பட்டது`,
                                      `අපේක්ෂක ලියාපදිංචි කිරීම් ${dup.phoneClashCount}ක අනුපිටපත් දුරකථන අංකයක් හමු විය`,
                                      `Duplicate phone number detected across ${dup.phoneClashCount} candidate registrations`
                                    )}
                                  >
                                    <Phone className="w-3 h-3 text-purple-600 shrink-0" />
                                    <span>{std.phone}</span>
                                    <span className="bg-purple-200 text-purple-950 px-1 rounded text-[9px] font-black">
                                      {dup.phoneClashCount}x {tr('தொலைபேசி', 'දුරකථන', 'Phone')}
                                    </span>
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-[10px] text-slate-500 font-mono">
                                    <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                                    <span>{std.phone}</span>
                                  </span>
                                )
                              )}
                            </div>

                            {std.referralCode && (
                              <span className="text-[10px] font-mono text-amber-700 bg-amber-50/80 px-1.5 py-0.5 rounded border border-amber-200/50 inline-block mt-1">
                                {tr('பரிந்துரை:', 'යොමු:', 'Ref:')} {std.referralCode}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-1.5 text-slate-700">
                          <School className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate max-w-[180px]">{safeStr(std.institution) || '—'}</span>
                        </div>
                      </td>

                      <td className="px-5 py-3.5 text-slate-700 font-medium">
                        {safeStr(std.gradeLevel) || '—'}
                      </td>

                      {/* Student Total Points & Referral Stats Column */}
                      <td className="px-5 py-3.5 text-center">
                        <div className="inline-flex flex-col items-center gap-0.5">
                          <span className="inline-flex items-center gap-1.5 font-black text-amber-800 bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-300/80 px-2.5 py-1 rounded-lg text-xs shadow-2xs">
                            <Coins className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                            <span>{points} {tr('புள்ளிகள்', 'ලකුණු', 'pts')}</span>
                          </span>
                          <span className="text-[10px] text-slate-500 flex items-center gap-1 font-medium mt-0.5">
                            <span className="text-emerald-700 font-semibold">👥 {std.totalReferrals || 0} {tr('பரிந்துரை', 'යොමු', 'refs')}</span>
                            <span>•</span>
                            <span className="text-blue-700">🔗 {std.sharesCount || 0} {tr('பகிர்வு', 'බෙදාගැනීම්', 'shares')}</span>
                          </span>
                        </div>
                      </td>

                      {/* Live Auto-Counted Exam Submissions & Medals via Pre-Indexed Map */}
                      {(() => {
                        const stats =
                          studentResultsStatsMap.get(safeStr(std.id)) ||
                          studentResultsStatsMap.get(safeStr(std.studentId)) ||
                          (safeStr(std.name) ? studentResultsStatsMap.get(safeStr(std.name).toLowerCase().trim()) : null) ||
                          { examCount: 0, medalsWon: 0, avgPct: 0 };
                        const examCount = stats.examCount;
                        const medalsWon = stats.medalsWon;
                        const avgPct = stats.avgPct;

                        return (
                          <>
                            <td className="px-5 py-3.5 text-center">
                              {examCount > 0 ? (
                                <div className="inline-flex flex-col items-center gap-0.5">
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-300 shadow-2xs">
                                    <CheckCircle className="w-3 h-3 text-emerald-600" />
                                    <span>{examCount} {tr('முடிந்தது', 'අවසන්', 'Done')}</span>
                                  </span>
                                  <span className="text-[10px] text-slate-400">
                                    {std.competitionsEnrolled || 0} {tr('பதிவு', 'ලියාපදිංචි', 'enrolled')}
                                  </span>
                                </div>
                              ) : (
                                <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                                  {std.competitionsEnrolled || 0} {tr('பதிவு', 'ලියාපදිංචි', 'enrolled')}
                                </span>
                              )}
                            </td>

                            <td className="px-5 py-3.5 text-center">
                              <div className="inline-flex flex-col items-center gap-0.5">
                                <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-800 bg-amber-50 border border-amber-300 px-2.5 py-0.5 rounded-full shadow-2xs">
                                  <Trophy className="w-3 h-3 text-amber-600 fill-amber-400" />
                                  <span>{medalsWon > 0 ? medalsWon : std.awardsCount} {tr('விருதுகள்', 'සම්මාන', 'Honors')}</span>
                                </span>
                                {examCount > 0 && (
                                  <span className="text-[10px] font-semibold text-blue-700">
                                    {tr('சராசரி', 'සාමාන්‍යය', 'avg')} {avgPct}%
                                  </span>
                                )}
                              </div>
                            </td>
                          </>
                        );
                      })()}

                      <td className="px-5 py-3.5">
                        {dup.isAnyDup ? (
                          <span
                            className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-800 bg-rose-100 border border-rose-300 px-2 py-0.5 rounded-full shadow-2xs"
                            title={tr('நடவடிக்கை தேவை: நகல் மின்னஞ்சல் அல்லது தொலைபேசி', 'ක්‍රියාමාර්ග අවශ්‍යයි: අනුපිටපත් විද්‍යුත් තැපෑල හෝ දුරකථනය', 'Action Needed: Duplicate email or phone')}
                          >
                            <AlertTriangle className="w-3 h-3 text-rose-600" />
                            <span>{tr('நகல்', 'අනුපිටපත්', 'Duplicate')}</span>
                          </span>
                        ) : (
                          <Badge variant="emerald" dot>
                            {tr('சரிபார்க்கப்பட்டது', 'තහවුරු කරන ලදී', 'Verified')}
                          </Badge>
                        )}
                      </td>

                      <td className="px-5 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            id={`btn-edit-student-${std.id}`}
                            onClick={() => setStudentToEdit(std)}
                            className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-colors flex items-center gap-1 border shadow-2xs ${
                              dup.isAnyDup
                                ? 'text-rose-900 bg-rose-100 hover:bg-rose-200 border-rose-300 ring-1 ring-rose-400'
                                : 'text-amber-800 bg-amber-50 hover:bg-amber-100 border-amber-300'
                            }`}
                            title={
                              dup.isAnyDup
                                ? tr('நகல் மின்னஞ்சல்/தொலைபேசி பதிவைத் திருத்துக', 'අනුපිටපත් විද්‍යුත් තැපැල්/දුරකථන ලියාපදිංචිය විසඳන්න', 'Resolve duplicate email/phone registration')
                                : tr('மாணவர் விபரங்களைத் திருத்து', 'ශිෂ්‍ය තොරතුරු සංස්කරණය කරන්න', 'Edit Student Details')
                            }
                          >
                            <Pencil className="w-3.5 h-3.5 text-amber-700" />
                            <span>{dup.isAnyDup ? tr('நகலைத் திருத்து', 'විසඳන්න', 'Resolve') : tr('திருத்து', 'සංස්කරණය', 'Edit')}</span>
                          </button>
                          <button
                            id={`btn-view-student-${std.id}`}
                            onClick={() => {
                              setSelectedStudent(std);
                              setPointAdjustToast(null);
                            }}
                            className="px-2.5 py-1 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors flex items-center gap-1 border border-blue-200"
                            title={tr('விபரங்களைப் பார் & புள்ளிகளை நிர்வகி', 'තොරතුරු බලන්න සහ ලකුණු කළමනාකරණය කරන්න', 'View Dossier & Manage Points')}
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>{tr('விபரம்', 'කළමනාකරණය', 'Manage')}</span>
                          </button>
                          <button
                            id={`btn-delete-student-${std.id}`}
                            onClick={() => setStudentToDelete(std)}
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded-md transition-colors"
                            title={tr('மாணவரை நீக்குக', 'ශිෂ්‍යයා ඉවත් කරන්න', 'Remove Student')}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* High-Performance Pagination & Range Controls */}
        <div className="bg-slate-50 border-t border-slate-200 px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
          <div className="flex items-center gap-2 flex-wrap">
            <span>
              {tr('காண்பிக்கப்படுகிறது: ', 'පෙන්වන්නේ: ', 'Showing: ')}
              <span className="font-bold text-slate-900">
                {filteredStudents.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}
              </span>
              {' - '}
              <span className="font-bold text-slate-900">
                {Math.min(currentPage * pageSize, filteredStudents.length)}
              </span>
              {tr(' / ', ' / ', ' of ')}
              <span className="font-bold text-slate-900">{filteredStudents.length}</span>
              {tr(' மாணவர்கள்', ' අපේක්ෂකයින්', ' candidates')}
            </span>

            {filteredStudents.length > 10 && (
              <div className="flex items-center gap-1.5 sm:ml-3 sm:pl-3 sm:border-l sm:border-slate-200">
                <span className="text-[11px] text-slate-500">
                  {tr('பக்கத்திற்கு:', 'පිටුවකට:', 'Per page:')}
                </span>
                <select
                  aria-label={tr('பக்கத்திற்கு மாணவர்கள்', 'පිටුවකට අපේක්ෂකයින්', 'Candidates per page')}
                  value={pageSize}
                  onChange={(e) => setPageSize(Number(e.target.value))}
                  className="bg-white border border-slate-200 rounded px-1.5 py-0.5 text-xs text-slate-800 font-medium focus:ring-1 focus:ring-blue-600 focus:outline-none cursor-pointer"
                >
                  <option value={10}>10</option>
                  <option value={15}>15</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>
            )}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none transition flex items-center gap-1 font-semibold text-slate-700 cursor-pointer shadow-2xs"
                title={tr('முந்தைய பக்கம்', 'පෙර පිටුව', 'Previous Page')}
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{tr('முந்தைய', 'පෙර', 'Prev')}</span>
              </button>

              <div className="flex items-center gap-1 px-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter((p) => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1)
                  .map((p, idx, arr) => {
                    const prevVal = arr[idx - 1];
                    const showEllipsis = prevVal && p - prevVal > 1;
                    return (
                      <React.Fragment key={p}>
                        {showEllipsis && <span className="px-1 text-slate-400">...</span>}
                        <button
                          type="button"
                          onClick={() => setCurrentPage(p)}
                          className={`w-7 h-7 rounded-lg text-xs font-bold transition cursor-pointer ${
                            currentPage === p
                              ? 'bg-blue-600 text-white shadow-2xs'
                              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {p}
                        </button>
                      </React.Fragment>
                    );
                  })}
              </div>

              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none transition flex items-center gap-1 font-semibold text-slate-700 cursor-pointer shadow-2xs"
                title={tr('அடுத்த பக்கம்', 'ඊළඟ පිටුව', 'Next Page')}
              >
                <span className="hidden sm:inline">{tr('அடுத்த', 'ඊළඟ', 'Next')}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Student Details & Points Management Dossier Modal */}
      {selectedStudent && (
        <Modal
          isOpen={!!selectedStudent}
          onClose={() => setSelectedStudent(null)}
          title={`${tr('மாணவர் விபரக் கோவை', 'අපේක්ෂක ලිපිගොනුව', 'Candidate Dossier')}: ${selectedStudent.name}`}
          subtitle={`${tr('பதிவு எண்', 'ලියාපදිංචි අංකය', 'Registration Reference')}: ${selectedStudent.studentId} • ${tr('புள்ளிகள் & கல்வி மேற்பார்வை', 'ලකුණු සහ අධ්‍යයන අධීක්ෂණය', 'Points & Academic Oversight')}`}
        >
          <div className="space-y-5">
            {/* Candidate Summary */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-700 text-white font-bold text-base flex items-center justify-center shrink-0 shadow-xs">
                {(safeStr(selectedStudent.name).trim() || 'S').charAt(0).toUpperCase()}
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-bold text-slate-900">
                      {selectedStudent.name}
                    </h4>
                    <Badge variant="emerald" dot>
                      {tr('செயலில் உள்ள மாணவர்', 'සක්‍රීය අපේක්ෂක', 'Active Candidate')}
                    </Badge>
                  </div>
                  <button
                    onClick={() => setStudentToEdit(selectedStudent)}
                    className="px-2.5 py-1 text-xs font-bold text-amber-900 bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded-lg transition-colors flex items-center gap-1 shadow-2xs"
                    title={tr('மாணவர் பதிவு & விபரங்களைத் திருத்து', 'ශිෂ්‍ය ලියාපදිංචිය සහ තොරතුරු සංස්කරණය කරන්න', 'Edit Student Registration & Info')}
                  >
                    <Pencil className="w-3.5 h-3.5 text-amber-700" />
                    <span>{tr('விபரங்களைத் திருத்து', 'තොරතුරු සංස්කරණය', 'Edit Details')}</span>
                  </button>
                </div>
                <p className="text-xs text-slate-600 flex items-center gap-1.5">
                  <School className="w-3.5 h-3.5 text-slate-400" />
                  {selectedStudent.institution} ({selectedStudent.gradeLevel})
                </p>
                <p className="text-xs text-slate-500 italic">
                  "{selectedStudent.bio || tr('பதிவுசெய்யப்பட்ட கல்விப் போட்டியாளர்.', 'ලියාපදිංචි අධ්‍යයන තරඟකරුවෙකි.', 'Registered academic competitor.')}"
                </p>
              </div>
            </div>

            {/* DEDICATED STUDENT TOTAL POINTS & REFERRAL MANAGEMENT PANEL */}
            <div className="p-4 bg-gradient-to-br from-amber-500/10 via-orange-500/5 to-amber-50 border-2 border-amber-300 rounded-2xl space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-md">
                    <Coins className="w-6 h-6 fill-amber-200" />
                  </div>
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-700 block">
                      {tr('மாணவர் மொத்த வெகுமதி புள்ளிகள்', 'ශිෂ්‍ය මුළු ත්‍යාග ලකුණු', 'Candidate Total Reward Points')}
                    </span>
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl font-black text-amber-900">
                        {selectedStudent.referralPoints !== undefined ? selectedStudent.referralPoints : 25}
                      </span>
                      <span className="text-xs font-bold text-amber-700">{tr('புள்ளிகள்', 'ලකුණු', 'Points')}</span>
                    </div>
                  </div>
                </div>

                {/* Referral Code & Copy */}
                <div className="bg-white px-3 py-2 rounded-xl border border-amber-200 shadow-2xs">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    {tr('பரிந்துரைக் குறியீடு:', 'යොමු කේතය:', 'Referral Code:')}
                  </span>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="font-mono font-bold text-xs text-slate-800">
                      {safeStr(selectedStudent.referralCode) || `HNC-${safeStr(selectedStudent.studentId || selectedStudent.id).toUpperCase().replace(/[^A-Z0-9]/g, '')}`}
                    </span>
                    <button
                      onClick={() => {
                        const code = safeStr(selectedStudent.referralCode) || `HNC-${safeStr(selectedStudent.studentId || selectedStudent.id).toUpperCase().replace(/[^A-Z0-9]/g, '')}`;
                        navigator.clipboard.writeText(code);
                        setCopiedCode(true);
                        setTimeout(() => setCopiedCode(false), 2000);
                      }}
                      className="p-1 hover:bg-slate-100 rounded text-slate-500 transition-colors"
                      title={tr('குறியீட்டை நகலெடு', 'කේතය පිටපත් කරන්න', 'Copy Code')}
                    >
                      {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              </div>

              {/* Referral Activity Stats Grid */}
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="bg-white/80 p-2.5 rounded-xl border border-amber-200">
                  <span className="text-[10px] text-slate-500 font-medium block">
                    {tr('வெற்றிகரமான பரிந்துரைகள்', 'සාර්ථක යොමු කිරීම්', 'Successful Referrals')}
                  </span>
                  <span className="text-sm font-extrabold text-slate-800">
                    👥 {selectedStudent.totalReferrals || 0} {tr('நண்பர்கள்', 'මිතුරන්', 'friends')}
                  </span>
                </div>
                <div className="bg-white/80 p-2.5 rounded-xl border border-amber-200">
                  <span className="text-[10px] text-slate-500 font-medium block">
                    {tr('பகிர்வு எண்ணிக்கைகள்', 'බෙදාගත් වාර ගණන', 'Links Shared')}
                  </span>
                  <span className="text-sm font-extrabold text-slate-800">
                    🔗 {selectedStudent.sharesCount || 0} {tr('முறை', 'වතාවක්', 'times')}
                  </span>
                </div>
                <div className="bg-white/80 p-2.5 rounded-xl border border-amber-200">
                  <span className="text-[10px] text-slate-500 font-medium block">
                    {tr('பரிந்துரைத்தவர்', 'යොමු කළ අය', 'Referred By')}
                  </span>
                  <span className="text-xs font-mono font-bold text-slate-700 truncate block">
                    {selectedStudent.referredBy || tr('நேரடிப் பதிவு', 'සෘජු ලියාපදිංචිය', 'Direct')}
                  </span>
                </div>
              </div>

              {/* Admin Points Adjustment Controls */}
              <div className="bg-white p-3.5 rounded-xl border border-amber-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    <span>
                      {tr('நிர்வாக புள்ளி சரிசெய்தல் / போனஸ் புள்ளிகளை வழங்கு', 'පරිපාලක ලකුණු කළමනාකරණය / ප්‍රසාද ලකුණු', 'Admin Point Management / Award Bonus Points')}
                    </span>
                  </span>
                  {pointAdjustToast && (
                    <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      {pointAdjustToast}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] text-slate-500 font-medium">{tr('விரைவு வழங்கு:', 'ක්ෂණික ප්‍රදානය:', 'Quick Grant:')}</span>
                  <button
                    disabled={isAdjustingPoints}
                    onClick={() => handleAdjustPoints(selectedStudent.id, 25, 'Quick bonus +25')}
                    className="px-2.5 py-1 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> 25 {tr('புள்ளிகள்', 'ලකුණු', 'pts')}
                  </button>
                  <button
                    disabled={isAdjustingPoints}
                    onClick={() => handleAdjustPoints(selectedStudent.id, 50, 'Ambassador reward +50')}
                    className="px-2.5 py-1 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> 50 {tr('புள்ளிகள்', 'ලකුණු', 'pts')}
                  </button>
                  <button
                    disabled={isAdjustingPoints}
                    onClick={() => handleAdjustPoints(selectedStudent.id, 100, 'Milestone award +100')}
                    className="px-2.5 py-1 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> 100 {tr('புள்ளிகள்', 'ලකුණු', 'pts')}
                  </button>
                  <button
                    disabled={isAdjustingPoints}
                    onClick={() => handleAdjustPoints(selectedStudent.id, -25, 'Point correction -25')}
                    className="px-2.5 py-1 text-xs font-bold text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg transition-colors"
                  >
                    -25 {tr('புள்ளிகள்', 'ලකුණු', 'pts')}
                  </button>
                </div>

                <div className="flex items-center gap-2 pt-1 border-t border-slate-100">
                  <input
                    type="number"
                    placeholder={tr('தனிப்பயன் (+/-)', 'ලකුණු (+/-)', 'Custom pts (+/-)')}
                    value={customPointsInput}
                    onChange={(e) => setCustomPointsInput(e.target.value)}
                    className="w-32 px-2.5 py-1 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <input
                    type="text"
                    placeholder={tr('காரணம் (விருப்பம்)', 'හේතුව (විකල්ප)', 'Reason (optional)')}
                    value={pointsReason}
                    onChange={(e) => setPointsReason(e.target.value)}
                    className="flex-1 px-2.5 py-1 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <button
                    disabled={isAdjustingPoints || !customPointsInput}
                    onClick={() => {
                      const num = parseInt(customPointsInput, 10);
                      if (!isNaN(num) && num !== 0) {
                        handleAdjustPoints(selectedStudent.id, num, pointsReason || 'Admin adjustment');
                      }
                    }}
                    className="px-3 py-1 text-xs font-bold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg transition-colors"
                  >
                    {tr('சேர்க்க', 'යොදන්න', 'Apply')}
                  </button>
                </div>
              </div>
            </div>

            {/* Academic Dossier Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-3 border border-slate-200 rounded-lg space-y-2 bg-white">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                  {tr('தொடர்பு & அங்கீகாரம்', 'සම්බන්ධතා සහ ප්‍රතීතනය', 'Contact & Accreditation')}
                </span>
                <div className="flex items-center gap-2 text-slate-700">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  <span>{selectedStudent.email}</span>
                </div>
                {selectedStudent.username && (
                  <div className="flex items-center gap-2 text-slate-700 font-mono">
                    <span className="text-slate-400">@</span>
                    <span>{tr('பயனர்பெயர்', 'පරිශීලක නාමය', 'Username')}: {selectedStudent.username}</span>
                  </div>
                )}
                <div className="flex items-center gap-2 text-slate-700">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  <span>{selectedStudent.phone || tr('வழங்கப்படவில்லை', 'සපයා නැත', 'Not provided')}</span>
                </div>
                {selectedStudent.district && (
                  <div className="flex items-center gap-2 text-slate-700">
                    <span className="text-slate-400 font-bold">📍</span>
                    <span>{tr('மாவட்டம்', 'දිස්ත්‍රික්කය', 'District')}: {selectedStudent.district}</span>
                  </div>
                )}
                {selectedStudent.address && (
                  <div className="flex items-center gap-2 text-slate-700">
                    <span className="text-slate-400 font-bold">🏠</span>
                    <span>{tr('முகவரி', 'ලිපිනය', 'Address')}: {selectedStudent.address}</span>
                  </div>
                )}
                {selectedStudent.dateOfBirth && (
                  <div className="flex items-center gap-2 text-slate-700">
                    <span className="text-slate-400 font-bold">🎂</span>
                    <span>{tr('பிறந்த தேதி', 'උපන් දිනය', 'DOB')}: {selectedStudent.dateOfBirth}</span>
                  </div>
                )}
                <div className="flex items-center gap-2 text-slate-700">
                  <User className="w-3.5 h-3.5 text-slate-400" />
                  <span>{tr('பாதுகாவலர்', 'භාරකරු', 'Guardian')}: {selectedStudent.guardianName || '—'}</span>
                </div>
              </div>

              {(() => {
                const dossierResults = results.filter(
                  (r) =>
                    r.studentId === selectedStudent.id ||
                    r.studentId === selectedStudent.studentId ||
                    (r.studentName && safeStr(r.studentName).toLowerCase() === safeStr(selectedStudent.name).toLowerCase())
                );
                const dossierExamsCompleted = dossierResults.length;
                const dossierMedals = dossierResults.filter((r) => r.award && r.award !== 'Participation').length;
                const dossierAvgScore =
                  dossierExamsCompleted > 0
                    ? Math.round(dossierResults.reduce((acc, r) => acc + (r.percentage || 0), 0) / dossierExamsCompleted)
                    : 0;

                return (
                  <div className="p-3 border border-slate-200 rounded-lg space-y-2 bg-white flex flex-col justify-between">
                    <div>
                      <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                        {tr('தானியங்கி பரீட்சை புள்ளிவிவரங்கள்', 'සජීවී අධ්‍යයන සහ විභාග දත්ත', 'Live Academic & Exam Metrics')}
                      </span>
                      <div className="flex justify-between py-1 border-b border-slate-100">
                        <span className="text-slate-500">
                          {tr('செயலில் உள்ள போட்டிகள்:', 'ලියාපදිංචි තරඟ:', 'Enrolled Competitions:')}
                        </span>
                        <span className="font-bold text-slate-800">
                          {selectedStudent.competitionsEnrolled || 0}
                        </span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-100">
                        <span className="text-slate-500">
                          {tr('முடித்த பரீட்சைகள்:', 'අවසන් කළ විභාග:', 'Exams Completed (Auto):')}
                        </span>
                        <span className="font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                          ✓ {dossierExamsCompleted} {tr('முடிந்தது', 'අවසන්', 'Done')}
                        </span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-100">
                        <span className="text-slate-500">
                          {tr('பதக்கங்கள் / கௌரவங்கள்:', 'සම්මාන සහ පදක්කම්:', 'Olympiad Awards & Medals:')}
                        </span>
                        <span className="font-bold text-amber-700">
                          🏆 {dossierMedals > 0 ? dossierMedals : selectedStudent.awardsCount} {tr('விருதுகள்', 'සම්මාන', 'Honors')}
                        </span>
                      </div>
                      <div className="flex justify-between py-1">
                        <span className="text-slate-500">
                          {tr('சராசரி மதிப்பெண்:', 'සාමාන්‍ය ලකුණු:', 'Average Score:')}
                        </span>
                        <span className="font-bold text-blue-700">
                          {dossierAvgScore}%
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* AUTO-COUNTED EXAMS, COMPETITION & QUIZ SUBMISSIONS LIST */}
            {(() => {
              const dossierResults = results.filter(
                (r) =>
                  r.studentId === selectedStudent.id ||
                  r.studentId === selectedStudent.studentId ||
                  (r.studentName && safeStr(r.studentName).toLowerCase() === safeStr(selectedStudent.name).toLowerCase())
              );
              const totalExamsCount = dossierResults.length;
              const totalMedalsCount = dossierResults.filter((r) => r.award && r.award !== 'Participation').length;
              const avgScore =
                totalExamsCount > 0
                  ? Math.round(dossierResults.reduce((acc, r) => acc + (r.percentage || 0), 0) / totalExamsCount)
                  : 0;

              return (
                <div className="p-4 bg-white border border-slate-200 rounded-2xl space-y-3 shadow-2xs">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center font-bold">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                          <span>
                            {tr(
                              'தானியங்கி பரீட்சை & வினாடி வினா விபரங்கள்',
                              'ස්වයංක්‍රීය විභාග සහ ප්‍රශ්නාවලි ඉදිරිපත් කිරීම්',
                              'Auto-Counted Exam & Quiz Submissions'
                            )}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 text-[10px] font-extrabold">
                            {totalExamsCount} {tr('முடிந்தது', 'ඉදිරිපත් කළා', 'Submitted')}
                          </span>
                        </h4>
                        <p className="text-[10px] text-slate-500">
                          {tr(
                            'மாணவர் சமர்ப்பித்தவுடன் மதிப்பெண், தரம், சான்றிதழ் மற்றும் தரவரிசை தானாகக் கணக்கிடப்படும்.',
                            'සියලුම විභාග, තරඟ ප්‍රශ්නාවලි, ලකුණු, ශ්‍රේණිගත කිරීම් සහ සහතික ස්වයංක්‍රීයව මෙහි සටහන් වේ.',
                            'All exams, quiz competitions, marks, rankings, and certificates are automatically logged here.'
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="px-2 py-1 rounded-lg bg-slate-50 border border-slate-200 text-center">
                        <span className="text-[9px] text-slate-400 uppercase font-bold block">{tr('சராசரி', 'සාමාන්‍යය', 'Avg Score')}</span>
                        <span className="text-xs font-black text-slate-800">{avgScore}%</span>
                      </div>
                      <div className="px-2 py-1 rounded-lg bg-amber-50 border border-amber-200 text-center">
                        <span className="text-[9px] text-amber-600 uppercase font-bold block">{tr('பதக்கங்கள்', 'පදක්කම්', 'Medals')}</span>
                        <span className="text-xs font-black text-amber-900">{totalMedalsCount}</span>
                      </div>
                    </div>
                  </div>

                  {totalExamsCount === 0 ? (
                    <div className="p-4 text-center bg-slate-50 border border-dashed border-slate-200 rounded-xl space-y-1">
                      <p className="text-xs font-medium text-slate-600">
                        {tr(
                          'இந்த மாணவர் இன்னும் எந்த பரீட்சையையும் அல்லது வினாடி வினாவையும் முடிக்கவில்லை.',
                          'මෙම අපේක්ෂකයා තවමත් කිසිදු විභාගයක් හෝ තරඟ ප්‍රශ්නාවලියක් සම්පූර්ණ කර නැත.',
                          'This candidate has not completed any exams or competition quizzes yet.'
                        )}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {tr(
                          'மாணவர் தனது மாணவர் பக்கத்தில் பரீட்சையை முடித்தவுடன், அனைத்து மதிப்பெண் மற்றும் முடிவுகள் தானாக இங்கே உடனுக்குடன் சேமிக்கப்பட்டு கணக்கிடப்படும்.',
                          'ශිෂ්‍යයා විභාගයක් හෝ ප්‍රශ්නාවලියක් කළ වහාම, ප්‍රතිඵල ගණනය කර ස්වයංක්‍රීයව සටහන් වේ.',
                          'As soon as the student takes an exam or quiz, results are calculated and recorded automatically.'
                        )}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                      {dossierResults.map((res) => (
                        <div
                          key={res.id}
                          className="p-2.5 bg-slate-50/80 hover:bg-slate-100 border border-slate-200 rounded-xl flex items-center justify-between gap-3 text-xs transition"
                        >
                          <div className="space-y-0.5 min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-bold text-slate-900 truncate max-w-[200px]">
                                {res.competitionTitle || tr('கல்விப் பரீட்சை', 'අධ්‍යයන විභාගය', 'Academic Exam')}
                              </span>
                              {res.award && res.award !== 'Participation' && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-black px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300">
                                  <Medal className="w-2.5 h-2.5 text-amber-600" />
                                  {res.award}
                                </span>
                              )}
                              {res.rank && (
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-100 text-blue-900">
                                  {tr('தரவரிசை', 'ශ්‍රේණිය', 'Rank')} #{res.rank}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2 text-[10px] text-slate-500">
                              <span>
                                {tr('மதிப்பெண்:', 'ලකුණු:', 'Score:')} <b className="text-slate-800">{res.score} / {res.maxScore || res.totalMarks}</b> ({res.percentage}%)
                              </span>
                              {res.submittedAt && formatDateLabel(res.submittedAt) && (
                                <>
                                  <span>•</span>
                                  <span>{formatDateLabel(res.submittedAt)}</span>
                                </>
                              )}
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <span
                              className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                res.percentage >= 75
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : res.percentage >= 50
                                  ? 'bg-blue-100 text-blue-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {res.percentage >= 75
                                ? tr('சிறப்புத் தேர்ச்சி', 'විශිෂ්ට සාමාර්ථය', 'Distinction')
                                : res.percentage >= 50
                                ? tr('திறமைத் தேர்ச்சி', 'සම්මාන සාමාර්ථය', 'Credit')
                                : tr('முடிந்தது', 'සම්පූර්ණයි', 'Completed')}
                            </span>
                            {res.certificateId && (
                              <span className="text-[9px] font-mono text-slate-400 block mt-0.5">
                                {res.certificateId}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}

            {/* SUPER ADMIN DIRECT PASSWORD MANAGEMENT & RESET BOX */}
            <div className="p-4 bg-slate-900 border border-slate-800 text-white rounded-2xl space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Key className="w-4 h-4 text-amber-400" />
                  <span className="text-xs font-bold text-amber-300">
                    {tr('கடவுச்சொல் மீட்டமைப்பு', 'ශිෂ්‍ය මුරපද යළි පිහිටුවීම', 'Student Password Reset')}
                  </span>
                </div>
                {passwordChangeToast && (
                  <span className="text-[11px] font-bold text-emerald-300 bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-500/50">
                    {passwordChangeToast}
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 bg-slate-800/80 p-2.5 rounded-xl border border-slate-700">
                <div>
                  <span className="text-[10px] text-slate-400 block font-semibold">
                    {tr('கடவுச்சொல் நிலை:', 'මුරපද ආරක්ෂක තත්ත්වය:', 'Password Security Status:')}
                  </span>
                  <span className="font-mono text-xs font-bold text-emerald-400 flex items-center gap-1.5 mt-0.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{tr('பாதுகாக்கப்பட்டது & மறைக்கப்பட்டது', 'සංකේතාංකනය කර ආරක්ෂා කර ඇත', 'Encrypted & Protected')}</span>
                  </span>
                </div>
              </div>

              {/* Password Change Form */}
              <div className="flex items-center gap-2 pt-1">
                <div className="relative flex-1">
                  <Lock className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder={tr('புதிய கடவுச்சொல் தட்டச்சு செய்க...', 'ශිෂ්‍යයා සඳහා නව මුරපදය ඇතුළත් කරන්න...', 'Enter new password for student...')}
                    value={newPasswordInput}
                    onChange={(e) => setNewPasswordInput(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-800 border border-slate-700 text-white rounded-xl placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500 font-mono"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
                    let gen = 'HNC@';
                    for (let i = 0; i < 5; i++) gen += chars.charAt(Math.floor(Math.random() * chars.length));
                    setNewPasswordInput(gen);
                  }}
                  className="px-2.5 py-1.5 text-xs font-semibold text-slate-300 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl transition-colors flex items-center gap-1"
                  title={tr('சீரற்ற கடவுச்சொல்லை உருவாக்கு', 'අහඹු මුරපදයක් සාදන්න', 'Generate Random Password')}
                >
                  <RotateCcw className="w-3 h-3 text-amber-400" />
                  <span>{tr('உருவாக்கு', 'සාදන්න', 'Gen')}</span>
                </button>
                <button
                  type="button"
                  disabled={isChangingPassword || !newPasswordInput.trim()}
                  onClick={handleUpdateStudentPassword}
                  className="px-3.5 py-1.5 text-xs font-bold text-slate-950 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-500 hover:to-amber-600 rounded-xl transition-all shadow-md disabled:opacity-50"
                >
                  {isChangingPassword
                    ? tr('சேமிக்கிறது...', 'සුරකිමින්...', 'Saving...')
                    : tr('மாற்று', 'මුරපදය සුරකින්න', 'Save Password')}
                </button>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-between gap-2">
              <button
                id="btn-dossier-delete"
                onClick={() => setStudentToDelete(selectedStudent)}
                className="px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 border border-red-200 rounded-lg transition-colors flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{tr('மாணவரை நீக்குக', 'ශිෂ්‍ය ගිණුම ඉවත් කරන්න', 'Remove Student Account')}</span>
              </button>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setStudentToEdit(selectedStudent)}
                  className="px-3 py-2 text-xs font-bold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-300 rounded-lg transition-colors flex items-center gap-1.5"
                >
                  <Pencil className="w-3.5 h-3.5 text-amber-700" />
                  <span>{tr('விபரங்களைத் திருத்து', 'තොරතුරු සංස්කරණය', 'Edit Details')}</span>
                </button>
                <button
                  onClick={() => setSelectedStudent(null)}
                  className="px-4 py-2 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors"
                >
                  {tr('மூடு', 'වසන්න', 'Close Dossier')}
                </button>
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* Confirmation Modal */}
      {studentToDelete && (
        <Modal
          isOpen={!!studentToDelete}
          onClose={() => {
            if (!isDeleting) {
              setStudentToDelete(null);
              setDeleteModalError(null);
            }
          }}
          title={
            language === 'ta'
              ? 'மாணவர் கணக்கை நீக்குவதை உறுதிப்படுத்தவும்'
              : language === 'si'
              ? 'ශිෂ්‍ය ගිණුම ඉවත් කිරීම තහවුරු කරන්න'
              : 'Confirm Student Account Removal'
          }
        >
          <div className="space-y-4">
            <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-xs font-bold text-red-900">
                  {language === 'ta'
                    ? `${studentToDelete.name} (${studentToDelete.studentId}) மாணவர் கணக்கை நிச்சயமாக நீக்க விரும்புகிறீர்களா?`
                    : language === 'si'
                    ? `${studentToDelete.name} (${studentToDelete.studentId}) ශිෂ්‍ය ගිණුම ඉවත් කිරීමට ඔබට විශ්වාසද?`
                    : `Are you sure you want to permanently remove candidate ${studentToDelete.name} (${studentToDelete.studentId})?`}
                </p>
                <p className="text-[11px] text-red-700">
                  {language === 'ta'
                    ? 'இந்த நடவடிக்கை தரவுத்தளத்திலிருந்து மாணவர் பதிவு மற்றும் தொடர்புடைய விபரங்களை முழுமையாக நீக்கும்.'
                    : language === 'si'
                    ? 'මෙම ක්‍රියාව දත්ත සමුදායෙන් ශිෂ්‍ය වාර්තාව සම්පූර්ණයෙන්ම ඉවත් කරනු ඇත.'
                    : 'This action will completely remove the student record and login credentials from the database.'}
                </p>
              </div>
            </div>

            {!isFirebaseSuperAdminVerified && !deleteModalError && (
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl flex items-start gap-2.5 text-[11px] text-blue-900">
                <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <span>
                  {tr(
                    'பாதுகாப்பு உறுதிப்படுத்தல்: "ஆம், நீக்குக" என்பதை அழுத்தும்போது Super Admin Google கணக்கு (freedomedupu@gmail.com) சரிபார்ப்புக் கேட்கப்படும்.',
                    'ආරක්ෂක පරීක්ෂාව: මකන්න ක්ලික් කිරීමෙන් මෙම සැසිය සඳහා එක් වරක් Google පුරනය (freedomedupu@gmail.com) හරහා තහවුරු කිරීමට අසනු ඇත.',
                    'Security Check: Clicking Delete will ask you to confirm via Google Sign-In (freedomedupu@gmail.com) once for this session.'
                  )}
                </span>
              </div>
            )}

            {deleteModalError && (
              <div className="p-3 bg-rose-50 border border-rose-300 rounded-xl flex items-start gap-2.5 text-xs text-rose-900">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span className="font-semibold leading-relaxed">{deleteModalError}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                disabled={isDeleting}
                onClick={() => {
                  setStudentToDelete(null);
                  setDeleteModalError(null);
                }}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                {tr('ரத்து செய்க', 'අවලංගු කරන්න', 'Cancel')}
              </button>
              <button
                id="btn-confirm-delete-student"
                disabled={isDeleting}
                onClick={handleDeleteStudent}
                className="px-4 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 disabled:opacity-50 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>
                  {isDeleting
                    ? tr('நீக்கப்படுகிறது...', 'ඉවත් කරමින්...', 'Deleting...')
                    : deleteModalError
                    ? tr('Google சரிபார்த்து நீக்குக', 'Google සත්‍යාපනය කර නැවත උත්සාහ කරන්න', 'Verify Google & Retry')
                    : tr('ஆம், நீக்குக', 'ඔව්, ඉවත් කරන්න', 'Yes, Remove Candidate')}
                </span>
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Edit Student Modal */}
      {studentToEdit && (
        <EditStudentModal
          isOpen={!!studentToEdit}
          onClose={() => setStudentToEdit(null)}
          student={studentToEdit}
          duplicateWarning={{
            isEmailDup: getDuplicateStatus(studentToEdit).isEmailDup,
            isPhoneDup: getDuplicateStatus(studentToEdit).isPhoneDup,
            emailCount: getDuplicateStatus(studentToEdit).emailClashCount,
            phoneCount: getDuplicateStatus(studentToEdit).phoneClashCount,
          }}
          onSave={handleSaveStudentEdit}
          language={language}
        />
      )}

      {/* Bulk Remove Selected Confirmation Modal */}
      {showBulkDeleteConfirm && (
        <Modal
          isOpen={showBulkDeleteConfirm}
          onClose={() => !isBulkDeleting && setShowBulkDeleteConfirm(false)}
          title={tr(
            `தேர்ந்தெடுக்கப்பட்ட ${selectedRowIds.size} பதிவுகளை நீக்குக`,
            `තෝරාගත් ලියාපදිංචි කිරීම් ${selectedRowIds.size}ක් ඉවත් කරන්න`,
            `Remove ${selectedRowIds.size} Selected Registration(s)`
          )}
        >
          <div className="space-y-4">
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div className="space-y-1 text-xs">
                <p className="font-bold text-rose-950">
                  {tr(
                    `தேர்ந்தெடுக்கப்பட்ட ${selectedRowIds.size} மாணவர் பதிவுகளையும் நிரந்தரமாக நீக்க விரும்புகிறீர்களா?`,
                    `තෝරාගත් ශිෂ්‍ය ලියාපදිංචි ${selectedRowIds.size}ක් ස්ථිරවම ඉවත් කිරීමට ඔබට විශ්වාසද?`,
                    `Are you sure you want to permanently remove ${selectedRowIds.size} selected student registration(s)?`
                  )}
                </p>
                <p className="text-[11px] text-rose-800">
                  {tr(
                    'நீக்கப்படும் கணக்குகளின் தரவுகள், உள்நுழைவு மற்றும் பரீட்சை முயற்சிகள் தரவுத்தளத்திலிருந்து அகற்றப்படும்.',
                    'තෝරාගත් ගිණුම්, පිවිසුම් තොරතුරු සහ අසම්පූර්ණ උත්සාහයන් දත්ත සමුදායෙන් ස්ථිරවම මකා දැමෙනු ඇත.',
                    'Selected accounts, login credentials, and related incomplete attempts will be permanently deleted from Firestore.'
                  )}
                </p>
              </div>
            </div>

            <div className="max-h-48 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100 bg-slate-50">
              {students
                .filter((s) => selectedRowIds.has(s.id))
                .map((s) => (
                  <div key={s.id} className="px-3 py-2 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-bold text-slate-900">{s.name}</span>
                      <span className="ml-2 font-mono text-[10px] text-slate-500">{s.studentId}</span>
                    </div>
                    <span className="text-[11px] text-slate-500">{s.email || s.phone}</span>
                  </div>
                ))}
            </div>

            {deleteModalError && (
              <div className="p-3 bg-rose-50 border border-rose-300 rounded-xl flex items-start gap-2.5 text-xs text-rose-900">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span className="font-semibold leading-relaxed">{deleteModalError}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={isBulkDeleting}
                onClick={() => {
                  setShowBulkDeleteConfirm(false);
                  setDeleteModalError(null);
                }}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
              >
                {tr('ரத்து செய்க', 'අවලංගු කරන්න', 'Cancel')}
              </button>
              <button
                type="button"
                disabled={isBulkDeleting}
                onClick={() => handleConfirmBulkRemove(Array.from(selectedRowIds), false)}
                className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 rounded-lg flex items-center gap-1.5 cursor-pointer"
              >
                {isBulkDeleting ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                <span>
                  {isBulkDeleting
                    ? tr('நீக்கப்படுகிறது...', 'ඉවත් කරමින්...', 'Removing...')
                    : tr(
                        `ஆம், ${selectedRowIds.size} பதிவுகளை நீக்குக`,
                        `ඔව්, ගිණුම් ${selectedRowIds.size}ක් ඉවත් කරන්න`,
                        `Yes, Remove ${selectedRowIds.size} Account(s)`
                      )}
                </span>
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Smart Duplicate Registration Manager & Removal Modal */}
      {isDupModalOpen && (
        <Modal
          isOpen={isDupModalOpen}
          onClose={() => !isBulkDeleting && setIsDupModalOpen(false)}
          title={tr(
            'நகல் பதிவுகள் மேலாளர் & நீக்கம்',
            'අනුපිටපත් ලියාපදිංචි කළමනාකරු සහ ඉවත්කරණය',
            'Duplicate Registrations Manager & Removal Tool'
          )}
          subtitle={tr(
            'ஒரே மின்னஞ்சல், தொலைபேசி அல்லது பெயர்-வகுப்பு கொண்ட கணக்குகளை ஒப்பிட்டு தேவையற்ற நகல்களை நீக்குக',
            'විද්‍යුත් තැපෑල, දුරකථනය හෝ නම සහ ශ්‍රේණිය අනුව ගිණුම් සසඳා අනුපිටපත් ආරක්ෂිතව ඉවත් කරන්න',
            'Compare clustered accounts by email, phone, or name & grade and remove duplicate registrations safely'
          )}
          maxWidthClass="max-w-5xl"
        >
          <div className="space-y-4 text-xs">
            {/* Summary KPI Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-slate-800 text-white flex items-center justify-center shrink-0">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-500 block">
                    {tr('நகல் தொகுப்புகள்', 'අනුපිටපත් පොකුරු', 'Duplicate Clusters')}
                  </span>
                  <span className="text-base font-black text-slate-900">{duplicateGroups.length} {tr('தொகுப்புகள்', 'කණ්ඩායම්', 'Groups')}</span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-amber-500 text-white flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-amber-800 block">
                    {tr('கூடுதல் நகல் கணக்குகள்', 'අමතර ලියාපදිංචි කිරීම්', 'Extra Registrations')}
                  </span>
                  <span className="text-base font-black text-amber-950">{totalExtraDuplicatesCount} {tr('கூடுதல்', 'අමතර', 'Extra')}</span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-rose-600 text-white flex items-center justify-center shrink-0">
                  <Trash2 className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-rose-800 block">
                    {tr('நீக்கத் தேர்ந்தெடுக்கப்பட்டவை', 'ඉවත් කිරීමට ලකුණු කළ', 'Marked for Removal')}
                  </span>
                  <span className="text-base font-black text-rose-950">{dupRemovalSelectedIds.size} {tr('தேர்வு', 'තෝරා ඇත', 'Selected')}</span>
                </div>
              </div>
            </div>

            {duplicateGroups.length === 0 ? (
              <div className="p-10 text-center bg-emerald-50/70 border border-emerald-200 rounded-2xl space-y-2">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                <h4 className="text-sm font-bold text-emerald-950">
                  {tr('நகல் மாணவர் பதிவுகள் எதுவும் இல்லை!', 'අනුපිටපත් ලියාපදිංචි හමු නොවීය!', 'No Duplicate Registrations Found!')}
                </h4>
                <p className="text-xs text-emerald-800 max-w-md mx-auto">
                  {tr(
                    'அனைத்து மாணவர் பதிவுகளும் தனித்துவமான மின்னஞ்சல், தொலைபேசி மற்றும் பெயர்களுடன் சுத்தமாக உள்ளன.',
                    'ලියාපදිංචි සියලුම අපේක්ෂක ගිණුම් විද්‍යුත් තැපෑල, දුරකථනය, නම සහ ශ්‍රේණිය අනුව අද්විතීය වේ.',
                    'All registered candidate accounts appear unique across email, phone, name & grade, and Student ID.'
                  )}
                </p>
              </div>
            ) : (
              <>
                {/* Smart Selection Controls */}
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleAutoSelectDuplicatesInModal('exact_only')}
                      className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[11px] flex items-center gap-1.5 shadow-2xs cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>
                        {tr(
                          'ஒரே மாணவர் நகல்களை மட்டும் தேர்ந்தெடு',
                          'නිවැරදි අනුපිටපත් ස්වයංක්‍රීයව තෝරන්න (එකම ශිෂ්‍යයා)',
                          'Auto-Select Exact Duplicates (Same Student)'
                        )}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAutoSelectDuplicatesInModal('all_extras')}
                      className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-[11px] flex items-center gap-1.5 shadow-2xs cursor-pointer"
                    >
                      <CheckSquare className="w-3.5 h-3.5" />
                      <span>
                        {tr(
                          'அனைத்து தொகுப்புகளிலும் 1 பிரதான கணக்கை மட்டும் வைத்து மற்றவற்றைத் தேர்ந்தெடு',
                          'සියලු අමතර ගිණුම් ස්වයංක්‍රීයව තෝරන්න (කණ්ඩායමකට 1 හොඳම ගිණුමක් තබන්න)',
                          'Auto-Select All Extras (Keep 1 Best per Group)'
                        )}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDupRemovalSelectedIds(new Set());
                        setDupModalConfirming(false);
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 font-semibold text-[11px] cursor-pointer"
                    >
                      {tr('தேர்வை அழி', 'තේරීම ඉවත් කරන්න', 'Clear Selection')}
                    </button>
                  </div>
                  <span className="text-[11px] text-slate-500">
                    {tr(
                      'குறிப்பு: சகோதரர்கள் ஒரே பெற்றோர் மின்னஞ்சலைப் பகிரலாம்',
                      'ඉඟිය: සහෝදර සහෝදරියන් දෙමාපිය විද්‍යුත් තැපෑල/දුරකථනය බෙදා ගත හැක; මකා දැමීමට පෙර නම් පරීක්ෂා කරන්න',
                      'Tip: Siblings may share parent email/phone; verify names before deleting'
                    )}
                  </span>
                </div>

                {/* Clustered Duplicate Groups */}
                <div className="space-y-4 max-h-[52vh] overflow-y-auto pr-1">
                  {duplicateGroups.map((grp, gIdx) => {
                    const keepId =
                      dupKeepOverrides[grp.groupId] && grp.members.some((m) => m.id === dupKeepOverrides[grp.groupId])
                        ? dupKeepOverrides[grp.groupId]
                        : grp.recommendedKeepId;

                    const translateDupReason = (r: string) => {
                      if (r === 'Same Name & Grade') return tr('ஒரே பெயர் & வகுப்பு', 'එකම නම සහ ශ්‍රේණිය', 'Same Name & Grade');
                      if (r === 'Same Name') return tr('ஒரே பெயர்', 'එකම නම', 'Same Name');
                      if (r === 'Shared Email') return tr('பகிரப்பட்ட மின்னஞ்சல்', 'බෙදාගත් විද්‍යුත් තැපෑල', 'Shared Email');
                      if (r === 'Shared Phone') return tr('பகிரப்பட்ட தொலைபேசி', 'බෙදාගත් දුරකථනය', 'Shared Phone');
                      if (r === 'Duplicate Student ID') return tr('நகல் மாணவர் எண்', 'අනුපිටපත් ශිෂ්‍ය අංකය', 'Duplicate Student ID');
                      if (r === 'Duplicate Username') return tr('நகல் பயனர்பெயர்', 'අනුපිටපත් පරිශීලක නාමය', 'Duplicate Username');
                      if (r === 'Matching Details') return tr('பொருந்தும் விபரங்கள்', 'ගැලපෙන තොරතුරු', 'Matching Details');
                      return r;
                    };

                    return (
                      <div
                        key={grp.groupId}
                        className={`rounded-2xl border-2 overflow-hidden ${
                          grp.isLikelySameStudent ? 'border-rose-300 bg-rose-50/30' : 'border-amber-200 bg-amber-50/20'
                        }`}
                      >
                        <div
                          className={`px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 border-b ${
                            grp.isLikelySameStudent
                              ? 'bg-rose-100/70 border-rose-200'
                              : 'bg-amber-100/60 border-amber-200'
                          }`}
                        >
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="px-2 py-0.5 rounded-md bg-slate-900 text-white font-black text-[10px]">
                              #{gIdx + 1}
                            </span>
                            <span className="font-extrabold text-slate-900 text-xs">{grp.matchSummary}</span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                grp.isLikelySameStudent
                                  ? 'bg-rose-600 text-white border-rose-700'
                                  : 'bg-amber-200 text-amber-950 border-amber-300'
                              }`}
                            >
                              {grp.isLikelySameStudent
                                ? tr('ஒரே மாணவர் நகல்', 'එකම ශිෂ්‍යයා විය හැකිය', 'Likely Same Student')
                                : tr('பகிரப்பட்ட தொடர்பு (சகோதரர்களாக இருக்கலாம்)', 'බෙදාගත් සම්බන්ධතාවය (නම් පරීක්ෂා කරන්න)', 'Shared Contact (Verify Names)')}
                            </span>
                            {grp.reasons.map((reason) => (
                              <span
                                key={reason}
                                className="px-2 py-0.5 rounded bg-white/90 border border-slate-200 text-[10px] font-semibold text-slate-700"
                              >
                                {translateDupReason(reason)}
                              </span>
                            ))}
                          </div>
                          <span className="text-[11px] font-bold text-slate-700">
                            {grp.members.length} {tr('கணக்குகள்', 'ගිණුම්', 'Accounts')}
                          </span>
                        </div>

                        <div className="p-3 grid grid-cols-1 md:grid-cols-2 gap-2.5">
                          {grp.members.map((m) => {
                            const isKept = m.id === keepId;
                            const isMarkedRemove = dupRemovalSelectedIds.has(m.id);
                            const mStats =
                              studentResultsStatsMap.get(m.id) ||
                              studentResultsStatsMap.get(m.studentId) || { examCount: 0, medalsWon: 0, avgPct: 0 };
                            const mPoints = m.referralPoints !== undefined ? m.referralPoints : 0;

                            return (
                              <div
                                key={m.id}
                                className={`p-3 rounded-xl border-2 transition-all flex flex-col justify-between gap-2.5 ${
                                  isMarkedRemove
                                    ? 'bg-rose-50 border-rose-500 shadow-xs'
                                    : isKept
                                    ? 'bg-emerald-50/70 border-emerald-400 shadow-xs'
                                    : 'bg-white border-slate-200'
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <span className="font-extrabold text-slate-900 text-xs truncate">
                                        {safeStr(m.name) || tr('பெயரிடப்படாத மாணவர்', 'නමක් නැති ශිෂ්‍යයා', 'Unnamed Student')}
                                      </span>
                                      {isKept && (
                                        <span className="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[9px] font-black uppercase">
                                          {tr('பிரதான கணக்கு', 'ප්‍රධාන ගිණුම', 'Primary Keep')}
                                        </span>
                                      )}
                                      {isMarkedRemove && (
                                        <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[9px] font-black uppercase">
                                          {tr('நீக்கப்படும்', 'ඉවත් කෙරේ', 'Will Remove')}
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-[10px] font-mono text-slate-500 mt-0.5">
                                      {m.studentId} {m.username ? `• @${m.username}` : ''} • {m.gradeLevel}
                                    </p>
                                    <p className="text-[10px] text-slate-600 truncate mt-0.5">
                                      {m.institution}
                                    </p>
                                  </div>

                                  <div className="flex items-center gap-1 shrink-0">
                                    {!isKept && (
                                      <button
                                        type="button"
                                        onClick={() => handleSetPrimaryKeepForGroup(grp.groupId, m.id)}
                                        className="px-2 py-1 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-900 font-bold text-[10px] border border-emerald-300 cursor-pointer"
                                        title={tr('இதனைப் பிரதான கணக்காக வைத்திரு', 'මෙය ප්‍රධාන ගිණුම ලෙස තබා ගන්න', 'Keep this account as Primary')}
                                      >
                                        {tr('இதை வைத்திரு', 'මෙය තබන්න', 'Keep This')}
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setDupRemovalSelectedIds((prev) => {
                                          const next = new Set(prev);
                                          if (next.has(m.id)) next.delete(m.id);
                                          else next.add(m.id);
                                          return next;
                                        });
                                        setDupModalConfirming(false);
                                      }}
                                      className={`px-2 py-1 rounded-lg font-bold text-[10px] border flex items-center gap-1 cursor-pointer ${
                                        isMarkedRemove
                                          ? 'bg-rose-600 text-white border-rose-700'
                                          : 'bg-white hover:bg-rose-50 text-rose-700 border-rose-300'
                                      }`}
                                    >
                                      {isMarkedRemove ? (
                                        <>
                                          <CheckSquare className="w-3 h-3" />
                                          <span>{tr('தேர்ந்தெடுத்தது', 'තෝරා ඇත', 'Selected')}</span>
                                        </>
                                      ) : (
                                        <>
                                          <Square className="w-3 h-3" />
                                          <span>{tr('நீக்கு', 'ඉවත් කරන්න', 'Remove')}</span>
                                        </>
                                      )}
                                    </button>
                                  </div>
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/70 text-[10px]">
                                  <div className="flex flex-wrap items-center gap-2 text-slate-600">
                                    {m.email && <span className="truncate max-w-[160px]">✉ {m.email}</span>}
                                    {m.phone && <span className="font-mono">📞 {m.phone}</span>}
                                  </div>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200 font-bold">
                                      {mStats.examCount} {tr('பரீட்சைகள்', 'විභාග', 'Exams')}
                                    </span>
                                    <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-bold">
                                      {mPoints} {tr('புள்ளிகள்', 'ලකුණු', 'pts')}
                                    </span>
                                    <span className="text-slate-400 font-mono">{formatDateLabel(m.createdAt)}</span>
                                    <button
                                      type="button"
                                      disabled={isDeleting || isBulkDeleting}
                                      onClick={() => setStudentToDelete(m)}
                                      className="p-1 text-rose-600 hover:bg-rose-100 rounded cursor-pointer"
                                      title={tr('இந்த ஒற்றைப் பதிவை உடனே நீக்குக', 'මෙම තනි ලියාපදිංචිය වහාම ඉවත් කරන්න', 'Delete this single registration immediately')}
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {deleteModalError && (
              <div className="p-3 bg-rose-50 border border-rose-300 rounded-xl flex items-start gap-2.5 text-xs text-rose-900">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span className="font-semibold leading-relaxed">{deleteModalError}</span>
              </div>
            )}

            {/* Modal Footer */}
            <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                disabled={isBulkDeleting}
                onClick={() => {
                  setIsDupModalOpen(false);
                  setDupModalConfirming(false);
                  setDeleteModalError(null);
                }}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
              >
                {tr('மூடு', 'වසන්න', 'Close')}
              </button>

              {duplicateGroups.length > 0 && (
                <div className="flex items-center gap-2">
                  {dupModalConfirming ? (
                    <div className="flex items-center gap-2 bg-rose-50 border border-rose-300 px-3 py-1.5 rounded-xl">
                      <span className="text-xs font-bold text-rose-900">
                        {tr(
                          `${dupRemovalSelectedIds.size} நகல் கணக்குகளை நிரந்தரமாக நீக்கவா?`,
                          `අනුපිටපත් ${dupRemovalSelectedIds.size}ක් ස්ථිරවම මකන්නද?`,
                          `Permanently delete ${dupRemovalSelectedIds.size} duplicate(s)?`
                        )}
                      </span>
                      <button
                        type="button"
                        disabled={isBulkDeleting}
                        onClick={() => setDupModalConfirming(false)}
                        className="px-2.5 py-1 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg cursor-pointer"
                      >
                        {tr('ரத்து செய்க', 'අවලංගු කරන්න', 'Cancel')}
                      </button>
                      <button
                        id="btn-confirm-dup-cleanup"
                        type="button"
                        disabled={isBulkDeleting || dupRemovalSelectedIds.size === 0}
                        onClick={() =>
                          handleConfirmBulkRemove(Array.from(dupRemovalSelectedIds), true)
                        }
                        className="px-3.5 py-1 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 rounded-lg flex items-center gap-1.5 cursor-pointer"
                      >
                        {isBulkDeleting ? (
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {isBulkDeleting
                            ? tr('நீக்கப்படுகிறது...', 'ඉවත් කරමින්...', 'Removing...')
                            : tr('நீக்குவதை உறுதிப்படுத்து', 'ඉවත් කිරීම තහවුරු කරන්න', 'Confirm Remove')}
                        </span>
                      </button>
                    </div>
                  ) : (
                    <button
                      id="btn-trigger-dup-cleanup"
                      type="button"
                      disabled={dupRemovalSelectedIds.size === 0 || isBulkDeleting}
                      onClick={() => setDupModalConfirming(true)}
                      className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-40 rounded-xl shadow-sm flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>
                        {tr(
                          `தேர்ந்தெடுக்கப்பட்ட நகல்களை நீக்கு (${dupRemovalSelectedIds.size})`,
                          `තෝරාගත් අනුපිටපත් ඉවත් කරන්න (${dupRemovalSelectedIds.size})`,
                          `Remove Selected Duplicates (${dupRemovalSelectedIds.size})`
                        )}
                      </span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </Modal>
      )}

      {/* Add New Student Registration Modal */}
      {isAddModalOpen && (
        <Modal
          isOpen={isAddModalOpen}
          onClose={() => !isCreatingStudent && setIsAddModalOpen(false)}
          title={tr(
            'புதிய மாணவரைச் சேர்க்க',
            'නව ශිෂ්‍ය අපේක්ෂකයෙකු ලියාපදිංචි කරන්න',
            'Register New Student Candidate'
          )}
          subtitle={tr(
            'மாணவர் விபரங்களை நேரடியாகத் தரவுத்தளத்தில் பதிவு செய்க',
            'Super Admin පුවරුවෙන් පිටව නොගොස් Firestore හි සෘජුවම ශිෂ්‍ය ගිණුමක් සාදන්න',
            'Create a student account directly in Firestore without leaving Super Admin'
          )}
        >
          <form onSubmit={handleCreateStudent} className="space-y-4 text-xs">
            <div className="flex items-center justify-between gap-2 p-2.5 bg-blue-50 border border-blue-200 rounded-xl">
              <span className="text-[11px] text-blue-900 font-medium">
                {tr(
                  'சோதனைக்காக விரைவாக மாதிரி மாணவர் விபரங்களை நிரப்ப வேண்டுமா?',
                  'ඉක්මන් පරීක්ෂණ / නියැදි ශිෂ්‍ය තොරතුරු අවශ්‍යද?',
                  'Need a quick test/demo candidate entry?'
                )}
              </span>
              <button
                type="button"
                onClick={fillSampleStudentForm}
                className="px-2.5 py-1 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer"
              >
                <Sparkles className="w-3 h-3" />
                <span>{tr('சோதனை விபரம் நிரப்பு', 'නියැදි ශිෂ්‍යයා පුරවන්න', 'Fill Sample Student')}</span>
              </button>
            </div>

            {addStudentError && (
              <div className="p-3 bg-rose-50 border border-rose-300 rounded-xl flex items-start gap-2 text-rose-900 font-semibold">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{addStudentError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 mb-1">
                  {tr('முழுப் பெயர் *', 'සම්පූර්ණ නම *', 'Full Name *')}
                </label>
                <input
                  type="text"
                  required
                  value={addForm.fullName}
                  onChange={(e) => setAddForm({ ...addForm, fullName: e.target.value })}
                  placeholder={tr('உ-ம்: கவின்ராஜ் ச.', 'උදා: කවින්රාජ් එස්.', 'e.g. Kavinraj S.')}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">{tr('மாணவர் அடையாள எண் *', 'ශිෂ්‍ය හැඳුනුම්පත් අංකය *', 'Student ID *')}</label>
                <input
                  type="text"
                  required
                  value={addForm.studentId}
                  onChange={(e) => setAddForm({ ...addForm, studentId: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">{tr('பயனர்பெயர் *', 'පරිශීලක නාමය *', 'Username *')}</label>
                <input
                  type="text"
                  required
                  value={addForm.username}
                  onChange={(e) => setAddForm({ ...addForm, username: e.target.value })}
                  placeholder={tr('உ-ம்: kavin_2026', 'උදා: kavin_2026', 'e.g. kavin_2026')}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">{tr('மின்னஞ்சல் *', 'විද්‍යුත් තැපෑල *', 'Email *')}</label>
                <input
                  type="email"
                  required
                  value={addForm.email}
                  onChange={(e) => setAddForm({ ...addForm, email: e.target.value })}
                  placeholder="student@example.com"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">{tr('தொலைபேசி எண்', 'දුරකථන අංකය', 'Phone')}</label>
                <input
                  type="text"
                  value={addForm.phone}
                  onChange={(e) => setAddForm({ ...addForm, phone: e.target.value })}
                  placeholder="+94 77 123 4567"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">{tr('தரம் / வகுப்பு *', 'ශ්‍රේණිය *', 'Grade *')}</label>
                <select
                  value={addForm.grade}
                  onChange={(e) => setAddForm({ ...addForm, grade: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  {AVAILABLE_GRADES.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">{tr('மாவட்டம் *', 'දිස්ත්‍රික්කය *', 'District *')}</label>
                <select
                  value={addForm.district}
                  onChange={(e) => setAddForm({ ...addForm, district: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  {SRI_LANKA_DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">{tr('பாடசாலை / கல்வி நிறுவனம் *', 'පාසල / ආයතනය *', 'School / Institution *')}</label>
                <input
                  type="text"
                  required
                  value={addForm.school}
                  onChange={(e) => setAddForm({ ...addForm, school: e.target.value })}
                  placeholder={tr('உ-ம்: யாழ்ப்பாணம் இந்துக் கல்லூரி', 'උදා: යාපනය හින්දු විද්‍යාලය', 'e.g. Jaffna Hindu College')}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">{tr('ஆரம்பக் கடவுச்சொல் *', 'ආරම්භක මුරපදය *', 'Initial Password *')}</label>
                <input
                  type="text"
                  required
                  value={addForm.password}
                  onChange={(e) => setAddForm({ ...addForm, password: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={isCreatingStudent}
                onClick={() => setIsAddModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
              >
                {tr('ரத்து செய்க', 'අවලංගු කරන්න', 'Cancel')}
              </button>
              <button
                id="btn-submit-add-student"
                type="submit"
                disabled={isCreatingStudent}
                className="px-4 py-2 text-xs font-bold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg flex items-center gap-1.5 cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>
                  {isCreatingStudent
                    ? tr('சேர்க்கப்படுகிறது...', 'එක් කරමින්...', 'Adding...')
                    : tr('மாணவரைச் சேர்க்க', 'ශිෂ්‍යයා ලියාපදිංචි කරන්න', 'Register Student')}
                </span>
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};


import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { APP_LOGO } from '../../assets/logo';
import {
  GraduationCap,
  Lock,
  Mail,
  User,
  Phone,
  School,
  Calendar,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  PenLine,
  ListFilter,
  Eye,
  EyeOff,
  Hash,
  MapPin,
  Compass,
  AtSign,
  RefreshCw,
  Gift,
  Clock,
  Share2,
  Trophy,
  Key,
  Copy,
  Check,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import {
  loginWithEmailPassword,
  registerStudentAccount,
  lookupStudentForRecovery,
  sendRecoveryVerificationCode,
  verifyRecoveryCodeAndResetPassword,
  RecoveryLookupResult,
  RecoverySendResult,
  saveActiveUser,
  signInSuperAdminWithGoogle,
  configureSuperAdminPasswordWithGoogle,
} from '../../services/firebaseService';
import { AVAILABLE_GRADES } from '../../lib/gradeUtils';
import { SRI_LANKA_25_DISTRICTS } from '../../data/sriLankaDistricts';
import { ShareModal } from '../common/ShareModal';
import { PoweredByFooter } from '../common/PoweredByFooter';

const SRI_LANKA_DISTRICTS = SRI_LANKA_25_DISTRICTS.map((d) => d.nameEn);

const generateSuggestedStudentId = () => {
  const year = new Date().getFullYear();
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `STU-${year}-${rand}`;
};

export const AuthView: React.FC = () => {
  const {
    language,
    setLanguage,
    t,
    setCurrentAuthUser,
    setCurrentPortal,
    setStudentNav,
    setAdminNav,
    setSuperAdminNav,
  } = useApp();

  const [mode, setMode] = useState<'login' | 'register_student'>('login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [sessionTimeoutNotice, setSessionTimeoutNotice] = useState<string | null>(null);

  useEffect(() => {
    try {
      const msg = sessionStorage.getItem('hnc_session_timeout_msg');
      if (msg) {
        setSessionTimeoutNotice(msg);
        sessionStorage.removeItem('hnc_session_timeout_msg');
      }
    } catch {}
  }, []);

  // Login form state
  const [loginIdentifier, setLoginIdentifier] = useState(''); // Student ID / Username / Email
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Student registration form state - all fields requested by user:
  // Full name, Grade, Date of birth, Student ID, School, District, Address, Phone number, Email, Username, Password, Confirm password, Referral code
  const [studentForm, setStudentForm] = useState({
    fullName: '',
    grade: 'Grade 11 (O/L)',
    dateOfBirth: '',
    studentId: generateSuggestedStudentId(),
    school: '',
    district: 'Jaffna',
    address: '',
    phone: '',
    email: '',
    username: '',
    password: '',
    confirmPassword: '',
    referralCode: '',
  });

  const [autoRefApplied, setAutoRefApplied] = useState<string | null>(null);
  const [invitedCompId, setInvitedCompId] = useState<string | null>(null);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);

  // Check URL pathname (/hnc-competition/register) and query parameters (?ref=HNC-XXX, ?register=true, ?comp=XXX)
  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        const pathname = window.location.pathname.toLowerCase();
        const params = new URLSearchParams(window.location.search);
        const ref = params.get('ref');
        const reg = params.get('register') || params.get('signup') || params.get('mode');
        const comp = params.get('comp');

        if (pathname.endsWith('/register') || pathname.includes('/hnc-competition/register')) {
          setMode('register_student');
        }

        if (ref) {
          const cleanRef = ref.trim().toUpperCase();
          setStudentForm((prev) => ({ ...prev, referralCode: cleanRef }));
          setAutoRefApplied(cleanRef);
          setMode('register_student');
        }

        if (reg === 'true' || reg === '1' || reg === 'register') {
          setMode('register_student');
        }

        if (comp) {
          const cleanComp = comp.trim();
          setInvitedCompId(cleanComp);
          try {
            sessionStorage.setItem('hnc_target_competition', cleanComp);
          } catch {}
          // Automatically set register mode so student registers or logs in to join
          setMode('register_student');
        }

        const accessMode = params.get('access');
        if (accessMode === 'portal' || accessMode === 'registrar') {
          setShowVerifiedAccessModal(true);
        }
      }
    } catch {}
  }, []);

  // Hidden institutional verification modal (strictly invisible to general users)
  const [showVerifiedAccessModal, setShowVerifiedAccessModal] = useState(false);
  const [showPasswordActivateModal, setShowPasswordActivateModal] = useState(false);
  const logoTapCountRef = React.useRef(0);
  const logoTapTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleLogoTapSecret = () => {
    logoTapCountRef.current += 1;
    if (logoTapTimerRef.current) {
      clearTimeout(logoTapTimerRef.current);
    }
    if (logoTapCountRef.current >= 5) {
      logoTapCountRef.current = 0;
      setError(null);
      setShowVerifiedAccessModal(true);
      return;
    }
    logoTapTimerRef.current = setTimeout(() => {
      logoTapCountRef.current = 0;
    }, 2500);
  };

  useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.ctrlKey && ev.shiftKey && (ev.key === 'A' || ev.key === 'a')) {
        ev.preventDefault();
        setError(null);
        setShowVerifiedAccessModal(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const [isCustomDistrict, setIsCustomDistrict] = useState(false);
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showRegConfirmPassword, setShowRegConfirmPassword] = useState(false);

  // Forgot Password Recovery modal state (3-step verified Email Code / Phone OTP)
  const [showForgotPasswordModal, setShowForgotPasswordModal] = useState(false);
  const [forgotStep, setForgotStep] = useState<'lookup' | 'verify' | 'done'>('lookup');
  const [forgotIdentifier, setForgotIdentifier] = useState('');
  const [forgotAccount, setForgotAccount] = useState<RecoveryLookupResult | null>(null);
  const [forgotChannel, setForgotChannel] = useState<'email' | 'phone'>('email');
  const [forgotSendState, setForgotSendState] = useState<RecoverySendResult | null>(null);
  const [forgotOtpCode, setForgotOtpCode] = useState('');
  const [forgotNewPassword, setForgotNewPassword] = useState('');
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState('');
  const [showForgotNewPassword, setShowForgotNewPassword] = useState(false);
  const [forgotResendCooldown, setForgotResendCooldown] = useState(0);
  const [isForgotLoading, setIsForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState<string | null>(null);
  const [forgotSuccess, setForgotSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (forgotResendCooldown <= 0) return;
    const timer = setTimeout(() => setForgotResendCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(timer);
  }, [forgotResendCooldown]);

  const resetForgotModalState = (initialId = '') => {
    setForgotStep('lookup');
    setForgotIdentifier(initialId);
    setForgotAccount(null);
    setForgotChannel('email');
    setForgotSendState(null);
    setForgotOtpCode('');
    setForgotNewPassword('');
    setForgotConfirmPassword('');
    setShowForgotNewPassword(false);
    setForgotResendCooldown(0);
    setForgotError(null);
    setForgotSuccess(null);
  };

  const handleForgotLookupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError(null);
    setForgotSuccess(null);

    const target = forgotIdentifier.trim();
    if (!target) {
      setForgotError(
        language === 'ta'
          ? 'உங்கள் மாணவர் ID, பயனர் பெயர் அல்லது மின்னஞ்சலை உள்ளிடவும்.'
          : language === 'si'
          ? 'කරුණාකර ඔබගේ ශිෂ්‍ය අංකය, පරිශීලක නාමය හෝ විද්‍යුත් තැපෑල ඇතුළත් කරන්න.'
          : 'Please enter your Student ID, Username, or Email.'
      );
      return;
    }

    setIsForgotLoading(true);
    try {
      const account = await lookupStudentForRecovery(target);
      setForgotAccount(account);
      setForgotChannel(account.email ? 'email' : 'phone');
      setForgotSendState(null);
      setForgotOtpCode('');
      setForgotStep('verify');
    } catch (err: any) {
      console.warn('Forgot Password lookup notice:', err?.message || err);
      const rawMsg = err?.message || '';
      if (rawMsg.includes('Multiple student accounts')) {
        setForgotError(
          language === 'ta'
            ? 'இந்த மின்னஞ்சலில் ஒன்றுக்கும் மேற்பட்ட உடன்பிறப்புகள் (Siblings) பதிவு செய்யப்பட்டுள்ளனர். உங்கள் மாணவர் அடையாள எண் (Student ID) அல்லது பயனர் பெயர் (Username) உள்ளிடவும்.'
            : language === 'si'
            ? 'මෙම විද්‍යුත් තැපෑල යටතේ සහෝදර සිසුන් කිහිප දෙනෙකු ලියාපදිංචි වී ඇත. කරුණාකර ඔබගේ ශිෂ්‍ය අංකය හෝ පරිශීලක නාමය ඇතුළත් කරන්න.'
            : rawMsg
        );
      } else if (rawMsg.includes('No account found matching')) {
        setForgotError(
          language === 'ta'
            ? 'இந்த மாணவர் அடையாள எண் (Student ID), பயனர் பெயர் அல்லது மின்னஞ்சலுடன் கணக்கு எதுவும் காணப்படவில்லை. தயவுசெய்து சரிபார்த்து மீண்டும் முயற்சிக்கவும்.'
            : language === 'si'
            ? 'මෙම ශිෂ්‍ය අංකය, පරිශීලක නාමය හෝ විද්‍යුත් තැපෑලට ගැලපෙන ගිණුමක් හමු නොවීය. කරුණාකර නැවත පරීක්ෂා කරන්න.'
            : 'No account found matching this Student ID, Username, or Email. Please verify and try again.'
        );
      } else {
        setForgotError(
          language === 'ta'
            ? 'பயனர் கணக்கைக் கண்டறிய முடியவில்லை. உங்கள் மாணவர் எண் அல்லது பயனர் பெயரைச் சரிபார்க்கவும்.'
            : language === 'si'
            ? 'පරිශීලක ගිණුම සොයාගත නොහැකි විය. කරුණාකර ශිෂ්‍ය අංකය හෝ පරිශීලක නාමය පරීක්ෂා කරන්න.'
            : rawMsg || 'Failed to locate user account. Please check Student ID / Username.'
        );
      }
    } finally {
      setIsForgotLoading(false);
    }
  };

  const handleSendForgotOtp = async () => {
    if (!forgotAccount) return;
    setForgotError(null);
    setForgotSuccess(null);
    setIsForgotLoading(true);
    try {
      const res = await sendRecoveryVerificationCode({
        account: forgotAccount,
        channel: forgotChannel,
        recaptchaContainerId: 'forgot-recaptcha-container',
      });
      setForgotSendState(res);

      if (res.mode === 'server_otp' || res.mode === 'firebase_phone_otp') {
        setForgotResendCooldown(60);
        setForgotSuccess(
          language === 'ta'
            ? `6 இலக்க சரிபார்ப்புக் குறியீடு (${forgotChannel === 'email' ? 'மின்னஞ்சல்' : 'SMS OTP'}) ${res.maskedTarget} முகவரிக்கு அனுப்பப்பட்டது.`
            : language === 'si'
            ? `අංක 6ක සත්‍යාපන කේතය ${res.maskedTarget} වෙත යවන ලදී.`
            : `A 6-digit verification code has been sent to ${res.maskedTarget}.`
        );
      } else if (res.mode === 'firebase_reset_link') {
        setForgotSuccess(
          language === 'ta'
            ? `கடவுச்சொல் மீட்டமைப்பு இணைப்பு ${res.maskedTarget} மின்னஞ்சலுக்கு அனுப்பப்பட்டது. Inbox / Spam-ஐச் சரிபார்க்கவும்.`
            : language === 'si'
            ? `මුරපදය යළි සැකසීමේ සබැඳිය ${res.maskedTarget} වෙත යවන ලදී. කරුණාකර ඔබගේ විද්‍යුත් තැපෑල පරීක්ෂා කරන්න.`
            : `A password reset link was sent to ${res.maskedTarget}. Please check your inbox and spam folder.`
        );
      } else {
        setForgotError(
          forgotChannel === 'email'
            ? language === 'ta'
              ? 'மின்னஞ்சல் OTP சேவை இன்னும் அமைக்கப்படவில்லை. தொலைபேசி SMS OTP முறையை முயற்சிக்கவும் அல்லது நிர்வாகியைத் தொடர்பு கொள்ளவும்.'
              : language === 'si'
              ? 'විද්‍යුත් තැපැල් OTP සේවාව තවම සකසා නොමැත. කරුණාකර දුරකථන SMS OTP උත්සාහ කරන්න හෝ පරිපාලකයෙකු අමතන්න.'
              : 'Email OTP delivery is not configured on the server yet. Please try Phone SMS OTP or contact an administrator.'
            : language === 'ta'
            ? 'தொலைபேசி SMS OTP சேவை இன்னும் இயக்கப்படவில்லை. மின்னஞ்சல் முறையை முயற்சிக்கவும்.'
            : language === 'si'
            ? 'දුරකථන SMS OTP සේවාව තවම සක්‍රීය කර නොමැත. කරුණාකර විද්‍යුත් තැපැල් සත්‍යාපනය උත්සාහ කරන්න.'
            : 'Phone SMS OTP is not enabled yet (enable Phone Sign-In in Firebase Console or configure Twilio Secrets). Please try Email verification.'
        );
      }
    } catch (err: any) {
      const raw = String(err?.message || '');
      if (raw === 'NO_EMAIL_ON_ACCOUNT') {
        setForgotError(
          language === 'ta'
            ? 'இந்தக் கணக்கில் மின்னஞ்சல் முகவரி பதிவு செய்யப்படவில்லை. தொலைபேசி OTP முறையைத் தேர்ந்தெடுக்கவும்.'
            : language === 'si'
            ? 'මෙම ගිණුමේ විද්‍යුත් තැපැල් ලිපිනයක් ලියාපදිංචි කර නොමැත. කරුණාකර දුරකථන OTP උත්සාහ කරන්න.'
            : 'No email address is registered on this account. Please try Phone OTP.'
        );
      } else if (raw === 'NO_PHONE_ON_ACCOUNT') {
        setForgotError(
          language === 'ta'
            ? 'இந்தக் கணக்கில் செல்லுபடியாகும் தொலைபேசி எண் பதிவு செய்யப்படவில்லை. மின்னஞ்சல் முறையைத் தேர்ந்தெடுக்கவும்.'
            : language === 'si'
            ? 'මෙම ගිණුමේ වලංගු දුරකථන අංකයක් ලියාපදිංචි කර නොමැත. කරුණාකර විද්‍යුත් තැපැල් සත්‍යාපනය උත්සාහ කරන්න.'
            : 'No valid phone number is registered on this account. Please try Email verification.'
        );
      } else if (raw.startsWith('RATE_LIMITED:')) {
        const secs = raw.split(':')[1] || '30';
        setForgotError(
          language === 'ta'
            ? `தயவுசெய்து ${secs} வினாடிகள் காத்திருந்து மீண்டும் குறியீட்டை அனுப்பவும்.`
            : language === 'si'
            ? `නව කේතයක් ඉල්ලීමට පෙර කරුණාකර තත්පර ${secs}ක් රැඳී සිටින්න.`
            : `Please wait ${secs} seconds before requesting another code.`
        );
      } else {
        setForgotError(
          language === 'ta'
            ? 'சரிபார்ப்புக் குறியீட்டை அனுப்ப முடியவில்லை. மீண்டும் முயற்சிக்கவும்.'
            : language === 'si'
            ? 'සත්‍යාපන කේතය යැවීමට නොහැකි විය. කරුණාකර නැවත උත්සාහ කරන්න.'
            : raw || 'Could not send verification code. Please try again.'
        );
      }
    } finally {
      setIsForgotLoading(false);
    }
  };

  const handleVerifyForgotOtpAndReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotAccount || !forgotSendState) return;
    if (forgotSendState.mode !== 'server_otp' && forgotSendState.mode !== 'firebase_phone_otp') return;

    setForgotError(null);
    setForgotSuccess(null);

    if (!/^\d{6}$/.test(forgotOtpCode.trim())) {
      setForgotError(
        language === 'ta'
          ? 'சரியான 6 இலக்க OTP குறியீட்டை உள்ளிடவும்.'
          : language === 'si'
          ? 'කරුණාකර නිවැරදි අංක 6 සත්‍යාපන කේතය ඇතුළත් කරන්න.'
          : 'Please enter the 6-digit verification code.'
      );
      return;
    }
    if (forgotNewPassword.trim().length < 6) {
      setForgotError(
        language === 'ta'
          ? 'புதிய கடவுச்சொல் குறைந்தது 6 எழுத்துகள் இருக்க வேண்டும்.'
          : language === 'si'
          ? 'නව මුරපදය අවම වශයෙන් අක්ෂර 6ක් විය යුතුය.'
          : 'New password must be at least 6 characters long.'
      );
      return;
    }
    if (forgotNewPassword.trim() !== forgotConfirmPassword.trim()) {
      setForgotError(
        language === 'ta'
          ? 'கடவுச்சொற்கள் பொருந்தவில்லை. மீண்டும் சரிபார்க்கவும்.'
          : language === 'si'
          ? 'මුරපද නොගැලපේ. කරුණාකර ක්ෂේත්‍ර දෙකම පරීක්ෂා කරන්න.'
          : 'Passwords do not match. Please verify both fields.'
      );
      return;
    }

    setIsForgotLoading(true);
    try {
      await verifyRecoveryCodeAndResetPassword({
        uid: forgotAccount.uid,
        mode: forgotSendState.mode,
        code: forgotOtpCode.trim(),
        newPassword: forgotNewPassword.trim(),
        challengeId: forgotSendState.mode === 'server_otp' ? forgotSendState.challengeId : undefined,
        confirmationResult: forgotSendState.mode === 'firebase_phone_otp' ? forgotSendState.confirmationResult : undefined,
        expectedPhoneE164: forgotSendState.mode === 'firebase_phone_otp' ? forgotSendState.expectedPhoneE164 : undefined,
      });

      setLoginIdentifier(forgotAccount.username || forgotAccount.studentId || forgotAccount.email);
      setLoginPassword(forgotNewPassword.trim());
      setForgotStep('done');
      setForgotSuccess(
        language === 'ta'
          ? 'உங்கள் கடவுச்சொல் வெற்றிகரமாக மாற்றப்பட்டது! இப்போது புதிய கடவுச்சொல்லுடன் உள்நுழையலாம்.'
          : language === 'si'
          ? 'ඔබගේ මුරපදය සාර්ථකව යාවත්කාලීන කරන ලදී! දැන් ඔබට නව මුරපදයෙන් පිවිසිය හැක.'
          : 'Your password has been verified and updated! You can now sign in.'
      );
    } catch (err: any) {
      const code = String(err?.message || err?.code || '');
      if (code.includes('INCORRECT_CODE') || code.includes('invalid-verification-code')) {
        setForgotError(
          language === 'ta'
            ? 'தவறான சரிபார்ப்புக் குறியீடு (OTP). உங்கள் மின்னஞ்சல் / SMS-ஐச் சரிபார்த்து மீண்டும் உள்ளிடவும்.'
            : language === 'si'
            ? 'වැරදි සත්‍යාපන කේතයකි. කරුණාකර ඔබගේ විද්‍යුත් තැපෑල / SMS පරීක්ෂා කර නැවත උත්සාහ කරන්න.'
            : 'Invalid verification code. Please check your Email / SMS and try again.'
        );
      } else if (code.includes('CODE_EXPIRED') || code.includes('code-expired')) {
        setForgotError(
          language === 'ta'
            ? 'குறியீட்டின் நேரம் முடிந்துவிட்டது. புதிய குறியீட்டை மீண்டும் அனுப்பவும்.'
            : language === 'si'
            ? 'සත්‍යාපන කේතය කල් ඉකුත් වී ඇත. කරුණාකර නව කේතයක් ඉල්ලන්න.'
            : 'Verification code expired. Please request a new code.'
        );
      } else if (code.includes('TOO_MANY_ATTEMPTS')) {
        setForgotError(
          language === 'ta'
            ? 'பல தவறான முயற்சிகள். புதிய குறியீட்டை மீண்டும் அனுப்பவும்.'
            : language === 'si'
            ? 'වැරදි උත්සාහයන් වැඩිය. කරුණාකර නව සත්‍යාපන කේතයක් ඉල්ලන්න.'
            : 'Too many failed attempts. Please request a new verification code.'
        );
      } else {
        setForgotError(
          language === 'ta'
            ? 'சரிபார்ப்பு தோல்வியடைந்தது. குறியீட்டைச் சரிபார்த்து மீண்டும் முயற்சிக்கவும்.'
            : language === 'si'
            ? 'සත්‍යාපනය අසාර්ථක විය. කේතය පරීක්ෂා කර නැවත උත්සාහ කරන්න.'
            : err?.message || 'Verification failed. Please check the code and try again.'
        );
      }
    } finally {
      setIsForgotLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    const identifier = loginIdentifier.trim();
    if (!identifier || !loginPassword) {
      setError(
        language === 'ta'
          ? 'மாணவர் எண் / பயனர் பெயர் மற்றும் கடவுச்சொல்லை உள்ளிடவும்.'
          : language === 'si'
          ? 'කරුණාකර ශිෂ්‍ය අංකය / පරිශීලක නාමය සහ මුරපදය ඇතුළත් කරන්න.'
          : 'Please enter your Student ID or Username and password.'
      );
      return;
    }

    setLoading(true);
    try {
      const { userProfile } = await loginWithEmailPassword(identifier, loginPassword);
      saveActiveUser(userProfile);
      setCurrentAuthUser(userProfile);
      setCurrentPortal(userProfile.role);
      if (userProfile.role === 'student') {
        setStudentNav('Dashboard');
      } else if (userProfile.role === 'admin') {
        setAdminNav('Dashboard');
      } else if (userProfile.role === 'super_admin') {
        setSuperAdminNav('Dashboard');
      }
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('hnc_force_ready'));
      }
    } catch (err: any) {
      console.warn('Login attempt notification:', err?.message || err);
      let msg = err.message || 'Authentication failed. Please verify credentials.';
      const rawMsg = err.message || '';
      if (rawMsg === 'OWNER_PASSWORD_NOT_LINKED') {
        setError(null);
        setShowPasswordActivateModal(true);
        return;
      }
      if (
        rawMsg === 'QUOTA_EXCEEDED' ||
        err?.code === 'resource-exhausted' ||
        rawMsg.toLowerCase().includes('quota exceeded')
      ) {
        msg =
          language === 'ta'
            ? 'Firebase இலவச தினசரி வாசிப்பு வரம்பு (Daily Quota) முடிவடைந்துள்ளது. இது நாளை தானாகப் புதுப்பிக்கப்படும் அல்லது Firebase Console-இல் திட்டத்தை மேம்படுத்தலாம்.'
            : language === 'si'
            ? 'Firebase දෛනික නොමිලේ කියවීමේ සීමාව (Daily Quota) අවසන් වී ඇත. එය හෙට ස්වයංක්‍රීයව යාවත්කාලීන වේ.'
            : 'Firebase daily free-tier read quota exceeded. It resets automatically tomorrow, or you can upgrade the plan in Firebase Console.';
      } else if (rawMsg.includes('Multiple student accounts (siblings) are registered with this email')) {
        msg =
          language === 'ta'
            ? 'இந்த மின்னஞ்சலில் ஒன்றுக்கும் மேற்பட்ட உடன்பிறப்புகள் (Siblings) பதிவு செய்யப்பட்டுள்ளனர். உங்கள் மாணவர் அடையாள எண் (Student ID) அல்லது பயனர் பெயர் (Username) கொண்டு உள்நுழையவும்.'
            : language === 'si'
            ? 'මෙම විද්‍යුත් තැපෑල යටතේ සහෝදර සිසුන් කිහිප දෙනෙකු ලියාපදිංචි වී ඇත. කරුණාකර ඔබගේ ශිෂ්‍ය අංකය (Student ID) හෝ පරිශීලක නාමය (Username) මඟින් ලොග් වන්න.'
            : 'Multiple student accounts (siblings) share this email. Please sign in using your specific Student ID or Username.';
      } else if (rawMsg.includes('No user account found with this Student ID or Username')) {
        msg =
          language === 'ta'
            ? 'இந்த மாணவர் எண் அல்லது பயனர் பெயரில் கணக்கு காணப்படவில்லை. தயவுசெய்து சரிபார்க்கவும்.'
            : language === 'si'
            ? 'මෙම ශිෂ්‍ය අංකය හෝ පරිශීලක නාමය සහිත ගිණුමක් හමු නොවීය. කරුණාකර නැවත පරීක්ෂා කරන්න.'
            : 'No user account found with this Student ID or Username. Please verify and try again.';
      } else if (
        err.code === 'auth/network-request-failed' ||
        rawMsg.includes('network-request-failed') ||
        rawMsg.includes('Network offline') ||
        rawMsg.includes('timed out') ||
        rawMsg.includes('Failed to fetch')
      ) {
        msg =
          language === 'ta'
            ? 'இணைய இணைப்பு பிழை அல்லது சேவையக இணைப்பு தாமதமாகிறது. தயவுசெய்து சிறிது நேரம் கழித்து மீண்டும் முயற்சிக்கவும்.'
            : language === 'si'
            ? 'ජාල සම්බන්ධතා දෝෂයක්. කරුණාකර නැවත උත්සාහ කරන්න.'
            : 'Network connection issue or request timed out. Please check your connection and try again.';
      } else if (
        err.code === 'auth/invalid-credential' ||
        err.code === 'auth/wrong-password' ||
        rawMsg.includes('Invalid password')
      ) {
        msg =
          language === 'ta'
            ? 'தவறான கடவுச்சொல் அல்லது பயனர் விபரம். தயவுசெய்து மீண்டும் சரிபார்க்கவும்.'
            : language === 'si'
            ? 'වැරදි මුරපදය හෝ පරිශීලක තොරතුරු. කරුණාකර නැවත පරීක්ෂා කරන්න.'
            : 'Invalid password. Please check your credentials.';
      } else if (rawMsg.includes('inactive or suspended')) {
        msg =
          language === 'ta'
            ? 'உங்கள் கணக்கு தற்போது செயலிழந்துள்ளது அல்லது இடைநிறுத்தப்பட்டுள்ளது. நிர்வாகியைத் தொடர்பு கொள்ளவும்.'
            : language === 'si'
            ? 'ඔබගේ ගිණුම දැනට අක්‍රිය හෝ අත්හිටුවා ඇත. කරුණාකර පරිපාලක අමතන්න.'
            : 'Your account is currently inactive or suspended. Please contact the administrator.';
      } else if (err.code === 'auth/user-not-found') {
        msg =
          language === 'ta'
            ? 'இந்த மாணவர் எண் / பயனர் பெயரில் கணக்கு இல்லை.'
            : language === 'si'
            ? 'මෙම ශිෂ්‍ය අංකය / පරිශීලක නාමය සහිත ගිණුමක් හමු නොවීය.'
            : 'No user account found with this identifier.';
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleActivatePasswordWithGoogle = async () => {
    setError(null);
    setSuccessMessage(null);
    setLoading(true);
    try {
      const { userProfile } = await configureSuperAdminPasswordWithGoogle(loginPassword);
      setShowPasswordActivateModal(false);
      saveActiveUser(userProfile);
      setCurrentAuthUser(userProfile);
      setCurrentPortal(userProfile.role);
      setSuperAdminNav('Dashboard');
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('hnc_force_ready'));
      }
    } catch (err: any) {
      console.warn('Password activation verification notice:', err?.message || err);
      const code = err?.code || '';
      const rawMsg = err?.message || '';
      const currentHost = typeof window !== 'undefined' ? window.location.hostname : '';
      if (code === 'auth/unauthorized-domain' || rawMsg.includes('unauthorized-domain')) {
        setError(
          language === 'ta'
            ? `இந்த இணைய முகவரி (${currentHost}) Firebase Authorized Domains-இல் சேர்க்கப்படவில்லை. Firebase Console → Authentication → Settings → Authorized domains-இல் "${currentHost}" முகவரியைச் சேர்த்து மீண்டும் முயற்சிக்கவும்.`
            : language === 'si'
            ? `මෙම වෙබ් ලිපිනය (${currentHost}) Firebase Authorized Domains හි අනුමත කර නොමැත. කරුණාකර Firebase Console → Authentication → Settings → Authorized domains වෙත "${currentHost}" එක් කර නැවත උත්සාහ කරන්න.`
            : `Domain "${currentHost}" is not authorized for Google Sign-In. Add "${currentHost}" under Firebase Console → Authentication → Settings → Authorized domains and retry.`
        );
      } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setError(
          language === 'ta'
            ? 'Google சரிபார்ப்பு சாளரம் மூடப்பட்டது. மீண்டும் முயற்சிக்கவும்.'
            : language === 'si'
            ? 'Google සත්‍යාපන කවුළුව වසා දමන ලදී. කරුණාකර නැවත උත්සාහ කරන්න.'
            : 'Google verification popup was closed. Please try again.'
        );
      } else if (code === 'auth/popup-blocked') {
        setError(
          language === 'ta'
            ? 'உலாவி Popup-ஐ தடுத்துள்ளது. அனுமதி வழங்கி மீண்டும் முயற்சிக்கவும்.'
            : language === 'si'
            ? 'බ්‍රවුසරය මගින් Popup අවහිර කර ඇත. කරුණාකර අවසර දී නැවත උත්සාහ කරන්න.'
            : 'Browser blocked the Google popup. Please allow popups and try again.'
        );
      } else {
        setError(
          language === 'ta'
            ? 'சரிபார்ப்பு தோல்வியடைந்தது. அணுகல் மறுக்கப்பட்டது.'
            : language === 'si'
            ? 'සත්‍යාපනය අසාර්ථක විය. ප්‍රවේශය ප්‍රතික්ෂේප විය.'
            : rawMsg || 'Verification failed. Access denied.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSuperAdminGoogleLogin = async () => {
    setError(null);
    setSuccessMessage(null);
    setLoading(true);
    try {
      const { userProfile } = await signInSuperAdminWithGoogle();
      setShowVerifiedAccessModal(false);
      saveActiveUser(userProfile);
      setCurrentAuthUser(userProfile);
      setCurrentPortal(userProfile.role);
      setSuperAdminNav('Dashboard');
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('hnc_force_ready'));
      }
    } catch (err: any) {
      console.warn('Institutional verification notice:', err?.message || err);
      const code = err?.code || '';
      const rawMsg = err?.message || '';
      const currentHost = typeof window !== 'undefined' ? window.location.hostname : '';
      if (code === 'auth/unauthorized-domain' || rawMsg.includes('unauthorized-domain')) {
        setError(
          language === 'ta'
            ? `இந்த இணைய முகவரி (${currentHost}) Firebase Authorized Domains-இல் சேர்க்கப்படவில்லை. Firebase Console → Authentication → Settings → Authorized domains-இல் "${currentHost}" முகவரியைச் சேர்த்து மீண்டும் முயற்சிக்கவும்.`
            : language === 'si'
            ? `මෙම වෙබ් ලිපිනය (${currentHost}) Firebase Authorized Domains හි අනුමත කර නොමැත. කරුණාකර Firebase Console → Authentication → Settings → Authorized domains වෙත "${currentHost}" එක් කර නැවත උත්සාහ කරන්න.`
            : `Domain "${currentHost}" is not authorized for Google Sign-In. Add "${currentHost}" under Firebase Console → Authentication → Settings → Authorized domains and retry.`
        );
      } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setError(
          language === 'ta'
            ? 'Google சரிபார்ப்பு சாளரம் மூடப்பட்டது. மீண்டும் முயற்சிக்கவும்.'
            : language === 'si'
            ? 'Google සත්‍යාපන කවුළුව වසා දමන ලදී. කරුණාකර නැවත උත්සාහ කරන්න.'
            : 'Google verification popup was closed. Please try again.'
        );
      } else if (code === 'auth/popup-blocked') {
        setError(
          language === 'ta'
            ? 'உலாவி Popup-ஐ தடுத்துள்ளது. அனுமதி வழங்கி மீண்டும் முயற்சிக்கவும்.'
            : language === 'si'
            ? 'බ්‍රවුසරය මගින් Popup අවහිර කර ඇත. කරුණාකර අවසර දී නැවත උත්සාහ කරන්න.'
            : 'Browser blocked the Google sign-in popup. Please allow popups and try again.'
        );
      } else {
        setError(
          language === 'ta'
            ? 'சரிபார்ப்பு தோல்வியடைந்தது. அணுகல் மறுக்கப்பட்டது.'
            : language === 'si'
            ? 'සත්‍යාපනය අසාර්ථක විය. ප්‍රවේශය ප්‍රතික්ෂේප විය.'
            : rawMsg || 'Verification failed. Access denied.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleStudentRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    // Validation for all requested fields (strictly block incomplete registrations)
    if (
      !studentForm.fullName.trim() ||
      !studentForm.grade.trim() ||
      !studentForm.dateOfBirth.trim() ||
      !studentForm.studentId.trim() ||
      !studentForm.school.trim() ||
      !studentForm.district.trim() ||
      !studentForm.address.trim() ||
      !studentForm.phone.trim() ||
      !studentForm.email.trim() ||
      !studentForm.username.trim() ||
      !studentForm.password ||
      !studentForm.confirmPassword
    ) {
      setError(
        language === 'ta'
          ? '⚠️ பதிவுப் பிழை: அனைத்து 12 கட்டாய விபரங்களையும் முழுமையாக நிரப்பவும்! விபரங்கள் முழுமையாக நிரப்பப்படாவிட்டால் பதிவுகள் அனுமதிக்கப்படாது.'
          : language === 'si'
          ? '⚠️ ලියාපදිංචි දෝෂයකි: කරුණාකර සියලුම අවශ්‍ය ක්ෂේත්‍ර සම්පූර්ණයෙන්ම පුරවන්න!'
          : '⚠️ Registration Error: Please fill out all required fields completely. Incomplete registrations are strictly prohibited.'
      );
      return;
    }

    if (!studentForm.email.includes('@') || !studentForm.email.includes('.')) {
      setError(
        language === 'ta'
          ? 'சரியான மின்னஞ்சல் முகவரியை உள்ளிடவும் (உ.தா: name@domain.com).'
          : language === 'si'
          ? 'කරුණාකර නිවැරදි විද්‍යුත් තැපැල් ලිපිනයක් ඇතුළත් කරන්න.'
          : 'Please enter a valid email address.'
      );
      return;
    }

    const cleanUsername = studentForm.username.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
    if (cleanUsername.length < 3) {
      setError(
        language === 'ta'
          ? 'பயனர் பெயர் குறைந்தது 3 எழுத்துக்களைக் கொண்டிருக்க வேண்டும் (எழுத்துக்கள் மற்றும் எண்கள்).'
          : language === 'si'
          ? 'පරිශීලක නාමය අවම වශයෙන් අක්ෂර 3ක් විය යුතුය.'
          : 'Username must be at least 3 alphanumeric characters (e.g. kavitha01).'
      );
      return;
    }

    if (studentForm.password.length < 6) {
      setError(
        language === 'ta'
          ? 'கடவுச்சொல் குறைந்தது 6 எழுத்துக்களைக் கொண்டிருக்க வேண்டும்.'
          : language === 'si'
          ? 'මුරපදය අවම වශයෙන් අක්ෂර 6ක් විය යුතුය.'
          : 'Password must be at least 6 characters long.'
      );
      return;
    }

    if (studentForm.password !== studentForm.confirmPassword) {
      setError(
        language === 'ta'
          ? 'கடவுச்சொற்கள் பொருந்தவில்லை! கடவுச்சொல்லை உறுதிப்படுத்துக புலத்தை சரிபார்க்கவும்.'
          : language === 'si'
          ? 'මුරපද නොගැලපේ! කරුණාකර මුරපදය තහවුරු කරන්න.'
          : 'Passwords do not match. Please ensure both passwords match identically.'
      );
      return;
    }

    setLoading(true);
    try {
      const { userProfile } = await registerStudentAccount({
        fullName: studentForm.fullName.trim(),
        grade: studentForm.grade.trim(),
        dateOfBirth: studentForm.dateOfBirth.trim(),
        studentId: studentForm.studentId.trim(),
        school: studentForm.school.trim(),
        district: studentForm.district.trim(),
        address: studentForm.address.trim(),
        phone: studentForm.phone.trim(),
        email: studentForm.email.trim(),
        username: cleanUsername,
        password: studentForm.password,
        referralCode: studentForm.referralCode?.trim(),
      });

      setSuccessMessage(
        language === 'ta'
          ? `பதிவு வெற்றிகரமானது! மாணவர் எண்: ${studentForm.studentId.trim()} | பயனர் பெயர்: ${cleanUsername}`
          : language === 'si'
          ? `ලියාපදිංචිය සාර්ථකයි! ශිෂ්‍ය අංකය: ${studentForm.studentId.trim()} | පරිශීලක නාමය: ${cleanUsername}`
          : `Registration successful! Student ID: ${studentForm.studentId.trim()} | Username: ${cleanUsername}`
      );

      setCurrentAuthUser(userProfile);
      setCurrentPortal('student');
      setStudentNav('Dashboard');
    } catch (err: any) {
      console.warn('Registration validation notice:', err?.message || err);
      let msg =
        err.message ||
        (language === 'ta'
          ? 'பதிவு தோல்வியடைந்தது. மீண்டும் முயற்சிக்கவும்.'
          : language === 'si'
          ? 'ලියාපදිංචිය අසාර්ථක විය. කරුණාකර නැවත උත්සාහ කරන්න.'
          : 'Registration failed.');
      const rawMsg = err.message || '';
      if (rawMsg.includes('INCOMPLETE_REGISTRATION_DETAILS')) {
        msg =
          language === 'ta'
            ? '⚠️ பதிவுப் பிழை: அனைத்து விபரங்களும் முழுமையாக நிரப்பப்பட வேண்டும். முழுமையற்ற பதிவுகள் அனுமதிக்கப்படாது.'
            : language === 'si'
            ? '⚠️ ලියාපදිංචි දෝෂයකි: කරුණාකර සියලුම තොරතුරු සම්පූර්ණ කරන්න.'
            : '⚠️ Registration Error: All required details must be fully filled out. Incomplete registrations are not permitted.';
      } else if (rawMsg.includes('already taken by another student') || rawMsg.includes('choose a different unique username')) {
        msg =
          language === 'ta'
            ? `⚠️ இந்த பயனர் பெயர் (${cleanUsername}) ஏற்கனவே பயன்படுத்தப்பட்டுள்ளது. ஒரு பயனர் ஒரு முறை மட்டுமே பதிவு செய்ய அனுமதிக்கப்படுவர்.`
            : language === 'si'
            ? `⚠️ මෙම පරිශීලක නාමය (${cleanUsername}) දැනටමත් භාවිතයේ ඇත.`
            : `⚠️ Username "${cleanUsername}" is already taken. Each user is allowed only one registration.`;
      } else if (rawMsg.includes('already registered') && rawMsg.includes('Student ID')) {
        msg =
          language === 'ta'
            ? `⚠️ இந்த மாணவர் அடையாள எண் (${studentForm.studentId.trim()}) ஏற்கனவே பதிவு செய்யப்பட்டுள்ளது.`
            : language === 'si'
            ? `⚠️ මෙම ශිෂ්‍ය හැඳුනුම් අංකය (${studentForm.studentId.trim()}) දැනටමත් ලියාපදිංචි කර ඇත.`
            : `⚠️ Student ID "${studentForm.studentId.trim()}" is already registered. Each user can register only once.`;
      } else if (err.code === 'auth/email-already-in-use') {
        msg =
          language === 'ta'
            ? '⚠️ இந்த மின்னஞ்சல் முகவரி ஏற்கனவே பயன்பாட்டில் உள்ளது. தயவுசெய்து உள்நுழையவும்.'
            : language === 'si'
            ? '⚠️ මෙම විද්‍යුත් තැපැල් ලිපිනය දැනටමත් භාවිතයේ ඇත. කරුණාකර පිවිසෙන්න.'
            : '⚠️ This email is already registered. Please sign in instead.';
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col justify-center py-8 sm:py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Background Decorative Gradient Grid */}
      <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#3b82f6_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none" />

      {/* Top Header bar with Language Selector */}
      <div className="absolute top-4 right-4 sm:top-6 sm:right-6 flex items-center gap-2 z-10">
        <div className="flex items-center bg-slate-800/80 backdrop-blur border border-slate-700 p-0.5 rounded-lg shadow-sm">
          <button
            type="button"
            onClick={() => setLanguage('en')}
            className={`px-2.5 py-1 text-xs font-bold rounded transition-colors ${
              language === 'en' ? 'bg-blue-600 text-white shadow-2xs' : 'text-slate-400 hover:text-white'
            }`}
            title="English (Default)"
          >
            English
          </button>
          <button
            type="button"
            onClick={() => setLanguage('ta')}
            className={`px-2.5 py-1 text-xs font-bold rounded transition-colors ${
              language === 'ta' ? 'bg-blue-600 text-white shadow-2xs' : 'text-slate-400 hover:text-white'
            }`}
            title="தமிழ் (Tamil)"
          >
            தமிழ்
          </button>
          <button
            type="button"
            onClick={() => setLanguage('si')}
            className={`px-2.5 py-1 text-xs font-bold rounded transition-colors ${
              language === 'si' ? 'bg-blue-600 text-white shadow-2xs' : 'text-slate-400 hover:text-white'
            }`}
            title="සිංහල (Sinhala)"
          >
            සිංහල
          </button>
        </div>
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md z-10">
        {/* Brand Logo (5 quick taps opens hidden verified portal sign-in) */}
        <div className="flex justify-center">
          <div
            onClick={handleLogoTapSecret}
            className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-white/10 p-1.5 backdrop-blur-xs border border-white/20 shadow-2xl shadow-blue-500/20 flex items-center justify-center select-none"
          >
            <img
              src={APP_LOGO}
              alt="HNC Competition Official Logo"
              className="w-full h-full object-contain rounded-xl"
              referrerPolicy="no-referrer"
            />
          </div>
        </div>

        <h2 className="mt-4 text-center text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
          {t('appName')}
        </h2>
        <p className="mt-1 text-center text-xs sm:text-sm text-slate-300 font-medium">
          {language === 'ta'
            ? 'இலங்கையின் மாணவர் ஆன்லைன் போட்டி தளம்'
            : language === 'si'
            ? 'ශ්‍රී ලංකාවේ මාර්ගගත ශිෂ්‍ය තරඟ වේදිකාව'
            : 'Sri Lanka’s Online Student Competition Platform'}
        </p>
      </div>

      <div
        className={`mt-6 sm:mx-auto sm:w-full z-10 transition-all duration-300 ${
          mode === 'register_student' ? 'sm:max-w-2xl' : 'sm:max-w-md'
        }`}
      >
        <div className="bg-white border border-slate-200 py-6 px-4 sm:px-8 shadow-2xl rounded-2xl">
          {/* Target Competition Invitation Banner */}
          {invitedCompId && (
            <div className="mb-5 p-3.5 bg-gradient-to-r from-blue-900 to-indigo-950 text-white rounded-xl flex items-center justify-between gap-3 shadow-md border border-blue-700/50">
              <div className="flex items-center gap-2.5">
                <Trophy className="w-5 h-5 text-amber-400 shrink-0" />
                <div>
                  <p className="font-bold text-xs">
                    {language === 'ta'
                      ? '🏆 போட்டி அழைப்பு'
                      : language === 'si'
                      ? '🏆 තරඟ ආරාධනය'
                      : '🏆 Competition Invitation'}
                  </p>
                  <p className="text-[11px] text-blue-200 mt-0.5">
                    {language === 'ta'
                      ? 'நீங்கள் இப்போட்டியில் பங்குபற்ற அழைக்கப்பட்டுள்ளீர்கள்! பங்குபற்ற பதிவு செய்யவும் அல்லது உள்நுழையவும்.'
                      : language === 'si'
                      ? 'ඔබ මෙම තරඟයට සහභාගී වීමට ආරාධනා කර ඇත! කරුණාකර ලියාපදිංචි වන්න හෝ ලොග් වන්න.'
                      : 'You were invited to compete! Please complete student registration or sign in below.'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Navigation Tabs */}
          <div className="flex border-b border-slate-200 mb-6 gap-2">
            <button
              id="tab-auth-login"
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
                setSuccessMessage(null);
              }}
              className={`pb-3 text-xs sm:text-sm font-bold border-b-2 transition-colors flex items-center gap-1.5 flex-1 justify-center ${
                mode === 'login'
                  ? 'border-blue-700 text-blue-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Lock className="w-4 h-4" />
              <span>
                {language === 'ta'
                  ? 'உள்நுழைவு'
                  : language === 'si'
                  ? 'පද්ධති ප්‍රවේශය'
                  : 'Sign In'}
              </span>
            </button>

            <button
              id="tab-auth-student-reg"
              type="button"
              onClick={() => {
                setMode('register_student');
                setError(null);
                setSuccessMessage(null);
              }}
              className={`pb-3 text-xs sm:text-sm font-bold border-b-2 transition-colors flex items-center gap-1.5 flex-1 justify-center ${
                mode === 'register_student'
                  ? 'border-blue-700 text-blue-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <GraduationCap className="w-4 h-4" />
              <span>
                {language === 'ta'
                  ? 'மாணவர் பதிவு'
                  : language === 'si'
                  ? 'ශිෂ්‍ය ලියාපදිංචිය'
                  : 'Student Registration'}
              </span>
            </button>
          </div>

          {/* Feedback Messages */}
          {sessionTimeoutNotice && (
            <div className="mb-4 p-3.5 bg-amber-50 border border-amber-300 text-amber-900 text-xs rounded-xl flex items-start gap-2.5 shadow-2xs animate-in fade-in">
              <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="flex-1 font-semibold leading-relaxed">{sessionTimeoutNotice}</div>
              <button
                type="button"
                onClick={() => setSessionTimeoutNotice(null)}
                className="text-amber-600 hover:text-amber-800 text-xs font-bold px-1"
                title={language === 'ta' ? 'மூடு' : language === 'si' ? 'වසන්න' : 'Dismiss'}
              >
                ✕
              </button>
            </div>
          )}

          {error && (
            <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl flex flex-col gap-2 animate-in fade-in">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div className="flex-1 font-medium">{error}</div>
              </div>
              {(error.includes('No user account found') ||
                error.includes('கணக்கு காணப்படவில்லை') ||
                error.includes('கணக்கு இல்லை') ||
                error.includes('ගිණුමක් හමු නොවීය')) && (
                <div className="mt-1 pt-2 border-t border-rose-200 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-rose-700 font-normal">
                    {language === 'ta'
                      ? 'புதிய கணக்கை தொடங்க வேண்டுமா?'
                      : language === 'si'
                      ? 'නව ගිණුමක් සාදා ගැනීමට අවශ්‍යද?'
                      : 'Need to create a new student account?'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('register_student');
                      setError(null);
                    }}
                    className="px-2.5 py-1 text-[11px] font-bold bg-blue-700 hover:bg-blue-800 text-white rounded-lg transition-colors shadow-2xs"
                  >
                    {language === 'ta' ? 'இங்கு பதிவு செய்க' : language === 'si' ? 'ලියාපදිංචි වන්න' : 'Register Account'}
                  </button>
                </div>
              )}
            </div>
          )}

          {successMessage && (
            <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-start gap-2 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div className="flex-1 font-medium">{successMessage}</div>
            </div>
          )}

          {/* =========================================================================
              1. LOGIN PAGE: Student ID / Username, Password
              ========================================================================= */}
          {mode === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-700">
                  {language === 'ta'
                    ? 'மாணவர் எண் / பயனர் பெயர் *'
                    : language === 'si'
                    ? 'ශිෂ්‍ය හැඳුනුම්පත / පරිශීලක නාමය *'
                    : 'Student ID / Username *'}
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    id="input-login-identifier"
                    type="text"
                    autoComplete="username"
                    required
                    placeholder={
                      language === 'ta'
                        ? 'மாணவர் எண் / பயனர் பெயர்...'
                        : language === 'si'
                        ? 'ශිෂ්‍ය අංකය / පරිශීලක නාමය...'
                        : 'Student ID / username...'
                    }
                    value={loginIdentifier}
                    onChange={(e) => setLoginIdentifier(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-slate-700">
                    {language === 'ta'
                      ? 'கடவுச்சொல் *'
                      : language === 'si'
                      ? 'මුරපදය *'
                      : 'Password *'}
                  </label>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    id="input-login-password"
                    type={showLoginPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    placeholder="••••••••"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full pl-9 pr-10 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword(!showLoginPassword)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 focus:outline-none p-0.5"
                    tabIndex={-1}
                  >
                    {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                <div className="flex items-center justify-between text-xs pt-1">
                  <span className="text-slate-500 font-medium">
                    {language === 'ta'
                      ? 'கடவுச்சொல் நினைவில் இல்லையா?'
                      : language === 'si'
                      ? 'මුරපදය අමතක වුණාද?'
                      : 'Forgot your password?'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      resetForgotModalState(loginIdentifier || '');
                      setShowForgotPasswordModal(true);
                    }}
                    className="font-bold text-blue-700 hover:text-blue-900 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Key className="w-3.5 h-3.5" />
                    <span>
                      {language === 'ta'
                        ? 'கடவுச்சொல்லை மீட்டெடுக்க'
                        : language === 'si'
                        ? 'මුරපදය නැවත සකසන්න'
                        : 'Forgot Password?'}
                    </span>
                  </button>
                </div>
              </div>

              <div className="pt-2">
                <button
                  id="btn-submit-login"
                  type="submit"
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 text-xs sm:text-sm font-bold rounded-lg text-white bg-blue-700 hover:bg-blue-800 transition-colors shadow-sm disabled:opacity-50"
                >
                  {loading ? (
                    <span className="flex items-center gap-2">
                      <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      {language === 'ta'
                        ? 'சரிபார்க்கிறது...'
                        : language === 'si'
                        ? 'සත්‍යාපනය වෙමින්...'
                        : 'Authenticating...'}
                    </span>
                  ) : (
                    <>
                      <span>
                        {language === 'ta'
                          ? 'பாதுகாப்பாக உள்நுழைக'
                          : language === 'si'
                          ? 'ආරක්ෂිතව ප්‍රවේශ වන්න'
                          : 'Sign In'}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>
                  {language === 'ta'
                    ? 'புதிய மாணவரா?'
                    : language === 'si'
                    ? 'නව ශිෂ්‍යයෙක්ද?'
                    : 'New candidate?'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register_student');
                    setError(null);
                  }}
                  className="font-bold text-blue-700 hover:text-blue-900 underline"
                >
                  {language === 'ta'
                    ? 'இங்கு பதிவு செய்க'
                    : language === 'si'
                    ? 'මෙහි ලියාපදිංචි වන්න'
                    : 'Create Student Account'}
                </button>
              </div>
            </form>
          )}

          {/* =========================================================================
              2. STUDENT REGISTRATION PAGE:
              Full name, Grade, Date of birth, Student ID, School, District, Address,
              Phone number, Email, Username, Password, Confirm password
              ========================================================================= */}
          {mode === 'register_student' && (
            <form onSubmit={handleStudentRegister} className="space-y-4">
              <div className="border-b border-slate-100 pb-2">
                <span className="text-xs font-bold text-slate-800">
                  {language === 'ta'
                    ? 'மாணவர் பதிவு'
                    : language === 'si'
                    ? 'ශිෂ්‍ය ලියාපදිංචිය'
                    : 'Student Registration'}
                </span>
              </div>

              {/* Auto-applied referral banner from link */}
              {autoRefApplied && (
                <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-xs text-emerald-900 flex items-start gap-2.5 animate-pulse shadow-xs">
                  <span className="text-lg leading-none shrink-0">🎁</span>
                  <div>
                    <span className="font-extrabold text-emerald-800">
                      {language === 'ta'
                        ? `நண்பரின் பரிந்துரை லிங்க் இணைக்கப்பட்டது (${autoRefApplied})!`
                        : language === 'si'
                        ? `මිතුරාගේ නිර්දේශ ලින්ක් එක සම්බන්ධ විය (${autoRefApplied})!`
                        : `Friend's Referral Link Applied (${autoRefApplied})!`}
                    </span>
                    <p className="text-[11px] text-emerald-700 mt-0.5">
                      {language === 'ta'
                        ? 'பதிவு முடித்ததும் உங்களுக்கும் உங்களை அழைத்த நண்பருக்கும் தலா +25 புள்ளிகள் நேரடியாக கணக்கில் சேர்க்கப்படும்.'
                        : language === 'si'
                        ? 'ලියාපදිංචිය අවසන් වූ පසු ඔබට සහ ඔබේ මිතුරාට +25 ලකුණු බැගින් හිමිවේ.'
                        : 'Upon registration, +25 Points will be credited to both your account and your friend!'}
                    </p>
                  </div>
                </div>
              )}

              {/* Sibling friendliness guidance note */}
              <div className="rounded-xl border border-blue-200 bg-blue-50/80 p-2.5 text-[11px] text-blue-900 flex items-start gap-2">
                <span className="text-base leading-none shrink-0 mt-0.5">👨‍👩‍👧‍👦</span>
                <p className="leading-relaxed">
                  {language === 'ta'
                    ? 'உடன்பிறப்புகள் (Siblings) ஒரே பெற்றோர் மின்னஞ்சல் & தொலைபேசி எண்ணைப் பயன்படுத்தலாம். ஒவ்வொரு பிள்ளைக்கும் தனித்துவமான மாணவர் அடையாள எண் (Student ID) மற்றும் பயனர் பெயர் (Username) மட்டுமே அவசியம்.'
                    : language === 'si'
                    ? 'සහෝදර සහෝදරියන්ට එකම දෙමාපිය විද්‍යුත් තැපෑල සහ දුරකථන අංකය භාවිතා කළ හැක. එක් එක් දරුවා සඳහා වෙනම ශිෂ්‍ය හැඳුනුම් අංකයක් (Student ID) සහ පරිශීලක නාමයක් (Username) පමණක් අවශ්‍ය වේ.'
                    : 'Siblings can share the same parent email & phone number. Only the Student ID and Username must be unique for each child.'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {/* 1. Full name */}
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700">
                    {language === 'ta'
                      ? 'முழுப் பெயர் *'
                      : language === 'si'
                      ? 'සම්පූර්ණ නම *'
                      : 'Full Name *'}
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      id="input-reg-fullname"
                      type="text"
                      required
                      placeholder={
                        language === 'ta'
                          ? 'உங்கள் முழுப் பெயரை உள்ளிடவும்'
                          : language === 'si'
                          ? 'සම්පූර්ණ නම ඇතුළත් කරන්න'
                          : 'Enter Full Name'
                      }
                      value={studentForm.fullName}
                      onChange={(e) => setStudentForm({ ...studentForm, fullName: e.target.value })}
                      className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                    />
                  </div>
                </div>

                {/* 2. Grade (Type Only) */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold text-slate-700">
                      {language === 'ta'
                        ? 'வகுப்பு / தரம் *'
                        : language === 'si'
                        ? 'ශ්‍රේණිය *'
                        : 'Grade *'}
                    </label>
                    <span className="text-[10px] text-blue-600 font-bold bg-blue-50 px-1.5 py-0.5 rounded">
                      {language === 'ta' ? 'தட்டச்சு செய்யவும்' : language === 'si' ? 'ටයිප් කරන්න' : 'Type freely'}
                    </span>
                  </div>

                  <div className="relative">
                    <input
                      id="input-reg-grade"
                      type="text"
                      list="registration-grade-suggestions"
                      required
                      placeholder={
                        language === 'ta'
                          ? 'எ.கா: தரம் 11 (O/L), தரம் 10, தரம் 6...'
                          : language === 'si'
                          ? 'උදා: 11 ශ්‍රේණිය (O/L), 10 ශ්‍රේණිය...'
                          : 'e.g. Grade 11 (O/L), Grade 10, Grade 6...'
                      }
                      value={studentForm.grade}
                      onChange={(e) => setStudentForm({ ...studentForm, grade: e.target.value })}
                      className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 font-medium shadow-2xs"
                    />
                    <datalist id="registration-grade-suggestions">
                      {AVAILABLE_GRADES.filter(
                        (g) =>
                          !g.toLowerCase().includes('open') &&
                          !g.toLowerCase().includes('all grades') &&
                          !g.toLowerCase().includes('அனைத்து')
                      ).map((g) => (
                        <option key={g} value={g} />
                      ))}
                    </datalist>
                  </div>
                </div>

                {/* 3. Date of birth */}
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700">
                    {language === 'ta'
                      ? 'பிறந்த திகதி *'
                      : language === 'si'
                      ? 'උපන් දිනය *'
                      : 'Date of Birth *'}
                  </label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      id="input-reg-dob"
                      type="date"
                      required
                      value={studentForm.dateOfBirth}
                      onChange={(e) =>
                        setStudentForm({ ...studentForm, dateOfBirth: e.target.value })
                      }
                      className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                    />
                  </div>
                </div>

                {/* 4. Student ID */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold text-slate-700">
                      {language === 'ta'
                        ? 'மாணவர் அடையாள எண் *'
                        : language === 'si'
                        ? 'ශිෂ්‍ය හැඳුනුම් අංකය *'
                        : 'Student ID *'}
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setStudentForm({
                          ...studentForm,
                          studentId: generateSuggestedStudentId(),
                        })
                      }
                      className="text-[10px] font-bold text-blue-700 hover:text-blue-900 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200 flex items-center gap-1"
                      title={language === 'ta' ? 'புதிய மாணவர் எண் உருவாக்குக' : language === 'si' ? 'නව ශිෂ්‍ය අංකයක් සාදන්න' : 'Generate unique Student ID'}
                    >
                      <RefreshCw className="w-2.5 h-2.5" />
                      <span>{language === 'ta' ? 'புதிய எண்' : language === 'si' ? 'සාදන්න' : 'Generate'}</span>
                    </button>
                  </div>
                  <div className="relative">
                    <Hash className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      id="input-reg-studentid"
                      type="text"
                      required
                      placeholder={
                        language === 'ta'
                          ? 'எ.கா: STU-2026-1042 அல்லது பாடசாலை எண்'
                          : language === 'si'
                          ? 'උදා: STU-2026-1042 හෝ පාසල් අංකය'
                          : 'e.g. STU-2026-1042 or School ID'
                      }
                      value={studentForm.studentId}
                      onChange={(e) => setStudentForm({ ...studentForm, studentId: e.target.value })}
                      className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white font-semibold"
                    />
                  </div>
                </div>

                {/* 5. School */}
                <div className="space-y-1 sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700">
                    {language === 'ta'
                      ? 'பாடசாலை *'
                      : language === 'si'
                      ? 'පාසල *'
                      : 'School *'}
                  </label>
                  <div className="relative">
                    <School className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      id="input-reg-school"
                      type="text"
                      required
                      placeholder={
                        language === 'ta'
                          ? 'எ.கா: ஹார்ட்லி கல்லூரி, யாழ்ப்பாணம்'
                          : language === 'si'
                          ? 'උදා: රාජකීය විද්‍යාලය, කොළඹ'
                          : 'e.g. Hartley College, Jaffna / Royal College, Colombo'
                      }
                      value={studentForm.school}
                      onChange={(e) => setStudentForm({ ...studentForm, school: e.target.value })}
                      className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                    />
                  </div>
                </div>

                {/* 6. District */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold text-slate-700">
                      {language === 'ta'
                        ? 'மாவட்டம் *'
                        : language === 'si'
                        ? 'දිස්ත්‍රික්කය *'
                        : 'District *'}
                    </label>
                    <button
                      type="button"
                      onClick={() => setIsCustomDistrict(!isCustomDistrict)}
                      className="text-[10px] font-bold text-blue-700 hover:text-blue-900 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200 flex items-center gap-1"
                    >
                      {isCustomDistrict ? (
                        <>
                          <ListFilter className="w-3 h-3" />
                          <span>{language === 'ta' ? 'பட்டியல்' : language === 'si' ? 'ලැයිස්තුව' : 'List'}</span>
                        </>
                      ) : (
                        <>
                          <PenLine className="w-3 h-3" />
                          <span>{language === 'ta' ? 'தட்டச்சு' : language === 'si' ? 'ටයිප් කරන්න' : 'Type'}</span>
                        </>
                      )}
                    </button>
                  </div>

                  {!isCustomDistrict ? (
                    <div className="relative">
                      <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
                      <select
                        id="input-reg-district"
                        value={SRI_LANKA_DISTRICTS.includes(studentForm.district) ? studentForm.district : '__other__'}
                        onChange={(e) => {
                          if (e.target.value === '__other__') {
                            setIsCustomDistrict(true);
                          } else {
                            setStudentForm({ ...studentForm, district: e.target.value });
                          }
                        }}
                        className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white font-medium"
                      >
                        {SRI_LANKA_25_DISTRICTS.map((d) => (
                          <option key={d.id} value={d.nameEn}>
                            {language === 'ta' ? d.nameTa : language === 'si' ? (d.nameSi || d.nameEn) : d.nameEn}
                          </option>
                        ))}
                        <option value="__other__">✍️ {language === 'ta' ? 'வேறு மாவட்டம் தட்டச்சு செய்க...' : language === 'si' ? 'වෙනත් දිස්ත්‍රික්කයක් ටයිප් කරන්න...' : 'Type other district...'}</option>
                      </select>
                    </div>
                  ) : (
                    <div className="relative">
                      <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        id="input-reg-district-custom"
                        type="text"
                        required
                        placeholder={language === 'ta' ? 'எ.கா: யாழ்ப்பாணம், கொழும்பு...' : language === 'si' ? 'උදා: යාපනය, කොළඹ, මහනුවර...' : 'e.g. Jaffna, Colombo, Kandy...'}
                        value={studentForm.district}
                        onChange={(e) => setStudentForm({ ...studentForm, district: e.target.value })}
                        className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-blue-400 ring-2 ring-blue-100 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 font-medium"
                      />
                    </div>
                  )}
                </div>

                {/* 7. Address */}
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700">
                    {language === 'ta'
                      ? 'முகவரி *'
                      : language === 'si'
                      ? 'ලිපිනය *'
                      : 'Address *'}
                  </label>
                  <div className="relative">
                    <Compass className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      id="input-reg-address"
                      type="text"
                      required
                      placeholder={language === 'ta' ? 'வீட்டு முகவரியை உள்ளிடவும்' : language === 'si' ? 'ඔබගේ ලිපිනය ඇතුළත් කරන්න' : 'e.g. No. 24, Main Street, Point Pedro'}
                      value={studentForm.address}
                      onChange={(e) => setStudentForm({ ...studentForm, address: e.target.value })}
                      className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                    />
                  </div>
                </div>

                {/* 8. Phone number */}
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700">
                    {language === 'ta'
                      ? 'தொலைபேசி எண் *'
                      : language === 'si'
                      ? 'දුරකථන අංකය *'
                      : 'Phone Number *'}
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      id="input-reg-phone"
                      type="tel"
                      required
                      placeholder="+94 77 123 4567"
                      value={studentForm.phone}
                      onChange={(e) => setStudentForm({ ...studentForm, phone: e.target.value })}
                      className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                    />
                  </div>
                </div>

                {/* 9. Email */}
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700">
                    {language === 'ta'
                      ? 'மின்னஞ்சல் *'
                      : language === 'si'
                      ? 'විද්‍යුත් තැපෑල *'
                      : 'Email *'}
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      id="input-reg-email"
                      type="email"
                      required
                      placeholder="student@example.com"
                      value={studentForm.email}
                      onChange={(e) => setStudentForm({ ...studentForm, email: e.target.value })}
                      className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                    />
                  </div>
                </div>

                {/* 10. Username */}
                <div className="space-y-1 sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700">
                    {language === 'ta'
                      ? 'பயனர் பெயர் *'
                      : language === 'si'
                      ? 'පරිශීලක නාමය *'
                      : 'Username *'}
                  </label>
                  <div className="relative">
                    <AtSign className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      id="input-reg-username"
                      type="text"
                      required
                      placeholder={language === 'ta' ? 'உங்கள் பயனர் பெயரை உள்ளிடவும்' : language === 'si' ? 'පරිශීලක නාමයක් ඇතුළත් කරන්න' : 'e.g. username'}
                      value={studentForm.username}
                      onChange={(e) =>
                        setStudentForm({
                          ...studentForm,
                          username: e.target.value.toLowerCase().replace(/\s+/g, '_'),
                        })
                      }
                      className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                    />
                  </div>
                </div>

                {/* 11. Password */}
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700">
                    {language === 'ta'
                      ? 'கடவுச்சொல் *'
                      : language === 'si'
                      ? 'මුරපදය *'
                      : 'Password *'}
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      id="input-reg-password"
                      type={showRegPassword ? 'text' : 'password'}
                      required
                      placeholder={language === 'ta' ? 'குறைந்தது 6 எழுத்துகள்' : language === 'si' ? 'අවම අක්ෂර 6ක්' : 'Min 6 characters'}
                      value={studentForm.password}
                      onChange={(e) =>
                        setStudentForm({ ...studentForm, password: e.target.value })
                      }
                      className="w-full pl-9 pr-10 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegPassword(!showRegPassword)}
                      className="absolute right-3 top-2 text-slate-400 hover:text-slate-600 focus:outline-none p-0.5"
                      tabIndex={-1}
                    >
                      {showRegPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                {/* 12. Confirm password */}
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700">
                    {language === 'ta'
                      ? 'கடவுச்சொல்லை உறுதிப்படுத்துக *'
                      : language === 'si'
                      ? 'මුරපදය තහවුරු කරන්න *'
                      : 'Confirm Password *'}
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      id="input-reg-confirmpassword"
                      type={showRegConfirmPassword ? 'text' : 'password'}
                      required
                      placeholder={language === 'ta' ? 'கடவுச்சொல்லை மீண்டும் உள்ளிடவும்' : language === 'si' ? 'මුරපදය නැවත ඇතුළත් කරන්න' : 'Re-enter password'}
                      value={studentForm.confirmPassword}
                      onChange={(e) =>
                        setStudentForm({ ...studentForm, confirmPassword: e.target.value })
                      }
                      className={`w-full pl-9 pr-10 py-1.5 text-xs bg-slate-50 border rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:bg-white ${
                        studentForm.confirmPassword && studentForm.password !== studentForm.confirmPassword
                          ? 'border-rose-400 ring-1 ring-rose-300'
                          : 'border-slate-300 focus:ring-blue-600'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegConfirmPassword(!showRegConfirmPassword)}
                      className="absolute right-3 top-2 text-slate-400 hover:text-slate-600 focus:outline-none p-0.5"
                      tabIndex={-1}
                    >
                      {showRegConfirmPassword ? (
                        <EyeOff className="w-3.5 h-3.5" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                  {studentForm.confirmPassword && studentForm.password === studentForm.confirmPassword && (
                    <p className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>
                        {language === 'ta'
                          ? 'கடவுச்சொற்கள் பொருந்துகின்றன'
                          : language === 'si'
                          ? 'මුරපද ගැලපේ'
                          : 'Passwords match'}
                      </span>
                    </p>
                  )}
                </div>

                {/* 13. Referral Code (Optional) */}
                <div className={`space-y-1.5 p-3 rounded-xl sm:col-span-2 border transition-all ${
                  studentForm.referralCode
                    ? 'bg-gradient-to-r from-emerald-50 to-teal-50 border-emerald-300'
                    : 'bg-gradient-to-r from-amber-50 to-orange-50 border-amber-200'
                }`}>
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Gift className={`w-3.5 h-3.5 ${studentForm.referralCode ? 'text-emerald-600' : 'text-amber-600'}`} />
                      <span>
                        {language === 'ta'
                          ? 'நண்பரின் பரிந்துரை குறியீடு (விருப்பத்தேர்வு)'
                          : language === 'si'
                          ? 'මිතුරාගේ නිර්දේශ කේතය (විකල්ප)'
                          : 'Friend Referral Code (Optional)'}
                      </span>
                    </label>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                      studentForm.referralCode
                        ? 'text-emerald-800 bg-emerald-100 border-emerald-300'
                        : 'text-amber-800 bg-amber-100 border-amber-300'
                    }`}>
                      {studentForm.referralCode
                        ? language === 'ta'
                          ? '🎁 +25 போனஸ் செயலில்'
                          : language === 'si'
                          ? '🎁 +25 ලකුණු සක්‍රීයයි'
                          : '🎁 +25 BONUS PTS ACTIVE'
                        : language === 'ta'
                        ? '🎁 +25 போனஸ் புள்ளிகள்'
                        : language === 'si'
                        ? '🎁 +25 බෝනස් ලකුණු'
                        : '🎁 +25 BONUS PTS'}
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      id="input-reg-referral"
                      type="text"
                      placeholder={
                        language === 'ta'
                          ? 'பரிந்துரை குறியீடு (இல்லையெனில் காலியாக விடவும்)'
                          : language === 'si'
                          ? 'නිර්දේශ කේතය (නොමැති නම් හිස්ව තබන්න)'
                          : 'Referral Code (Leave empty if none)'
                      }
                      value={studentForm.referralCode}
                      onChange={(e) =>
                        setStudentForm({ ...studentForm, referralCode: e.target.value.toUpperCase() })
                      }
                      className={`w-full px-3 py-1.5 text-xs bg-white border rounded-lg text-slate-900 font-mono font-semibold placeholder:font-normal placeholder:normal-case focus:outline-none focus:ring-2 uppercase tracking-wide ${
                        studentForm.referralCode
                          ? 'border-emerald-400 focus:ring-emerald-500'
                          : 'border-amber-300 focus:ring-amber-500'
                      }`}
                    />
                  </div>
                  <p className="text-[10px] text-slate-600">
                    {studentForm.referralCode ? (
                      <span className="text-emerald-700 font-semibold">
                        {language === 'ta'
                          ? '✓ பரிந்துரை குறியீடு சேர்க்கப்பட்டுள்ளது: உங்களுக்கும் உங்களை அழைத்த நண்பருக்கும் தலா +25 புள்ளிகள் கணக்கில் சேரும்!'
                          : language === 'si'
                          ? '✓ නිර්දේශ කේතය ඇතුළත් විය: ඔබට සහ ඔබේ මිතුරාට +25 ලකුණු හිමිවේ!'
                          : '✓ Referral Code active: +25 Points will be awarded to both you and your friend!'}
                      </span>
                    ) : (
                      <span className="text-slate-500">
                        {language === 'ta'
                          ? 'நண்பரின் பரிந்துரை குறியீட்டைப் பயன்படுத்தி பதிவு செய்தால் மட்டுமே +25 புள்ளிகள் கிடைக்கும். (இல்லையெனில் ஆரம்ப இருப்பு 0 புள்ளிகள்)'
                          : language === 'si'
                          ? 'මිතුරෙකුගේ නිර්දේශ කේතය මඟින් ලියාපදිංචි වුවහොත් පමණක් +25 ලකුණු හිමිවේ (නැතහොත් ලකුණු 0).'
                          : 'Register with a friend\'s referral code to unlock +25 Points. (Regular signups start with 0 points)'}
                      </span>
                    )}
                  </p>
                </div>
              </div>

              <div className="pt-3">
                <button
                  id="btn-submit-student-register"
                  type="submit"
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 text-xs sm:text-sm font-bold rounded-lg text-white bg-blue-700 hover:bg-blue-800 transition-colors shadow-sm disabled:opacity-50"
                >
                  {loading ? (
                    <span className="flex items-center gap-2">
                      <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      {language === 'ta'
                        ? 'மாணவர் பதிவு செய்யப்படுகிறது...'
                        : language === 'si'
                        ? 'ලියාපදිංචි වෙමින් පවතී...'
                        : 'Registering Candidate...'}
                    </span>
                  ) : (
                    <>
                      <span>
                        {language === 'ta'
                          ? 'மாணவர் கணக்கை உருவாக்குக'
                          : language === 'si'
                          ? 'ලියාපදිංචිය සම්පූර්ණ කරන්න'
                          : 'Complete Student Registration'}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>

              <div className="pt-2 text-center text-xs text-slate-500">
                <span>{language === 'ta' ? 'ஏற்கனவே கணக்கு உள்ளதா?' : language === 'si' ? 'දැනටමත් ගිණුමක් තිබේද?' : 'Already registered?'}</span>{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError(null);
                  }}
                  className="font-bold text-blue-700 hover:text-blue-900 underline ml-1"
                >
                  {language === 'ta'
                    ? 'இங்கு உள்நுழையவும்'
                    : language === 'si'
                    ? 'මෙහි ප්‍රවේශ වන්න'
                    : 'Sign In with Student ID / Username'}
                </button>
              </div>
            </form>
          )}
          {/* Quick Share Registration Link Bar */}
          <div className="mt-5 pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <span className="text-[11px] text-slate-500 font-medium">
              {language === 'ta'
                ? 'மாணவர் பதிவு இணைப்பை மற்றவர்களுடன் பகிர வேண்டுமா?'
                : language === 'si'
                ? 'ශිෂ්‍ය ලියාපදිංචි සබැඳිය බෙදා ගැනීමට අවශ්‍යද?'
                : 'Need to share the registration link with friends or students?'}
            </span>
            <button
              type="button"
              onClick={() => setIsShareModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-bold transition-colors border border-blue-200 shadow-2xs self-start sm:self-auto shrink-0"
              title={language === 'ta' ? 'பதிவு இணைப்பைப் பகிர்க' : language === 'si' ? 'ලියාපදිංචි සබැඳිය බෙදාගන්න' : 'Share Registration Link'}
            >
              <Share2 className="w-3.5 h-3.5 text-blue-600" />
              <span>
                {language === 'ta'
                  ? 'பதிவு இணைப்பைப் பகிர்க'
                  : language === 'si'
                  ? 'ලියාපදිංචි සබැඳිය බෙදාගන්න'
                  : 'Share Registration Link'}
              </span>
            </button>
          </div>
        </div>

        {/* Security Assurance Footer */}
        <div className="mt-4 text-center text-[11px] text-slate-400">
          <span>
            {language === 'ta'
              ? 'Firebase பாதுகாப்பு மற்றும் HNC Competition கல்வி விதிமுறைகளால் பாதுகாக்கப்படுகிறது'
              : language === 'si'
              ? 'Firebase ආරක්ෂාව සහ HNC Competition පාලන නීති මඟින් ආරක්ෂිතයි'
              : 'Protected by Firebase Auth & Cloud Firestore Rules • HNC Competition Governance'}
          </span>
        </div>
      </div>

      {/* Share Modal */}
      {isShareModalOpen && (
        <ShareModal
          isOpen={isShareModalOpen}
          onClose={() => setIsShareModalOpen(false)}
        />
      )}

      {/* Forgot Password Recovery Modal (Email Verification Code / Phone SMS OTP) */}
      {showForgotPasswordModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 text-center relative shadow-2xl border border-slate-100 space-y-4 max-h-[92vh] overflow-y-auto">
            <div id="forgot-recaptcha-container" />
            <div className="w-14 h-14 mx-auto rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center shadow-inner">
              <Key className="w-7 h-7" />
            </div>

            <div>
              <h3 className="text-lg font-black text-slate-900">
                {language === 'ta'
                  ? 'கடவுச்சொல்லை மீட்டெடுத்தல்'
                  : language === 'si'
                  ? 'මුරපදය නැවත සැකසීම'
                  : 'Forgot Password Recovery'}
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                {forgotStep === 'lookup'
                  ? language === 'ta'
                    ? 'உங்கள் மாணவர் அடையாள எண், பயனர் பெயர் அல்லது மின்னஞ்சலை உள்ளிட்டு Email / Phone OTP மூலம் மீட்டெடுக்கவும்.'
                    : language === 'si'
                    ? 'Email කේතයක් හෝ දුරකථන SMS OTP මඟින් සත්‍යාපනය කිරීමට ඔබගේ ශිෂ්‍ය අංකය, පරිශීලක නාමය හෝ විද්‍යුත් තැපෑල ඇතුළත් කරන්න.'
                    : 'Enter your Student ID, Username, or Email to verify via Email code or Phone SMS OTP.'
                  : forgotStep === 'verify'
                  ? language === 'ta'
                    ? 'உங்கள் மின்னஞ்சல் அல்லது தொலைபேசி எண்ணுக்கு 6 இலக்க OTP குறியீட்டைப் பெற்று புதிய கடவுச்சொல்லை அமைக்கவும்.'
                    : language === 'si'
                    ? 'ඔබගේ විද්‍යුත් තැපෑලට හෝ දුරකථනයට අංක 6ක සත්‍යාපන කේතය ලබාගෙන නව මුරපදයක් සකසන්න.'
                    : 'Receive a 6-digit verification code via Email or Phone OTP and set your new password.'
                  : language === 'ta'
                  ? 'கடவுச்சொல் வெற்றிகரமாக மாற்றப்பட்டது.'
                  : language === 'si'
                  ? 'මුරපදය නැවත සැකසීම සම්පූර්ණයි.'
                  : 'Password reset completed.'}
              </p>
            </div>

            {forgotError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl flex items-start gap-2 text-left animate-in fade-in">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div className="flex-1 font-medium leading-relaxed">{forgotError}</div>
              </div>
            )}

            {forgotSuccess && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-start gap-2 text-left animate-in fade-in">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div className="flex-1 font-medium leading-relaxed">{forgotSuccess}</div>
              </div>
            )}

            {forgotStep === 'lookup' && (
              <form onSubmit={handleForgotLookupSubmit} className="space-y-3 text-left">
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700">
                    {language === 'ta'
                      ? 'மாணவர் எண் / பயனர் பெயர் / மின்னஞ்சல் *'
                      : language === 'si'
                      ? 'ශිෂ්‍ය අංකය / පරිශීලක නාමය / විද්‍යුත් තැපෑල *'
                      : 'Student ID / Username / Email *'}
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      required
                      placeholder={
                        language === 'ta'
                          ? 'எ.கா: STU-2026-1002 அல்லது பயனர் பெயர்'
                          : language === 'si'
                          ? 'උදා: STU-2026-1002 හෝ පරිශීලක නාමය'
                          : 'e.g. STU-2026-1002 or username'
                      }
                      value={forgotIdentifier}
                      onChange={(e) => setForgotIdentifier(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 font-medium"
                    />
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowForgotPasswordModal(false)}
                    className="px-4 py-2 text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-colors cursor-pointer"
                  >
                    {language === 'ta' ? 'ரத்து செய்' : language === 'si' ? 'අවලංගු කරන්න' : 'Cancel'}
                  </button>
                  <button
                    type="submit"
                    disabled={isForgotLoading}
                    className="px-5 py-2 text-xs font-bold bg-blue-700 hover:bg-blue-800 text-white rounded-xl transition-colors shadow-md disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
                  >
                    {isForgotLoading ? (
                      <span>{language === 'ta' ? 'தேடுகிறது...' : language === 'si' ? 'සොයමින්...' : 'Searching...'}</span>
                    ) : (
                      <>
                        <span>{language === 'ta' ? 'கணக்கைக் கண்டறிக' : language === 'si' ? 'ගිණුම සොයන්න' : 'Find Account'}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}

            {forgotStep === 'verify' && forgotAccount && (
              <div className="space-y-3.5 text-left">
                <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-extrabold text-slate-900">{forgotAccount.fullName}</div>
                    <div className="text-[11px] text-slate-500 font-mono">
                      {forgotAccount.studentId || forgotAccount.username}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotStep('lookup');
                      setForgotSendState(null);
                      setForgotError(null);
                      setForgotSuccess(null);
                    }}
                    className="text-[11px] font-bold text-blue-700 hover:underline cursor-pointer"
                  >
                    {language === 'ta' ? 'மாற்று' : language === 'si' ? 'වෙනස් කරන්න' : 'Change'}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={!forgotAccount.email}
                    onClick={() => {
                      setForgotChannel('email');
                      setForgotSendState(null);
                      setForgotError(null);
                      setForgotSuccess(null);
                    }}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer disabled:opacity-45 ${
                      forgotChannel === 'email'
                        ? 'border-blue-600 bg-blue-50 text-blue-900 shadow-2xs'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold">
                      <Mail className="w-3.5 h-3.5 text-blue-600" />
                      <span>{language === 'ta' ? 'மின்னஞ்சல் குறியீடு' : language === 'si' ? 'විද්‍යුත් තැපැල් කේතය' : 'Email Code'}</span>
                    </div>
                    <div className="text-[10px] text-slate-500 mt-1 truncate font-mono">
                      {forgotAccount.maskedEmail || (language === 'ta' ? 'இல்லை' : language === 'si' ? 'නොමැත' : 'Unavailable')}
                    </div>
                  </button>

                  <button
                    type="button"
                    disabled={!forgotAccount.normalizedPhoneE164}
                    onClick={() => {
                      setForgotChannel('phone');
                      setForgotSendState(null);
                      setForgotError(null);
                      setForgotSuccess(null);
                    }}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer disabled:opacity-45 ${
                      forgotChannel === 'phone'
                        ? 'border-blue-600 bg-blue-50 text-blue-900 shadow-2xs'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold">
                      <Phone className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{language === 'ta' ? 'தொலைபேசி OTP' : language === 'si' ? 'දුරකථන SMS OTP' : 'Phone SMS OTP'}</span>
                    </div>
                    <div className="text-[10px] text-slate-500 mt-1 truncate font-mono">
                      {forgotAccount.maskedPhone || (language === 'ta' ? 'இல்லை' : language === 'si' ? 'නොමැත' : 'Unavailable')}
                    </div>
                  </button>
                </div>

                <button
                  type="button"
                  disabled={isForgotLoading || forgotResendCooldown > 0}
                  onClick={handleSendForgotOtp}
                  className="w-full py-2.5 px-4 text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white rounded-xl transition-colors disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isForgotLoading ? 'animate-spin' : ''}`} />
                  <span>
                    {forgotResendCooldown > 0
                      ? `${language === 'ta' ? 'மீண்டும் அனுப்ப' : language === 'si' ? 'නැවත යැවීමට' : 'Resend in'} (${forgotResendCooldown}s)`
                      : forgotSendState && (forgotSendState.mode === 'server_otp' || forgotSendState.mode === 'firebase_phone_otp')
                      ? language === 'ta'
                        ? 'OTP குறியீட்டை மீண்டும் அனுப்பு'
                        : language === 'si'
                        ? 'සත්‍යාපන කේතය නැවත යවන්න'
                        : 'Resend Verification Code'
                      : forgotChannel === 'email'
                      ? language === 'ta'
                        ? 'மின்னஞ்சலுக்கு 6 இலக்க குறியீட்டை அனுப்பு'
                        : language === 'si'
                        ? 'විද්‍යුත් තැපෑලට අංක 6 කේතය යවන්න'
                        : 'Send 6-Digit Email Code'
                      : language === 'ta'
                      ? 'தொலைபேசிக்கு SMS OTP அனுப்பு'
                      : language === 'si'
                      ? 'දුරකථනයට SMS OTP යවන්න'
                      : 'Send Phone SMS OTP'}
                  </span>
                </button>

                {forgotSendState &&
                  (forgotSendState.mode === 'server_otp' || forgotSendState.mode === 'firebase_phone_otp') && (
                    <form onSubmit={handleVerifyForgotOtpAndReset} className="space-y-3 pt-2 border-t border-slate-200">
                      <div className="space-y-1">
                        <label className="block text-xs font-bold text-slate-700">
                          {language === 'ta' ? '6 இலக்க சரிபார்ப்புக் குறியீடு *' : language === 'si' ? 'අංක 6 සත්‍යාපන කේතය *' : '6-Digit Verification Code *'}
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          required
                          placeholder="123456"
                          value={forgotOtpCode}
                          onChange={(e) => setForgotOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                          className="w-full px-3 py-2 text-center tracking-[0.4em] text-sm font-mono font-bold bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block text-xs font-bold text-slate-700">
                          {language === 'ta' ? 'புதிய கடவுச்சொல் (குறைந்தது 6 எழுத்துகள்) *' : language === 'si' ? 'නව මුරපදය (අවම අක්ෂර 6ක්) *' : 'New Password (min 6 chars) *'}
                        </label>
                        <div className="relative">
                          <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                          <input
                            type={showForgotNewPassword ? 'text' : 'password'}
                            required
                            minLength={6}
                            placeholder="••••••••"
                            value={forgotNewPassword}
                            onChange={(e) => setForgotNewPassword(e.target.value)}
                            className="w-full pl-9 pr-9 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                          />
                          <button
                            type="button"
                            onClick={() => setShowForgotNewPassword(!showForgotNewPassword)}
                            className="absolute right-3 top-2 text-slate-400 hover:text-slate-600"
                            tabIndex={-1}
                          >
                            {showForgotNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="block text-xs font-bold text-slate-700">
                          {language === 'ta' ? 'புதிய கடவுச்சொல்லை உறுதிப்படுத்தவும் *' : language === 'si' ? 'නව මුරපදය තහවුරු කරන්න *' : 'Confirm New Password *'}
                        </label>
                        <div className="relative">
                          <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                          <input
                            type={showForgotNewPassword ? 'text' : 'password'}
                            required
                            minLength={6}
                            placeholder="••••••••"
                            value={forgotConfirmPassword}
                            onChange={(e) => setForgotConfirmPassword(e.target.value)}
                            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={isForgotLoading}
                        className="w-full py-2.5 text-xs font-black bg-blue-700 hover:bg-blue-800 text-white rounded-xl transition-all shadow-md disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        <span>
                          {isForgotLoading
                            ? language === 'ta'
                              ? 'சரிபார்க்கிறது...'
                              : language === 'si'
                              ? 'සත්‍යාපනය වෙමින්...'
                              : 'Verifying...'
                            : language === 'ta'
                            ? 'OTP சரிபார்த்து கடவுச்சொல்லை மாற்றுக'
                            : language === 'si'
                            ? 'කේතය සත්‍යාපනය කර මුරපදය යළි සකසන්න'
                            : 'Verify Code & Reset Password'}
                        </span>
                      </button>
                    </form>
                  )}

                <div className="pt-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setShowForgotPasswordModal(false)}
                    className="px-4 py-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    {language === 'ta' ? 'மூடு' : language === 'si' ? 'වසන්න' : 'Close'}
                  </button>
                </div>
              </div>
            )}

            {forgotStep === 'done' && (
              <div className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-200 text-left text-xs">
                <p className="text-xs text-slate-600 leading-relaxed">
                  {language === 'ta'
                    ? 'உள்நுழைவு படிவத்தில் உங்கள் பயனர் பெயர் மற்றும் புதிய கடவுச்சொல் தானாக நிரப்பப்பட்டுள்ளது. இப்போது உள்நுழையலாம்!'
                    : language === 'si'
                    ? 'ඔබගේ පරිශීලක නාමය සහ නව මුරපදය පිවිසුම් පෝරමයේ ස්වයංක්‍රීයව පුරවා ඇත. දැන් පිවිසිය හැක!'
                    : 'Your username and new password have been filled into the Sign In form. You can sign in directly now!'}
                </p>
                <button
                  type="button"
                  onClick={() => setShowForgotPasswordModal(false)}
                  className="w-full py-2.5 text-xs font-black bg-blue-700 hover:bg-blue-800 text-white rounded-xl transition-all shadow-md text-center cursor-pointer"
                >
                  {language === 'ta' ? 'உள்நுழைவு படிவத்திற்குச் செல்க' : language === 'si' ? 'පිවිසුම් පෝරමය වෙත යන්න' : 'Proceed to Sign In'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Hidden Verified Portal Modal (Only triggered via 5x logo tap, Ctrl+Shift+A, or ?access=portal) */}
      {showVerifiedAccessModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 text-center relative shadow-2xl border border-slate-100 space-y-4">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-slate-100 text-slate-800 flex items-center justify-center">
              <ShieldCheck className="w-6 h-6 text-blue-700" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900">
                {language === 'ta' ? 'அங்கீகரிக்கப்பட்ட உள்நுழைவு' : language === 'si' ? 'බලයලත් ගිණුම් සත්‍යාපනය' : 'Authorized Account Verification'}
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                {language === 'ta'
                  ? 'Google கணக்கு சரிபார்ப்பு மூலம் மட்டும் தொடரவும்.'
                  : language === 'si'
                  ? 'ඉදිරියට යාමට ඔබගේ බලයලත් Google ගිණුමෙන් සත්‍යාපනය කරන්න.'
                  : 'Verify with your authorized Google account to continue.'}
              </p>
            </div>
            {error && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl text-left font-medium">
                {error}
              </div>
            )}
            <div className="space-y-2 pt-1">
              <button
                type="button"
                disabled={loading}
                onClick={handleSuperAdminGoogleLogin}
                className="w-full py-2.5 px-4 text-xs sm:text-sm font-bold rounded-xl text-white bg-blue-700 hover:bg-blue-800 transition-colors shadow-sm disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {loading
                    ? language === 'ta'
                      ? 'சரிபார்க்கிறது...'
                      : language === 'si'
                      ? 'සත්‍යාපනය වෙමින්...'
                      : 'Verifying...'
                    : language === 'ta'
                    ? 'Google மூலம் சரிபார்'
                    : language === 'si'
                    ? 'Google සමඟ ඉදිරියට යන්න'
                    : 'Continue with Google'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowVerifiedAccessModal(false);
                  setError(null);
                }}
                className="w-full py-2 text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                {language === 'ta' ? 'மூடு' : language === 'si' ? 'අවලංගු කරන්න' : 'Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* One-time Google Ownership Verification to bind Email/Password Login */}
      {showPasswordActivateModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 text-center relative shadow-2xl border border-slate-100 space-y-4">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900">
                {language === 'ta' ? 'முதல்முறை Google சரிபார்ப்பு' : language === 'si' ? 'එක්වර Google සත්‍යාපනය' : 'One-Time Google Verification'}
              </h3>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                {language === 'ta'
                  ? 'நீங்கள் உள்ளிட்ட கடவுச்சொல்லை உங்கள் கணக்கில் பாதுகாப்பாக இணைக்க ஒருமுறை மட்டும் Google மூலம் சரிபார்க்கவும். இதன் பிறகு மின்னஞ்சல் & கடவுச்சொல் மூலம் நேரடியாக உள்நுழையலாம்.'
                  : language === 'si'
                  ? 'සෘජු විද්‍යුත් තැපැල් සහ මුරපද පිවිසුම සක්‍රීය කිරීමට Google Sign-In හරහා එක් වරක් ගිණුම් හිමිකාරිත්වය සත්‍යාපනය කරන්න.'
                  : 'Verify account ownership once via Google Sign-In to activate your chosen password for direct Email & Password sign-in.'}
              </p>
            </div>
            {error && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl text-left font-medium">
                {error}
              </div>
            )}
            <div className="space-y-2 pt-1">
              <button
                type="button"
                disabled={loading}
                onClick={handleActivatePasswordWithGoogle}
                className="w-full py-2.5 px-4 text-xs sm:text-sm font-bold rounded-xl text-white bg-blue-700 hover:bg-blue-800 transition-colors shadow-sm disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {loading
                    ? language === 'ta'
                      ? 'சரிபார்க்கிறது...'
                      : language === 'si'
                      ? 'සත්‍යාපනය වෙමින්...'
                      : 'Verifying...'
                    : language === 'ta'
                    ? 'Google மூலம் சரிபார்த்து உள்நுழைக'
                    : language === 'si'
                    ? 'Google සමඟ සත්‍යාපනය කර සක්‍රීය කරන්න'
                    : 'Verify with Google & Activate'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowPasswordActivateModal(false);
                  setError(null);
                }}
                className="w-full py-2 text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                {language === 'ta' ? 'ரத்து செய்' : language === 'si' ? 'අවලංගු කරන්න' : 'Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}
      <div className="mt-8 z-10 relative">
        <PoweredByFooter variant="dark" className="rounded-2xl border border-slate-800/80 max-w-2xl mx-auto" />
      </div>
    </div>
  );
};

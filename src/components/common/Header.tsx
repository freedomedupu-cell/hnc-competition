import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { APP_LOGO } from '../../assets/logo';
import {
  GraduationCap,
  ShieldCheck,
  UserCheck,
  Award,
  Bell,
  CheckCircle2,
  Menu,
  LogOut,
  ChevronDown,
  Share2,
  Eye,
  Coins,
  Sun,
  Moon,
} from 'lucide-react';
import { ShareModal } from './ShareModal';
import { getStudentDeadlineAlerts } from '../../utils/deadlineNotificationUtils';
import { isCompetitionInEnrolledSubjects } from '../../utils/subjectNotificationUtils';
import { isGradeEligible } from '../../lib/gradeUtils';
import { localizeTimetableSubject } from '../../services/studyTimetableService';
import { NetworkStatusIndicator } from './NetworkStatusIndicator';
import { PWAInstallButton } from './PWAInstallButton';
import { OfflineModeIndicator } from './OfflineModeIndicator';

interface HeaderProps {
  onToggleMobileSidebar: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onToggleMobileSidebar }) => {
  const {
    currentPortal,
    setCurrentPortal,
    superAdminUser,
    currentAdmin,
    currentStudent,
    currentAuthUser,
    competitions,
    results,
    isStudentRegistered,
    hasStudentSubmitted,
    studentEnrolledSubjects,
    subjectPublicationAlerts,
    logout,
    language,
    setLanguage,
    setStudentNav,
    theme,
    toggleTheme,
    t,
  } = useApp();

  const [showNotifications, setShowNotifications] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const notifContainerRef = React.useRef<HTMLDivElement | null>(null);

  const notifIdentity = (
    currentAuthUser?.email ||
    currentAuthUser?.uid ||
    currentStudent?.email ||
    currentStudent?.id ||
    currentAdmin?.email ||
    currentAdmin?.id ||
    'guest'
  )
    .toString()
    .trim()
    .toLowerCase();

  const notifStorageKey = `hnc_read_notifications_${notifIdentity}`;

  const [readNotificationIds, setReadNotificationIds] = useState<string[]>(() => {
    try {
      if (typeof window === 'undefined') return [];
      const raw = localStorage.getItem(notifStorageKey);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      if (typeof window === 'undefined') return;
      const raw = localStorage.getItem(notifStorageKey);
      const parsed = raw ? JSON.parse(raw) : [];
      setReadNotificationIds(Array.isArray(parsed) ? parsed : []);
    } catch {
      setReadNotificationIds([]);
    }
  }, [notifStorageKey]);

  const markNotificationsAsRead = React.useCallback(
    (ids: string[]) => {
      if (!ids || ids.length === 0) return;
      setReadNotificationIds((prev) => {
        const nextSet = new Set([...prev, ...ids]);
        const nextArr = Array.from(nextSet).slice(-250);
        try {
          if (typeof window !== 'undefined') {
            localStorage.setItem(notifStorageKey, JSON.stringify(nextArr));
          }
        } catch {
          // Ignore storage quota errors
        }
        return nextArr;
      });
    },
    [notifStorageKey]
  );

  const formatNotifDate = (val: unknown, fallback: string): string => {
    if (!val) return fallback;
    if (typeof val === 'string') return val.includes('T') ? val.split('T')[0] : val;
    if (typeof val === 'number') {
      const d = new Date(val);
      return Number.isNaN(d.getTime()) ? fallback : d.toISOString().split('T')[0];
    }
    if (typeof val === 'object') {
      const obj = val as any;
      if (typeof obj.toDate === 'function') {
        const d = obj.toDate();
        return Number.isNaN(d.getTime()) ? fallback : d.toISOString().split('T')[0];
      }
      if (typeof obj.seconds === 'number') {
        const d = new Date(obj.seconds * 1000);
        return Number.isNaN(d.getTime()) ? fallback : d.toISOString().split('T')[0];
      }
    }
    return fallback;
  };

  useEffect(() => {
    if (!showNotifications) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (notifContainerRef.current && !notifContainerRef.current.contains(e.target as Node)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [showNotifications]);

  // Live points listener so header points balance updates instantly across tabs and spins
  const [liveHeaderPoints, setLiveHeaderPoints] = useState<number>(() => {
    return (
      currentStudent?.referralPoints ??
      currentAuthUser?.referralPoints ??
      (typeof window !== 'undefined'
        ? parseInt(
            localStorage.getItem(`hnc_student_points_${currentAuthUser?.uid}`) ||
            localStorage.getItem('hnc_student_points_active') ||
            '0',
            10
          )
        : 0)
    );
  });

  useEffect(() => {
    const handlePointsUpdate = (e: any) => {
      if (e?.detail?.points !== undefined) {
        setLiveHeaderPoints(e.detail.points);
      }
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('hnc_points_updated', handlePointsUpdate);
      return () => window.removeEventListener('hnc_points_updated', handlePointsUpdate);
    }
  }, []);

  useEffect(() => {
    const pts = currentStudent?.referralPoints ?? currentAuthUser?.referralPoints;
    if (pts !== undefined && pts !== null) {
      setLiveHeaderPoints(pts);
    }
  }, [currentStudent?.referralPoints, currentAuthUser?.referralPoints]);

  // Strict role enforcement: If authenticated as student, NEVER show admin or super admin header
  const effectivePortal =
    currentAuthUser?.role === 'student'
      ? 'student'
      : currentAuthUser?.role === 'admin'
      ? currentPortal === 'student' ? 'student' : 'admin'
      : currentPortal;

  const getPortalUser = () => {
    switch (effectivePortal) {
      case 'super_admin':
        return {
          name: currentAuthUser?.fullName || superAdminUser?.name || 'Super Admin',
          subtitle: currentAuthUser?.email || superAdminUser?.email || '',
          badge: t('superAdminLevel'),
          badgeColor: 'bg-blue-900 text-white',
          icon: <ShieldCheck className="w-4 h-4 text-blue-600" />,
          portalName: t('superAdminPanel'),
        };
      case 'admin': {
        const isSubjectAdmin =
          currentAdmin?.adminType === 'subject_admin' || Boolean(currentAdmin?.assignedSubject);
        return {
          name: currentAuthUser?.fullName || currentAdmin?.name || 'Admin',
          subtitle: isSubjectAdmin && currentAdmin?.assignedSubject
            ? `${currentAdmin.assignedSubject} Specialist • ${currentAuthUser?.email || currentAdmin?.email}`
            : currentAuthUser?.email || currentAdmin?.email || '',
          badge: isSubjectAdmin
            ? (currentAdmin?.assignedSubject ? `Subject: ${currentAdmin.assignedSubject}` : 'Subject Admin')
            : t('adminLevel'),
          badgeColor: isSubjectAdmin ? 'bg-purple-700 text-white' : 'bg-blue-700 text-white',
          icon: <UserCheck className="w-4 h-4 text-emerald-600" />,
          portalName: isSubjectAdmin
            ? (language === 'ta' ? `${currentAdmin?.assignedSubject || 'பாடம்'} நிர்வாக மையம்` : `${currentAdmin?.assignedSubject || 'Subject'} Admin Hub`)
            : t('adminDashboard'),
        };
      }
      case 'student':
        return {
          name: currentAuthUser?.fullName || currentStudent?.name || 'Student',
          subtitle: currentAuthUser?.email || currentStudent?.email || '',
          badge: t('studentLevel'),
          badgeColor: 'bg-slate-800 text-white',
          icon: <Award className="w-4 h-4 text-amber-600" />,
          portalName: t('studentPortal'),
        };
      default:
        return {
          name: currentAuthUser?.fullName || 'User',
          subtitle: currentAuthUser?.email || '',
          badge: 'Member',
          badgeColor: 'bg-slate-800 text-white',
          icon: <Award className="w-4 h-4 text-amber-600" />,
          portalName: 'Portal',
        };
    }
  };

  const activeUser = getPortalUser();

  interface HeaderNotificationItem {
    id: string;
    title: string;
    subtitle?: string;
    time: string;
    read: boolean;
    isDeadline?: boolean;
    urgency?: 'critical' | 'urgent' | 'warning' | 'upcoming';
    competitionId?: string;
    isEnrolledSubject?: boolean;
    subjectName?: string;
  }

  const notificationsList: HeaderNotificationItem[] = [];

  // If student portal, prioritize enrolled subject alerts and deadline alerts (strictly filtered by student grade)
  const isStudentPortal = effectivePortal === 'student';
  const studentGrade = currentStudent?.gradeLevel || currentAuthUser?.grade || 'Grade 6';

  if (isStudentPortal) {
    // 1. Pending alerts for published competitions in enrolled subjects (Filtered strictly by student grade)
    subjectPublicationAlerts
      .filter((spa) => isGradeEligible(spa.grade, studentGrade))
      .forEach((spa) => {
        notificationsList.push({
          id: `spa-${spa.id}`,
          title:
            language === 'ta'
              ? `🎯 உங்கள் பாடம்: ${spa.subject}`
              : `🎯 Enrolled Subject: ${spa.subject}`,
          subtitle: `${spa.competitionTitle} (${spa.competitionType || 'Quiz'})`,
          time: formatNotifDate(spa.publishedAt, language === 'ta' ? 'இப்போது' : 'Just now'),
          read: spa.read,
          isEnrolledSubject: true,
          subjectName: spa.subject,
          competitionId: spa.competitionId,
        });
      });

    // 2. Also check all active competitions published in enrolled subjects (Filtered strictly by student grade)
    competitions
      .filter((c) => {
        const s = (c.status || '').toLowerCase();
        const isLive = s.includes('publish') || s.includes('open') || s.includes('ongoing');
        return isLive && isGradeEligible(c.grade, studentGrade);
      })
      .forEach((c) => {
        const { matches, matchedSubject } = isCompetitionInEnrolledSubjects(c, studentEnrolledSubjects);
        if (matches && !notificationsList.some((n) => n.competitionId === c.id)) {
          notificationsList.push({
            id: `enrolled-sub-${c.id}`,
            title:
              language === 'ta'
                ? `📚 ${matchedSubject} போட்டி வெளியீடு`
                : `📚 ${matchedSubject} Competition Live`,
            subtitle: `${c.title} — ${language === 'ta' ? 'பதிவு திறக்கப்பட்டுள்ளது' : 'Open for Registration'}`,
            time: formatNotifDate(c.startDate, language === 'ta' ? 'அண்மையில்' : 'Recent'),
            read: false,
            isEnrolledSubject: true,
            subjectName: matchedSubject,
            competitionId: c.id,
          });
        }
      });

    // 3. Deadline alerts for their eligible competitions
    const deadlineAlerts = getStudentDeadlineAlerts(competitions, studentGrade, {
      isRegistered: (id) => isStudentRegistered(id),
      hasSubmitted: (id) => hasStudentSubmitted(id),
    });

    deadlineAlerts.forEach((da) => {
      const isCrit = da.urgency === 'critical';
      const label = language === 'ta' ? da.badgeLabelTa : language === 'si' ? da.badgeLabelSi : da.badgeLabelEn;
      notificationsList.push({
        id: `deadline-${da.id}`,
        title: label,
        subtitle: da.title,
        time: da.targetDateString,
        read: false,
        isDeadline: true,
        urgency: da.urgency,
        competitionId: da.competitionId,
      });
    });
  }

  // Dynamic notifications from actual active competitions (general)
  // For student portal: strictly check isGradeEligible so Grade 6 never sees Grade 12 or Grade 2 notifications
  competitions
    .filter((c) => {
      const s = (c.status || '').toLowerCase();
      const isLive = s.includes('publish') || s.includes('open') || s.includes('ongoing');
      if (!isLive) return false;
      if (isStudentPortal && !isGradeEligible(c.grade, studentGrade)) return false;
      return !notificationsList.some((n) => n.competitionId === c.id);
    })
    .slice(0, 3)
    .forEach((c) => {
      notificationsList.push({
        id: `comp-${c.id}`,
        title:
          language === 'ta'
            ? `போட்டி அறிவிப்பு: ${c.title} பதிவு தொடங்கப்பட்டது`
            : language === 'si'
            ? `තරඟ නිවේදනය: ${c.title}`
            : `Active Contest: ${c.title} is open for registration`,
        time: formatNotifDate(c.startDate, language === 'ta' ? 'அண்மையில்' : language === 'si' ? 'මෑතකදී' : 'Recent'),
        read: false,
        competitionId: c.id,
      });
    });

  // Dynamic notifications from actual published results
  results
    .filter((r) => r.publishStatus === 'published')
    .slice(0, 2)
    .forEach((r) => {
      notificationsList.push({
        id: `res-${r.id}`,
        title:
          language === 'ta'
            ? `முடிவுகள் வெளியிடப்பட்டன: ${r.competitionTitle}`
            : language === 'si'
            ? `ප්‍රතිඵල ප්‍රකාශයට පත් කරන ලදී: ${r.competitionTitle}`
            : `Results Published: ${r.competitionTitle}`,
        time: formatNotifDate(r.publishedAt || (r as any).submittedAt, 'Recent'),
        read: true,
      });
    });

  const readSet = new Set(readNotificationIds);
  const resolvedNotifications = notificationsList.map((n) => ({
    ...n,
    read: Boolean(n.read || readSet.has(n.id)),
  }));

  const unreadCount = resolvedNotifications.filter((n) => !n.read).length;
  const hasCriticalDeadline = resolvedNotifications.some((n) => !n.read && n.isDeadline && n.urgency === 'critical');

  // Keep any notifications arriving while the dropdown is open marked as read
  useEffect(() => {
    if (!showNotifications) return;
    const unreadIds = resolvedNotifications.filter((n) => !n.read).map((n) => n.id);
    if (unreadIds.length > 0) {
      markNotificationsAsRead(unreadIds);
    }
  }, [showNotifications, unreadCount, markNotificationsAsRead]);

  const handleToggleNotifications = () => {
    const nextOpen = !showNotifications;
    setShowNotifications(nextOpen);
    if (nextOpen && resolvedNotifications.length > 0) {
      const allIds = resolvedNotifications.map((n) => n.id);
      markNotificationsAsRead(allIds);
    }
  };

  return (
    <header id="hnc-header" className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-2xs w-full">
      <div className="max-w-7xl mx-auto px-2 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 sm:h-16 gap-1.5 sm:gap-3">
          {/* Left: Brand Identity and Mobile Toggle */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 flex-1 overflow-hidden">
            <button
              id="btn-mobile-menu"
              onClick={onToggleMobileSidebar}
              className="lg:hidden p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors shrink-0"
              aria-label="Toggle navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 flex-1">
              <img
                src={APP_LOGO}
                alt="HNC Competition Logo"
                className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl object-contain shadow-xs shrink-0 border border-slate-200/80 bg-white p-0.5"
                referrerPolicy="no-referrer"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                  <span className="text-[12px] sm:text-base font-extrabold tracking-tight text-slate-900 truncate block">
                    {t('appName')}
                  </span>
                  <div className="hidden lg:flex items-center gap-1.5 shrink-0">
                    <NetworkStatusIndicator language={language} />
                    <OfflineModeIndicator
                      language={language}
                      isStudent={effectivePortal === 'student'}
                      onNavigateStudyHub={() => {
                        if (effectivePortal === 'student') {
                          setStudentNav('Dashboard');
                        }
                      }}
                    />
                  </div>
                </div>
                <p className="hidden md:block text-[11px] text-slate-500 font-normal truncate">
                  {t('platformSubtitle')}
                </p>
              </div>
            </div>
          </div>



          {/* Right: Language Switcher, Notifications & Current User Profile Bar + Sign Out */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            {/* Language Switcher Button (English / தமிழ் / සිංහල) */}
            <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200 shrink-0">
              <button
                id="lang-toggle-en"
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs font-bold rounded-md transition-all ${
                  language === 'en'
                    ? 'bg-blue-700 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                }`}
                title="Switch to English (Default)"
              >
                <span className="hidden sm:inline">English</span>
                <span className="sm:hidden">EN</span>
              </button>
              <button
                id="lang-toggle-ta"
                type="button"
                onClick={() => setLanguage('ta')}
                className={`px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs font-bold rounded-md transition-all ${
                  language === 'ta'
                    ? 'bg-blue-700 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                }`}
                title="தமிழுக்கு மாற்றவும் (Switch to Tamil)"
              >
                தமிழ்
              </button>
              <button
                id="lang-toggle-si"
                type="button"
                onClick={() => setLanguage('si')}
                className={`px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs font-bold rounded-md transition-all ${
                  language === 'si'
                    ? 'bg-blue-700 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                }`}
                title="සිංහල භාෂාවට මාරු වන්න (Switch to Sinhala)"
              >
                සිංහල
              </button>
            </div>

            {/* High-Contrast Theme Toggle Switcher (Dark Mode / Academic Light) */}
            <button
              id="btn-theme-toggle"
              type="button"
              onClick={toggleTheme}
              className={`p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition-all shadow-2xs shrink-0 cursor-pointer border ${
                theme === 'dark'
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 hover:bg-amber-500/30'
                  : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200/80 hover:text-slate-900'
              }`}
              title={
                theme === 'dark'
                  ? (language === 'ta' ? 'கல்வி ஒளித் தோற்றத்திற்கு மாறுக (Academic Light)' : language === 'si' ? 'ආලෝක ප්‍රකාරයට මාරු වන්න' : 'Switch to Academic Light Theme')
                  : (language === 'ta' ? 'இருண்ட தோற்றத்திற்கு மாறுக (Dark Mode)' : language === 'si' ? 'අඳුරු ප්‍රකාරයට මාරු වන්න' : 'Switch to High-Contrast Dark Mode')
              }
              aria-label="Toggle platform color theme"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-400" />
                  <span className="hidden md:inline font-bold">
                    {language === 'ta' ? 'ஒளி' : language === 'si' ? 'ආලෝකය' : 'Light'}
                  </span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-slate-700" />
                  <span className="hidden md:inline font-bold">
                    {language === 'ta' ? 'இருள்' : language === 'si' ? 'අඳුරු' : 'Dark'}
                  </span>
                </>
              )}
            </button>

            {/* In-App PWA Install Button (Home Screen / Standalone) */}
            <PWAInstallButton language={language} className="hidden sm:inline-flex" />

            {/* Quick Platform Share Button */}
            <button
              id="btn-header-share-platform"
              type="button"
              onClick={() => setShowShareModal(true)}
              className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 text-xs font-bold flex items-center gap-1.5 transition-colors shadow-2xs shrink-0"
              title={language === 'ta' ? 'பதிவு இணைப்பைப் பகிர்க' : 'Share Registration Link'}
            >
              <Share2 className="w-3.5 h-3.5 text-blue-600" />
              <span className="hidden sm:inline">
                {language === 'ta' ? 'பகிர்' : language === 'si' ? 'බෙදාගන්න' : 'Share'}
              </span>
            </button>

            {/* Notification Bell */}
            <div className="relative shrink-0" ref={notifContainerRef}>
              <button
                id="btn-notifications"
                onClick={handleToggleNotifications}
                className="relative p-1.5 sm:p-2 rounded-lg sm:rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                aria-label="View notifications"
              >
                <Bell className={`w-4 h-4 sm:w-5 sm:h-5 ${hasCriticalDeadline ? 'text-rose-600' : 'text-slate-700'}`} />
                {hasCriticalDeadline && (
                  <span className="absolute top-0 right-0 w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
                )}
                {unreadCount > 0 && (
                  <span
                    className={`absolute top-0.5 right-0.5 min-w-[15px] h-[15px] sm:min-w-[17px] sm:h-[17px] px-0.5 sm:px-1 text-white text-[9px] sm:text-[10px] font-black rounded-full flex items-center justify-center shadow-xs ${
                      hasCriticalDeadline ? 'bg-rose-600 animate-pulse' : 'bg-[#E11D48]'
                    }`}
                  >
                    {unreadCount}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div
                  id="notifications-dropdown"
                  className="absolute right-0 mt-2 w-80 sm:w-96 max-w-[calc(100vw-1rem)] bg-white border border-slate-200 rounded-2xl shadow-xl z-50 overflow-hidden animate-in fade-in zoom-in-95"
                >
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50/80 gap-2">
                    <span className="text-xs font-extrabold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                      <Bell className="w-3.5 h-3.5 text-blue-600" />
                      {t('platformAlerts')}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {unreadCount > 0 ? (
                        <button
                          type="button"
                          onClick={() => markNotificationsAsRead(resolvedNotifications.map((n) => n.id))}
                          className="text-[11px] font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 px-2 py-0.5 rounded-full border border-rose-200 transition cursor-pointer"
                        >
                          {unreadCount} {t('unread')}
                        </button>
                      ) : (
                        <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          {language === 'ta' ? 'பார்க்கப்பட்டது' : language === 'si' ? 'බැලූ' : 'All Read'}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                    {resolvedNotifications.length === 0 ? (
                      <div className="py-8 px-4 text-center">
                        <CheckCircle2 className="w-6 h-6 text-emerald-500 mx-auto mb-1.5" />
                        <p className="text-xs font-bold text-slate-700">
                          {language === 'ta' ? 'புதிய அறிவிப்புகள் இல்லை' : language === 'si' ? 'නව නිවේදන නොමැත' : 'No New Notifications'}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          {language === 'ta' ? 'அனைத்தும் பார்க்கப்பட்டன!' : language === 'si' ? 'සියල්ල යාවත්කාලීනයි!' : 'All caught up!'}
                        </p>
                      </div>
                    ) : (
                      resolvedNotifications.map((item) => (
                        <div
                          key={item.id}
                          onClick={() => {
                            markNotificationsAsRead([item.id]);
                            setShowNotifications(false);
                            try {
                              const targetEl = document.getElementById('upcoming-competitions-section');
                              if (targetEl) {
                                targetEl.scrollIntoView({ behavior: 'smooth' });
                              } else if (isStudentPortal && item.competitionId) {
                                setStudentNav('Competitions');
                              }
                            } catch {}
                          }}
                          className={`p-3 transition-colors cursor-pointer ${
                            item.isEnrolledSubject
                              ? 'bg-purple-50/80 hover:bg-purple-100/90 border-l-3 border-l-purple-600'
                              : item.isDeadline && item.urgency === 'critical'
                              ? 'bg-rose-50/70 hover:bg-rose-100/80 border-l-3 border-l-rose-600'
                              : item.isDeadline
                              ? 'bg-amber-50/50 hover:bg-amber-100/60 border-l-3 border-l-amber-500'
                              : 'hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="space-y-0.5">
                              {item.isEnrolledSubject && (
                                <span className="inline-block px-1.5 py-0.2 rounded text-[9px] font-black uppercase tracking-wider bg-purple-600 text-white mb-0.5">
                                  {language === 'ta' ? 'விருப்பப் பாடம்' : 'Enrolled Subject'}
                                </span>
                              )}
                              <p
                                className={`text-xs font-bold ${
                                  item.isEnrolledSubject
                                    ? 'text-purple-950'
                                    : item.isDeadline
                                    ? item.urgency === 'critical'
                                      ? 'text-rose-900'
                                      : 'text-amber-950'
                                    : 'text-slate-900'
                                }`}
                              >
                                {item.title}
                              </p>
                              {item.subtitle && (
                                <p className="text-[11px] font-medium text-slate-600 line-clamp-1">
                                  {item.subtitle}
                                </p>
                              )}
                            </div>
                            {!item.read && (
                              <span
                                className={`w-2 h-2 rounded-full mt-1 shrink-0 ${
                                  item.isEnrolledSubject
                                    ? 'bg-purple-600 animate-pulse'
                                    : item.urgency === 'critical'
                                    ? 'bg-rose-600 animate-ping'
                                    : 'bg-blue-600'
                                }`}
                              />
                            )}
                          </div>
                          <div className="flex items-center justify-between mt-1 text-[10px] text-slate-500">
                            <span>{item.time}</span>
                            <span className="text-blue-600 font-bold hover:underline">
                              {language === 'ta' ? 'காண்க →' : 'View →'}
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                  <div className="p-2 text-center border-t border-slate-100 bg-slate-50">
                    <button
                      onClick={() => setShowNotifications(false)}
                      className="text-xs font-medium text-slate-600 hover:text-blue-700"
                    >
                      {t('close')}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Student Points Balance Chip */}
            {effectivePortal === 'student' && (
              <button
                type="button"
                onClick={() => setStudentNav('Study Games Hub')}
                title={language === 'ta' ? 'புள்ளிகள் & தினசரி விளையாட்டுகள்' : 'Reward Points & Study Games'}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-amber-400/90 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-xs border border-amber-300 transition active:scale-95 cursor-pointer"
              >
                <Coins className="w-3.5 h-3.5 text-slate-950 shrink-0" />
                <span className="font-mono">{liveHeaderPoints} PTS</span>
              </button>
            )}

            {/* Profile Pill */}
            {effectivePortal === 'student' ? (
              <div className="hidden sm:flex items-center gap-2.5 pl-2 border-l border-slate-200 select-none">
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-amber-200 via-amber-100 to-yellow-300 border-2 border-amber-300 flex items-center justify-center text-sm shadow-2xs overflow-hidden shrink-0">
                  {currentStudent.avatarUrl && (currentStudent.avatarUrl.startsWith('data:') || currentStudent.avatarUrl.startsWith('http')) ? (
                    <img src={currentStudent.avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    <span role="img" aria-label="Student Avatar" className="text-base leading-none">
                      {currentStudent.avatarUrl || '👦'}
                    </span>
                  )}
                </div>
                <div className="text-left">
                  <span className="text-xs font-extrabold text-slate-800 leading-tight block">
                    {language === 'ta'
                      ? `வணக்கம், ${currentAuthUser?.fullName?.split(' ')[0] || currentStudent.name?.split(' ')[0] || 'மாணவர்'}!`
                      : language === 'si'
                      ? `ආයුබෝවන්, ${currentAuthUser?.fullName?.split(' ')[0] || currentStudent.name?.split(' ')[0] || 'ශිෂ්‍ය'}!`
                      : `Hello, ${currentAuthUser?.fullName?.split(' ')[0] || currentStudent.name?.split(' ')[0] || 'Student'}!`}
                  </span>
                  <span className="text-[11px] text-emerald-600 font-bold leading-tight flex items-center gap-1 mt-0.5">
                    {language === 'ta' ? 'தொடர்ந்து கற்கவும் 🌿' : language === 'si' ? 'දිගටම ඉගෙන ගන්න 🌿' : 'Keep Learning 🌿'}
                  </span>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-slate-200">
                <div className="w-8 h-8 rounded-full bg-blue-100 border border-blue-300 text-blue-800 font-bold text-xs flex items-center justify-center">
                  {(String(activeUser?.name || '').trim() || 'A').charAt(0).toUpperCase()}
                </div>
                <div className="text-left">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-slate-900 leading-none">
                      {(activeUser?.name || 'Administrator').split(' ')[0]}
                    </span>
                    <CheckCircle2 className="w-3 h-3 text-blue-600" />
                  </div>
                  <span className="text-[10px] text-slate-500 font-medium leading-tight block truncate max-w-[120px]">
                    {activeUser?.subtitle || ''}
                  </span>
                </div>
              </div>
            )}

            {/* Logout / Sign Out Button */}
            <button
              id="btn-header-logout"
              onClick={logout}
              title={language === 'ta' ? 'வெளியேறு' : language === 'si' ? 'ඉවත් වන්න' : 'Sign Out'}
              className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg text-slate-600 hover:text-rose-700 hover:bg-rose-50 border border-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">
                {language === 'ta' ? 'வெளியேறு' : language === 'si' ? 'ඉවත් වන්න' : 'Sign Out'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Quick Share Modal */}
      {showShareModal && (
        <ShareModal
          isOpen={showShareModal}
          onClose={() => setShowShareModal(false)}
        />
      )}
    </header>
  );
};

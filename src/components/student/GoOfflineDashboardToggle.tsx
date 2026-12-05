import React, { useState, useEffect, useCallback } from 'react';
import { useApp } from '../../context/AppContext';
import {
  WifiOff,
  Wifi,
  HardDrive,
  CheckCircle2,
  AlertTriangle,
  Eye,
  RefreshCw,
  BookOpen,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  ArrowDown,
  FileCheck,
  X,
  Calendar,
} from 'lucide-react';
import {
  CachedStudyResourcesAudit,
  VerifiedCachedStudyResource,
  CachedResourcePayload,
  inspectCachedStudyResources,
  readCachedStudyResourceContent,
  getGoOfflineMode,
  setGoOfflineMode,
  formatBytes,
} from '../../services/studyMaterialsOfflineService';
import { formatGradeLabel } from '../../lib/gradeUtils';
import { localizeTimetableSubject } from '../../services/studyTimetableService';

interface GoOfflineDashboardToggleProps {
  studentGrade?: string;
}

export const GoOfflineDashboardToggle: React.FC<GoOfflineDashboardToggleProps> = ({
  studentGrade = 'Grade 10',
}) => {
  const { language, addStudentToast } = useApp();

  const [browserOnline, setBrowserOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [goOffline, setGoOffline] = useState<boolean>(() => getGoOfflineMode());
  const [audit, setAudit] = useState<CachedStudyResourcesAudit | null>(null);
  const [isChecking, setIsChecking] = useState<boolean>(false);
  const [isPanelExpanded, setIsPanelExpanded] = useState<boolean>(() => getGoOfflineMode());

  // Offline reader modal state (reads directly from CacheStorage)
  const [openingResource, setOpeningResource] = useState<{
    meta: VerifiedCachedStudyResource;
    payload: CachedResourcePayload | null;
  } | null>(null);

  const runCacheAudit = useCallback(async (): Promise<CachedStudyResourcesAudit> => {
    setIsChecking(true);
    try {
      const result = await inspectCachedStudyResources();
      setAudit(result);
      return result;
    } finally {
      setIsChecking(false);
    }
  }, []);

  const notifyStudentOfCachedResources = useCallback(
    (result: CachedStudyResourcesAudit, reason: 'toggle_on' | 'network_drop' | 'manual_check') => {
      const count = result.totalCachedCount;
      const totalSizeLabel = formatBytes(result.totalSizeBytes);
      const resourceNamesPreview = result.verifiedResources
        .slice(0, 4)
        .map((r) => r.title)
        .join(', ');

      const hasMoreEn = count > 4 ? ` (+${count - 4} more)` : '';
      const hasMoreTa = count > 4 ? ` (+${count - 4} மேலும்)` : '';
      const hasMoreSi = count > 4 ? ` (+${count - 4} තවත්)` : '';

      if (count === 0) {
        addStudentToast({
          type: 'info',
          title:
            reason === 'network_drop'
              ? 'Offline Detected — No Study Resources Cached'
              : 'Go Offline Mode Active — 0 Resources Cached',
          titleTa:
            reason === 'network_drop'
              ? 'இணையம் துண்டிக்கப்பட்டது — ஆஃப்லைன் கோப்புகள் இல்லை'
              : 'ஆஃப்லைன் பயன்முறை — சேமித்த பாடக் குறிப்புகள் இல்லை',
          titleSi:
            reason === 'network_drop'
              ? 'නොබැඳි විය — ගබඩා කළ අධ්‍යයන සම්පත් නැත'
              : 'නොබැඳි මාදිලිය සක්‍රීයයි — සම්පත් 0 ක් ගබඩා කර ඇත',
          message:
            'Your CacheStorage currently has 0 study resources saved for offline viewing. Switch online and download study packs from the Offline Study Hub first.',
          messageTa:
            'CacheStorage-இல் ஆஃப்லைனில் படிக்க எந்தப் பாடக் குறிப்பும் சேமிக்கப்படவில்லை. ஆன்லைனில் பாடக் குறிப்புகளைப் பதிவிறக்கவும்.',
          messageSi:
            'නොබැඳිව බැලීමට CacheStorage හි අධ්‍යයන සම්පත් කිසිවක් සුරැකි නැත.',
          durationMs: 10000,
          meta: {
            cachedResources: [],
            scrollToId: 'offline-study-materials-hub',
          },
          actionLabel: 'Save Study Packs ↓',
          actionLabelTa: 'பாடக் குறிப்புகளைச் சேமிக்க ↓',
          actionLabelSi: 'අධ්‍යයන පැකේජ සුරකින්න ↓',
        });
        return;
      }

      addStudentToast({
        type: 'info',
        title:
          reason === 'manual_check'
            ? `Cached Storage Verified: ${count} Study ${count === 1 ? 'Resource' : 'Resources'} Ready`
            : `Offline Mode Active — ${count} Cached Study ${count === 1 ? 'Resource' : 'Resources'} Available`,
        titleTa: `ஆஃப்லைன் பயன்முறை — ${count} பாடக் குறிப்புகள் CacheStorage-இல் தயார்`,
        titleSi: `නොබැඳි මාදිලිය — අධ්‍යයන සම්පත් ${count} ක් CacheStorage හි සූදානම්`,
        message: `Available in cached storage (${totalSizeLabel}): ${resourceNamesPreview}${hasMoreEn}.`,
        messageTa: `CacheStorage-இல் (${totalSizeLabel}) கிடைக்கும் வளங்கள்: ${resourceNamesPreview}${hasMoreTa}.`,
        messageSi: `ගබඩා කර ඇති සම්පත් (${totalSizeLabel}): ${resourceNamesPreview}${hasMoreSi}.`,
        durationMs: 11000,
        meta: {
          scrollToId: 'offline-study-materials-hub',
          cachedResources: result.verifiedResources.map((r) => ({
            id: r.id,
            title: r.title,
            subject: r.subject,
            fileType: r.fileType,
            sizeLabel: formatBytes(r.sizeBytes),
          })),
        },
        actionLabel: 'View in Offline Hub ↓',
        actionLabelTa: 'ஆஃப்லைன் மையத்தில் பார் ↓',
        actionLabelSi: 'නොබැඳි මධ්‍යස්ථානය බලන්න ↓',
      });
    },
    [addStudentToast]
  );

  // Sync with browser connectivity, CacheStorage updates, and shared toggle changes
  useEffect(() => {
    runCacheAudit();

    const handleOnline = () => {
      setBrowserOnline(true);
      runCacheAudit();
    };

    const handleOffline = async () => {
      setBrowserOnline(false);
      setIsPanelExpanded(true);
      const latestAudit = await runCacheAudit();
      notifyStudentOfCachedResources(latestAudit, 'network_drop');
    };

    const handleCacheUpdated = () => {
      runCacheAudit();
    };

    const handleExternalToggle = (e: Event) => {
      const customEvent = e as CustomEvent<{ enabled?: boolean }>;
      if (typeof customEvent.detail?.enabled === 'boolean') {
        setGoOffline(customEvent.detail.enabled);
        if (customEvent.detail.enabled) {
          setIsPanelExpanded(true);
        }
      }
      runCacheAudit();
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('hnc_offline_materials_updated', handleCacheUpdated);
    window.addEventListener('hnc_go_offline_mode_changed', handleExternalToggle);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('hnc_offline_materials_updated', handleCacheUpdated);
      window.removeEventListener('hnc_go_offline_mode_changed', handleExternalToggle);
    };
  }, [runCacheAudit, notifyStudentOfCachedResources]);

  const handleToggleGoOffline = async () => {
    const nextState = !goOffline;
    setGoOfflineMode(nextState);
    setGoOffline(nextState);

    const latestAudit = await runCacheAudit();

    if (nextState) {
      setIsPanelExpanded(true);
      notifyStudentOfCachedResources(latestAudit, 'toggle_on');
    } else {
      addStudentToast({
        type: 'info',
        title: 'Online Mode Restored',
        titleTa: 'ஆன்லைன் பயன்முறை மீட்டமைக்கப்பட்டது',
        titleSi: 'මාර්ගගත මාදිලිය යථා තත්ත්වයට පත් විය',
        message: browserOnline
          ? 'Live competition sync and new study pack downloads are active again.'
          : 'Dashboard toggle turned off, though your device network is still offline.',
        messageTa: browserOnline
          ? 'நேரலைப் போட்டி ஒத்திசைவு மற்றும் புதிய பாடப் பதிவிறக்கங்கள் மீண்டும் இயங்குகின்றன.'
          : 'டாஷ்போர்டு ஆஃப்லைன் நிலை நிறுத்தப்பட்டது, ஆனால் உங்கள் சாதனத்தில் இணையம் இல்லை.',
        messageSi: browserOnline
          ? 'සජීවී තරඟ සමමුහුර්තකරණය සහ නව අධ්‍යයන පැකේජ බාගැනීම් නැවත සක්‍රීයයි.'
          : 'උපකරණ පුවරුවේ නොබැඳි මාදිලිය අක්‍රීය කර ඇතත් ඔබගේ උපාංගය තවමත් නොබැඳිය.',
        durationMs: 5500,
      });
    }
  };

  const handleManualVerifyAndNotify = async () => {
    const latestAudit = await runCacheAudit();
    setIsPanelExpanded(true);
    notifyStudentOfCachedResources(latestAudit, 'manual_check');
  };

  const handleOpenCachedResource = async (res: VerifiedCachedStudyResource) => {
    const payload = await readCachedStudyResourceContent(res.downloadUrl);
    setOpeningResource({ meta: res, payload });
  };

  const handleScrollToOfflineHub = () => {
    const el = document.getElementById('offline-study-materials-hub');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const effectiveOffline = goOffline || !browserOnline;
  const verifiedList = audit?.verifiedResources || [];
  const totalCount = audit?.totalCachedCount || 0;
  const totalSize = formatBytes(audit?.totalSizeBytes || 0);

  return (
    <section
      id="go-offline-dashboard-panel"
      aria-label="Go Offline Study Mode Toggle"
      className={`rounded-2xl border transition-all duration-200 overflow-hidden shadow-xs ${
        effectiveOffline
          ? 'bg-gradient-to-br from-slate-900 via-slate-900 to-amber-950/90 border-amber-400/70 text-white shadow-amber-950/15'
          : 'bg-white border-slate-200/90 text-slate-900'
      }`}
    >
      {/* Top Control Row */}
      <div className="p-3.5 sm:px-5 sm:py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Left: Mode Status & Summary */}
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border transition ${
              effectiveOffline
                ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-sm shadow-amber-400/30'
                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
            }`}
          >
            {effectiveOffline ? (
              <WifiOff className="w-5 h-5" />
            ) : (
              <Wifi className="w-5 h-5 text-emerald-600" />
            )}
          </div>

          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-2 flex-wrap">
              <h2
                className={`text-xs sm:text-sm font-black tracking-tight ${
                  effectiveOffline ? 'text-white' : 'text-slate-900'
                }`}
              >
                {language === 'ta'
                  ? 'ஆஃப்லைன் படிப்புப் பயன்முறை'
                  : language === 'si'
                  ? 'නොබැඳි අධ්‍යයන මාදිලිය'
                  : 'Go Offline Study Mode'}
              </h2>

              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1 ${
                  effectiveOffline
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    effectiveOffline ? 'bg-slate-950 animate-pulse' : 'bg-emerald-500'
                  }`}
                />
                <span>
                  {!browserOnline
                    ? language === 'ta'
                      ? 'இணையம் இல்லை'
                      : language === 'si'
                      ? 'උපාංගය නොබැඳිය'
                      : 'Device Offline'
                    : goOffline
                    ? language === 'ta'
                      ? 'ஆஃப்லைன் இயக்கம்'
                      : language === 'si'
                      ? 'නොබැඳි සක්‍රීයයි'
                      : 'Offline Active'
                    : language === 'ta'
                    ? 'ஆன்லைன்'
                    : language === 'si'
                    ? 'මාර්ගගතයි'
                    : 'Online'}
                </span>
              </span>

              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1 ${
                  effectiveOffline
                    ? 'bg-white/10 text-emerald-300 border border-white/15'
                    : 'bg-slate-100 text-slate-700 border border-slate-200'
                }`}
              >
                <HardDrive className="w-3 h-3" />
                <span>
                  {totalCount}{' '}
                  {language === 'ta'
                    ? `சேமிப்பில் (${totalSize})`
                    : language === 'si'
                    ? `ගබඩා කර ඇත (${totalSize})`
                    : `Cached (${totalSize})`}
                </span>
              </span>
            </div>

            <p
              className={`text-[11px] leading-snug ${
                effectiveOffline ? 'text-slate-300' : 'text-slate-500'
              }`}
            >
              {effectiveOffline
                ? totalCount > 0
                  ? language === 'ta'
                    ? `உள்ளூர் சேமிப்பில் ${totalCount} பாடக் குறிப்புகள் ஆஃப்லைன் பார்வைக்குத் தயாராக உள்ளன.`
                    : language === 'si'
                    ? `නොබැඳිව නැරඹීම සඳහා අධ්‍යයන සම්පත් ${totalCount} ක් ගබඩාවේ සත්‍යාපනය කර ඇත.`
                    : `${totalCount} study ${totalCount === 1 ? 'resource is' : 'resources are'} verified in CacheStorage for offline viewing.`
                  : language === 'ta'
                  ? 'உள்ளூர் சேமிப்பில் இன்னும் பாடக் குறிப்புகள் எதுவும் சேமிக்கப்படவில்லை.'
                  : language === 'si'
                  ? 'තවමත් අධ්‍යයන සම්පත් ගබඩා කර නැත. පැකේජ බාගැනීමට මාර්ගගත වන්න.'
                  : 'No study resources are cached yet. Switch online to download study packs.'
                : language === 'ta'
                ? 'இணையம் இல்லாமல் சேமித்த பாடக் குறிப்புகளைச் சரிபார்க்க & படிக்க ஆஃப்லைன் பயன்முறையை இயக்கவும்.'
                : language === 'si'
                ? 'ගබඩා කර ඇති අධ්‍යයන සම්පත් පරීක්ෂා කර කියවීමට නොබැඳි මාදිලිය සක්‍රීය කරන්න.'
                : 'Toggle Go Offline to preview and verify which study resources are available in cached storage.'}
            </p>
          </div>
        </div>

        {/* Right: Actions & Go Offline Switch */}
        <div className="flex items-center gap-2 shrink-0 flex-wrap sm:flex-nowrap justify-end">
          <button
            type="button"
            onClick={handleManualVerifyAndNotify}
            disabled={isChecking}
            className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition flex items-center gap-1.5 cursor-pointer active:scale-95 disabled:opacity-60 ${
              effectiveOffline
                ? 'bg-white/10 hover:bg-white/15 text-slate-100 border-white/20'
                : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
            }`}
            title={
              language === 'ta'
                ? 'சேமிக்கப்பட்ட ஆஃப்லைன் வளங்களைச் சரிபார்க்கவும்'
                : language === 'si'
                ? 'ගබඩා කර ඇති නොබැඳි සම්පත් පරීක්ෂා කරන්න'
                : 'Inspect CacheStorage and notify available offline resources'
            }
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isChecking ? 'animate-spin' : ''}`} />
            <span>
              {language === 'ta' ? 'சேமிப்பைச் சரிபார்' : language === 'si' ? 'ගබඩාව පරීක්ෂා කරන්න' : 'Check Cache'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setIsPanelExpanded((prev) => !prev)}
            className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition flex items-center gap-1 cursor-pointer ${
              effectiveOffline
                ? 'bg-white/10 hover:bg-white/15 text-amber-200 border-white/20'
                : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
            }`}
          >
            <span>
              {isPanelExpanded
                ? language === 'ta'
                  ? 'சுருக்கு'
                  : language === 'si'
                  ? 'ලැයිස්තුව සඟවන්න'
                  : 'Hide List'
                : language === 'ta'
                ? 'பட்டியல் பார்'
                : language === 'si'
                ? 'ලැයිස්තුව බලන්න'
                : 'View List'}
            </span>
            {isPanelExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {/* Primary Go Offline Toggle Switch */}
          <button
            type="button"
            id="btn-dashboard-go-offline-toggle"
            role="switch"
            aria-checked={goOffline}
            onClick={handleToggleGoOffline}
            className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2.5 cursor-pointer active:scale-95 shadow-xs border ${
              goOffline
                ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 border-amber-300'
                : 'bg-slate-900 hover:bg-slate-800 text-white border-slate-800'
            }`}
          >
            <span className="flex items-center gap-1.5">
              {goOffline ? <WifiOff className="w-3.5 h-3.5" /> : <Wifi className="w-3.5 h-3.5 text-emerald-400" />}
              <span>
                {goOffline
                  ? language === 'ta'
                    ? 'ஆன்லைன் திரும்புக'
                    : language === 'si'
                    ? 'මාර්ගගත වන්න'
                    : 'Go Online'
                  : language === 'ta'
                  ? 'ஆஃப்லைனுக்குச் செல்'
                  : language === 'si'
                  ? 'නොබැඳි වන්න'
                  : 'Go Offline'}
              </span>
            </span>

            {/* Visual toggle track */}
            <span
              className={`w-8 h-4.5 rounded-full p-0.5 transition-colors flex items-center ${
                goOffline ? 'bg-slate-950 justify-end' : 'bg-slate-600 justify-start'
              }`}
            >
              <span
                className={`w-3.5 h-3.5 rounded-full transition-transform ${
                  goOffline ? 'bg-amber-400' : 'bg-white'
                }`}
              />
            </span>
          </button>
        </div>
      </div>

      {/* Expanded Explicit Cached Storage Notification Panel */}
      {isPanelExpanded && (
        <div
          className={`px-3.5 sm:px-5 pb-4 pt-3 border-t space-y-3 ${
            effectiveOffline
              ? 'border-white/10 bg-slate-950/40'
              : 'border-slate-100 bg-slate-50/80'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {totalCount > 0 ? (
                <CheckCircle2
                  className={`w-4 h-4 shrink-0 ${
                    effectiveOffline ? 'text-emerald-400' : 'text-emerald-600'
                  }`}
                />
              ) : (
                <AlertTriangle
                  className={`w-4 h-4 shrink-0 ${
                    effectiveOffline ? 'text-amber-400' : 'text-amber-600'
                  }`}
                />
              )}
              <span
                className={`text-xs font-extrabold ${
                  effectiveOffline ? 'text-white' : 'text-slate-800'
                }`}
              >
                {totalCount > 0
                  ? language === 'ta'
                    ? `உள்ளூர் சேமிப்பில் ஆஃப்லைன் பார்வைக்குக் கிடைக்கும் ${totalCount} பாட வளங்கள்:`
                    : language === 'si'
                    ? `ගබඩාවේ දැනට පවතින අධ්‍යයන සම්පත් ${totalCount} (${totalSize}):`
                    : `${totalCount} Study ${totalCount === 1 ? 'Resource' : 'Resources'} Currently Available in Cached Storage (${totalSize}):`
                  : language === 'ta'
                  ? 'உள்ளூர் சேமிப்பில் தற்போது எந்தப் பாட வளமும் சேமிக்கப்படவில்லை.'
                  : language === 'si'
                  ? 'දැනට ගබඩාවේ අධ්‍යයන සම්පත් කිසිවක් හමු නොවීය.'
                  : 'No Study Resources Currently Found in Cached Storage'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span
                className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                  effectiveOffline
                    ? 'bg-white/5 border-white/15 text-slate-300'
                    : 'bg-white border-slate-200 text-slate-500'
                }`}
              >
                {audit?.cacheSupported
                  ? language === 'ta'
                    ? 'உள்ளூர் சேமிப்பு சரிபார்க்கப்பட்டது'
                    : language === 'si'
                    ? 'CacheStorage සත්‍යාපිතයි'
                    : 'CacheStorage API Verified'
                  : language === 'ta'
                  ? 'உள்ளூர் சேமிப்பு இல்லை'
                  : language === 'si'
                  ? 'CacheStorage නොමැත'
                  : 'CacheStorage Unavailable'}
              </span>
            </div>
          </div>

          {totalCount === 0 ? (
            <div
              className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                effectiveOffline
                  ? 'bg-amber-500/10 border-amber-400/30 text-amber-100'
                  : 'bg-amber-50 border-amber-200 text-amber-900'
              }`}
            >
              <div className="text-xs leading-relaxed">
                <p className="font-bold">
                  {language === 'ta'
                    ? 'ஆஃப்லைன் படிப்புக்கு முதலில் பாடக் குறிப்புகளைப் பதிவிறக்கவும்.'
                    : language === 'si'
                    ? 'ඕනෑම වේලාවක නොබැඳිව කියවීමට මාර්ගගතව සිටියදී අධ්‍යයන පැකේජ හෝ AI කාලසටහන සුරකින්න.'
                    : 'Save study packs or generate your AI Study Timetable while online to read them offline anytime.'}
                </p>
                <p className={`text-[11px] mt-0.5 ${effectiveOffline ? 'text-amber-200/80' : 'text-amber-800'}`}>
                  {language === 'ta'
                    ? `${formatGradeLabel(studentGrade, language)} பாடக் குறிப்புகள் கீழே உள்ள ஆஃப்லைன் பாடக் குறிப்புகள் மையத்தில் கிடைக்கின்றன.`
                    : language === 'si'
                    ? `${formatGradeLabel(studentGrade, language)} සඳහා නිර්දේශිත සූත්‍ර පත්‍ර, විද්‍යා රූපසටහන් සහ ආදර්ශ ප්‍රශ්න පත්‍ර පහතින් සුරැකීමට සූදානම්ය.`
                    : `Recommended ${formatGradeLabel(studentGrade, language)} formula sheets, science diagrams, and model papers are ready to save below.`}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {goOffline && browserOnline && (
                  <button
                    type="button"
                    onClick={handleToggleGoOffline}
                    className="px-3 py-1.5 rounded-lg bg-white text-slate-900 text-xs font-bold hover:bg-slate-100 transition cursor-pointer"
                  >
                    {language === 'ta' ? 'ஆன்லைன் செல்' : language === 'si' ? 'මාර්ගගත වන්න' : 'Switch Online'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleScrollToOfflineHub}
                  className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black transition flex items-center gap-1 cursor-pointer"
                >
                  <span>
                    {language === 'ta'
                      ? 'பாடக் குறிப்புகளுக்குச் செல்'
                      : language === 'si'
                      ? 'අධ්‍යයන පැකේජ වෙත යන්න'
                      : 'Go to Study Packs'}
                  </span>
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {verifiedList.map((res) => (
                <div
                  key={`${res.cacheBucket}_${res.downloadUrl}`}
                  className={`p-3 rounded-xl border flex flex-col justify-between gap-2.5 transition ${
                    effectiveOffline
                      ? 'bg-white/10 border-white/15 hover:border-amber-400/60'
                      : 'bg-white border-slate-200 hover:border-blue-300 shadow-2xs'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                          effectiveOffline
                            ? 'bg-blue-500/25 text-blue-200 border border-blue-400/30'
                            : 'bg-blue-50 text-blue-700 border border-blue-200'
                        }`}
                      >
                        {localizeTimetableSubject(res.subject, language)}
                      </span>
                      <span
                        className={`text-[10px] font-mono font-bold ${
                          effectiveOffline ? 'text-emerald-300' : 'text-slate-500'
                        }`}
                      >
                        {res.fileType.toUpperCase()} • {formatBytes(res.sizeBytes)}
                      </span>
                    </div>

                    <h3
                      className={`text-xs font-bold leading-snug line-clamp-2 ${
                        effectiveOffline ? 'text-white' : 'text-slate-900'
                      }`}
                    >
                      {res.title}
                    </h3>

                    <div
                      className={`flex items-center gap-1.5 text-[10px] ${
                        effectiveOffline ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      <ShieldCheck className="w-3 h-3 text-emerald-400 shrink-0" />
                      <span className="truncate">
                        {language === 'ta'
                          ? 'உள்ளூர் சேமிப்பு உறுதி'
                          : language === 'si'
                          ? 'CacheStorage හි සත්‍යාපිතයි'
                          : 'Verified in CacheStorage'}
                      </span>
                    </div>
                  </div>

                  <div
                    className={`pt-2 border-t flex items-center justify-between gap-2 ${
                      effectiveOffline ? 'border-white/10' : 'border-slate-100'
                    }`}
                  >
                    <span
                      className={`text-[10px] ${
                        effectiveOffline ? 'text-slate-400' : 'text-slate-500'
                      }`}
                    >
                      {formatGradeLabel(res.grade, language)}
                    </span>

                    <button
                      type="button"
                      onClick={() => handleOpenCachedResource(res)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition flex items-center gap-1 cursor-pointer ${
                        effectiveOffline
                          ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 font-black'
                          : 'bg-blue-600 hover:bg-blue-700 text-white'
                      }`}
                    >
                      <Eye className="w-3 h-3" />
                      <span>
                        {language === 'ta' ? 'ஆஃப்லைனில் திற' : language === 'si' ? 'නොබැඳිව විවෘත කරන්න' : 'Open Offline'}
                      </span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* In-Dashboard Offline Reader Modal (Reads directly from CacheStorage) */}
      {openingResource && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="w-full max-w-xl max-h-[85vh] rounded-2xl bg-white text-slate-900 shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white">
              <div className="flex items-center gap-2.5 min-w-0">
                <BookOpen className="w-5 h-5 text-amber-400 shrink-0" />
                <div className="min-w-0">
                  <h4 className="text-xs sm:text-sm font-bold text-white truncate">
                    {openingResource.meta.title}
                  </h4>
                  <p className="text-[10px] text-blue-200">
                    {localizeTimetableSubject(openingResource.meta.subject, language)} •{' '}
                    {formatGradeLabel(openingResource.meta.grade, language)} •{' '}
                    {formatBytes(openingResource.payload?.sizeBytes || openingResource.meta.sizeBytes)} • CacheStorage
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpeningResource(null)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer shrink-0"
                aria-label={language === 'ta' ? 'ஆஃப்லைன் வாசிப்பாளரை மூடு' : language === 'si' ? 'නොබැඳි කියවනය වසන්න' : 'Close offline reader'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-5 overflow-y-auto space-y-3.5 text-xs text-slate-700">
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2 text-emerald-900 font-semibold">
                <FileCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  {language === 'ta'
                    ? 'இந்த வளம் நேரடியாக உள்ளூர் சேமிப்பிலிருந்து இணையம் இல்லாமல் ஏற்றப்பட்டது.'
                    : language === 'si'
                    ? 'මෙම සම්පත ජාල ඉල්ලීමකින් තොරව දේශීය CacheStorage වෙතින් කෙලින්ම පූරණය කරන ලදී.'
                    : 'Loaded directly from local browser CacheStorage without any network request.'}
                </span>
              </div>

              {!openingResource.payload ? (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">
                  {language === 'ta'
                    ? 'இந்தப் பாடத்திற்கான உள்ளடக்கத்தை உள்ளூர் சேமிப்பிலிருந்து வாசிக்க முடியவில்லை.'
                    : language === 'si'
                    ? 'මෙම අයිතමය සඳහා CacheStorage වෙතින් දත්ත කියවීමට නොහැකි විය.'
                    : 'Unable to read payload from CacheStorage for this item.'}
                </div>
              ) : openingResource.payload.parsed?.modules ? (
                <div className="space-y-2.5">
                  {openingResource.payload.parsed.modules.map((m: any, idx: number) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1"
                    >
                      <h5 className="font-bold text-slate-900 flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-800 text-[10px] font-black inline-flex items-center justify-center">
                          {idx + 1}
                        </span>
                        <span>{m.name}</span>
                      </h5>
                      {m.formula && (
                        <div className="font-mono text-xs font-bold text-indigo-700 bg-white p-2 rounded-lg border border-slate-200 mt-1">
                          {m.formula}
                        </div>
                      )}
                      {m.summary && (
                        <p className="text-[11px] text-slate-600 leading-relaxed mt-1">
                          {m.summary}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              ) : openingResource.payload.parsed?.days ? (
                <div className="space-y-2.5">
                  {openingResource.payload.parsed.days.map((day: any, idx: number) => (
                    <div
                      key={idx}
                      className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5"
                    >
                      <div className="flex items-center gap-1.5 font-bold text-indigo-900">
                        <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                        <span>{day.dayName || day.day || `Day ${idx + 1}`}</span>
                      </div>
                      {Array.isArray(day.sessions) && (
                        <div className="space-y-1 pl-5">
                          {day.sessions.map((s: any, sIdx: number) => (
                            <div key={sIdx} className="text-[11px] text-slate-700">
                              <span className="font-bold text-slate-900">{s.time || s.slot}: </span>
                              <span>{s.subject}</span>
                              {s.topic ? <span className="text-slate-500"> — {s.topic}</span> : null}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <pre className="p-3.5 rounded-xl bg-slate-900 text-emerald-300 font-mono text-[11px] overflow-x-auto whitespace-pre-wrap break-words max-h-80">
                  {openingResource.payload.parsed
                    ? JSON.stringify(openingResource.payload.parsed, null, 2)
                    : openingResource.payload.text}
                </pre>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

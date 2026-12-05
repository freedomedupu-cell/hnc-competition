import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { StatCard } from '../common/StatCard';
import { Badge } from '../common/Badge';
import {
  Users,
  GraduationCap,
  Trophy,
  FileCheck,
  Plus,
  ShieldCheck,
  ArrowUpRight,
  Database,
  Activity,
  Calendar,
  HelpCircle,
  FileText,
  Sparkles,
  CheckCircle2,
  Video,
  Download,
  Eye,
  MapPin,
  Settings,
  Bell,
  Clock,
  AlertTriangle,
  Gamepad2,
  Layout,
  Sliders,
  Award,
  Gift,
  Zap,
} from 'lucide-react';
import { CompetitionEditorModal } from '../competitions/CompetitionEditorModal';
import { SpinWheelGovernanceModal } from './SpinWheelGovernanceModal';
import { Competition, CompetitionType, PlatformSettings } from '../../types';
import { AnimatedHeroLeaderboard } from '../leaderboard/AnimatedHeroLeaderboard';

interface SuperAdminDashboardProps {
  onNavigate: (tab: any) => void;
}

export const SuperAdminDashboard: React.FC<SuperAdminDashboardProps> = ({ onNavigate }) => {
  const {
    admins,
    students,
    competitions,
    results,
    auditLogs,
    superAdminUser,
    currentAuthUser,
    payments,
    saveCompetition,
    liveProctorSessions,
    settings,
    updateSettings,
    language,
    t,
    openDistrictsStudio,
  } = useApp();

  const tr = (ta: string, si: string, en: string) =>
    language === 'ta' ? ta : language === 'si' ? si : en;

  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [isSpinModalOpen, setIsSpinModalOpen] = useState(false);
  const [editingComp, setEditingComp] = useState<Competition | null>(null);
  const [editorType, setEditorType] = useState<CompetitionType>('Competition');
  const [editorTab, setEditorTab] = useState<'details' | 'schedule' | 'prizes' | 'questions'>('details');
  const [successToast, setSuccessToast] = useState<string | null>(null);

  const handleToggleSpin = async () => {
    const nextState = settings.enableDailySpinWheel === false;
    await updateSettings({ enableDailySpinWheel: nextState });
    setSuccessToast(
      nextState
        ? tr(
            'அதிர்ஷ்ட சுழல் சக்கரம் இயக்கப்பட்டது',
            'දෛනික වාසනා රෝදය සක්‍රීය කරන ලදී',
            'Lucky Spin Wheel Activated (ON)'
          )
        : tr(
            'அதிர்ஷ்ட சுழல் சக்கரம் முடக்கப்பட்டது',
            'දෛනික වාසනා රෝදය විරාම කෙරිණි',
            'Lucky Spin Wheel Paused (OFF)'
          )
    );
    setTimeout(() => setSuccessToast(null), 3000);
  };

  const handleToggleSubjectAlerts = async () => {
    const nextState = settings.enableSubjectAlerts === false;
    await updateSettings({ enableSubjectAlerts: nextState });
    setSuccessToast(
      nextState
        ? tr(
            'பாட அறிவிப்புகள் பேனர் இயக்கப்பட்டது',
            'විෂය දැනුම්දීම් බැනරය සක්‍රීය කරන ලදී',
            'Subject Alerts Banner Activated (ON)'
          )
        : tr(
            'பாட அறிவிப்புகள் பேனர் முடக்கப்பட்டது',
            'විෂය දැනුම්දීම් බැනරය විරාම කෙරිණි',
            'Subject Alerts Banner Paused (OFF)'
          )
    );
    setTimeout(() => setSuccessToast(null), 3000);
  };

  const handleToggleDeadlineAlerts = async () => {
    const nextState = settings.enableDeadlineAlerts === false;
    await updateSettings({ enableDeadlineAlerts: nextState });
    setSuccessToast(
      nextState
        ? tr(
            'கெடுநிலை புஷ் அறிவிப்புகள் இயக்கப்பட்டது',
            'අවසාන දින දැනුම්දීම් බැනරය සක්‍රීය කරන ලදී',
            'Deadlines Status Banner Activated (ON)'
          )
        : tr(
            'கெடுநிலை புஷ் அறிவிப்புகள் முடக்கப்பட்டது',
            'අවසාන දින දැනුම්දීම් බැනරය විරාම කෙරිණි',
            'Deadlines Status Banner Paused (OFF)'
          )
    );
    setTimeout(() => setSuccessToast(null), 3000);
  };

  const handleToggleAllStudentAlerts = async (targetState: boolean) => {
    await updateSettings({
      enableSubjectAlerts: targetState,
      enableDeadlineAlerts: targetState,
    });
    setSuccessToast(
      targetState
        ? tr(
            'அனைத்து மாணவர் அறிவிப்புகளும் இயக்கப்பட்டன',
            'සියලුම සිසු දැනුම්දීම් සක්‍රීය කරන ලදී',
            'All Student Alert Banners Activated (ON)'
          )
        : tr(
            'அனைத்து மாணவர் அறிவிப்புகளும் முடக்கப்பட்டன',
            'සියලුම සිසු දැනුම්දීම් විරාම කෙරිණි',
            'All Student Alert Banners Paused (OFF)'
          )
    );
    setTimeout(() => setSuccessToast(null), 3000);
  };

  const handleToggleStudyGamesCard = async () => {
    const nextState = settings.enableStudyGamesCard === false;
    await updateSettings({ enableStudyGamesCard: nextState });
    setSuccessToast(
      nextState
        ? tr(
            'மாணவர் கல்வி கேம்கள் அட்டை இயக்கப்பட்டது',
            'දෛනික අධ්‍යයන ක්‍රීඩා කාඩ්පත සක්‍රීය කරන ලදී',
            'Daily Study Games & Focus Lounge Card Activated (ON)'
          )
        : tr(
            'மாணவர் கல்வி கேம்கள் அட்டை மறைக்கப்பட்டது',
            'දෛනික අධ්‍යයන ක්‍රීඩා කාඩ්පත සඟවන ලදී',
            'Daily Study Games & Focus Lounge Card Hidden (OFF)'
          )
    );
    setTimeout(() => setSuccessToast(null), 3000);
  };

  const handleApplyDashboardPreset = async (preset: 'minimal' | 'full') => {
    if (preset === 'minimal') {
      await updateSettings({
        enableStudyGamesCard: false,
        enableDailySpinWheel: false,
        enableAiTimetableCard: false,
        enableSmartDailyTips: false,
        enableOfflineMaterialsCard: false,
        enableReferralCard: false,
        enableEduArenaCard: false,
        enableLeaderboardsCard: false,
        enableAchievementsCard: false,
        enableToastPreviewDeck: false,
        enableSubjectAlerts: false,
        enableDeadlineAlerts: true, // Keep critical deadlines
        enableNextCompetitionCountdown: true, // Keep next contest
      });
      setSuccessToast(
        tr(
          '🎯 சுத்தமான குறைந்தபட்ச முகப்பு இயக்கப்பட்டது! கூடுதல் கேம்கள் & விட்ஜெட்டுகள் மறைக்கப்பட்டன.',
          '🎯 පිරිසිදු අවම මුහුණත සක්‍රීය කෙරිණි! අමතර ක්‍රීඩා සහ විජට් සඟවන ලදී.',
          '🎯 Clean & Minimal Mode Activated! Extra gaming and promo widgets hidden.'
        )
      );
    } else {
      await updateSettings({
        enableStudyGamesCard: true,
        enableDailySpinWheel: true,
        enableAiTimetableCard: true,
        enableSmartDailyTips: true,
        enableOfflineMaterialsCard: true,
        enableReferralCard: true,
        enableEduArenaCard: true,
        enableLeaderboardsCard: true,
        enableAchievementsCard: true,
        enableToastPreviewDeck: true,
        enableSubjectAlerts: true,
        enableDeadlineAlerts: true,
        enableNextCompetitionCountdown: true,
      });
      setSuccessToast(
        tr(
          '🌟 முழுமையான ஊடாடும் முகப்பு இயக்கப்பட்டது! அனைத்து கேம்கள் & விட்ஜெட்டுகள் மீட்கப்பட்டன.',
          '🌟 සම්පූර්ණ අන්තර්ක්‍රියාකාරී මුහුණත සක්‍රීය කෙරිණි! සියලු ක්‍රීඩා සහ විජට් නැවත පෙන්වයි.',
          '🌟 Full Interactive Mode Activated! All widgets and games restored.'
        )
      );
    }
    setTimeout(() => setSuccessToast(null), 3500);
  };

  const handleToggleWidget = async (
    key: keyof PlatformSettings,
    labelTa: string,
    labelSi: string,
    labelEn: string
  ) => {
    const currentState = (settings as any)?.[key] !== false;
    const nextState = !currentState;
    await updateSettings({ [key]: nextState });
    setSuccessToast(
      nextState
        ? tr(`${labelTa}: இயக்கப்பட்டது`, `${labelSi}: සක්‍රීයයි`, `${labelEn}: Activated (ON)`)
        : tr(`${labelTa}: மறைக்கப்பட்டது`, `${labelSi}: සඟවන ලදී`, `${labelEn}: Hidden (OFF)`)
    );
    setTimeout(() => setSuccessToast(null), 3000);
  };

  const activeWidgetCount = [
    settings?.enableStudyGamesCard !== false,
    settings?.enableDailySpinWheel !== false,
    settings?.enableSubjectAlerts !== false,
    settings?.enableDeadlineAlerts !== false,
    settings?.enableNextCompetitionCountdown !== false,
    settings?.enableToastPreviewDeck !== false,
    settings?.enableSmartDailyTips !== false,
    settings?.enableAiTimetableCard !== false,
    settings?.enableOfflineMaterialsCard !== false,
    settings?.enableReferralCard !== false,
    settings?.enableEduArenaCard !== false,
    settings?.enableLeaderboardsCard !== false,
    settings?.enableAchievementsCard !== false,
  ].filter(Boolean).length;

  const activeProctorCount = liveProctorSessions.filter((s) => s.status === 'active').length;

  const activeCompetitions = competitions.filter(
    (c) => c.status === 'ongoing' || c.status === 'upcoming'
  );
  const publishedResults = results.filter((r) => r.publishStatus === 'published');

  const openEditor = (type: CompetitionType, tab: 'details' | 'questions' = 'details', compToEdit: Competition | null = null) => {
    setEditingComp(compToEdit);
    setEditorType(type);
    setEditorTab(tab);
    setIsEditorOpen(true);
  };

  const handleSave = async (compData: any) => {
    await saveCompetition(compData);
    setSuccessToast(
      editingComp
        ? tr(`புதுப்பிக்கப்பட்டது: ${compData.title}`, `යාවත්කාලීන කෙරිණි: ${compData.title}`, `Updated: ${compData.title}`)
        : tr(`வெற்றிகரமாகப் பிரசுரிக்கப்பட்டது: ${compData.title}`, `සාර්ථකව ප්‍රකාශයට පත් කෙරිණි: ${compData.title}`, `Successfully published ${editorType}: ${compData.title}`)
    );
    setTimeout(() => setSuccessToast(null), 3500);
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {successToast && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2 shadow-2xs animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span className="font-semibold">{successToast}</span>
        </div>
      )}

      {/* Live Animated Leaderboard Ticker & Champions Podium */}
      <AnimatedHeroLeaderboard onNavigate={onNavigate} />

      {/* Top Welcome Banner (COMPACT & SLIM) */}
      <div className="bg-white border border-slate-200 rounded-xl p-2.5 sm:p-3 shadow-xs space-y-2">
        {/* Top Title & Info Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 border-b border-slate-100 pb-2">
          <div className="min-w-0 flex-1">
            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-blue-100 text-blue-900 border border-blue-200">
              {tr('சூப்பர் நிர்வாக செயல்பாட்டுக் கட்டுப்பாடு', 'සුපිරි පරිපාලක මෙහෙයුම් පාලනය', 'Super Admin Operations Control')}
            </span>
            <h1 className="text-sm sm:text-base font-black text-slate-900 mt-0.5">
              {t('welcomeBack')}, {superAdminUser.name}
            </h1>
            <p className="text-[10px] text-slate-500 mt-0.5 leading-tight truncate">
              {tr(
                'தேசிய தளக் கட்டளை — போட்டிகள், மாணவர்கள் & தரவரிசைப் பட்டியல்களின் முழு மேலாண்மை.',
                'ජාතික වේදිකා පාලනය — තරඟ, සිසුන් සහ ප්‍රමුඛතා පුවරු සමස්ත කළමනාකරණය.',
                'National Platform Command — Overall management of competitions, students & leaderboards.'
              )}
            </p>
          </div>

          <div className="flex items-center gap-1.5 self-start sm:self-auto shrink-0">
            <span className="px-2 py-0.5 bg-blue-50 text-blue-900 border border-blue-200 text-[10px] font-bold rounded-full flex items-center gap-1 shadow-2xs">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-pulse" />
              {tr('சூப்பர் நிர்வாகி நிலை', 'සුපිරි පරිපාලක මට්ටම', 'Super Admin Level')}
            </span>
          </div>
        </div>

        {/* Quick Action Studio Toolbar (COMPACT & SLIM) */}
        <div className="space-y-1 pt-0.5">
          <div className="flex items-center justify-between">
            <span className="text-[9px] font-extrabold text-slate-500 uppercase tracking-wider flex items-center gap-1">
              <span>{tr('⚡ விரைவு செயல் ஸ்டுடியோ கருவிப்பட்டை', '⚡ ක්ෂණික ක්‍රියා මැදිරි තීරුව', '⚡ Quick Action Studio Toolbar')}</span>
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-1">
            <button
              id="sa-quick-create-island-quest"
              onClick={() => openDistrictsStudio('create')}
              className="px-2.5 py-1.5 text-[11px] font-bold rounded-lg bg-gradient-to-r from-amber-600 to-orange-600 text-white hover:from-amber-700 hover:to-orange-700 transition-all shadow-xs flex items-center justify-center gap-1 cursor-pointer text-center"
              title={tr('கேமிஃபைட் HNC Arena தீவுப் போட்டி உருவாக்கு', 'HNC Arena දූපත් තරඟය සාදන්න', 'Create Gamified HNC Arena Island Quest')}
            >
              <Sparkles className="w-3 h-3 text-amber-200 shrink-0" />
              <span className="truncate">
                {tr('+ தீவுப் போட்டி', '+ දූපත් තරඟය', '+ Island Quest')}
              </span>
            </button>

            <button
              id="sa-quick-edu-arena-studio"
              onClick={() => openDistrictsStudio('list')}
              className="px-2.5 py-1.5 text-[11px] font-bold rounded-lg bg-indigo-50 text-indigo-900 border border-indigo-200/80 hover:bg-indigo-100 transition-all shadow-2xs flex items-center justify-center gap-1 cursor-pointer text-center"
              title={tr('HNC Edu-Arena கல்வி கேமிங் ஸ்டுடியோ (25 மாவட்டங்கள்)', 'HNC Edu-Arena අධ්‍යයන ක්‍රීඩා මැදිරිය (දිස්ත්‍රික්ක 25)', 'HNC Edu-Arena Study Gaming Studio (25 Districts)')}
            >
              <MapPin className="w-3 h-3 text-indigo-700 shrink-0" />
              <span className="truncate">
                {tr('🎯 Edu-Arena மையம்', '🎯 Edu-Arena මැදිරිය', '🎯 Edu-Arena Studio')}
              </span>
            </button>

            <button
              id="sa-quick-sponsors-ads"
              onClick={() => onNavigate('Sponsors & Ads')}
              className="px-2.5 py-1.5 text-[11px] font-bold rounded-lg bg-amber-50 text-amber-900 border border-amber-300/80 hover:bg-amber-100 transition-all shadow-2xs flex items-center justify-center gap-1 cursor-pointer text-center"
              title={tr('விளம்பரங்கள் & ஸ்பான்சர்களை நிர்வகி', 'අනුග්‍රාහක දැන්වීම් සාදන්න සහ කළමනාකරණය කරන්න', 'Create and Manage Sponsor Advertisements')}
            >
              <Sparkles className="w-3 h-3 text-amber-600 shrink-0" />
              <span className="truncate">{tr('விளம்பரங்கள்', 'දැන්වීම්', 'Sponsors & Ads')}</span>
            </button>

            <button
              id="sa-quick-add-quiz"
              onClick={() => openEditor('Quiz', 'details')}
              className="px-2.5 py-1.5 text-[11px] font-bold rounded-lg bg-purple-50 text-purple-800 border border-purple-200/80 hover:bg-purple-100 transition-all shadow-2xs flex items-center justify-center gap-1 cursor-pointer text-center"
              title={tr('விரைவு வினாடி வினா உருவாக்கு', 'වේගවත් ප්‍රශ්නාවලිය සාදන්න', 'Create Timed Speed Quiz')}
            >
              <HelpCircle className="w-3 h-3 text-purple-600 shrink-0" />
              <span>{tr('+ வினாடி வினா', '+ ප්‍රශ්නාවලිය', '+ Quiz')}</span>
            </button>

            <button
              id="sa-quick-add-exam"
              onClick={() => openEditor('Exam', 'details')}
              className="px-2.5 py-1.5 text-[11px] font-bold rounded-lg bg-indigo-50 text-indigo-800 border border-indigo-200/80 hover:bg-indigo-100 transition-all shadow-2xs flex items-center justify-center gap-1 cursor-pointer text-center"
              title={tr('அதிகாரப்பூர்வ பரீட்சை உருவாக்கு', 'නිල විභාගය සාදන්න', 'Create Official Examination')}
            >
              <FileText className="w-3 h-3 text-indigo-600 shrink-0" />
              <span>{tr('+ பரீட்சை', '+ විභාගය', '+ Exam')}</span>
            </button>

            <button
              id="sa-quick-add-comp"
              onClick={() => openEditor('Competition', 'details')}
              className="px-2.5 py-1.5 text-[11px] font-bold rounded-lg bg-blue-700 hover:bg-blue-800 text-white transition-all shadow-xs flex items-center justify-center gap-1 cursor-pointer text-center"
              title={tr('தேசிய கல்விப் போட்டி உருவாக்கு', 'ජාතික අධ්‍යයන තරඟය සාදන්න', 'Create National Academic Olympiad / Competition')}
            >
              <Trophy className="w-3 h-3 shrink-0" />
              <span>{tr('+ போட்டி', '+ තරඟය', '+ Contest')}</span>
            </button>

            <button
              id="sa-quick-paper-studio"
              onClick={() => openEditor('Exam', 'questions')}
              className="px-2.5 py-1.5 text-[11px] font-bold rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200/80 hover:bg-emerald-100 transition-all shadow-2xs flex items-center justify-center gap-1 cursor-pointer text-center"
              title={tr('வினாத்தாள்கள் மற்றும் மதிப்பீட்டு விதிகளை வடிவமைக்கவும்', 'ප්‍රශ්න පත්‍ර සැලසුම් කරන්න', 'Design and assemble question papers with rubrics')}
            >
              <Sparkles className="w-3 h-3 text-emerald-600 shrink-0" />
              <span className="truncate">{tr('வினாத்தாள் மையம்', 'ප්‍රශ්න මැදිරිය', 'Paper Studio')}</span>
            </button>

            <button
              id="sa-quick-districts-studio"
              onClick={() => onNavigate('Competition Management')}
              className="px-2.5 py-1.5 text-[11px] font-bold rounded-lg bg-gradient-to-r from-indigo-700 to-blue-700 text-white hover:from-indigo-800 hover:to-blue-800 transition-all shadow-xs flex items-center justify-center gap-1 cursor-pointer text-center"
              title={tr('இலங்கையின் 25 மாவட்டப் போட்டிகள் & பிரசுரிக்கும் மையம்', 'ශ්‍රී ලංකාවේ දිස්ත්‍රික්ක 25 තරඟ සහ ප්‍රකාශන මධ්‍යස්ථානය', 'Sri Lanka 25 Districts Competitions & Publishing Hub')}
            >
              <MapPin className="w-3 h-3 text-amber-300 shrink-0" />
              <span className="truncate">{tr('25 மாவட்டங்கள்', 'දිස්ත්‍රික්ක 25', '25 Districts')}</span>
            </button>

            <button
              id="sa-quick-spin-control"
              onClick={() => setIsSpinModalOpen(true)}
              className={`px-2.5 py-1.5 text-[11px] font-bold rounded-lg border transition-all shadow-2xs flex items-center justify-center gap-1 cursor-pointer text-center ${
                settings?.enableDailySpinWheel !== false
                  ? 'bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100'
                  : 'bg-rose-50 text-rose-900 border-rose-300 hover:bg-rose-100'
              }`}
              title={tr('சுழல் சக்கரம் அமைப்புகள் மற்றும் கட்டுப்பாடு', 'වාසනා රෝදය සැකසුම් සහ පාලනය', 'Spin Wheel Governance & Options')}
            >
              <span className="text-xs">🎡</span>
              <span className="truncate">
                {settings?.enableDailySpinWheel !== false
                  ? tr('சுழல்: ஆன்', 'රෝදය: සක්‍රීය', 'Spin: ON')
                  : tr('சுழல்: ஆஃப்', 'රෝදය: අක්‍රීය', 'Spin: OFF')}
              </span>
            </button>

            {/* Quick Toggle: Subject Alerts Banner */}
            <button
              id="sa-quick-subject-alerts-toggle"
              onClick={handleToggleSubjectAlerts}
              className={`px-2.5 py-1.5 text-[11px] font-bold rounded-lg border transition-all shadow-2xs flex items-center justify-center gap-1 cursor-pointer text-center ${
                settings?.enableSubjectAlerts !== false
                  ? 'bg-blue-50 text-blue-900 border-blue-300 hover:bg-blue-100'
                  : 'bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200'
              }`}
              title={tr('மாணவர் பாட அறிவிப்புகள் ஆன்/ஆஃப்', 'විෂය දැනුම්දීම් බැනරය සක්‍රීය/අක්‍රීය', 'Subject Alerts Banner On/Off')}
            >
              <Bell className="w-3 h-3 text-blue-700 shrink-0" />
              <span className="truncate">
                {settings?.enableSubjectAlerts !== false
                  ? tr('பாட அறிவிப்பு: ஆன்', 'විෂය දැනුම්: සක්‍රීය', 'Subj Alert: ON')
                  : tr('பாட அறிவிப்பு: ஆஃப்', 'විෂය දැනුම්: අක්‍රීය', 'Subj Alert: OFF')}
              </span>
            </button>

            {/* Quick Toggle: Deadlines Status Banner */}
            <button
              id="sa-quick-deadlines-alerts-toggle"
              onClick={handleToggleDeadlineAlerts}
              className={`px-2.5 py-1.5 text-[11px] font-bold rounded-lg border transition-all shadow-2xs flex items-center justify-center gap-1 cursor-pointer text-center ${
                settings?.enableDeadlineAlerts !== false
                  ? 'bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100'
                  : 'bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200'
              }`}
              title={tr('கெடுநிலை மற்றும் புஷ் அறிவிப்புகள் ஆன்/ஆஃப்', 'අවසාන දින සහ තල්ලු දැනුම්දීම් සක්‍රීය/අක්‍රීය', 'Deadlines Status & Push Banner On/Off')}
            >
              <Clock className="w-3 h-3 text-amber-700 shrink-0" />
              <span className="truncate">
                {settings?.enableDeadlineAlerts !== false
                  ? tr('கெடுநிலை: ஆன்', 'අවසන් දින: සක්‍රීය', 'Deadlines: ON')
                  : tr('கெடுநிலை: ஆஃப்', 'අවසන් දින: අක්‍රීය', 'Deadlines: OFF')}
              </span>
            </button>

            {/* Quick Toggle: Study Games 4-in-1 Arena */}
            <button
              id="sa-quick-study-games-toggle"
              onClick={handleToggleStudyGamesCard}
              className={`px-2.5 py-1.5 text-[11px] font-bold rounded-lg border transition-all shadow-2xs flex items-center justify-center gap-1 cursor-pointer text-center ${
                settings?.enableStudyGamesCard !== false
                  ? 'bg-indigo-50 text-indigo-900 border-indigo-300 hover:bg-indigo-100'
                  : 'bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200'
              }`}
              title={tr('மாணவர் கல்வி கேம்கள் அட்டை ஆன்/ஆஃப்', 'දෛනික අධ්‍යයන ක්‍රීඩා සක්‍රීය/අක්‍රීය', 'Daily Study Games & Focus Lounge On/Off')}
            >
              <Gamepad2 className="w-3 h-3 text-indigo-700 shrink-0" />
              <span className="truncate">
                {settings?.enableStudyGamesCard !== false
                  ? tr('கேம்கள்: ஆன்', 'ක්‍රීඩා: සක්‍රීය', 'Games: ON')
                  : tr('கேம்கள்: ஆஃப்', 'ක්‍රීඩා: අක්‍රීය', 'Games: OFF')}
              </span>
            </button>

            {/* Quick Preset: Clean & Minimal Dashboard */}
            <button
              id="sa-quick-clean-dashboard-toggle"
              onClick={() => handleApplyDashboardPreset(activeWidgetCount <= 4 ? 'full' : 'minimal')}
              className={`px-2.5 py-1.5 text-[11px] font-bold rounded-lg border transition-all shadow-2xs flex items-center justify-center gap-1 cursor-pointer text-center ${
                activeWidgetCount <= 4
                  ? 'bg-purple-100 text-purple-900 border-purple-400 hover:bg-purple-200'
                  : 'bg-emerald-50 text-emerald-900 border-emerald-300 hover:bg-emerald-100'
              }`}
              title={tr('சுத்தமான முகப்பு அல்லது முழு முகப்பு மாற்று', 'පිරිසිදු මුහුණත සහ සම්පූර්ණ මුහුණත අතර මාරු වන්න', 'Toggle Clean & Minimal Dashboard Mode')}
            >
              <Layout className="w-3 h-3 text-slate-800 shrink-0" />
              <span className="truncate">
                {activeWidgetCount <= 4
                  ? tr('🌟 முழு முகப்பு', '🌟 සම්පූර්ණ මුහුණත', '🌟 Full Mode')
                  : tr('🎯 சுத்த முகப்பு', '🎯 පිරිසිදු මුහුණත', '🎯 Clean Mode')}
              </span>
            </button>

            {/* Platform Master Controls Tab Direct Jump */}
            <button
              id="sa-quick-platform-master-controls"
              onClick={() => onNavigate('Platform Master Controls')}
              className="px-2.5 py-1.5 text-[11px] font-bold rounded-lg bg-gradient-to-r from-indigo-900 to-purple-900 text-amber-300 border border-indigo-700/80 hover:from-indigo-800 hover:to-purple-800 transition-all shadow-xs flex items-center justify-center gap-1 cursor-pointer text-center"
              title={tr('தள முதன்மைக் கட்டுப்பாடுகள் தாவலைத் திறக்கவும்', 'වේදිකා ප්‍රධාන පාලන පටිත්ත විවෘත කරන්න', 'Open Platform Master Controls Tab to manage global modules & grade consistency')}
            >
              <Sliders className="w-3 h-3 text-amber-300 shrink-0" />
              <span className="truncate">
                {tr('⚙️ தள முதன்மை', '⚙️ ප්‍රධාන පාලන', '⚙️ Master Controls')}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Super Admin Spinning Wheel Options & Control Deck */}
      <div className="bg-gradient-to-r from-amber-500/10 via-purple-500/10 to-blue-500/10 border-2 border-amber-300/80 rounded-2xl p-4 sm:p-5 shadow-sm relative overflow-hidden">
        <div className="absolute -right-6 -bottom-6 w-32 h-32 bg-amber-400/10 rounded-full blur-2xl pointer-events-none" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-2xl">🎡</span>
              <h3 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
                {tr(
                  'மாணவர் தினசரி அதிர்ஷ்ட சுழல் சக்கர நிர்வாகம்',
                  'සිසුන්ගේ දෛනික වාසනා රෝද පාලනය',
                  'Student Daily Lucky Spin Wheel Governance'
                )}
              </h3>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                  settings?.enableDailySpinWheel !== false
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                    : 'bg-rose-100 text-rose-800 border border-rose-300'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    settings?.enableDailySpinWheel !== false
                      ? 'bg-emerald-500 animate-pulse'
                      : 'bg-rose-500'
                  }`}
                />
                {settings?.enableDailySpinWheel !== false
                  ? tr('இயங்குகிறது', 'සක්‍රීයයි', 'ACTIVE (ON)')
                  : tr('முடக்கப்பட்டுள்ளது', 'විරාම කෙරිණි', 'PAUSED (OFF)')}
              </span>
            </div>
            <p className="text-xs text-slate-600 max-w-2xl leading-relaxed">
              {tr(
                'மாணவர் போர்ட்டலின் கல்வி கேம் மையத்தில் உள்ள தினசரி சுழல் சக்கரத்தை இங்கிருந்து ஒரே கிளிக்கில் இயக்கலாம் அல்லது முடக்கலாம். புள்ளிகள், பிரிவுகள் (5, 10, 15, 20, 25, 50 PTS) மற்றும் நேர மீட்டமைப்புகளை அமைப்புகள் மூலம் நிர்வகிக்கலாம்.',
                'ශිෂ්‍ය අධ්‍යයන ක්‍රීඩා මධ්‍යස්ථානයේ දෛනික වාසනා රෝදය ක්ෂණිකව සක්‍රීය හෝ අක්‍රීය කරන්න. ලකුණු බෙදීම් සහ සම්භාවිතා වින්‍යාස කරන්න.',
                'Direct master control for the Student Study Games Hub daily lucky spin wheel. Toggle on/off instantly or configure point distributions, probabilities, and festival spin resets.'
              )}
            </p>
            {/* Quick sectors preview badge row */}
            <div className="flex items-center gap-1.5 flex-wrap pt-1 text-[11px] font-semibold text-slate-700">
              <span className="text-slate-500">
                {tr('புள்ளிப் பிரிவுகள்:', 'ලකුණු අංශ:', 'Point Sectors:')}
              </span>
              <span className="px-2 py-0.5 bg-blue-100 text-blue-800 rounded font-bold">5 PTS</span>
              <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded font-bold">10 PTS</span>
              <span className="px-2 py-0.5 bg-amber-100 text-amber-800 rounded font-bold">15 PTS</span>
              <span className="px-2 py-0.5 bg-purple-100 text-purple-800 rounded font-bold">20 PTS</span>
              <span className="px-2 py-0.5 bg-pink-100 text-pink-800 rounded font-bold">25 PTS</span>
              <span className="px-2 py-0.5 bg-rose-100 text-rose-800 rounded font-bold">50 PTS 🔥</span>
              <span className="text-slate-400 ml-1">
                {tr('• 24 மணிக்கு 1 சுழற்சி', '• පැය 24කට වරක් 1 ක්', '• 1 Spin / 24h')}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0 self-start md:self-center">
            {/* Direct ON/OFF Toggle Button */}
            <button
              onClick={handleToggleSpin}
              className={`px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-all shadow-sm cursor-pointer ${
                settings?.enableDailySpinWheel !== false
                  ? 'bg-rose-600 hover:bg-rose-700 text-white ring-2 ring-rose-200'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white ring-2 ring-emerald-200'
              }`}
              title={
                settings?.enableDailySpinWheel !== false
                  ? tr('சுழல் சக்கரத்தை முடக்க கிளிக் செய்க', 'රෝදය අක්‍රීය කිරීමට ක්ලික් කරන්න', 'Click to Turn OFF Spin Wheel')
                  : tr('சுழல் சக்கரத்தை இயக்க கிளிக் செய்க', 'රෝදය සක්‍රීය කිරීමට ක්ලික් කරන්න', 'Click to Turn ON Spin Wheel')
              }
            >
              <span>{settings?.enableDailySpinWheel !== false ? '⏸️' : '▶️'}</span>
              <span>
                {settings?.enableDailySpinWheel !== false
                  ? tr('சக்கரத்தை முடக்கு', 'රෝදය විරාම කරන්න', 'Pause Wheel (Turn OFF)')
                  : tr('சக்கரத்தை இயக்கு', 'රෝදය සක්‍රීය කරන්න', 'Activate Wheel (Turn ON)')}
              </span>
            </button>

            {/* Detailed Options Modal Button */}
            <button
              onClick={() => setIsSpinModalOpen(true)}
              className="px-4 py-2.5 rounded-xl font-bold text-xs bg-white hover:bg-slate-50 text-slate-800 border-2 border-slate-300 hover:border-blue-400 flex items-center gap-2 transition-all shadow-xs cursor-pointer"
              title={tr('சுழல் சக்கர அமைப்புகள் & நேரடி முன்னோட்டம்', 'වාසනා රෝද විකල්ප සහ සජීවී අනුකරණය විවෘත කරන්න', 'Open Spinning Wheel Options & Live Simulation')}
            >
              <Settings className="w-4 h-4 text-blue-600" />
              <span>
                {tr('சுழல் அமைப்புகள் & விதிகள்', 'රෝද විකල්ප සහ නීති', 'Spin Options & Rules')}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Super Admin Student Dashboard Layout & Interactive Games Governance Deck */}
      <div className="bg-gradient-to-r from-blue-500/10 via-indigo-500/10 to-amber-500/10 border-2 border-blue-300/80 rounded-2xl p-4 sm:p-6 shadow-sm relative overflow-hidden space-y-5">
        <div className="absolute -right-6 -bottom-6 w-36 h-36 bg-blue-400/15 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute -left-6 -top-6 w-36 h-36 bg-amber-400/15 rounded-full blur-2xl pointer-events-none" />

        {/* Header Row & Quick Declutter Presets */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-blue-200/60 pb-4 relative z-10">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-2xl">🎨</span>
              <h3 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
                {tr(
                  'மாணவர் முகப்பு விட்ஜெட்டுகள் & கல்வி கேம்கள் கட்டுப்பாடு',
                  'ශිෂ්‍ය මුහුණත විජට් සහ අන්තර්ක්‍රියාකාරී ක්‍රීඩා පාලනය',
                  'Student Dashboard Layout & Interactive Games Governance Deck'
                )}
              </h3>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-900 border border-blue-300">
                <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse" />
                {activeWidgetCount} / 13 {tr('செயலில்', 'සක්‍රීයයි', 'Active')}
              </span>
            </div>
            <p className="text-xs text-slate-600 max-w-3xl leading-relaxed">
              {tr(
                'மாணவர் முகப்பில் பல அட்டைகள் தோன்றுவதை எளிதாக்க கீழே உள்ள 1-கிளிக் அமைப்புகளைப் பயன்படுத்தவும். தினசரி கல்வி கேம்கள், அதிர்ஷ்ட சக்கரம், பாட அறிவிப்புகள் மற்றும் பிற விட்ஜெட்டுகளை இங்கிருந்து நேரடியாக இயக்கலாம் அல்லது மறைக்கலாம்.',
                'ශිෂ්‍ය මුහුණත සරල කිරීමට පහත 1-ක්ලික් සැකසුම් භාවිතා කරන්න. දෛනික අධ්‍යයන ක්‍රීඩා, වාසනා රෝදය, විෂය දැනුම්දීම් සහ අනෙකුත් විජට් ක්ෂණිකව පාලනය කරන්න.',
                'Super Admin master controls to toggle individual student dashboard widgets (Daily Study Games, Lucky Spin, Subject Alerts, Deadlines, AI Timetable) or use 1-click Clean Mode to declutter the student experience.'
              )}
            </p>
          </div>

          {/* Quick Preset Action Buttons */}
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              type="button"
              id="deck-btn-preset-minimal"
              onClick={() => handleApplyDashboardPreset('minimal')}
              className="px-3.5 py-2 text-xs font-bold rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 border border-slate-700 transition-all shadow-xs flex items-center gap-1.5 cursor-pointer active:scale-95"
              title={tr('குறைந்தபட்ச சுத்த முகப்பை இயக்கு', 'පිරිසිදු අවම මුහුණත සක්‍රීය කරන්න', 'Activate Clean Minimal Dashboard (Declutters extra gaming & promo cards)')}
            >
              <span>🎯</span>
              <span>{tr('சுத்த முகப்பு', 'පිරිසිදු අවම මාදිලිය', 'Clean Minimal Mode')}</span>
            </button>
            <button
              type="button"
              id="deck-btn-preset-full"
              onClick={() => handleApplyDashboardPreset('full')}
              className="px-3.5 py-2 text-xs font-bold rounded-xl bg-blue-600 hover:bg-blue-700 text-white transition-all shadow-xs flex items-center gap-1.5 cursor-pointer active:scale-95"
              title={tr('முழு ஊடாடும் முகப்பை இயக்கு', 'සම්පූර්ණ අන්තර්ක්‍රියාකාරී මුහුණත සක්‍රීය කරන්න', 'Activate Full Interactive Dashboard (Enables all games & widgets)')}
            >
              <span>🌟</span>
              <span>{tr('முழு முகப்பு', 'සම්පූර්ණ අන්තර්ක්‍රියාකාරී මාදිලිය', 'Full Interactive Mode')}</span>
            </button>
            <button
              type="button"
              id="deck-btn-open-master-controls"
              onClick={() => onNavigate('Platform Master Controls')}
              className="px-3.5 py-2 text-xs font-bold rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white transition-all shadow-xs flex items-center gap-1.5 cursor-pointer active:scale-95"
              title={tr('தள முதன்மைக் கட்டுப்பாடுகள் தாவலைத் திற', 'වේදිකා ප්‍රධාන පාලන පටිත්ත විවෘත කරන්න', 'Open Platform Master Controls dedicated management tab')}
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>{tr('முழு முதன்மைக் கட்டுப்பாட்டு அறை →', 'ප්‍රධාන පාලන පටිත්ත →', 'Master Controls Tab →')}</span>
            </button>
          </div>
        </div>

        {/* Section 1: Core User-Requested Primary Feature Toggles (4-in-1 Study Games, Spin Wheel, Edu-Arena, Subject Alerts, Deadlines) */}
        <div className="space-y-3 relative z-10">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <Gamepad2 className="w-4 h-4 text-purple-600" />
              <span>{tr('முக்கிய ஊடாடும் அம்சங்கள் & அறிவிப்புப் பலகைகள்', 'ප්‍රධාන අන්තර්ක්‍රියාකාරී කාඩ්පත් සහ දැනුම්දීම් බැනර්', 'Primary Interactive Cards & Alert Banners')}</span>
            </h4>
            <span className="text-[11px] text-slate-500 font-medium">{tr('உடனடி நேரலை ஒத்திசைவு', 'ක්ෂණික සජීවී සමමුහුර්තකරණය', 'Instant Real-time Sync')}</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {/* Widget 1: Daily Study Games & Focus Lounge (4-in-1 Interactive) */}
            <div className={`p-4 rounded-xl border-2 transition-all space-y-3 flex flex-col justify-between ${
              settings?.enableStudyGamesCard !== false
                ? 'bg-white border-purple-300 shadow-xs'
                : 'bg-slate-50 border-slate-200 opacity-90'
            }`}>
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-start gap-2.5">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 text-base font-bold ${
                      settings?.enableStudyGamesCard !== false
                        ? 'bg-purple-100 text-purple-700 border border-purple-200'
                        : 'bg-slate-200 text-slate-500 border border-slate-300'
                    }`}>
                      🎮
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h5 className="text-xs sm:text-sm font-black text-slate-900">
                          {tr('தினசரி கல்வி கேம்கள் & கவன மையம்', 'දෛනික අධ්‍යයන ක්‍රීඩා සහ අවධාන කලාපය', 'Daily Study Games & Focus Lounge')}
                        </h5>
                        <span className={`px-2 py-0.2 rounded-full text-[10px] font-bold ${
                          settings?.enableStudyGamesCard !== false
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : 'bg-rose-100 text-rose-800 border border-rose-300'
                        }`}>
                          {settings?.enableStudyGamesCard !== false
                            ? tr('இயங்குகிறது', 'සක්‍රීයයි', 'ON')
                            : tr('முடக்கம்', 'අක්‍රීයයි', 'OFF')}
                        </span>
                      </div>
                      <p className="text-[11px] text-purple-900 font-semibold mt-0.5">
                        {tr('4-இல்-1 ஊடாடும் அட்டை', '4-න්-1 අන්තර්ක්‍රියාකාරී කාඩ්පත', '4-in-1 Interactive Card')}
                      </p>
                    </div>
                  </div>

                  {/* Switch Toggle */}
                  <button
                    type="button"
                    id="toggle-study-games-card"
                    onClick={handleToggleStudyGamesCard}
                    className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 mt-0.5 ${
                      settings?.enableStudyGamesCard !== false ? 'bg-purple-600' : 'bg-slate-300'
                    }`}
                    aria-label={tr('தினசரி கல்வி கேம்கள் அட்டையை மாற்று', 'දෛනික අධ්‍යයන ක්‍රීඩා කාඩ්පත මාරු කරන්න', 'Toggle Daily Study Games Card')}
                  >
                    <span
                      className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform ${
                        settings?.enableStudyGamesCard !== false ? 'translate-x-6' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                <p className="text-[11px] text-slate-500 leading-snug">
                  {tr(
                    'அதிர்ஷ்ட சக்கரம், 60 விநாடி மூளைச் சவால், விரைவு கணித ஓட்டம் & கவன நேரக் கடிகார அட்டை மாணவர் முகப்பில் தோன்றுவதைக் கட்டுப்படுத்துகிறது.',
                    'වාසනා රෝදය, තත්පර 60 මොළයේ අභියෝගය, වේග ගණිතය සහ අධ්‍යයන ටයිමරය ශිෂ්‍ය මුහුණතේ පාලනය කරයි.',
                    'Daily lucky spin, 60s brain challenge, speed math rush & Lo-Fi Pomodoro study cam card on student dashboard.'
                  )}
                </p>
              </div>

              <div className="p-2 bg-purple-50/70 rounded-lg border border-purple-100 text-[11px] flex items-center justify-between">
                <span className="text-purple-950 font-medium truncate">
                  {settings?.enableStudyGamesCard !== false
                    ? tr('✓ மாணவர் திரையில் காட்சியளிக்கிறது', '✓ ශිෂ්‍ය තිරයේ දිස්වේ', '✓ Visible on student dashboard')
                    : tr('⚠️ முகப்பிலிருந்து மறைக்கப்பட்டுள்ளது', '⚠️ මුහුණතින් සඟවා ඇත', '⚠️ Hidden from student dashboard')}
                </span>
                <button
                  type="button"
                  onClick={handleToggleStudyGamesCard}
                  className={`px-2.5 py-1 rounded text-[10px] font-bold cursor-pointer transition shrink-0 ${
                    settings?.enableStudyGamesCard !== false
                      ? 'bg-rose-100 hover:bg-rose-200 text-rose-800'
                      : 'bg-purple-600 hover:bg-purple-700 text-white'
                  }`}
                >
                  {settings?.enableStudyGamesCard !== false
                    ? tr('முடக்கு', 'අක්‍රීය කරන්න', 'Turn OFF')
                    : tr('இயக்கு', 'සක්‍රීය කරන්න', 'Turn ON')}
                </button>
              </div>
            </div>

            {/* Widget 2: Lucky Spin Wheel */}
            <div className={`p-4 rounded-xl border-2 transition-all space-y-3 flex flex-col justify-between ${
              settings?.enableDailySpinWheel !== false
                ? 'bg-white border-amber-300 shadow-xs'
                : 'bg-slate-50 border-slate-200 opacity-90'
            }`}>
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-start gap-2.5">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 text-base font-bold ${
                      settings?.enableDailySpinWheel !== false
                        ? 'bg-amber-100 text-amber-700 border border-amber-200'
                        : 'bg-slate-200 text-slate-500 border border-slate-300'
                    }`}>
                      🎡
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h5 className="text-xs sm:text-sm font-black text-slate-900">
                          {tr('தினசரி அதிர்ஷ்ட சக்கரம்', 'දෛනික වාසනා රෝදය', 'Daily Lucky Spin Wheel')}
                        </h5>
                        <span className={`px-2 py-0.2 rounded-full text-[10px] font-bold ${
                          settings?.enableDailySpinWheel !== false
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : 'bg-rose-100 text-rose-800 border border-rose-300'
                        }`}>
                          {settings?.enableDailySpinWheel !== false
                            ? tr('இயங்குகிறது', 'සක්‍රීයයි', 'ON')
                            : tr('முடக்கம்', 'අක්‍රීයයි', 'OFF')}
                        </span>
                      </div>
                      <p className="text-[11px] text-amber-900 font-semibold mt-0.5">
                        {tr('5 முதல் 50 புள்ளிகள் • 24 மணி வரம்பு', 'ලකුණු 5 සිට 50 දක්වා • පැය 24 සීමාව', '5 to 50 PTS • 24h limit')}
                      </p>
                    </div>
                  </div>

                  {/* Switch Toggle */}
                  <button
                    type="button"
                    id="toggle-spin-wheel-card"
                    onClick={handleToggleSpin}
                    className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 mt-0.5 ${
                      settings?.enableDailySpinWheel !== false ? 'bg-amber-500' : 'bg-slate-300'
                    }`}
                    aria-label={tr('அதிர்ஷ்ட சக்கரத்தை மாற்று', 'වාසනා රෝදය මාරු කරන්න', 'Toggle Lucky Spin Wheel')}
                  >
                    <span
                      className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform ${
                        settings?.enableDailySpinWheel !== false ? 'translate-x-6' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                <p className="text-[11px] text-slate-500 leading-snug">
                  {tr(
                    'மாணவர்கள் தினமும் 1 முறை சுழற்றி போனஸ் புள்ளிகளைப் பெறும் சக்கரத்தைக் கட்டுப்படுத்துகிறது.',
                    'සිසුන්ට දිනපතා ලකුණු 5-50ක් ලබා දෙන වාසනා රෝදය පාලනය කරයි.',
                    'Controls daily spin wheel rewarding students 5-50 points. Modifiable via Spin Options.'
                  )}
                </p>
              </div>

              <div className="p-2 bg-amber-50/70 rounded-lg border border-amber-100 text-[11px] flex items-center justify-between gap-1.5">
                <button
                  type="button"
                  onClick={() => setIsSpinModalOpen(true)}
                  className="px-2 py-1 rounded text-[10px] font-bold bg-white text-slate-800 border border-slate-300 hover:border-amber-400 cursor-pointer flex items-center gap-1"
                >
                  <Settings className="w-3 h-3 text-amber-600" />
                  <span>{tr('அமைப்புகள்', 'නීති', 'Rules')}</span>
                </button>
                <button
                  type="button"
                  onClick={handleToggleSpin}
                  className={`px-2.5 py-1 rounded text-[10px] font-bold cursor-pointer transition shrink-0 ${
                    settings?.enableDailySpinWheel !== false
                      ? 'bg-rose-100 hover:bg-rose-200 text-rose-800'
                      : 'bg-amber-600 hover:bg-amber-700 text-white'
                  }`}
                >
                  {settings?.enableDailySpinWheel !== false
                    ? tr('முடக்கு', 'අක්‍රීය කරන්න', 'Turn OFF')
                    : tr('இயக்கு', 'සක්‍රීය කරන්න', 'Turn ON')}
                </button>
              </div>
            </div>

            {/* Widget 3: HNC Edu-Arena: Island Quest */}
            <div className={`p-4 rounded-xl border-2 transition-all space-y-3 flex flex-col justify-between ${
              settings?.enableEduArenaCard !== false
                ? 'bg-white border-emerald-300 shadow-xs'
                : 'bg-slate-50 border-slate-200 opacity-90'
            }`}>
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-start gap-2.5">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 text-base font-bold ${
                      settings?.enableEduArenaCard !== false
                        ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                        : 'bg-slate-200 text-slate-500 border border-slate-300'
                    }`}>
                      🎯
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h5 className="text-xs sm:text-sm font-black text-slate-900">
                          {tr('HNC கல்வி-களம்: தீவுப் பயணம்', 'HNC එඩියු-අරීනා: දිවයින පුරා ගමන', 'HNC Edu-Arena: Island Quest')}
                        </h5>
                        <span className={`px-2 py-0.2 rounded-full text-[10px] font-bold ${
                          settings?.enableEduArenaCard !== false
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : 'bg-rose-100 text-rose-800 border border-rose-300'
                        }`}>
                          {settings?.enableEduArenaCard !== false ? tr('இயங்குகிறது', 'සක්‍රීයයි', 'ON') : tr('முடக்கம்', 'අක්‍රීයයි', 'OFF')}
                        </span>
                      </div>
                      <p className="text-[11px] text-emerald-900 font-semibold mt-0.5">
                        {tr('25 மாவட்ட கல்வி விளையாட்டு', 'දිස්ත්‍රික්ක 25 අධ්‍යයන ක්‍රීඩාව', '25 Districts Study Gaming')}
                      </p>
                    </div>
                  </div>

                  {/* Switch Toggle */}
                  <button
                    type="button"
                    id="toggle-edu-arena-card"
                    onClick={() => handleToggleWidget('enableEduArenaCard', 'கல்வி-களம் தீவுப் பயணம்', 'එඩියු-අරීනා දිවයින පුරා ගමන', 'Edu-Arena Island Quest')}
                    className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 mt-0.5 ${
                      settings?.enableEduArenaCard !== false ? 'bg-emerald-600' : 'bg-slate-300'
                    }`}
                    aria-label={tr('கல்வி-களம் நிலை மாற்று', 'එඩියු-අරීනා තත්ත්වය මාරු කරන්න', 'Toggle Edu-Arena Island Quest')}
                  >
                    <span
                      className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform ${
                        settings?.enableEduArenaCard !== false ? 'translate-x-6' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                <p className="text-[11px] text-slate-500 leading-snug">
                  {tr(
                    'இலங்கையின் 25 மாவட்டங்களை உள்ளடக்கிய விளையாட்டு முறையிலான கல்விப் பயண விளம்பர அட்டை.',
                    'ශිෂ්‍ය පුවරුවේ දිස්වන දිස්ත්‍රික්ක 25 ක්‍රීඩාමය ප්‍රශ්නාවලි සිතියම් ප්‍රවර්ධන කාඩ්පත.',
                    'Island Quest 25 Districts gamified quiz map promo card on student dashboard.'
                  )}
                </p>
              </div>

              <div className="p-2 bg-emerald-50/70 rounded-lg border border-emerald-100 text-[11px] flex items-center justify-between">
                <span className="text-emerald-950 font-medium truncate">
                  {settings?.enableEduArenaCard !== false
                    ? tr('✓ மாணவர் திரையில் காட்சியளிக்கிறது', '✓ ශිෂ්‍ය පුවරුවේ දෘශ්‍යමානයි', '✓ Visible on Student Home')
                    : tr('⚠️ முகப்பிலிருந்து மறைக்கப்பட்டுள்ளது', '⚠️ මුල් පිටුවෙන් සඟවා ඇත', '⚠️ Hidden from Home')}
                </span>
                <button
                  type="button"
                  onClick={() => handleToggleWidget('enableEduArenaCard', 'கல்வி-களம் தீவுப் பயணம்', 'එඩියු-අරීනා දිවයින පුරා ගමන', 'Edu-Arena Island Quest')}
                  className={`px-2.5 py-1 rounded text-[10px] font-bold cursor-pointer transition shrink-0 ${
                    settings?.enableEduArenaCard !== false
                      ? 'bg-rose-100 hover:bg-rose-200 text-rose-800'
                      : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  }`}
                >
                  {settings?.enableEduArenaCard !== false ? tr('நிறுத்து', 'අක්‍රීය කරන්න', 'Turn OFF') : tr('இயக்கு', 'සක්‍රීය කරන්න', 'Turn ON')}
                </button>
              </div>
            </div>

            {/* Widget 4: Subject Publication Alerts Banner */}
            <div className={`p-4 rounded-xl border-2 transition-all space-y-3 flex flex-col justify-between ${
              settings?.enableSubjectAlerts !== false
                ? 'bg-white border-blue-300 shadow-xs'
                : 'bg-slate-50 border-slate-200 opacity-90'
            }`}>
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-start gap-2.5">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 text-base font-bold ${
                      settings?.enableSubjectAlerts !== false
                        ? 'bg-blue-100 text-blue-700 border border-blue-200'
                        : 'bg-slate-200 text-slate-500 border border-slate-300'
                    }`}>
                      🌐
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h5 className="text-xs sm:text-sm font-black text-slate-900">
                          {tr('பாட அறிவிப்புகள் பேனர்', 'විෂය ඇඟවීම් බැනරය', 'Subject Alerts Banner')}
                        </h5>
                        <span className={`px-2 py-0.2 rounded-full text-[10px] font-bold ${
                          settings?.enableSubjectAlerts !== false
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : 'bg-rose-100 text-rose-800 border border-rose-300'
                        }`}>
                          {settings?.enableSubjectAlerts !== false ? tr('இயங்குகிறது', 'සක්‍රීයයි', 'ON') : tr('முடக்கம்', 'අක්‍රීයයි', 'OFF')}
                        </span>
                      </div>
                      <p className="text-[11px] text-blue-900 font-semibold mt-0.5">
                        {tr('மொழி, புஷ் இயக்கம், சோதனை அறிவிப்பு', 'භාෂාව, තල්ලු දැනුම්දීම්, පරීක්ෂණ ඇඟවීම', 'English, Enable Push, Test Alert')}
                      </p>
                    </div>
                  </div>

                  {/* Switch Toggle */}
                  <button
                    type="button"
                    id="toggle-subject-alerts-banner"
                    onClick={handleToggleSubjectAlerts}
                    className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 mt-0.5 ${
                      settings?.enableSubjectAlerts !== false ? 'bg-blue-600' : 'bg-slate-300'
                    }`}
                    aria-label={tr('பாட அறிவிப்புகளை மாற்று', 'විෂය ඇඟවීම් මාරු කරන්න', 'Toggle Subject Alerts')}
                  >
                    <span
                      className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform ${
                        settings?.enableSubjectAlerts !== false ? 'translate-x-6' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                <p className="text-[11px] text-slate-500 leading-snug">
                  {tr(
                    'மாணவர் முகப்பில் தோன்றும் பாட அறிவிப்புகள், புஷ் இயக்கம் மற்றும் பாட மேலாண்மை பேனரைக் கட்டுப்படுத்துகிறது.',
                    'ශිෂ්‍ය පුවරුවේ විෂය ඇඟවීම්, තල්ලු දැනුම්දීම් සහ විෂය කළමනාකරණ බැනරය පාලනය කරයි.',
                    'Controls Subject Alerts: English, Enable Push, Test, Manage Subjects on student dashboard.'
                  )}
                </p>
              </div>

              <div className="p-2 bg-blue-50/70 rounded-lg border border-blue-100 text-[11px] flex items-center justify-between">
                <span className="text-blue-950 font-medium truncate">
                  {settings?.enableSubjectAlerts !== false
                    ? tr('✓ மாணவர் திரையில் காட்சியளிக்கிறது', '✓ ශිෂ්‍ය පුවරුවේ දෘශ්‍යමානයි', '✓ Visible on Student Home')
                    : tr('⚠️ முகப்பிலிருந்து மறைக்கப்பட்டுள்ளது', '⚠️ මුල් පිටුවෙන් සඟවා ඇත', '⚠️ Hidden from Home')}
                </span>
                <button
                  type="button"
                  onClick={handleToggleSubjectAlerts}
                  className={`px-2.5 py-1 rounded text-[10px] font-bold cursor-pointer transition shrink-0 ${
                    settings?.enableSubjectAlerts !== false
                      ? 'bg-rose-100 hover:bg-rose-200 text-rose-800'
                      : 'bg-blue-600 hover:bg-blue-700 text-white'
                  }`}
                >
                  {settings?.enableSubjectAlerts !== false ? tr('நிறுத்து', 'අක්‍රීය කරන්න', 'Turn OFF') : tr('இயக்கு', 'සක්‍රීය කරන්න', 'Turn ON')}
                </button>
              </div>
            </div>

            {/* Widget 5: Deadlines Status & Push Banner */}
            <div className={`p-4 rounded-xl border-2 transition-all space-y-3 flex flex-col justify-between ${
              settings?.enableDeadlineAlerts !== false
                ? 'bg-white border-amber-300 shadow-xs'
                : 'bg-slate-50 border-slate-200 opacity-90'
            }`}>
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-start gap-2.5">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 text-base font-bold ${
                      settings?.enableDeadlineAlerts !== false
                        ? 'bg-amber-100 text-amber-700 border border-amber-200'
                        : 'bg-slate-200 text-slate-500 border border-slate-300'
                    }`}>
                      ⏰
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h5 className="text-xs sm:text-sm font-black text-slate-900">
                          {tr('கெடு நிலை & புஷ் அறிவிப்பு', 'නියමිත දින තත්ත්වය සහ තල්ලු ඇඟවීම්', 'Deadlines Status & Push')}
                        </h5>
                        <span className={`px-2 py-0.2 rounded-full text-[10px] font-bold ${
                          settings?.enableDeadlineAlerts !== false
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : 'bg-rose-100 text-rose-800 border border-rose-300'
                        }`}>
                          {settings?.enableDeadlineAlerts !== false ? tr('இயங்குகிறது', 'සක්‍රීයයි', 'ON') : tr('முடக்கம்', 'අක්‍රීයයි', 'OFF')}
                        </span>
                      </div>
                      <p className="text-[11px] text-amber-900 font-semibold mt-0.5">
                        {tr('அட்டவணை அறிவிப்புகள் & புஷ் இயக்கம்', 'කාලසටහන් ඇඟවීම් සහ තල්ලු සක්‍රීය කිරීම', 'Schedule Alerts & Push Activation')}
                      </p>
                    </div>
                  </div>

                  {/* Switch Toggle */}
                  <button
                    type="button"
                    id="toggle-deadlines-alerts-banner"
                    onClick={handleToggleDeadlineAlerts}
                    className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 mt-0.5 ${
                      settings?.enableDeadlineAlerts !== false ? 'bg-amber-500' : 'bg-slate-300'
                    }`}
                    aria-label={tr('கெடு அறிவிப்புகளை மாற்று', 'නියමිත දින ඇඟවීම් මාරු කරන්න', 'Toggle Deadline Alerts')}
                  >
                    <span
                      className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform ${
                        settings?.enableDeadlineAlerts !== false ? 'translate-x-6' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                <p className="text-[11px] text-slate-500 leading-snug">
                  {tr(
                    'மாணவர் முகப்பில் தோன்றும் காலக்கெடு நிலை, அட்டவணை எச்சரிக்கைகள் மற்றும் புஷ் அறிவிப்பு பொத்தானைக் கட்டுப்படுத்துகிறது.',
                    'ශිෂ්‍ය පුවරුවේ නියමිත දින තත්ත්වය, කාලසටහන් ඇඟවීම් සහ තල්ලු ඇඟවීම් සක්‍රීය බොත්තම පාලනය කරයි.',
                    'Controls Deadlines Status, schedule alerts, and Enable Push Alerts button on student dashboard.'
                  )}
                </p>
              </div>

              <div className="p-2 bg-amber-50/70 rounded-lg border border-amber-100 text-[11px] flex items-center justify-between">
                <span className="text-amber-950 font-medium truncate">
                  {settings?.enableDeadlineAlerts !== false
                    ? tr('✓ மாணவர் திரையில் காட்சியளிக்கிறது', '✓ ශිෂ්‍ය පුවරුවේ දෘශ්‍යමානයි', '✓ Visible on Student Home')
                    : tr('⚠️ முகப்பிலிருந்து மறைக்கப்பட்டுள்ளது', '⚠️ මුල් පිටුවෙන් සඟවා ඇත', '⚠️ Hidden from Home')}
                </span>
                <button
                  type="button"
                  onClick={handleToggleDeadlineAlerts}
                  className={`px-2.5 py-1 rounded text-[10px] font-bold cursor-pointer transition shrink-0 ${
                    settings?.enableDeadlineAlerts !== false
                      ? 'bg-rose-100 hover:bg-rose-200 text-rose-800'
                      : 'bg-amber-600 hover:bg-amber-700 text-white'
                  }`}
                >
                  {settings?.enableDeadlineAlerts !== false ? tr('நிறுத்து', 'අක්‍රීය කරන්න', 'Turn OFF') : tr('இயக்கு', 'සක්‍රීය කරන්න', 'Turn ON')}
                </button>
              </div>
            </div>

            {/* Widget 6: Gemini AI Study Timetable Banner */}
            <div className={`p-4 rounded-xl border-2 transition-all space-y-3 flex flex-col justify-between ${
              settings?.enableAiTimetableCard !== false
                ? 'bg-white border-indigo-300 shadow-xs'
                : 'bg-slate-50 border-slate-200 opacity-90'
            }`}>
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-start gap-2.5">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 text-base font-bold ${
                      settings?.enableAiTimetableCard !== false
                        ? 'bg-indigo-100 text-indigo-700 border border-indigo-200'
                        : 'bg-slate-200 text-slate-500 border border-slate-300'
                    }`}>
                      📅
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h5 className="text-xs sm:text-sm font-black text-slate-900">
                          {tr('AI கற்றல் கால அட்டவணை', 'AI අධ්‍යයන කාලසටහන', 'Gemini AI Study Timetable')}
                        </h5>
                        <span className={`px-2 py-0.2 rounded-full text-[10px] font-bold ${
                          settings?.enableAiTimetableCard !== false
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : 'bg-rose-100 text-rose-800 border border-rose-300'
                        }`}>
                          {settings?.enableAiTimetableCard !== false ? tr('இயங்குகிறது', 'සක්‍රීයයි', 'ON') : tr('முடக்கம்', 'අක්‍රීයයි', 'OFF')}
                        </span>
                      </div>
                      <p className="text-[11px] text-indigo-900 font-semibold mt-0.5">
                        {tr('பலவீனமான பாடங்கள் & மீள்நோக்கலுக்கான இலக்கு', 'දුර්වල විෂයයන් සහ පුනරීක්ෂණ සඳහා ඉලක්කගතයි', 'Targeted for Weak Subjects & Revision')}
                      </p>
                    </div>
                  </div>

                  {/* Switch Toggle */}
                  <button
                    type="button"
                    id="toggle-ai-timetable-card"
                    onClick={() => handleToggleWidget('enableAiTimetableCard', 'AI கற்றல் அட்டவணை', 'AI අධ්‍යයන කාලසටහන', 'AI Timetable')}
                    className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 mt-0.5 ${
                      settings?.enableAiTimetableCard !== false ? 'bg-indigo-600' : 'bg-slate-300'
                    }`}
                    aria-label={tr('AI கால அட்டவணையை மாற்று', 'AI කාලසටහන මාරු කරන්න', 'Toggle Gemini AI Study Timetable')}
                  >
                    <span
                      className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform ${
                        settings?.enableAiTimetableCard !== false ? 'translate-x-6' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                <p className="text-[11px] text-slate-500 leading-snug">
                  {tr(
                    'மாணவர் முகப்பில் தோன்றும் பலவீனமான பாடங்கள் மற்றும் வரவிருக்கும் போட்டிகளுக்கான தனிப்பயனாக்கப்பட்ட AI அட்டவணை பேனரைக் கட்டுப்படுத்துகிறது.',
                    'දුර්වල විෂයයන් සහ ඉදිරි තරඟ සඳහා ඉලක්කගත පුද්ගලාරෝපිත AI කාලසටහන් බැනරය පාලනය කරයි.',
                    'Personalized AI Timetable banner targeted for weak subjects and upcoming contests.'
                  )}
                </p>
              </div>

              <div className="p-2 bg-indigo-50/70 rounded-lg border border-indigo-100 text-[11px] flex items-center justify-between">
                <span className="text-indigo-950 font-medium truncate">
                  {settings?.enableAiTimetableCard !== false
                    ? tr('✓ மாணவர் திரையில் காட்சியளிக்கிறது', '✓ ශිෂ්‍ය පුවරුවේ දෘශ්‍යමානයි', '✓ Visible on Student Home')
                    : tr('⚠️ முகப்பிலிருந்து மறைக்கப்பட்டுள்ளது', '⚠️ මුල් පිටුවෙන් සඟවා ඇත', '⚠️ Hidden from Home')}
                </span>
                <button
                  type="button"
                  onClick={() => handleToggleWidget('enableAiTimetableCard', 'AI கற்றல் அட்டவணை', 'AI අධ්‍යයන කාලසටහන', 'AI Timetable')}
                  className={`px-2.5 py-1 rounded text-[10px] font-bold cursor-pointer transition shrink-0 ${
                    settings?.enableAiTimetableCard !== false
                      ? 'bg-rose-100 hover:bg-rose-200 text-rose-800'
                      : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                  }`}
                >
                  {settings?.enableAiTimetableCard !== false ? tr('நிறுத்து', 'අක්‍රීය කරන්න', 'Turn OFF') : tr('இயக்கு', 'සක්‍රීය කරන්න', 'Turn ON')}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Section 2: Secondary Content Cards & Widgets (Clean Minimal / Declutter Switches) */}
        <div className="space-y-3 relative z-10 pt-2 border-t border-blue-200/50">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <Layout className="w-4 h-4 text-blue-600" />
              <span>{tr('கூடுதல் முகப்பு விட்ஜெட்டுகள் (சுத்தமான பயன்முறை)', 'අමතර මුල් පිටු විජට් (පිරිසිදු ප්‍රකාර පාලන)', 'Additional Dashboard Widgets (Declutter Controls)')}</span>
            </h4>
            <span className="text-[11px] text-slate-500">{tr('ஒவ்வொரு விட்ஜெட்டையும் தனித்தனியாக இயக்கவும் அல்லது மறைக்கவும்', 'සෑම විජට් එකක්ම වෙන වෙනම ක්‍රියාත්මක හෝ අක්‍රීය කරන්න', 'Toggle each widget on or off independently')}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {/* Widget 7: Smart Daily Tips & Exam Tricks */}
            <div className={`p-3 rounded-xl border transition-all space-y-2.5 ${
              settings?.enableSmartDailyTips !== false ? 'bg-white border-amber-200' : 'bg-slate-50 border-slate-200 opacity-80'
            }`}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-lg">💡</span>
                  <div>
                    <h6 className="text-xs font-bold text-slate-900 truncate">{tr('தினசரி ஸ்மார்ட் குறிப்புகள்', 'දෛනික ස්මාර්ට් ඉඟි', 'Smart Daily Tips')}</h6>
                    <span className="text-[10px] text-slate-500">{tr('பரீட்சை நுட்பங்கள் & தொடர்ச்சி', 'විභාග උපක්‍රම සහ අඛණ්ඩතාව', 'Exam Tricks & Streaks')}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleWidget('enableSmartDailyTips', 'தினசரி ஸ்மார்ட் குறிப்புகள்', 'දෛනික ස්මාර්ට් ඉඟි', 'Smart Daily Tips')}
                  className={`w-10 h-5 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                    settings?.enableSmartDailyTips !== false ? 'bg-amber-500' : 'bg-slate-300'
                  }`}
                >
                  <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                    settings?.enableSmartDailyTips !== false ? 'translate-x-5' : 'translate-x-0'
                  }`} />
                </button>
              </div>
              <div className="flex items-center justify-between text-[10px] text-slate-600 pt-1 border-t border-slate-100">
                <span className={settings?.enableSmartDailyTips !== false ? 'text-emerald-700 font-bold' : 'text-slate-400'}>
                  {settings?.enableSmartDailyTips !== false ? tr('காட்சிப்படுத்தப்பட்டது', 'දෘශ්‍යමානයි', 'Visible') : tr('மறைக்கப்பட்டது', 'සඟවා ඇත', 'Hidden')}
                </span>
                <button
                  type="button"
                  onClick={() => handleToggleWidget('enableSmartDailyTips', 'தினசரி ஸ்மார்ட் குறிப்புகள்', 'දෛනික ස්මාර්ට් ඉඟි', 'Smart Daily Tips')}
                  className="font-bold text-blue-600 hover:underline cursor-pointer"
                >
                  {tr('மாற்று', 'මාරු කරන්න', 'Toggle')}
                </button>
              </div>
            </div>

            {/* Widget 8: Offline Study Materials Hub */}
            <div className={`p-3 rounded-xl border transition-all space-y-2.5 ${
              settings?.enableOfflineMaterialsCard !== false ? 'bg-white border-blue-200' : 'bg-slate-50 border-slate-200 opacity-80'
            }`}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-lg">📦</span>
                  <div>
                    <h6 className="text-xs font-bold text-slate-900 truncate">{tr('ஆஃப்லைன் கற்றல் மையம்', 'නොබැඳි අධ්‍යයන මධ්‍යස්ථානය', 'Offline Study Hub')}</h6>
                    <span className="text-[10px] text-slate-500">{tr('ஆஃப்லைன் சேமிப்புப் பாடங்கள்', 'නොබැඳි ගබඩා පාඩම්', 'Service Worker Cache')}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleWidget('enableOfflineMaterialsCard', 'ஆஃப்லைன் கற்றல் மையம்', 'නොබැඳි අධ්‍යයන මධ්‍යස්ථානය', 'Offline Hub')}
                  className={`w-10 h-5 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                    settings?.enableOfflineMaterialsCard !== false ? 'bg-blue-600' : 'bg-slate-300'
                  }`}
                >
                  <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                    settings?.enableOfflineMaterialsCard !== false ? 'translate-x-5' : 'translate-x-0'
                  }`} />
                </button>
              </div>
              <div className="flex items-center justify-between text-[10px] text-slate-600 pt-1 border-t border-slate-100">
                <span className={settings?.enableOfflineMaterialsCard !== false ? 'text-emerald-700 font-bold' : 'text-slate-400'}>
                  {settings?.enableOfflineMaterialsCard !== false ? tr('காட்சிப்படுத்தப்பட்டது', 'දෘශ්‍යමානයි', 'Visible') : tr('மறைக்கப்பட்டது', 'සඟවා ඇත', 'Hidden')}
                </span>
                <button
                  type="button"
                  onClick={() => handleToggleWidget('enableOfflineMaterialsCard', 'ஆஃப்லைன் கற்றல் மையம்', 'නොබැඳි අධ්‍යයන මධ්‍යස්ථානය', 'Offline Hub')}
                  className="font-bold text-blue-600 hover:underline cursor-pointer"
                >
                  {tr('மாற்று', 'මාරු කරන්න', 'Toggle')}
                </button>
              </div>
            </div>

            {/* Widget 9: Referral Rewards & Share Points */}
            <div className={`p-3 rounded-xl border transition-all space-y-2.5 ${
              settings?.enableReferralCard !== false ? 'bg-white border-pink-200' : 'bg-slate-50 border-slate-200 opacity-80'
            }`}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-lg">🎁</span>
                  <div>
                    <h6 className="text-xs font-bold text-slate-900 truncate">{tr('பரிந்துரைப் புள்ளி அட்டை', 'යොමු ලකුණු කාඩ්පත', 'Referral Points Card')}</h6>
                    <span className="text-[10px] text-slate-500">{tr('+100 புள்ளிகள் அழைப்புகள்', '+100 ලකුණු ආරාධනා', '+100 PTS Invitations')}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleWidget('enableReferralCard', 'பரிந்துரைப் பரிசுகள்', 'යොමු ත්‍යාග', 'Referral Rewards')}
                  className={`w-10 h-5 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                    settings?.enableReferralCard !== false ? 'bg-pink-600' : 'bg-slate-300'
                  }`}
                >
                  <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                    settings?.enableReferralCard !== false ? 'translate-x-5' : 'translate-x-0'
                  }`} />
                </button>
              </div>
              <div className="flex items-center justify-between text-[10px] text-slate-600 pt-1 border-t border-slate-100">
                <span className={settings?.enableReferralCard !== false ? 'text-emerald-700 font-bold' : 'text-slate-400'}>
                  {settings?.enableReferralCard !== false ? tr('காட்சிப்படுத்தப்பட்டது', 'දෘශ්‍යමානයි', 'Visible') : tr('மறைக்கப்பட்டது', 'සඟවා ඇත', 'Hidden')}
                </span>
                <button
                  type="button"
                  onClick={() => handleToggleWidget('enableReferralCard', 'பரிந்துரைப் பரிசுகள்', 'යොමු ත්‍යාග', 'Referral Rewards')}
                  className="font-bold text-pink-600 hover:underline cursor-pointer"
                >
                  {tr('மாற்று', 'මාරු කරන්න', 'Toggle')}
                </button>
              </div>
            </div>

            {/* Widget 10: Leaderboards Hub Promo Card */}
            <div className={`p-3 rounded-xl border transition-all space-y-2.5 ${
              settings?.enableLeaderboardsCard !== false ? 'bg-white border-amber-200' : 'bg-slate-50 border-slate-200 opacity-80'
            }`}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-lg">🏆</span>
                  <div>
                    <h6 className="text-xs font-bold text-slate-900 truncate">{tr('தரவரிசைப் பலகை விளம்பரம்', 'ප්‍රමුඛ පුවරු ප්‍රවර්ධනය', 'Leaderboards Promo')}</h6>
                    <span className="text-[10px] text-slate-500">{tr('வெற்றி மேடை & தரவரிசைகள்', 'ජයග්‍රාහී වේදිකාව සහ ශ්‍රේණිගත කිරීම්', 'Podium & Rankings')}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleWidget('enableLeaderboardsCard', 'தரவரிசைப் பலகை விளம்பரம்', 'ප්‍රමුඛ පුවරු ප්‍රවර්ධනය', 'Leaderboards Promo')}
                  className={`w-10 h-5 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                    settings?.enableLeaderboardsCard !== false ? 'bg-amber-500' : 'bg-slate-300'
                  }`}
                >
                  <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                    settings?.enableLeaderboardsCard !== false ? 'translate-x-5' : 'translate-x-0'
                  }`} />
                </button>
              </div>
              <div className="flex items-center justify-between text-[10px] text-slate-600 pt-1 border-t border-slate-100">
                <span className={settings?.enableLeaderboardsCard !== false ? 'text-emerald-700 font-bold' : 'text-slate-400'}>
                  {settings?.enableLeaderboardsCard !== false ? tr('காட்சிப்படுத்தப்பட்டது', 'දෘශ්‍යමානයි', 'Visible') : tr('மறைக்கப்பட்டது', 'සඟවා ඇත', 'Hidden')}
                </span>
                <button
                  type="button"
                  onClick={() => handleToggleWidget('enableLeaderboardsCard', 'தரவரிசைப் பலகை விளம்பரம்', 'ප්‍රමුඛ පුවරු ප්‍රවර්ධනය', 'Leaderboards Promo')}
                  className="font-bold text-amber-600 hover:underline cursor-pointer"
                >
                  {tr('மாற்று', 'මාරු කරන්න', 'Toggle')}
                </button>
              </div>
            </div>

            {/* Widget 11: Student Achievements & Badges */}
            <div className={`p-3 rounded-xl border transition-all space-y-2.5 ${
              settings?.enableAchievementsCard !== false ? 'bg-white border-indigo-200' : 'bg-slate-50 border-slate-200 opacity-80'
            }`}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-lg">🎖️</span>
                  <div>
                    <h6 className="text-xs font-bold text-slate-900 truncate">{tr('மாணவர் சாதனைகள்', 'ශිෂ්‍ය ජයග්‍රහණ', 'Student Achievements')}</h6>
                    <span className="text-[10px] text-slate-500">{tr('பதக்கங்கள் & சின்னங்கள்', 'පදක්කම් සහ ලාංඡන', 'Medals & Badges Deck')}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleWidget('enableAchievementsCard', 'சாதனைகள் பலகை', 'ජයග්‍රහණ පුවරුව', 'Achievements Deck')}
                  className={`w-10 h-5 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                    settings?.enableAchievementsCard !== false ? 'bg-indigo-600' : 'bg-slate-300'
                  }`}
                >
                  <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                    settings?.enableAchievementsCard !== false ? 'translate-x-5' : 'translate-x-0'
                  }`} />
                </button>
              </div>
              <div className="flex items-center justify-between text-[10px] text-slate-600 pt-1 border-t border-slate-100">
                <span className={settings?.enableAchievementsCard !== false ? 'text-emerald-700 font-bold' : 'text-slate-400'}>
                  {settings?.enableAchievementsCard !== false ? tr('காட்சிப்படுத்தப்பட்டது', 'දෘශ්‍යමානයි', 'Visible') : tr('மறைக்கப்பட்டது', 'සඟවා ඇත', 'Hidden')}
                </span>
                <button
                  type="button"
                  onClick={() => handleToggleWidget('enableAchievementsCard', 'சாதனைகள் பலகை', 'ජයග්‍රහණ පුවරුව', 'Achievements Deck')}
                  className="font-bold text-indigo-600 hover:underline cursor-pointer"
                >
                  {tr('மாற்று', 'මාරු කරන්න', 'Toggle')}
                </button>
              </div>
            </div>

            {/* Widget 12: Next Contest Countdown Timer */}
            <div className={`p-3 rounded-xl border transition-all space-y-2.5 ${
              settings?.enableNextCompetitionCountdown !== false ? 'bg-white border-blue-200' : 'bg-slate-50 border-slate-200 opacity-80'
            }`}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-lg">⏳</span>
                  <div>
                    <h6 className="text-xs font-bold text-slate-900 truncate">{tr('போட்டி நேரக்கணிப்பான்', 'තරඟ ගණන් කිරීම', 'Contest Countdown')}</h6>
                    <span className="text-[10px] text-slate-500">{tr('நேரடி நேரக் கடிகாரம்', 'සජීවී කාල ගණකය', 'Live Timer Clock')}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleWidget('enableNextCompetitionCountdown', 'போட்டி நேரக்கணிப்பான்', 'තරඟ ගණන් කිරීම', 'Contest Countdown')}
                  className={`w-10 h-5 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                    settings?.enableNextCompetitionCountdown !== false ? 'bg-blue-600' : 'bg-slate-300'
                  }`}
                >
                  <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                    settings?.enableNextCompetitionCountdown !== false ? 'translate-x-5' : 'translate-x-0'
                  }`} />
                </button>
              </div>
              <div className="flex items-center justify-between text-[10px] text-slate-600 pt-1 border-t border-slate-100">
                <span className={settings?.enableNextCompetitionCountdown !== false ? 'text-emerald-700 font-bold' : 'text-slate-400'}>
                  {settings?.enableNextCompetitionCountdown !== false ? tr('காட்சிப்படுத்தப்பட்டது', 'දෘශ්‍යමානයි', 'Visible') : tr('மறைக்கப்பட்டது', 'සඟවා ඇත', 'Hidden')}
                </span>
                <button
                  type="button"
                  onClick={() => handleToggleWidget('enableNextCompetitionCountdown', 'போட்டி நேரக்கணிப்பான்', 'තරඟ ගණන් කිරීම', 'Contest Countdown')}
                  className="font-bold text-blue-600 hover:underline cursor-pointer"
                >
                  {tr('மாற்று', 'මාරු කරන්න', 'Toggle')}
                </button>
              </div>
            </div>

            {/* Widget 13: Instant Toast Notification Status Deck */}
            <div className={`p-3 rounded-xl border transition-all space-y-2.5 ${
              settings?.enableToastPreviewDeck !== false ? 'bg-white border-slate-300' : 'bg-slate-50 border-slate-200 opacity-80'
            }`}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-lg">🔔</span>
                  <div>
                    <h6 className="text-xs font-bold text-slate-900 truncate">{tr('உடனடி அறிவிப்புப் பலகை', 'ක්ෂණික දැනුම්දීම් පුවරුව', 'Toast System Deck')}</h6>
                    <span className="text-[10px] text-slate-500">{tr('உடனடி எச்சரிக்கை முன்னோட்டம்', 'ක්ෂණික ඇඟවීම් පෙරදසුන්', 'Instant Alert Previews')}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleWidget('enableToastPreviewDeck', 'உடனடி அறிவிப்புப் பலகை', 'ක්ෂණික දැනුම්දීම් පුවරුව', 'Toast System Deck')}
                  className={`w-10 h-5 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                    settings?.enableToastPreviewDeck !== false ? 'bg-slate-800' : 'bg-slate-300'
                  }`}
                >
                  <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                    settings?.enableToastPreviewDeck !== false ? 'translate-x-5' : 'translate-x-0'
                  }`} />
                </button>
              </div>
              <div className="flex items-center justify-between text-[10px] text-slate-600 pt-1 border-t border-slate-100">
                <span className={settings?.enableToastPreviewDeck !== false ? 'text-emerald-700 font-bold' : 'text-slate-400'}>
                  {settings?.enableToastPreviewDeck !== false ? tr('காட்சிப்படுத்தப்பட்டது', 'දෘශ්‍යමානයි', 'Visible') : tr('மறைக்கப்பட்டது', 'සඟවා ඇත', 'Hidden')}
                </span>
                <button
                  type="button"
                  onClick={() => handleToggleWidget('enableToastPreviewDeck', 'உடனடி அறிவிப்புப் பலகை', 'ක්ෂණික දැනුම්දීම් පුවරුව', 'Toast System Deck')}
                  className="font-bold text-slate-700 hover:underline cursor-pointer"
                >
                  {tr('மாற்று', 'මාරු කරන්න', 'Toggle')}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Metric Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          id="stat-super-admins"
          title={t('statAcademicAdmins')}
          value={admins.length}
          subtitle={`${admins.filter((a) => a.status === 'active').length} ${t('statActiveAccreditations')}`}
          icon={Users}
          iconBgColor="bg-blue-50"
          iconTextColor="text-blue-700"
        />
        <StatCard
          id="stat-super-students"
          title={t('statRegisteredStudents')}
          value={students.length}
          subtitle={t('statEnrolledInstitutions')}
          icon={GraduationCap}
          iconBgColor="bg-indigo-50"
          iconTextColor="text-indigo-700"
        />
        <StatCard
          id="stat-super-competitions"
          title={t('statTotalCompetitions')}
          value={competitions.length}
          subtitle={`${activeCompetitions.length} ${t('statActiveUpcoming')}`}
          icon={Trophy}
          iconBgColor="bg-sky-50"
          iconTextColor="text-sky-700"
        />
        <StatCard
          id="stat-super-results"
          title={t('statOfficialResults')}
          value={results.length}
          subtitle={`${publishedResults.length} ${t('statApprovedPublished')}`}
          icon={FileCheck}
          iconBgColor="bg-emerald-50"
          iconTextColor="text-emerald-700"
        />
      </div>

      {/* Main Grid: Active Competitions & Audit Trail */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Competition Oversight Summary */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                {tr('செயலில் & வரவிருக்கும் போட்டி சுழற்சி', 'සක්‍රීය සහ ඉදිරි තරඟ චක්‍රය', 'Active & Upcoming Competition Cycle')}
              </h2>
              <p className="text-xs text-slate-500">
                {tr('தேசிய ஒலிம்பியாட் மற்றும் சவால்களின் நேரடி மேற்பார்வை', 'ජාතික ඔලිම්පියාඩ් සහ අභියෝග පිළිබඳ සජීවී අධීක්ෂණය', 'Live oversight of national olympiads and challenges')}
              </p>
            </div>
            <button
              onClick={() => onNavigate('Competition Management')}
              className="text-xs font-semibold text-blue-700 hover:text-blue-900 flex items-center gap-1"
            >
              <span>{tr('அனைத்தையும் பார்', 'සියල්ල බලන්න', 'View All')}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {competitions.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">
                {tr('போட்டிகள் எதுவும் இல்லை. தொடங்க ஒரு போட்டியை உருவாக்கவும்.', 'තරඟ කිසිවක් නොමැත. ආරම්භ කිරීමට තරඟයක් සාදන්න.', 'No competitions available. Create a competition to begin.')}
              </div>
            ) : (
              competitions.slice(0, 4).map((comp) => {
                return (
                  <div
                    key={comp.id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 rounded-lg px-2 -mx-2 transition-colors"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900">
                          {comp.title}
                        </span>
                        <span className="text-[11px] font-mono text-slate-400">
                          ({comp.code})
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                          {comp.competitionType || tr('போட்டி', 'තරඟය', 'Competition')}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                        <span>{comp.category}</span>
                        <span>•</span>
                        <span>{comp.enrolledCount} {tr('சேர்ந்த மாணவர்கள்', 'ලියාපදිංචි අපේක්ෂකයින්', 'Enrolled Candidates')}</span>
                        <span>•</span>
                        <span>
                          {comp.hasTimeLimit === false || comp.duration === 0
                            ? tr('∞ நேர வரம்பு இல்லை', '∞ කාල සීමාවක් නැත', '∞ No Time Limit')
                            : `${comp.duration || 60} ${tr('நிமிடங்கள்', 'මිනිත්තු', 'Mins')}`}
                        </span>
                        {comp.scheduleMode === 'open' && (
                          <>
                            <span>•</span>
                            <span className="text-teal-700 font-semibold">🌐 {tr('எப்போதும் திறந்திருக்கும்', 'ඕනෑම වේලාවක විවෘතයි', 'Open Anytime')}</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => onNavigate('Competition Management')}
                        className="px-2.5 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-50 rounded-md transition"
                      >
                        {tr('நிர்வகி', 'කළමනාකරණය', 'Manage')}
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Col: Audit Trail & Production Architecture */}
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-blue-700" />
                <h2 className="text-sm font-bold text-slate-900">
                  {tr('நிர்வாக தணிக்கை பதிவு', 'පාලන විගණන සටහන්', 'Governance Audit Trail')}
                </h2>
              </div>
            </div>

            <div className="space-y-3">
              {auditLogs.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-400">
                  {tr('இதுவரை தணிக்கை பதிவுகள் எதுவும் பதிவாகவில்லை.', 'තවමත් විගණන සටහන් වාර්තා වී නොමැත.', 'No audit logs recorded yet.')}
                </div>
              ) : (
                auditLogs.slice(0, 4).map((log) => (
                  <div
                    key={log.id}
                    className="p-2.5 rounded-lg bg-slate-50 border border-slate-150 space-y-1 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-800">
                        {log.actorName}
                      </span>
                      <span className="text-[10px] text-slate-400">{log.timestamp}</span>
                    </div>
                    <p className="text-slate-600 text-[11px]">{log.action}</p>
                    <p className="text-[10px] font-mono text-slate-400 truncate">
                      {log.target}
                    </p>
                  </div>
                ))
              )}
            </div>

            <button
              onClick={() => onNavigate('Audit Trail')}
              className="w-full py-2 px-3 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer border border-slate-200"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>
                {tr(
                  'முழு தணிக்கை விவரங்கள் & PDF அறிக்கை →',
                  'සම්පූර්ණ විගණන විස්තර සහ අනුකූලතා වාර්තාව (PDF) →',
                  'Total Audit Details & Compliance Dossier (PDF) →'
                )}
              </span>
            </button>
          </div>

          {/* Institutional Governance Card */}
          <div className="bg-blue-50/70 border border-blue-200/80 rounded-xl p-4.5 space-y-2.5">
            <div className="flex items-center gap-2 text-blue-900 font-bold text-xs">
              <Database className="w-4 h-4 text-blue-700" />
              <span>{tr('நடைமுறை கட்டமைப்பு செயலில் உள்ளது', 'නිෂ්පාදන ගෘහනිර්මාණ ශිල්පය සක්‍රීයයි', 'Production Architecture Active')}</span>
            </div>
            <p className="text-xs text-blue-900/80 leading-relaxed">
              {tr(
                'Firebase Firestore சேமிப்பு மற்றும் நேரடி ஒத்திசைவுடன் தரப்படுத்தப்பட்ட RBAC பாதுகாப்பு வரம்புகள்.',
                'Firebase Firestore දත්ත ගබඩාව සහ සජීවී සමමුහුර්තකරණය සමඟ සම්මත RBAC සීමාවන්.',
                'Standardized RBAC boundaries with Firebase Firestore persistence and real-time synchronisation.'
              )}
            </p>
            <div className="pt-1 flex items-center gap-2 text-[11px] font-semibold text-blue-800">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
              <span>{tr('சூப்பர் நிர்வாகி நிறுவன ஆளுமை', 'සුපිරි පරිපාලක ආයතනික පාලනය', 'Super Admin Institutional Governance')}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Embedded Competition / Quiz / Exam / Question Studio Modal */}
      {isEditorOpen && (
        <CompetitionEditorModal
          isOpen={isEditorOpen}
          onClose={() => {
            setIsEditorOpen(false);
            setEditingComp(null);
          }}
          initialCompetition={editingComp}
          initialType={editorType}
          initialTab={editorTab}
          onSave={handleSave}
        />
      )}

      {/* Super Admin Spinning Wheel Governance & Options Modal */}
      <SpinWheelGovernanceModal
        isOpen={isSpinModalOpen}
        onClose={() => setIsSpinModalOpen(false)}
      />
    </div>
  );
};

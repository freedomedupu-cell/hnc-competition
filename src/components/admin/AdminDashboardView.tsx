import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { StatCard } from '../common/StatCard';
import { Badge } from '../common/Badge';
import {
  Trophy,
  Users,
  FileCheck,
  Clock,
  ArrowUpRight,
  AlertCircle,
  Calendar,
  CheckCircle2,
  ChevronRight,
  HelpCircle,
  FileText,
  Sparkles,
  Video,
  Download,
  MapPin,
  BookOpen,
} from 'lucide-react';
import { CompetitionEditorModal } from '../competitions/CompetitionEditorModal';
import { Competition, CompetitionType } from '../../types';
import { AnimatedHeroLeaderboard } from '../leaderboard/AnimatedHeroLeaderboard';

interface AdminDashboardViewProps {
  onNavigate: (tab: any) => void;
}

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({ onNavigate }) => {
  const { currentAdmin, competitions, students, results, saveCompetition, liveProctorSessions, language, t, openDistrictsStudio } = useApp();

  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingComp, setEditingComp] = useState<Competition | null>(null);
  const [editorType, setEditorType] = useState<CompetitionType>('Competition');
  const [editorTab, setEditorTab] = useState<'details' | 'schedule' | 'prizes' | 'questions'>('details');
  const [successToast, setSuccessToast] = useState<string | null>(null);

  const activeProctorCount = liveProctorSessions.filter((s) => s.status === 'active').length;

  // Filter competitions supervised by this admin
  const myCompetitions = competitions.filter(
    (c) => c.leadAdminId === currentAdmin.id || c.leadAdminName === currentAdmin.name
  );

  const pendingEvaluations = results.filter(
    (r) => r.publishStatus === 'under_review'
  );

  const totalParticipantsInSupervision = myCompetitions.reduce(
    (sum, c) => sum + c.enrolledCount,
    0
  );

  const openEditor = (type: CompetitionType, tab: 'details' | 'questions' = 'details', compToEdit: Competition | null = null) => {
    setEditingComp(compToEdit);
    setEditorType(type);
    setEditorTab(tab);
    setIsEditorOpen(true);
  };

  const handleSave = async (compData: any) => {
    // Automatically assign current admin as lead supervisor
    const enriched = {
      ...compData,
      leadAdminId: currentAdmin.id,
      leadAdminName: currentAdmin.name,
    };
    await saveCompetition(enriched);
    const typeLabel =
      editorType === 'Quiz'
        ? language === 'ta'
          ? 'வினாடி வினா'
          : language === 'si'
          ? 'ප්‍රශ්න විචාරාත්මක තරඟය'
          : 'Quiz'
        : editorType === 'Exam'
        ? language === 'ta'
          ? 'பரீட்சை'
          : language === 'si'
          ? 'විභාගය'
          : 'Exam'
        : language === 'ta'
        ? 'போட்டி'
        : language === 'si'
        ? 'තරඟය'
        : 'Competition';
    setSuccessToast(
      editingComp
        ? language === 'ta'
          ? `புதுப்பிக்கப்பட்டது: ${compData.title}`
          : language === 'si'
          ? `යාවත්කාලීන කරන ලදී: ${compData.title}`
          : `Updated: ${compData.title}`
        : language === 'ta'
        ? `வெற்றிகரமாக உருவாக்கப்பட்டது (${typeLabel}): ${compData.title}`
        : language === 'si'
        ? `සාර්ථකව නිර්මාණය කරන ලදී (${typeLabel}): ${compData.title}`
        : `Successfully created ${typeLabel}: ${compData.title}`
    );
    setTimeout(() => setSuccessToast(null), 3500);
  };

  return (
    <div className="space-y-6">
      {/* Success Notification */}
      {successToast && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2 shadow-2xs animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span className="font-semibold">{successToast}</span>
        </div>
      )}

      {/* Live Animated Leaderboard Ticker & Champions Podium */}
      <AnimatedHeroLeaderboard onNavigate={onNavigate} />

      {/* Welcome Banner (COMPACT & SLIM) */}
      <div className="bg-white border border-slate-200 rounded-xl p-2.5 sm:p-3 shadow-xs space-y-2">
        {/* Top Title & Dept Info Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 border-b border-slate-100 pb-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-blue-100 text-blue-800 border border-blue-200">
                {t('deptAdminDeck')}
              </span>
              {(currentAdmin.adminType === 'subject_admin' || currentAdmin.assignedSubject) && (
                <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-purple-100 text-purple-900 border border-purple-300 flex items-center gap-1 shadow-2xs">
                  <BookOpen className="w-2.5 h-2.5 text-purple-700" />
                  <span>
                    {language === 'ta' ? 'பாடம்' : language === 'si' ? 'විෂය' : 'Subject'}:{' '}
                    {currentAdmin.assignedSubject}
                  </span>
                </span>
              )}
              <span className="text-[10px] text-slate-300">•</span>
              <span className="text-[10px] text-slate-500 font-medium">
                {t('staffIdLabel')}: {currentAdmin.staffId}
              </span>
            </div>
            <h1 className="text-sm sm:text-base font-black text-slate-900 mt-0.5">
              {t('welcomeBack')}, {currentAdmin.name}
            </h1>
            <p className="text-[10px] text-slate-500 mt-0.5 leading-tight truncate">
              {currentAdmin.department} —{' '}
              {language === 'ta'
                ? 'ஒதுக்கப்பட்ட போட்டிகள் மற்றும் சமர்ப்பிப்புகளின் மேற்பார்வை.'
                : language === 'si'
                ? 'පවරා ඇති තරඟ සහ ඉදිරිපත් කිරීම් අධීක්ෂණය.'
                : 'Oversight of assigned Olympiads & submissions.'}
            </p>
          </div>

          <div className="flex items-center gap-1.5 self-start sm:self-auto shrink-0">
            <span className="px-2 py-0.5 bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold rounded-full flex items-center gap-1 shadow-2xs">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              {language === 'ta'
                ? 'செயலில் உள்ள மேற்பார்வையாளர்'
                : language === 'si'
                ? 'සක්‍රිය අධීක්ෂක'
                : 'Active Supervisor'}
            </span>
          </div>
        </div>

        {/* Quick Action Studio Toolbar (COMPACT & SLIM) */}
        <div className="space-y-1 pt-0.5">
          <div className="flex items-center justify-between">
            <span className="text-[9px] font-extrabold text-slate-500 uppercase tracking-wider flex items-center gap-1">
              <span>
                ⚡{' '}
                {language === 'ta'
                  ? 'விரைவு செயல் ஸ்டுடியோ கருவிப்பட்டை'
                  : language === 'si'
                  ? 'ක්ෂණික ක්‍රියා මෙවලම් තීරුව'
                  : 'Quick Action Studio Toolbar'}
              </span>
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-1">
            <button
              id="adm-quick-create-island-quest"
              onClick={() => openDistrictsStudio('create')}
              className="px-2.5 py-1.5 text-[11px] font-bold rounded-lg bg-gradient-to-r from-amber-600 to-orange-600 text-white hover:from-amber-700 hover:to-orange-700 transition-all shadow-xs flex items-center justify-center gap-1 cursor-pointer text-center"
              title={
                language === 'ta'
                  ? 'HNC Arena தீவுப் போட்டியை உருவாக்கு'
                  : language === 'si'
                  ? 'HNC Arena දූපත් තරඟයක් නිර්මාණය කරන්න'
                  : 'Create Gamified HNC Arena Island Quest'
              }
            >
              <Sparkles className="w-3 h-3 text-amber-200 shrink-0" />
              <span className="truncate">
                {language === 'ta'
                  ? '+ தீவுப் போட்டி'
                  : language === 'si'
                  ? '+ දූපත් තරඟය'
                  : '+ Island Quest'}
              </span>
            </button>

            <button
              id="adm-quick-edu-arena-studio"
              onClick={() => openDistrictsStudio('list')}
              className="px-2.5 py-1.5 text-[11px] font-bold rounded-lg bg-indigo-50 text-indigo-900 border border-indigo-200/80 hover:bg-indigo-100 transition-all shadow-2xs flex items-center justify-center gap-1 cursor-pointer text-center"
              title={
                language === 'ta'
                  ? 'HNC Edu-Arena 25 மாவட்ட கற்றல் விளையாட்டு ஸ்டுடியோ'
                  : language === 'si'
                  ? 'HNC Edu-Arena දිස්ත්‍රික්ක 25 ඉගෙනුම් මැදිරිය'
                  : 'HNC Edu-Arena Study Gaming Studio (25 Districts)'
              }
            >
              <MapPin className="w-3 h-3 text-indigo-700 shrink-0" />
              <span className="truncate">
                {language === 'ta'
                  ? '🎯 Edu-Arena'
                  : language === 'si'
                  ? '🎯 Edu-Arena'
                  : '🎯 Edu-Arena Studio'}
              </span>
            </button>

            <button
              id="adm-quick-add-quiz"
              onClick={() => openEditor('Quiz', 'details')}
              className="px-2.5 py-1.5 text-[11px] font-bold rounded-lg bg-purple-50 text-purple-800 border border-purple-200/80 hover:bg-purple-100 transition-all shadow-2xs flex items-center justify-center gap-1 cursor-pointer text-center"
              title={
                language === 'ta'
                  ? 'நேர வரம்புடைய விரைவு வினாடி வினா உருவாக்கு'
                  : language === 'si'
                  ? 'කාල සීමිත ප්‍රශ්න විචාරාත්මක තරඟයක් සාදන්න'
                  : 'Create Timed Speed Quiz'
              }
            >
              <HelpCircle className="w-3 h-3 text-purple-600 shrink-0" />
              <span>
                {language === 'ta' ? '+ வினாடி வினா' : language === 'si' ? '+ Quiz' : '+ Quiz'}
              </span>
            </button>

            <button
              id="adm-quick-add-exam"
              onClick={() => openEditor('Exam', 'details')}
              className="px-2.5 py-1.5 text-[11px] font-bold rounded-lg bg-indigo-50 text-indigo-800 border border-indigo-200/80 hover:bg-indigo-100 transition-all shadow-2xs flex items-center justify-center gap-1 cursor-pointer text-center"
              title={
                language === 'ta'
                  ? 'கல்விப் பரீட்சை உருவாக்கு'
                  : language === 'si'
                  ? 'අධ්‍යයන විභාගයක් නිර්මාණය කරන්න'
                  : 'Create Academic Examination'
              }
            >
              <FileText className="w-3 h-3 text-indigo-600 shrink-0" />
              <span>
                {language === 'ta' ? '+ பரீட்சை' : language === 'si' ? '+ විභාගය' : '+ Exam'}
              </span>
            </button>

            <button
              id="adm-quick-add-comp"
              onClick={() => openEditor('Competition', 'details')}
              className="px-2.5 py-1.5 text-[11px] font-bold rounded-lg bg-blue-700 hover:bg-blue-800 text-white transition-all shadow-xs flex items-center justify-center gap-1 cursor-pointer text-center"
              title={
                language === 'ta'
                  ? 'கல்விப் போட்டி உருவாக்கு'
                  : language === 'si'
                  ? 'අධ්‍යයන තරඟයක් නිර්මාණය කරන්න'
                  : 'Create Academic Competition'
              }
            >
              <Trophy className="w-3 h-3 shrink-0" />
              <span>
                {language === 'ta' ? '+ போட்டி' : language === 'si' ? '+ තරඟය' : '+ Contest'}
              </span>
            </button>

            <button
              id="adm-quick-live-proctor"
              onClick={() => onNavigate('Live Proctoring')}
              className={`px-2.5 py-1.5 text-[11px] font-bold rounded-lg transition-all shadow-2xs flex items-center justify-center gap-1 cursor-pointer text-center ${
                activeProctorCount > 0
                  ? 'bg-red-600 hover:bg-red-700 text-white animate-pulse'
                  : 'bg-red-50 hover:bg-red-100 text-red-700 border border-red-200/80'
              }`}
              title={
                language === 'ta'
                  ? 'நிகழ்நேர மாணவர் கேமரா கண்காணிப்பு'
                  : language === 'si'
                  ? 'සජීවී සිසු කැමරා අධීක්ෂණය'
                  : 'Real-time student webcam monitoring'
              }
            >
              <Video className="w-3 h-3 shrink-0" />
              <span className="truncate">
                {language === 'ta'
                  ? 'நேரலை கண்காணிப்பு'
                  : language === 'si'
                  ? 'සජීවී අධීක්ෂණය'
                  : 'Live Proctor'}
                {activeProctorCount > 0 ? ` (${activeProctorCount})` : ''}
              </span>
            </button>

            <button
              id="adm-quick-paper-studio"
              onClick={() => openEditor('Exam', 'questions')}
              className="px-2.5 py-1.5 text-[11px] font-bold rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200/80 hover:bg-emerald-100 transition-all shadow-2xs flex items-center justify-center gap-1 cursor-pointer text-center"
              title={
                language === 'ta'
                  ? 'வினாத்தாள் மற்றும் மதிப்பெண் விதி வடிவமைப்பு'
                  : language === 'si'
                  ? 'ප්‍රශ්න පත්‍ර සහ ලකුණු ක්‍රම නිර්මාණය කරන්න'
                  : 'Design question papers and scoring rubrics'
              }
            >
              <Sparkles className="w-3 h-3 text-emerald-600 shrink-0" />
              <span className="truncate">
                {language === 'ta'
                  ? 'வினாத்தாள் ஸ்டுடியோ'
                  : language === 'si'
                  ? 'ප්‍රශ්න මැදිරිය'
                  : 'Paper Studio'}
              </span>
            </button>

            <button
              id="adm-quick-districts-studio"
              onClick={() => onNavigate('Competition Management')}
              className="px-2.5 py-1.5 text-[11px] font-bold rounded-lg bg-gradient-to-r from-indigo-700 to-blue-700 text-white hover:from-indigo-800 hover:to-blue-800 transition-all shadow-xs flex items-center justify-center gap-1 cursor-pointer text-center"
              title={
                language === 'ta'
                  ? '25 மாவட்டப் போட்டிகள் மேலாண்மை'
                  : language === 'si'
                  ? 'දිස්ත්‍රික්ක 25 තරඟ කළමනාකරණය'
                  : 'Manage 25 District Competitions'
              }
            >
              <MapPin className="w-3 h-3 text-amber-300 shrink-0" />
              <span className="truncate">
                {language === 'ta'
                  ? '25 மாவட்டங்கள்'
                  : language === 'si'
                  ? 'දිස්ත්‍රික්ක 25'
                  : '25 Districts'}
              </span>
            </button>

            <button
              id="adm-quick-results"
              onClick={() => onNavigate('Results')}
              className="px-2.5 py-1.5 text-[11px] font-bold rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 transition-all shadow-2xs flex items-center justify-center gap-1 cursor-pointer text-center"
            >
              <FileCheck className="w-3 h-3 text-slate-600 shrink-0" />
              <span className="truncate">{t('scoreSubmissionsBtn')}</span>
            </button>

            <button
              id="adm-quick-audit-trail"
              onClick={() => onNavigate('Audit Trail')}
              className="px-2.5 py-1.5 text-[11px] font-bold rounded-lg bg-blue-900 hover:bg-blue-950 text-white transition-all shadow-2xs flex items-center justify-center gap-1 cursor-pointer text-center"
              title={
                language === 'ta'
                  ? 'முழுத் தணிக்கை விபரங்கள் மற்றும் அறிக்கை (PDF)'
                  : language === 'si'
                  ? 'සම්පූර්ණ විගණන විස්තර සහ වාර්තාව (PDF)'
                  : 'Total Audit Details & Compliance Dossier (PDF)'
              }
            >
              <Download className="w-3 h-3 text-blue-300 shrink-0" />
              <span className="truncate">
                {language === 'ta'
                  ? 'தணிக்கை PDF'
                  : language === 'si'
                  ? 'විගණන PDF'
                  : 'Audit PDF'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          id="stat-adm-assigned"
          title={t('statAssignedContests')}
          value={myCompetitions.length}
          subtitle={t('statUnderSupervision')}
          icon={Trophy}
          iconBgColor="bg-blue-50"
          iconTextColor="text-blue-700"
        />
        <StatCard
          id="stat-adm-students"
          title={t('statActiveParticipants')}
          value={totalParticipantsInSupervision}
          subtitle={t('statEnrolledSupervision')}
          icon={Users}
          iconBgColor="bg-indigo-50"
          iconTextColor="text-indigo-700"
        />
        <StatCard
          id="stat-adm-evaluations"
          title={t('statPendingEvaluations')}
          value={pendingEvaluations.length}
          subtitle={t('statAwaitingJuryReview')}
          icon={Clock}
          iconBgColor="bg-amber-50"
          iconTextColor="text-amber-700"
        />
        <StatCard
          id="stat-adm-results"
          title={t('statGradedRatified')}
          value={results.filter((r) => r.publishStatus === 'published').length}
          subtitle={t('statCertifiedPublished')}
          icon={FileCheck}
          iconBgColor="bg-emerald-50"
          iconTextColor="text-emerald-700"
        />
      </div>

      {/* Main Grid: Supervised Contests & Evaluation Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Assigned Competitions */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                {t('assignedOlympiads')}
              </h2>
              <p className="text-xs text-slate-500">
                {t('assignedPortfolio')}
              </p>
            </div>
            <button
              onClick={() => onNavigate('Competition Management')}
              className="text-xs font-semibold text-blue-700 hover:text-blue-900 flex items-center gap-1"
            >
              <span>
                {language === 'ta'
                  ? 'அனைத்தையும் நிர்வகி'
                  : language === 'si'
                  ? 'සියල්ල කළමනාකරණය කරන්න'
                  : 'Manage All'}
              </span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3">
            {myCompetitions.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">
                {language === 'ta'
                  ? 'தற்போது எந்தப் போட்டியும் ஒதுக்கப்படவில்லை. உருவாக்க மேலே உள்ள பொத்தான்களை அழுத்தவும்.'
                  : language === 'si'
                  ? 'දැනට තරඟ කිසිවක් පවරා නොමැත. නිර්මාණය කිරීමට ඉහත බොත්තම් ක්ලික් කරන්න.'
                  : 'No competitions assigned currently. Click "+ Quiz", "+ Exam", or "+ Contest" above to create one.'}
              </p>
            ) : (
              myCompetitions.map((comp) => (
                <div
                  key={comp.id}
                  className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/40 hover:bg-slate-50 space-y-3 transition-colors"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900">
                          {comp.title}
                        </span>
                        <span className="text-[10px] font-mono text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200">
                          {comp.code}
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                          {comp.competitionType === 'Quiz'
                            ? language === 'ta'
                              ? 'வினாடி வினா'
                              : language === 'si'
                              ? 'Quiz'
                              : 'Quiz'
                            : comp.competitionType === 'Exam'
                            ? language === 'ta'
                              ? 'பரீட்சை'
                              : language === 'si'
                              ? 'විභාගය'
                              : 'Exam'
                            : language === 'ta'
                            ? 'போட்டி'
                            : language === 'si'
                            ? 'තරඟය'
                            : 'Competition'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">{comp.category}</p>
                    </div>
                    <Badge
                      variant={
                        comp.status === 'ongoing' || comp.status === 'Registration Open'
                          ? 'emerald'
                          : comp.status === 'upcoming' || comp.status === 'Published'
                          ? 'blue'
                          : 'amber'
                      }
                      dot
                    >
                      {comp.status === 'Published'
                        ? language === 'ta'
                          ? 'பிரசுரிக்கப்பட்டது'
                          : language === 'si'
                          ? 'ප්‍රකාශිතයි'
                          : 'PUBLISHED'
                        : comp.status === 'Registration Open'
                        ? language === 'ta'
                          ? 'பதிவு திறந்துள்ளது'
                          : language === 'si'
                          ? 'ලියාපදිංචිය විවෘතයි'
                          : 'REGISTRATION OPEN'
                        : comp.status === 'ongoing'
                        ? language === 'ta'
                          ? 'நடைபெறுகிறது'
                          : language === 'si'
                          ? 'පැවැත්වෙමින් පවතී'
                          : 'ONGOING'
                        : comp.status === 'upcoming'
                        ? language === 'ta'
                          ? 'வரவிருக்கும்'
                          : language === 'si'
                          ? 'ඉදිරියේදී'
                          : 'UPCOMING'
                        : comp.status === 'Closed' || comp.status === 'completed'
                        ? language === 'ta'
                          ? 'முடிந்தது'
                          : language === 'si'
                          ? 'අවසන්'
                          : 'CLOSED'
                        : language === 'ta'
                        ? 'வரைவு'
                        : language === 'si'
                        ? 'කෙටුම්පත'
                        : 'DRAFT'}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-200/60 text-xs">
                    <div>
                      <span className="text-[10px] text-slate-400 block uppercase">
                        {language === 'ta'
                          ? 'நேரம் / கடைசித் தேதி'
                          : language === 'si'
                          ? 'කාලසටහන / අවසන් දිනය'
                          : 'Schedule / Deadline'}
                      </span>
                      <span className={`font-semibold ${comp.scheduleMode === 'open' ? 'text-emerald-700' : 'text-slate-700'}`}>
                        {comp.scheduleMode === 'open'
                          ? language === 'ta'
                            ? '🌐 எப்போது வேண்டுமானாலும்'
                            : language === 'si'
                            ? '🌐 ඕනෑම වේලාවක'
                            : '🌐 Open Anytime'
                          : comp.registrationEnd ||
                            comp.registrationDeadline ||
                            (language === 'ta'
                              ? 'நிர்ணயிக்கப்படவில்லை'
                              : language === 'si'
                              ? 'තීරණය කර නැත'
                              : 'TBD')}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block uppercase">
                        {language === 'ta' ? 'கால அளவு' : language === 'si' ? 'කාලසීමාව' : 'Duration'}
                      </span>
                      <span className="font-semibold text-slate-700">
                        {comp.hasTimeLimit === false || comp.duration === 0
                          ? language === 'ta'
                            ? '∞ வரம்பில்லை'
                            : language === 'si'
                            ? '∞ සීමාවක් නැත'
                            : '∞ No Limit'
                          : `${comp.duration || 60} ${
                              language === 'ta' ? 'நிமி' : language === 'si' ? 'මිනි' : 'mins'
                            }`}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block uppercase">
                        {language === 'ta' ? 'வினாக்கள்' : language === 'si' ? 'ප්‍රශ්න' : 'Questions'}
                      </span>
                      <span className="font-semibold text-slate-700">
                        {comp.questions?.length || 0}{' '}
                        {language === 'ta' ? 'உருப்படிகள்' : language === 'si' ? 'ක්' : 'items'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block uppercase">
                        {language === 'ta'
                          ? 'பதிவு செய்தவர்கள்'
                          : language === 'si'
                          ? 'ලියාපදිංචි සිසුන්'
                          : 'Enrolled Candidates'}
                      </span>
                      <span className="font-semibold text-slate-700">
                        {comp.enrolledCount}
                      </span>
                    </div>
                  </div>

                  {/* Actions for this specific competition */}
                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200/40">
                    <button
                      type="button"
                      onClick={() => openEditor((comp.competitionType as any) || 'Exam', 'questions', comp)}
                      className="px-2.5 py-1 text-[11px] font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-md border border-emerald-200 transition-colors"
                    >
                      {language === 'ta'
                        ? 'வினாத்தாள் ஸ்டுடியோ'
                        : language === 'si'
                        ? 'ප්‍රශ්න මැදිරිය'
                        : 'Paper Studio'}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditor((comp.competitionType as any) || 'Competition', 'details', comp)}
                      className="px-2.5 py-1 text-[11px] font-semibold text-blue-800 bg-blue-50 hover:bg-blue-100 rounded-md border border-blue-200 transition-colors"
                    >
                      {language === 'ta'
                        ? 'வினாத்தாளைத் திருத்து'
                        : language === 'si'
                        ? 'පත්‍රය සංස්කරණය කරන්න'
                        : 'Edit Paper'}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Col: Submissions Evaluation Queue */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600" />
              <h2 className="text-sm font-bold text-slate-900">
                {language === 'ta'
                  ? 'மதிப்பீட்டு வரிசை'
                  : language === 'si'
                  ? 'ඇගයීම් පෝලිම'
                  : 'Evaluation Queue'}
              </h2>
            </div>
            <span className="text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
              {pendingEvaluations.length}{' '}
              {language === 'ta' ? 'நிலுவையில்' : language === 'si' ? 'පොරොත්තු' : 'Pending'}
            </span>
          </div>

          <div className="space-y-3">
            {pendingEvaluations.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">
                {language === 'ta'
                  ? 'ஒதுக்கப்பட்ட அனைத்து மாணவர் சமர்ப்பிப்புகளும் முழுமையாக மதிப்பீடு செய்யப்பட்டு உறுதிப்படுத்தப்பட்டன.'
                  : language === 'si'
                  ? 'පවරා ඇති සියලුම සිසු ඉදිරිපත් කිරීම් සම්පූර්ණයෙන්ම ඇගයීමට ලක් කර අනුමත කර ඇත.'
                  : 'All assigned candidate submissions are fully evaluated and ratified.'}
              </p>
            ) : (
              pendingEvaluations.slice(0, 4).map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-lg border border-slate-200/80 bg-slate-50 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-800">
                      {item.studentName}
                    </span>
                    <Badge variant="amber">
                      {language === 'ta' ? 'மதிப்பாய்வு' : language === 'si' ? 'සමාලෝචනය' : 'Review'}
                    </Badge>
                  </div>

                  <div className="text-[11px] text-slate-600 bg-white p-2 rounded border border-slate-100">
                    <p className="font-medium text-slate-800">{item.competitionTitle}</p>
                    <p className="text-slate-500 mt-0.5 italic">
                      &quot;
                      {item.feedback ||
                        (language === 'ta'
                          ? 'நடுவர் மதிப்பீடு இறுதி ஒப்புதலுக்காகக் காத்திருக்கிறது.'
                          : language === 'si'
                          ? 'විනිශ්චය මණ්ඩලයේ අවසන් අනුමැතිය අපේක්ෂාවෙන් සිටී.'
                          : 'Jury evaluation pending final rubric ratification.')}
                      &quot;
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[11px] font-bold text-slate-700">
                      {language === 'ta'
                        ? 'வரைவு மதிப்பெண்'
                        : language === 'si'
                        ? 'කෙටුම්පත් ලකුණු'
                        : 'Draft Score'}
                      : {item.score}/{item.maxScore}
                    </span>
                    <button
                      onClick={() => onNavigate('Results')}
                      className="text-xs font-semibold text-blue-700 hover:text-blue-900"
                    >
                      {language === 'ta'
                        ? 'மதிப்பீட்டுப் படிவம் →'
                        : language === 'si'
                        ? 'ඇගයීම් ක්‍රමය →'
                        : 'Open Rubric →'}
                    </button>
                  </div>
                </div>
              ))
            )}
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
    </div>
  );
};

import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { Badge } from '../common/Badge';
import { Competition, QuestionItem } from '../../types';
import { APP_LOGO } from '../../assets/logo';
import { useApp } from '../../context/AppContext';
import { formatGradeLabel } from '../../lib/gradeUtils';
import {
  Trophy,
  Clock,
  Calendar,
  Award,
  BookOpen,
  FileQuestion,
  Check,
  ShieldCheck,
  Camera,
  Share2,
  Download,
  KeyRound,
  Loader2,
} from 'lucide-react';
import { ShareModal } from '../common/ShareModal';
import { VoiceTypingInput } from '../common/VoiceTypingInput';
import { exportCompetitionToPdf } from '../../utils/competitionPdfExport';

interface CompetitionPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  competition: Partial<Competition>;
  onPublish?: () => void;
  onSaveDraft?: () => void;
}

export const CompetitionPreviewModal: React.FC<CompetitionPreviewModalProps> = ({
  isOpen,
  onClose,
  competition,
  onPublish,
  onSaveDraft,
}) => {
  const { language, currentPortal, currentAuthUser } = useApp();
  const isSuperAdmin =
    currentPortal === 'super_admin' && currentAuthUser?.role === 'super_admin';

  const [showAnswerKey, setShowAnswerKey] = useState(true);
  const [userAnswers, setUserAnswers] = useState<Record<string, string>>({});
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [pdfExportingMode, setPdfExportingMode] = useState<'paper' | 'key' | null>(null);

  const tr = (en: string, ta: string, si: string) =>
    language === 'ta' ? ta : language === 'si' ? si : en;

  const handleDownloadPdf = async (includeAnswerKey: boolean) => {
    if (!isSuperAdmin || pdfExportingMode) return;
    setPdfExportingMode(includeAnswerKey ? 'key' : 'paper');
    try {
      await exportCompetitionToPdf(competition, {
        includeAnswerKey,
        uiLanguage: language,
        isSuperAdmin,
      });
    } catch (err) {
      console.error('Preview PDF export error:', err);
    } finally {
      setPdfExportingMode(null);
    }
  };

  const questions: QuestionItem[] = competition.questions || [];
  const totalMarks =
    competition.totalMarks ??
    questions.reduce((sum, q) => sum + (Number(q.marks) || 0), 0);
  const isUntimed = competition.hasTimeLimit === false || competition.duration === 0;
  const isOpenSched = competition.scheduleMode === 'open';
  const duration = isUntimed ? 0 : (competition.duration ?? 60);
  const entryFee =
    competition.entryType === 'Paid'
      ? `LKR ${competition.entryFee?.toLocaleString()}`
      : tr('Free Entry', 'இலவச அனுமதி', 'නොමිලේ ප්‍රවේශය');

  const localizeCompType = (t?: string) => {
    const val = (t || 'Quiz').toLowerCase();
    if (val === 'exam') return tr('Exam', 'பரீட்சை', 'විභාගය');
    if (val === 'competition') return tr('Competition', 'போட்டி', 'තරඟය');
    return tr('Quiz', 'வினாடி வினா', 'ප්‍රශ්නාවලිය');
  };

  const localizeStatus = (s?: string) => {
    const val = (s || 'Draft').toLowerCase();
    if (val === 'published' || val === 'open') return tr('Published', 'வெளியிடப்பட்டது', 'ප්‍රකාශිතයි');
    if (val === 'ongoing') return tr('Ongoing', 'நடைபெறுகிறது', 'ක්‍රියාත්මකයි');
    if (val === 'upcoming') return tr('Upcoming', 'வரவிருக்கிறது', 'ඉදිරියට');
    if (val === 'completed') return tr('Completed', 'முடிவடைந்தது', 'සම්පූර්ණයි');
    if (val === 'evaluation') return tr('Evaluation', 'மதிப்பீட்டில்', 'ඇගයීමේ');
    return tr('Draft', 'வரைவு', 'කෙටුම්පත');
  };

  const localizeQuestionType = (qType: string) => {
    switch (qType) {
      case 'multiple_choice':
        return tr('Multiple Choice', 'பல்தேர்வு வினா', 'බහුවරණ');
      case 'true_false':
        return tr('True / False', 'சரி / தவறு', 'සත්‍ය / අසත්‍ය');
      case 'short_answer':
        return tr('Short Answer', 'குறுகிய விடை', 'කෙටි පිළිතුර');
      case 'picture_question':
        return tr('Picture Question', 'பட வினா', 'රූපමය ප්‍රශ්නය');
      default:
        return qType.replace(/_/g, ' ');
    }
  };

  const handleSelectAnswer = (questionId: string, answer: string) => {
    setUserAnswers((prev) => ({
      ...prev,
      [questionId]: answer,
    }));
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={tr(
        'Competition & Assessment Preview',
        'போட்டி & வினாத்தாள் முன்னோட்டம்',
        'තරඟ සහ ඇගයීම් පෙරදසුන'
      )}
      subtitle={tr(
        'Interactive candidate perspective preview with live answer key validation',
        'நேரடி விடைக்குறிப்பு சரிபார்ப்புடன் கூடிய மாணவர் பார்வை முன்னோட்டம்',
        'සජීවී පිළිතුරු පරීක්ෂාව සහිත අපේක්ෂක දෘෂ්ටිකෝණ පෙරදසුන'
      )}
      maxWidthClass="max-w-4xl"
    >
      <div className="space-y-6">
        {/* Banner Card with Official Institutional Logo */}
        <div className="rounded-xl bg-gradient-to-r from-blue-900 via-slate-900 to-indigo-950 p-6 text-white shadow-md border border-blue-800/40">
          <div className="flex flex-col sm:flex-row sm:items-start gap-4 mb-4">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-white/10 p-2 backdrop-blur-md border border-white/20 shrink-0 flex items-center justify-center shadow-lg">
              <img
                src={APP_LOGO}
                alt="HNC Competition Logo"
                className="w-full h-full object-contain filter drop-shadow"
                referrerPolicy="no-referrer"
              />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-1 text-xs font-bold uppercase tracking-wider rounded-md bg-blue-500/30 text-blue-200 border border-blue-400/30">
                    {localizeCompType(competition.competitionType)}
                  </span>
                  <span className="px-2.5 py-1 text-xs font-semibold rounded-md bg-white/10 text-white border border-white/15">
                    {competition.category || tr('Mathematics', 'கணிதம்', 'ගණිතය')}
                  </span>
                  <span className="px-2.5 py-1 text-xs font-semibold rounded-md bg-amber-500/20 text-amber-200 border border-amber-400/30">
                    {formatGradeLabel(competition.grade || 'Open', language)}
                  </span>
                  <span className="px-2.5 py-1 text-xs font-semibold rounded-md bg-emerald-500/20 text-emerald-200 border border-emerald-400/30">
                    {competition.language || tr('English', 'ஆங்கிலம்', 'ඉංග්‍රීසි')}
                  </span>
                  {(typeof competition.requireCameraVerification === 'boolean'
                    ? competition.requireCameraVerification
                    : competition.competitionType === 'Exam') ? (
                    <span className="px-2.5 py-1 text-xs font-semibold rounded-md bg-purple-500/30 text-purple-200 border border-purple-400/40 flex items-center gap-1">
                      <Camera className="w-3 h-3" />
                      <span>{tr('Camera ID Required', 'கெமரா சரிபார்ப்பு அவசியம்', 'කැමරා හැඳුනුම්පත අවශ්‍යයි')}</span>
                    </span>
                  ) : (
                    <span className="px-2.5 py-1 text-xs font-semibold rounded-md bg-slate-500/20 text-slate-300 border border-slate-400/30 flex items-center gap-1">
                      <span>{tr('Online Assessment', 'ஆன்லைன் மதிப்பீடு', 'මාර්ගගත ඇගයීම')}</span>
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold px-3 py-1 rounded-full bg-white/15 text-white border border-white/20">
                    {entryFee}
                  </span>
                </div>
              </div>

              <h2 className="text-xl md:text-2xl font-bold text-white mb-2 tracking-tight">
                {competition.title || tr('Untitled Assessment Challenge', 'தலைப்பிடப்படாத போட்டி', 'නම් නොකළ ඇගයීම් තරඟය')}
              </h2>

              <p className="text-xs md:text-sm text-slate-300 leading-relaxed max-w-3xl">
                {competition.description ||
                  tr(
                    'Comprehensive evaluation covering foundational theories and advanced problem solving.',
                    'அடிப்படைக் கோட்பாடுகள் மற்றும் உயர்நிலை சிக்கல் தீர்க்கும் திறன்களை மதிப்பிடும் விரிவான தேர்வு.',
                    'මූලික සිද්ධාන්ත සහ උසස් ගැටළු විසඳීම ආවරණය වන පුළුල් ඇගයීම.'
                  )}
              </p>
            </div>
          </div>

          {/* Key Metrics Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-white/10 text-xs">
            <div className="flex items-center gap-2 text-slate-200">
              <Clock className="w-4 h-4 text-blue-400 shrink-0" />
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">
                  {tr('Duration', 'கால அளவு', 'කාලසීමාව')}
                </span>
                <span className="font-semibold">
                  {isUntimed
                    ? tr('No Time Limit (Untimed)', 'நேர வரம்பற்றது', 'කාල සීමාවක් නැත')
                    : `${duration} ${tr('Minutes', 'நிமிடங்கள்', 'මිනිත්තු')}`}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 text-slate-200">
              <BookOpen className="w-4 h-4 text-amber-400 shrink-0" />
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">
                  {tr('Questions', 'வினாக்கள்', 'ප්‍රශ්න')}
                </span>
                <span className="font-semibold">
                  {questions.length} {tr('Items', 'வினாக்கள்', 'අයිතම')}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 text-slate-200">
              <Award className="w-4 h-4 text-emerald-400 shrink-0" />
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">
                  {tr('Total Marks', 'மொத்த புள்ளிகள்', 'මුළු ලකුණු')}
                </span>
                <span className="font-semibold">
                  {totalMarks} {tr('Points', 'புள்ளிகள்', 'ලකුණු')}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 text-slate-200">
              <Calendar className="w-4 h-4 text-purple-400 shrink-0" />
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">
                  {tr('Assessment Window', 'தேர்வு நேரம்', 'ඇගයීම් කාලසීමාව')}
                </span>
                <span className="font-semibold">
                  {isOpenSched
                    ? `🌐 ${tr('Open Anytime', 'எப்போதும் திறந்திருக்கும்', 'ඕනෑම වේලාවක විවෘතයි')}`
                    : competition.competitionStart || tr('TBD', 'அறிவிக்கப்படும்', 'තීරණය කිරීමට ඇත')}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Schedule & Prize Highlights */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          {/* Schedule */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <h4 className="font-bold text-slate-900 flex items-center gap-1.5 text-sm">
              <Calendar className="w-4 h-4 text-blue-700" />
              <span>{tr('Official Timelines', 'அதிகாரப்பூர்வ கால அட்டவணை', 'නිල කාලසටහන')}</span>
            </h4>
            <div className="space-y-1.5 text-slate-600">
              <div className="flex justify-between py-1 border-b border-slate-200/60">
                <span className="text-slate-500">{tr('Registration Period:', 'பதிவுக் காலம்:', 'ලියාපදිංචි කාලය:')}</span>
                <span className="font-semibold text-slate-800">
                  {isOpenSched
                    ? tr('Open Anytime (No Deadline)', 'எப்போதும் திறந்திருக்கும் (காலக்கெடு இல்லை)', 'ඕනෑම වේලාවක විවෘතයි')
                    : `${competition.registrationStart || '—'} ${tr('to', 'முதல்', 'සිට')} ${competition.registrationEnd || '—'}`}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200/60">
                <span className="text-slate-500">{tr('Assessment Window:', 'பரீட்சைக் காலம்:', 'ඇගයීම් කාලය:')}</span>
                <span className="font-semibold text-slate-800 text-right">
                  {isOpenSched
                    ? tr('Available Anytime (Open Schedule)', 'எப்போதும் பங்கேற்கலாம் (திறந்த அட்டவணை)', 'ඕනෑම වේලාවක සහභාගී විය හැක')
                    : `${competition.competitionStart || '—'} ${competition.competitionStartTime ? `(${competition.competitionStartTime})` : ''} ${tr('to', 'முதல்', 'සිට')} ${competition.competitionEnd || '—'} ${competition.competitionEndTime ? `(${competition.competitionEndTime})` : ''}`}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-500">{tr('Status:', 'நிலை:', 'තත්ත්වය:')}</span>
                <Badge variant={competition.status === 'Draft' ? 'neutral' : 'success'}>
                  {localizeStatus(competition.status)}
                </Badge>
              </div>
            </div>
          </div>

          {/* Prizes */}
          <div className="p-4 rounded-xl bg-amber-50/50 border border-amber-200/80 space-y-2">
            <h4 className="font-bold text-amber-950 flex items-center gap-1.5 text-sm">
              <Trophy className="w-4 h-4 text-amber-600" />
              <span>{tr('Prizes & Accolades', 'பரிசுகள் & விருதுகள்', 'ත්‍යාග සහ සම්මාන')}</span>
            </h4>
            {competition.prizesEnabled ? (
              <div className="space-y-1.5 text-amber-900">
                <div className="flex justify-between py-0.5">
                  <span className="font-medium text-amber-800">🥇 {tr('1st Place:', '1ஆம் இடம்:', '1 වන ස්ථානය:')}</span>
                  <span className="font-bold text-right">{competition.prizeDetails?.firstPrize || tr('N/A', 'இல்லை', 'අදාළ නැත')}</span>
                </div>
                <div className="flex justify-between py-0.5">
                  <span className="font-medium text-amber-800">🥈 {tr('2nd Place:', '2ஆம் இடம்:', '2 වන ස්ථානය:')}</span>
                  <span className="font-bold text-right">{competition.prizeDetails?.secondPrize || tr('N/A', 'இல்லை', 'අදාළ නැත')}</span>
                </div>
                <div className="flex justify-between py-0.5">
                  <span className="font-medium text-amber-800">🥉 {tr('3rd Place:', '3ஆம் இடம்:', '3 වන ස්ථානය:')}</span>
                  <span className="font-bold text-right">{competition.prizeDetails?.thirdPrize || tr('N/A', 'இல்லை', 'අදාළ නැත')}</span>
                </div>
                {competition.prizeDetails?.participationCertificate && (
                  <div className="flex justify-between py-0.5 pt-1 border-t border-amber-200 text-[11px] text-amber-800">
                    <span>{tr('Participation:', 'பங்கேற்பு:', 'සහභාගීත්වය:')}</span>
                    <span className="font-semibold">{competition.prizeDetails.participationCertificate}</span>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-slate-500 italic py-2">
                {tr(
                  'Prizes are disabled for this challenge.',
                  'இந்தப் போட்டிக்கு பரிசுகள் முடக்கப்பட்டுள்ளன.',
                  'මෙම අභියෝගය සඳහා ත්‍යාග අක්‍රිය කර ඇත.'
                )}
              </p>
            )}
          </div>
        </div>

        {/* Paper & Questions Section */}
        <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-xs">
          {/* Header of paper */}
          <div className="bg-slate-100/90 px-6 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <FileQuestion className="w-5 h-5 text-blue-700" />
              <h3 className="font-bold text-slate-900 text-sm">
                {tr('Examination Question Paper Preview', 'வினாத்தாள் முன்னோட்டம்', 'විභාග ප්‍රශ්න පත්‍ර පෙරදසුන')}
              </h3>
              <span className="text-xs text-slate-500">
                ({questions.length} {tr('Questions', 'வினாக்கள்', 'ප්‍රශ්න')} • {totalMarks} {tr('Total Marks', 'மொத்த புள்ளிகள்', 'මුළු ලකුණු')})
              </span>
            </div>

            {/* Answer Key Toggle */}
            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold text-slate-700 flex items-center gap-2 cursor-pointer bg-white px-3 py-1.5 rounded-lg border border-slate-300 shadow-2xs hover:bg-slate-50">
                <input
                  type="checkbox"
                  checked={showAnswerKey}
                  onChange={(e) => setShowAnswerKey(e.target.checked)}
                  className="rounded text-blue-700 focus:ring-blue-500 h-4 w-4"
                />
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>{tr('Show Admin Answer Key', 'நிர்வாக விடைக்குறிப்பைக் காட்டு', 'පරිපාලක පිළිතුරු පත්‍රය පෙන්වන්න')}</span>
              </label>
            </div>
          </div>

          {/* Question List */}
          <div className="p-6 space-y-6">
            {questions.length === 0 ? (
              <div className="text-center py-10 text-slate-400">
                <FileQuestion className="w-10 h-10 mx-auto mb-2 text-slate-300" />
                <p className="text-sm font-medium">
                  {tr('No questions have been added yet.', 'இதுவரை வினாக்கள் எதுவும் சேர்க்கப்படவில்லை.', 'තවමත් ප්‍රශ්න එකතු කර නොමැත.')}
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  {tr(
                    'Use the Question Builder tab in the editor to add questions.',
                    'வினாக்களைச் சேர்க்க வினா உருவாக்கி தாவலைப் பயன்படுத்தவும்.',
                    'ප්‍රශ්න එකතු කිරීමට සංස්කාරකයේ ප්‍රශ්න සැකසීමේ පටිත්ත භාවිතා කරන්න.'
                  )}
                </p>
              </div>
            ) : (
              questions.map((q, idx) => {
                const isSelected = (val: string) => userAnswers[q.id] === val;
                const isCorrect = (val: string) =>
                  showAnswerKey && q.correctAnswer && q.correctAnswer.trim().toLowerCase() === val.trim().toLowerCase();

                return (
                  <div
                    key={q.id || idx}
                    className="p-5 rounded-xl border border-slate-200 bg-white hover:border-slate-300 transition-colors shadow-2xs space-y-3"
                  >
                    {/* Question Header */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <span className="w-7 h-7 rounded-full bg-blue-100 text-blue-900 font-bold text-xs flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <Badge variant="neutral" className="text-[11px] uppercase tracking-wide">
                          {localizeQuestionType(q.type)}
                        </Badge>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold px-2.5 py-1 rounded bg-slate-100 text-slate-700 border border-slate-200">
                          {q.marks || 1}{' '}
                          {q.marks === 1
                            ? tr('Mark', 'புள்ளி', 'ලකුණ')
                            : tr('Marks', 'புள்ளிகள்', 'ලකුණු')}
                        </span>
                      </div>
                    </div>

                    {/* Question Text */}
                    <p className="text-sm font-semibold text-slate-900 leading-relaxed pl-9">
                      {q.questionText}
                    </p>

                    {/* Image if Picture Question or Image URL exists */}
                    {(q.imageUrl || q.type === 'picture_question') && (
                      <div className="pl-9 pt-1">
                        {q.imageUrl ? (
                          <div className="max-w-md rounded-lg overflow-hidden border border-slate-200 bg-slate-50">
                            <img
                              src={q.imageUrl}
                              alt={tr(`Question ${idx + 1} reference`, `வினா ${idx + 1} படம்`, `ප්‍රශ්න ${idx + 1} රූපය`)}
                              className="w-full max-h-64 object-contain"
                              referrerPolicy="no-referrer"
                            />
                          </div>
                        ) : (
                          <div className="p-4 rounded-lg border border-dashed border-slate-300 bg-slate-50 text-center text-xs text-slate-400">
                            [{tr('Picture Question Image Placeholder', 'பட வினாவிற்கான படம்', 'රූපමය ප්‍රශ්න රූපය')}]
                          </div>
                        )}
                      </div>
                    )}

                    {/* Options / Input Body */}
                    <div className="pl-9 pt-1 space-y-2">
                      {/* Multiple Choice & Picture Question with Options */}
                      {(q.type === 'multiple_choice' || (q.type === 'picture_question' && q.options && q.options.length > 0)) && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {(q.options || []).map((opt, optIdx) => {
                            const correct = isCorrect(opt);
                            const selected = isSelected(opt);
                            return (
                              <button
                                key={optIdx}
                                type="button"
                                onClick={() => handleSelectAnswer(q.id, opt)}
                                className={`text-left p-3 rounded-lg border text-xs flex items-center justify-between transition-all ${
                                  correct
                                    ? 'bg-emerald-50 border-emerald-400 text-emerald-950 font-semibold ring-1 ring-emerald-400'
                                    : selected
                                    ? 'bg-blue-50 border-blue-400 text-blue-950 font-medium'
                                    : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
                                }`}
                              >
                                <span className="flex items-center gap-2">
                                  <span className="w-5 h-5 rounded-full border border-slate-300 text-[10px] font-bold text-slate-600 flex items-center justify-center shrink-0">
                                    {String.fromCharCode(65 + optIdx)}
                                  </span>
                                  <span>{opt}</span>
                                </span>
                                {correct && (
                                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded flex items-center gap-1">
                                    <Check className="w-3 h-3" /> {tr('Correct', 'சரி', 'නිවැරදියි')}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {/* True / False */}
                      {q.type === 'true_false' && (
                        <div className="flex gap-3">
                          {['True', 'False'].map((tfVal) => {
                            const correct = isCorrect(tfVal);
                            const selected = isSelected(tfVal);
                            const tfLabel =
                              tfVal === 'True'
                                ? tr('True', 'சரி', 'සත්‍ය')
                                : tr('False', 'தவறு', 'අසත්‍ය');
                            return (
                              <button
                                key={tfVal}
                                type="button"
                                onClick={() => handleSelectAnswer(q.id, tfVal)}
                                className={`px-5 py-2 rounded-lg border text-xs font-semibold flex items-center gap-2 transition-all ${
                                  correct
                                    ? 'bg-emerald-50 border-emerald-400 text-emerald-950 ring-1 ring-emerald-400'
                                    : selected
                                    ? 'bg-blue-50 border-blue-400 text-blue-950'
                                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                                }`}
                              >
                                <span>{tfLabel}</span>
                                {correct && <Check className="w-3.5 h-3.5 text-emerald-600" />}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {/* Short Answer with Voice Typing */}
                      {q.type === 'short_answer' && (
                        <div className="space-y-2 max-w-lg">
                          <VoiceTypingInput
                            id={`preview-short-${q.id}`}
                            value={userAnswers[q.id] || ''}
                            onChange={(val) => handleSelectAnswer(q.id, val)}
                            placeholder={tr(
                              'Type short answer or click Voice Type...',
                              'குறுகிய விடையைத் தட்டச்சு செய்க அல்லது குரல் மூலம் உள்ளிடுக...',
                              'කෙටි පිළිතුර ටයිප් කරන්න හෝ හඬින් ඇතුළත් කරන්න...'
                            )}
                          />
                          {showAnswerKey && q.correctAnswer && (
                            <div className="text-xs bg-emerald-50 text-emerald-900 border border-emerald-200 p-2 rounded-lg flex items-center gap-2">
                              <span className="font-bold">
                                {tr('Correct Expected Answer:', 'சரியான எதிர்பார்க்கப்படும் விடை:', 'අපේක්ෂිත නිවැරදි පිළිතුර:')}
                              </span>
                              <span className="font-mono">{q.correctAnswer}</span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Modal Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors"
          >
            {tr('Close Preview', 'முன்னோட்டத்தை மூடுக', 'පෙරදසුන වසන්න')}
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {isSuperAdmin && (
              <>
                <button
                  type="button"
                  disabled={pdfExportingMode !== null}
                  onClick={() => handleDownloadPdf(false)}
                  className="px-3.5 py-2 text-xs font-bold rounded-lg border border-indigo-200 text-indigo-800 bg-indigo-50 hover:bg-indigo-100 transition-colors shadow-2xs flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  title={tr(
                    'Super Admin Only: Download Question Paper PDF',
                    'சூப்பர் அட்மின் மட்டும்: வினாத்தாள் PDF பதிவிறக்கு',
                    'ප්‍රධාන පරිපාලක පමණයි: ප්‍රශ්න පත්‍ර PDF බාගන්න'
                  )}
                >
                  {pdfExportingMode === 'paper' ? (
                    <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
                  ) : (
                    <Download className="w-4 h-4 text-indigo-600" />
                  )}
                  <span>{tr('Question Paper PDF', 'வினாத்தாள் PDF', 'ප්‍රශ්න පත්‍ර PDF')}</span>
                </button>

                <button
                  type="button"
                  disabled={pdfExportingMode !== null}
                  onClick={() => handleDownloadPdf(true)}
                  className="px-3.5 py-2 text-xs font-bold rounded-lg border border-emerald-200 text-emerald-800 bg-emerald-50 hover:bg-emerald-100 transition-colors shadow-2xs flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  title={tr(
                    'Super Admin Only: Download Answer Key PDF',
                    'சூப்பர் அட்மின் மட்டும்: விடைக்குறிப்பு PDF பதிவிறக்கு',
                    'ප්‍රධාන පරිපාලක පමණයි: පිළිතුරු පත්‍ර PDF බාගන්න'
                  )}
                >
                  {pdfExportingMode === 'key' ? (
                    <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
                  ) : (
                    <KeyRound className="w-4 h-4 text-emerald-600" />
                  )}
                  <span>{tr('Answer Key PDF', 'விடைக்குறிப்பு PDF', 'පිළිතුරු PDF')}</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setIsShareOpen(true)}
              className="px-3.5 py-2 text-xs font-bold rounded-lg border border-blue-200 text-blue-700 bg-blue-50 hover:bg-blue-100 transition-colors shadow-2xs flex items-center gap-1.5"
              title={tr('Share Competition Link', 'போட்டி இணைப்பைப் பகிர்', 'තරඟ සබැඳිය බෙදාගන්න')}
            >
              <Share2 className="w-4 h-4 text-blue-600" />
              <span>{tr('Share Link', 'இணைப்பைப் பகிர்', 'සබැඳිය බෙදාගන්න')}</span>
            </button>

            {onSaveDraft && (
              <button
                type="button"
                onClick={() => {
                  onSaveDraft();
                  onClose();
                }}
                className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 text-slate-700 bg-white hover:bg-slate-50 transition-colors shadow-2xs"
              >
                {tr('Save as Draft', 'வரைவாகச் சேமி', 'කෙටුම්පතක් ලෙස සුරකින්න')}
              </button>
            )}

            {onPublish && (
              <button
                type="button"
                onClick={() => {
                  onPublish();
                  onClose();
                }}
                className="px-4 py-2 text-xs font-bold rounded-lg bg-blue-700 text-white hover:bg-blue-800 transition-colors shadow-xs flex items-center gap-2"
              >
                <img
                  src={APP_LOGO}
                  alt="HNC Logo"
                  className="w-4 h-4 object-contain filter brightness-0 invert"
                  referrerPolicy="no-referrer"
                />
                <span>{tr('Publish Competition', 'போட்டியை வெளியிடுக', 'තරඟය ප්‍රකාශයට පත් කරන්න')}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Share Modal */}
      {isShareOpen && (
        <ShareModal
          isOpen={isShareOpen}
          onClose={() => setIsShareOpen(false)}
          competition={competition}
        />
      )}
    </Modal>
  );
};


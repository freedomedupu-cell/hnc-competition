import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Modal } from '../common/Modal';
import { Badge } from '../common/Badge';
import { APP_LOGO } from '../../assets/logo';
import {
  Competition,
  CompetitionCategory,
  CompetitionStatus,
  CompetitionType,
  QuestionItem,
  QuestionType,
  SupportedLanguage,
} from '../../types';
import { SRI_LANKA_25_DISTRICTS, PROVINCES_OF_SRI_LANKA, StudyGamingMode } from '../../data/sriLankaDistricts';
import {
  Trophy,
  Plus,
  Trash2,
  MoveUp,
  MoveDown,
  Image as ImageIcon,
  CheckCircle2,
  Calendar,
  Clock,
  Award,
  BookOpen,
  FileQuestion,
  Eye,
  Sparkles,
  Upload,
  AlertCircle,
  HelpCircle,
  Check,
  Languages,
  Copy,
  ArrowRight,
  Layers,
  Settings2,
  Sliders,
  FileSpreadsheet,
  Camera,
  Video,
  ShieldCheck,
  Shield,
  Zap,
  RefreshCw,
  Save,
  Globe,
  Infinity as InfinityIcon,
  Download,
  KeyRound,
  Loader2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CompetitionPreviewModal } from './CompetitionPreviewModal';
import { BulkQuestionImportModal } from './BulkQuestionImportModal';
import { SriLankanAiExamGeneratorModal } from './SriLankanAiExamGeneratorModal';
import { getSampleQuestionsForCategory } from '../../data/questionPool';
import { exportCompetitionToPdf } from '../../utils/competitionPdfExport';

interface QuestionEditorCardProps {
  q: QuestionItem;
  idx: number;
  totalQuestions: number;
  appLanguage: 'ta' | 'si' | 'en';
  onUpdateQuestion: (id: string, updates: Partial<QuestionItem>) => void;
  onDeleteQuestion: (id: string) => void;
  onMoveQuestion: (index: number, direction: 'up' | 'down') => void;
  onDuplicateQuestion: (q: QuestionItem) => void;
  onImageUpload: (qId: string, file: File) => void;
}

const QuestionEditorCard = React.memo<QuestionEditorCardProps>(({
  q,
  idx,
  totalQuestions,
  appLanguage,
  onUpdateQuestion,
  onDeleteQuestion,
  onMoveQuestion,
  onDuplicateQuestion,
  onImageUpload,
}) => {
  const qt = (ta: string, si: string, en: string) =>
    appLanguage === 'ta' ? ta : appLanguage === 'si' ? si : en;
  const qTypeLabel =
    q.type === 'multiple_choice'
      ? qt('பல்தேர்வு வினா', 'බහුවරණ ප්‍රශ්නය', 'MULTIPLE CHOICE')
      : q.type === 'true_false'
      ? qt('சரி / தவறு', 'සත්‍ය / අසත්‍ය', 'TRUE / FALSE')
      : q.type === 'short_answer'
      ? qt('குறுகிய விடை', 'කෙටි පිළිතුර', 'SHORT ANSWER')
      : qt('பட வினா', 'රූප ප්‍රශ්නය', 'PICTURE QUESTION');

  return (
    <div
      key={q.id}
      className="rounded-xl border border-slate-200 bg-white p-4 space-y-3 shadow-2xs hover:border-slate-300 transition-colors"
    >
      {/* Question Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-900 font-bold text-xs flex items-center justify-center">
            {idx + 1}
          </span>
          <Badge variant="neutral" className="text-[10px] uppercase font-bold tracking-wider">
            {qTypeLabel}
          </Badge>
          <span className="text-slate-400 text-xs">|</span>
          <div className="flex items-center gap-1">
            <label className="text-[11px] font-semibold text-slate-600">{qt('புள்ளிகள்:', 'ලකුණු:', 'Marks:')}</label>
            <input
              type="number"
              min={1}
              max={100}
              value={q.marks}
              onChange={(e) => onUpdateQuestion(q.id, { marks: Number(e.target.value) })}
              className="w-14 px-2 py-0.5 border border-slate-200 rounded text-center font-bold text-slate-900"
            />
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onMoveQuestion(idx, 'up')}
            disabled={idx === 0}
            title={qt('மேலே நகர்த்துக', 'ඉහළට ගෙන යන්න', 'Move Up')}
            className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-100 rounded"
          >
            <MoveUp className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onMoveQuestion(idx, 'down')}
            disabled={idx === totalQuestions - 1}
            title={qt('கீழே நகர்த்துக', 'පහළට ගෙන යන්න', 'Move Down')}
            className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-100 rounded"
          >
            <MoveDown className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onDuplicateQuestion(q)}
            title={qt('வினாவை நகலெடுக்க', 'ප්‍රශ්නය පිටපත් කරන්න', 'Duplicate Question')}
            className="p-1 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded"
          >
            <Copy className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onDeleteQuestion(q.id)}
            title={qt('வினாவை நீக்குக', 'ප්‍රශ්නය මකන්න', 'Delete Question')}
            className="p-1 text-red-500 hover:text-red-700 hover:bg-red-50 rounded ml-1"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Question Prompt */}
      <div>
        <input
          type="text"
          placeholder={qt('வினா உரையை உள்ளிடவும்...', 'ප්‍රශ්නයේ පෙළ ඇතුළත් කරන්න...', 'Enter the question text / prompt...')}
          value={q.questionText}
          onChange={(e) => onUpdateQuestion(q.id, { questionText: e.target.value })}
          className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* Picture Question image upload / url */}
      {(q.type === 'picture_question' || q.imageUrl) && (
        <div className="p-3 rounded-lg border border-slate-200 bg-slate-50 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-700 flex items-center gap-1">
              <ImageIcon className="w-3.5 h-3.5 text-blue-700" />
              <span>{qt('வினா வரைபடம் / பட குறிப்பு', 'ප්‍රශ්න රූප සටහන / පින්තූරය', 'Question Diagram / Picture Reference')}</span>
            </span>
            <label className="text-[11px] font-semibold text-blue-700 hover:text-blue-800 cursor-pointer flex items-center gap-1">
              <Upload className="w-3.5 h-3.5" /> {qt('கோப்பைப் பதிவேற்றுக', 'ගොනුව උඩුගත කරන්න', 'Upload File')}
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    onImageUpload(q.id, e.target.files[0]);
                  }
                }}
              />
            </label>
          </div>

          <input
            type="url"
            placeholder={qt('அல்லது படத்தின் URL-ஐ உள்ளிடவும் (https://...)', 'හෝ රූප URL ඇතුළත් කරන්න (https://...)', 'Or enter image URL (https://...)')}
            value={q.imageUrl || ''}
            onChange={(e) => onUpdateQuestion(q.id, { imageUrl: e.target.value })}
            className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
          />

          {q.imageUrl && (
            <div className="mt-2 max-w-xs rounded-lg overflow-hidden border border-slate-200">
              <img
                src={q.imageUrl}
                alt={qt('முன்னோட்டம்', 'පෙරදසුන', 'Preview')}
                className="w-full h-32 object-contain bg-slate-900/5"
                referrerPolicy="no-referrer"
              />
            </div>
          )}
        </div>
      )}

      {/* Multiple Choice Options Builder */}
      {(q.type === 'multiple_choice' || q.type === 'picture_question') && (
        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-600">
              {qt('தெரிவுகள் (சரியான விடைக்குரிய வட்டத்தைத் தேர்ந்தெடுக்கவும்):', 'විකල්ප (නිවැරදි පිළිතුරට අදාළ බොත්තම තෝරන්න):', 'Options (Select the radio button corresponding to the correct answer):')}
            </span>
            <button
              type="button"
              onClick={() => {
                const curOptions = q.options || [];
                onUpdateQuestion(q.id, {
                  options: [...curOptions, `${qt('தெரிவு', 'විකල්පය', 'Option')} ${String.fromCharCode(65 + curOptions.length)}`],
                });
              }}
              className="text-[11px] font-semibold text-blue-700 hover:text-blue-800 flex items-center gap-1"
            >
              <Plus className="w-3 h-3" /> {qt('தெரிவு சேர்க்க', 'විකල්පයක් එක් කරන්න', 'Add Option')}
            </button>
          </div>

          <div className="space-y-1.5">
            {(q.options || []).map((opt, optIdx) => {
              const isCorrect = q.correctAnswer === opt;
              return (
                <div key={optIdx} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name={`correct-${q.id}`}
                    checked={isCorrect}
                    onChange={() => onUpdateQuestion(q.id, { correctAnswer: opt })}
                    className="text-emerald-600 focus:ring-emerald-500 h-4 w-4"
                    title={qt('சரியான விடையாகக் குறிக்கவும்', 'නිවැරදි පිළිතුර ලෙස සලකුණු කරන්න', 'Mark as correct answer')}
                  />
                  <span className="w-5 text-[11px] font-bold text-slate-500 text-center">
                    {String.fromCharCode(65 + optIdx)}.
                  </span>
                  <input
                    type="text"
                    value={opt}
                    onChange={(e) => {
                      const nextOptions = [...(q.options || [])];
                      nextOptions[optIdx] = e.target.value;
                      const updates: Partial<QuestionItem> = { options: nextOptions };
                      if (isCorrect) updates.correctAnswer = e.target.value;
                      onUpdateQuestion(q.id, updates);
                    }}
                    className={`flex-1 px-2.5 py-1.5 rounded border text-xs ${
                      isCorrect
                        ? 'border-emerald-400 bg-emerald-50/40 text-emerald-950 font-medium'
                        : 'border-slate-200 bg-white text-slate-800'
                    }`}
                  />
                  {(q.options || []).length > 2 && (
                    <button
                      type="button"
                      onClick={() => {
                        const nextOptions = (q.options || []).filter((_, i) => i !== optIdx);
                        const updates: Partial<QuestionItem> = { options: nextOptions };
                        if (isCorrect) updates.correctAnswer = nextOptions[0] || '';
                        onUpdateQuestion(q.id, updates);
                      }}
                      className="text-slate-400 hover:text-red-600 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* True / False Options */}
      {q.type === 'true_false' && (
        <div className="pt-1">
          <span className="text-[11px] font-semibold text-slate-600 block mb-1.5">
            {qt('சரியான விடை:', 'නිවැරදි පිළිතුර:', 'Correct Answer:')}
          </span>
          <div className="flex gap-4">
            {['True', 'False'].map((tfVal) => {
              const normAns = (q.correctAnswer || '').toLowerCase().trim();
              const isSelected =
                tfVal === 'True'
                  ? normAns === 'true' || normAns.includes('true') || normAns.includes('சரி') || normAns === 'a' || normAns === '1'
                  : normAns === 'false' || normAns.includes('false') || normAns.includes('தவறு') || normAns === 'b' || normAns === '2';

              return (
                <label
                  key={tfVal}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg border text-xs cursor-pointer font-semibold transition-all ${
                    isSelected
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-950 ring-1 ring-emerald-500'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="radio"
                    name={`tf-${q.id}`}
                    checked={isSelected}
                    onChange={() => onUpdateQuestion(q.id, { correctAnswer: tfVal, options: ['True', 'False'] })}
                    className="text-emerald-600 focus:ring-emerald-500 h-3.5 w-3.5"
                  />
                  <span>{tfVal === 'True' ? qt('சரி', 'සත්‍ය', 'True') : qt('தவறு', 'අසත්‍ය', 'False')}</span>
                </label>
              );
            })}
          </div>
        </div>
      )}

      {/* Short Answer */}
      {q.type === 'short_answer' && (
        <div className="pt-1 space-y-1">
          <label className="text-[11px] font-semibold text-slate-700 block">
            {qt('எதிர்பார்க்கப்படும் சரியான விடை / முக்கியச் சொல்:', 'අපේක්ෂිත පිළිතුර / මූල පදය:', 'Expected Candidate Answer / Keyword:')}
          </label>
          <input
            type="text"
            placeholder={qt('எ.கா. 42 அல்லது ஒளித்தொகுப்பு', 'උදා: 42 හෝ ප්‍රභාසංශ්ලේෂණය', 'e.g. 42 or Photosynthesis')}
            value={q.correctAnswer}
            onChange={(e) => onUpdateQuestion(q.id, { correctAnswer: e.target.value })}
            className="w-full max-w-md px-3 py-1.5 border border-slate-200 rounded text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      )}
    </div>
  );
});

interface CompetitionEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialCompetition?: Competition | null;
  initialType?: CompetitionType;
  initialTab?: 'details' | 'schedule' | 'prizes' | 'questions';
  onSave: (comp: Partial<Competition> & { title: string }) => Promise<void>;
}

export const CompetitionEditorModal: React.FC<CompetitionEditorModalProps> = ({
  isOpen,
  onClose,
  initialCompetition,
  initialType,
  initialTab,
  onSave,
}) => {
  const { language: currentAppLanguage, currentAdmin, currentPortal, currentAuthUser } = useApp();
  const isSuperAdmin =
    currentPortal === 'super_admin' && currentAuthUser?.role === 'super_admin';
  const tr = (ta: string, si: string, en: string) =>
    currentAppLanguage === 'ta' ? ta : currentAppLanguage === 'si' ? si : en;

  const [activeTab, setActiveTab] = useState<'details' | 'schedule' | 'prizes' | 'questions'>(initialTab || 'details');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [pdfExportingMode, setPdfExportingMode] = useState<'paper' | 'key' | null>(null);

  // General fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [competitionType, setCompetitionType] = useState<CompetitionType>('Competition');
  const [category, setCategory] = useState<CompetitionCategory>('Mathematics');
  const [grade, setGrade] = useState('Grade 10');
  const [language, setLanguage] = useState<SupportedLanguage>('English');
  const [duration, setDuration] = useState<number>(60);
  const [hasTimeLimit, setHasTimeLimit] = useState<boolean>(true);
  const [scheduleMode, setScheduleMode] = useState<'scheduled' | 'open'>('scheduled');
  const [requireCameraVerification, setRequireCameraVerification] = useState<boolean>(false);
  const [requireVideoVerification, setRequireVideoVerification] = useState<boolean>(false);
  const [membershipRequired, setMembershipRequired] = useState<boolean>(false);
  const [district, setDistrict] = useState<string>('All Island');
  const [scope, setScope] = useState<'all_island' | 'district' | 'province'>('all_island');
  const [gamingMode, setGamingMode] = useState<StudyGamingMode | 'standard'>('standard');

  // Schedule & Entry
  const [entryType, setEntryType] = useState<'Free' | 'Paid'>('Free');
  const [entryFee, setEntryFee] = useState<number>(0);
  const [registrationStart, setRegistrationStart] = useState('');
  const [registrationEnd, setRegistrationEnd] = useState('');
  const [competitionStart, setCompetitionStart] = useState('');
  const [competitionEnd, setCompetitionEnd] = useState('');
  const [competitionStartTime, setCompetitionStartTime] = useState('09:00');
  const [competitionEndTime, setCompetitionEndTime] = useState('23:59');

  // Prizes
  const [prizesEnabled, setPrizesEnabled] = useState(true);
  const [firstPrize, setFirstPrize] = useState('');
  const [secondPrize, setSecondPrize] = useState('');
  const [thirdPrize, setThirdPrize] = useState('');
  const [participationCertificate, setParticipationCertificate] = useState('');

  // Questions & Evaluation
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
  const [evaluationMode, setEvaluationMode] = useState<'Automated' | 'Manual Panel' | 'Hybrid'>('Automated');
  const [isOptionsExpanded, setIsOptionsExpanded] = useState<boolean>(true);
  const [showBulkImportModal, setShowBulkImportModal] = useState<boolean>(false);
  const [showAiExamGeneratorModal, setShowAiExamGeneratorModal] = useState<boolean>(false);

  // Guard to prevent re-initialization when modal is already open and user is editing
  const prevOpenRef = useRef(false);
  const prevCompIdRef = useRef<string | undefined>(undefined);
  const isDirtyRef = useRef(false);

  // Auto-save states and initialization refs
  const [autoSaveStatus, setAutoSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [lastAutoSavedAt, setLastAutoSavedAt] = useState<string | null>(null);
  const isInitialLoadRef = useRef(true);

  // Non-blocking notification and draft recovery states
  const [validationError, setValidationError] = useState<string | null>(null);
  const [confirmCloseNotice, setConfirmCloseNotice] = useState(false);
  const [showRestorePrompt, setShowRestorePrompt] = useState(false);
  const [availableDraft, setAvailableDraft] = useState<any>(null);

  // 1. Keep-Alive Ping & Immunity Shield: Ensure session inactivity timeout NEVER fires while user is editing
  useEffect(() => {
    if (!isOpen) {
      try {
        localStorage.removeItem('hnc_exam_editor_active');
      } catch {}
      return;
    }

    try {
      localStorage.setItem('hnc_exam_editor_active', 'true');
    } catch {}

    const pingSession = () => {
      try {
        localStorage.setItem('hnc_session_last_active', String(Date.now()));
        localStorage.setItem('hnc_exam_editor_active', 'true');
      } catch {}
    };
    pingSession();
    const interval = setInterval(pingSession, 5000);

    return () => {
      clearInterval(interval);
      try {
        localStorage.removeItem('hnc_exam_editor_active');
      } catch {}
    };
  }, [isOpen]);

  // Safe Close Handler: Prevents accidental loss of exam creation progress without window.confirm
  const handleSafeClose = () => {
    if (questions.length > 0 && isDirtyRef.current) {
      setConfirmCloseNotice(true);
      return;
    }
    onClose();
  };

  // 2. Prevent accidental browser close or reload when questions exist
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isOpen && (questions.length > 0 || isDirtyRef.current)) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isOpen, questions.length]);

  // Initialize or reset form only when modal opens or target competition changes
  useEffect(() => {
    if (!isOpen) {
      prevOpenRef.current = false;
      prevCompIdRef.current = undefined;
      return;
    }

    const currentCompId = initialCompetition?.id || (initialCompetition as any)?.competitionId;
    const justOpened = !prevOpenRef.current && isOpen;
    const compChanged = currentCompId !== prevCompIdRef.current;

    if (!justOpened && !compChanged) {
      // Already open and editing the same competition - do not reset user's edits
      return;
    }

    prevOpenRef.current = true;
    prevCompIdRef.current = currentCompId;
    isDirtyRef.current = false;
    isInitialLoadRef.current = true;

    if (initialCompetition) {
      setTitle(initialCompetition.title || '');
      setDescription(initialCompetition.description || '');
      setCompetitionType((initialCompetition.competitionType as any) || 'Competition');
      setCategory(initialCompetition.category || 'Mathematics');
      setGrade(initialCompetition.grade || 'Grade 10');
      setLanguage((initialCompetition.language as any) || 'English');
      const initialHasLimit =
        initialCompetition.hasTimeLimit !== undefined
          ? initialCompetition.hasTimeLimit
          : initialCompetition.duration === 0
          ? false
          : true;
      setHasTimeLimit(initialHasLimit);
      setDuration(initialHasLimit ? (initialCompetition.duration || 60) : 0);
      setScheduleMode(initialCompetition.scheduleMode || 'scheduled');

      setEntryType(initialCompetition.entryType || 'Free');
      setEntryFee(initialCompetition.entryFee || 0);
      setRegistrationStart(initialCompetition.registrationStart || initialCompetition.registrationDeadline || '');
      setRegistrationEnd(initialCompetition.registrationEnd || initialCompetition.registrationDeadline || '');
      setCompetitionStart(initialCompetition.competitionStart || initialCompetition.startDate || '');
      setCompetitionEnd(initialCompetition.competitionEnd || initialCompetition.endDate || '');
      setCompetitionStartTime(initialCompetition.competitionStartTime || '09:00');
      setCompetitionEndTime(initialCompetition.competitionEndTime || '23:59');

      setPrizesEnabled(initialCompetition.prizesEnabled ?? true);
      setFirstPrize(initialCompetition.prizeDetails?.firstPrize || '');
      setSecondPrize(initialCompetition.prizeDetails?.secondPrize || '');
      setThirdPrize(initialCompetition.prizeDetails?.thirdPrize || '');
      setParticipationCertificate(initialCompetition.prizeDetails?.participationCertificate || '');

      setEvaluationMode(initialCompetition.evaluationMode || 'Automated');
      setRequireCameraVerification(
        typeof initialCompetition.requireCameraVerification === 'boolean'
          ? initialCompetition.requireCameraVerification
          : initialCompetition.competitionType === 'Exam'
      );
      setRequireVideoVerification(
        typeof initialCompetition.requireVideoVerification === 'boolean'
          ? initialCompetition.requireVideoVerification
          : false
      );
      setMembershipRequired(Boolean(initialCompetition.membershipRequired));
      setDistrict(initialCompetition.district || 'All Island');
      setScope(initialCompetition.scope || (initialCompetition.district ? 'district' : 'all_island'));
      setGamingMode(initialCompetition.gamingMode || 'standard');
      const rawQs = initialCompetition.questions ? [...initialCompetition.questions] : [];
      const cleanQs = rawQs.filter((q) => {
        const text = (q.questionText || '').toLowerCase();
        const qId = (q.id || '').toLowerCase();
        const isSample =
          text.includes('red planet') ||
          text.includes('interior angles') ||
          text.includes('atomic number 6') ||
          text.includes('sound travels faster') ||
          text.includes('value of (2³') ||
          qId.startsWith('q-sample-') ||
          qId.startsWith('gk-q') ||
          qId.startsWith('math-q') ||
          qId.startsWith('sci-q');
        return !isSample;
      });
      setQuestions(cleanQs);
    } else {
      // Default dates
      const today = new Date();
      const inTwoWeeks = new Date(today.getTime() + 14 * 24 * 60 * 60 * 1000);
      const inThreeWeeks = new Date(today.getTime() + 21 * 24 * 60 * 60 * 1000);
      const inFourWeeks = new Date(today.getTime() + 28 * 24 * 60 * 60 * 1000);

      const fmt = (d: Date) => d.toISOString().split('T')[0];

      const defaultSubject = (currentAdmin?.assignedSubject as any) || 'Mathematics';
      setCategory(defaultSubject);
      setGrade('Grade 10');
      setLanguage('English');
      setDistrict('All Island');
      setScope('all_island');

      setEntryType('Free');
      setEntryFee(0);
      setHasTimeLimit(true);
      setScheduleMode('scheduled');
      setRegistrationStart(fmt(today));
      setRegistrationEnd(fmt(inTwoWeeks));
      setCompetitionStart(fmt(inThreeWeeks));
      setCompetitionEnd(fmt(inFourWeeks));
      setEvaluationMode('Automated');

      const determinedType: CompetitionType = initialType || 'Competition';
      setCompetitionType(determinedType);

      if (determinedType === 'Quiz') {
        setTitle('');
        setDescription('');
        setDuration(25);
        setRequireCameraVerification(false);
        setPrizesEnabled(false);
        setFirstPrize('');
        setSecondPrize('');
        setThirdPrize('');
        setParticipationCertificate('');
        setQuestions([]);
      } else if (determinedType === 'Exam') {
        setTitle('');
        setDescription('');
        setDuration(90);
        setRequireCameraVerification(true);
        setPrizesEnabled(false);
        setFirstPrize('');
        setSecondPrize('');
        setThirdPrize('');
        setParticipationCertificate('');
        setQuestions([]);
      } else {
        // Competition
        setTitle('');
        setDescription('');
        setDuration(60);
        setPrizesEnabled(true);
        setFirstPrize('');
        setSecondPrize('');
        setThirdPrize('');
        setParticipationCertificate('');
        setQuestions([]);
      }
    }

    // Check for unsaved local draft if starting fresh
    if (!initialCompetition) {
      try {
        const rawDraft = localStorage.getItem('hnc_exam_editor_draft_v2');
        if (rawDraft) {
          const parsed = JSON.parse(rawDraft);
          if (parsed && (parsed.title || (parsed.questions && parsed.questions.length > 0))) {
            setAvailableDraft(parsed);
            setShowRestorePrompt(true);
          }
        }
      } catch {}
    }

    setActiveTab(initialTab || 'details');
    const timer = setTimeout(() => {
      isInitialLoadRef.current = false;
    }, 200);
    return () => clearTimeout(timer);
  }, [initialCompetition, initialType, initialTab, isOpen]);

  const handleRestoreDraft = () => {
    if (!availableDraft) return;
    if (availableDraft.title) setTitle(availableDraft.title);
    if (availableDraft.description) setDescription(availableDraft.description);
    if (availableDraft.competitionType) setCompetitionType(availableDraft.competitionType);
    if (availableDraft.category) setCategory(availableDraft.category);
    if (availableDraft.grade) setGrade(availableDraft.grade);
    if (availableDraft.language) setLanguage(availableDraft.language);
    if (availableDraft.hasTimeLimit !== undefined) {
      setHasTimeLimit(availableDraft.hasTimeLimit);
      setDuration(availableDraft.hasTimeLimit ? (availableDraft.duration || 60) : 0);
    } else if (availableDraft.duration !== undefined) {
      setHasTimeLimit(availableDraft.duration > 0);
      setDuration(availableDraft.duration);
    }
    if (availableDraft.scheduleMode) setScheduleMode(availableDraft.scheduleMode);
    if (availableDraft.entryType) setEntryType(availableDraft.entryType);
    if (availableDraft.entryFee !== undefined) setEntryFee(availableDraft.entryFee);
    if (availableDraft.questions && Array.isArray(availableDraft.questions)) {
      setQuestions(availableDraft.questions);
    }
    if (availableDraft.firstPrize) setFirstPrize(availableDraft.firstPrize);
    if (availableDraft.secondPrize) setSecondPrize(availableDraft.secondPrize);
    if (availableDraft.thirdPrize) setThirdPrize(availableDraft.thirdPrize);
    if (availableDraft.participationCertificate) setParticipationCertificate(availableDraft.participationCertificate);
    setShowRestorePrompt(false);
    setAvailableDraft(null);
    setValidationError(null);
  };

  const handleDiscardDraft = () => {
    try {
      localStorage.removeItem('hnc_exam_editor_draft_v2');
    } catch {}
    setShowRestorePrompt(false);
    setAvailableDraft(null);
  };

  // 3. Debounced Auto-Save Mechanism for Exam Paper Form (Prevents full-page refreshes while editing)
  useEffect(() => {
    if (!isOpen) return;
    if (isInitialLoadRef.current) return;

    isDirtyRef.current = true;
    setAutoSaveStatus('saving');

    const saveTimer = setTimeout(() => {
      try {
        const draftPayload = {
          title,
          description,
          competitionType,
          category,
          grade,
          language,
          duration,
          hasTimeLimit,
          scheduleMode,
          requireCameraVerification,
          membershipRequired,
          entryType,
          entryFee,
          prizesEnabled,
          firstPrize,
          secondPrize,
          thirdPrize,
          participationCertificate,
          questions,
          evaluationMode,
          registrationStart,
          registrationEnd,
          competitionStart,
          competitionEnd,
          competitionStartTime,
          competitionEndTime,
          lastSavedAt: Date.now(),
        };
        localStorage.setItem('hnc_exam_editor_draft_v2', JSON.stringify(draftPayload));
        const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        setLastAutoSavedAt(timeStr);
        setAutoSaveStatus('saved');
      } catch (err) {
        console.warn('Debounced auto-save failed:', err);
      }
    }, 1000); // 1-second debounce delay to collect input changes cleanly

    return () => clearTimeout(saveTimer);
  }, [
    isOpen,
    title,
    description,
    competitionType,
    category,
    grade,
    language,
    duration,
    hasTimeLimit,
    scheduleMode,
    requireCameraVerification,
    entryType,
    entryFee,
    prizesEnabled,
    firstPrize,
    secondPrize,
    thirdPrize,
    participationCertificate,
    questions,
    evaluationMode,
    registrationStart,
    registrationEnd,
    competitionStart,
    competitionEnd,
    competitionStartTime,
    competitionEndTime,
  ]);

  // Dynamic calculations
  const totalMarks = questions.reduce((sum, q) => sum + (Number(q.marks) || 0), 0);

  // Question Management handlers
  const handleAddQuestion = (type: QuestionType) => {
    const newId = `q-${Date.now()}-${questions.length + 1}`;
    let newQ: QuestionItem;

    if (type === 'multiple_choice') {
      newQ = {
        id: newId,
        type: 'multiple_choice',
        questionText: '',
        options: ['', '', '', ''],
        correctAnswer: '',
        marks: 5,
        order: questions.length + 1,
      };
    } else if (type === 'true_false') {
      newQ = {
        id: newId,
        type: 'true_false',
        questionText: '',
        options: ['True', 'False'],
        correctAnswer: 'True',
        marks: 5,
        order: questions.length + 1,
      };
    } else if (type === 'short_answer') {
      newQ = {
        id: newId,
        type: 'short_answer',
        questionText: '',
        correctAnswer: '',
        marks: 10,
        order: questions.length + 1,
      };
    } else {
      newQ = {
        id: newId,
        type: 'picture_question',
        questionText: '',
        imageUrl: '',
        options: ['', '', '', ''],
        correctAnswer: '',
        marks: 10,
        order: questions.length + 1,
      };
    }

    setQuestions((prev) => [...prev, newQ]);
    setEditingQuestionId(newId);
  };

  const handleUpdateQuestion = useCallback((id: string, updates: Partial<QuestionItem>) => {
    setQuestions((prev) =>
      prev.map((q) => (q.id === id ? { ...q, ...updates } : q))
    );
  }, []);

  const handleDeleteQuestion = useCallback((id: string) => {
    setQuestions((prev) => prev.filter((q) => q.id !== id));
    setEditingQuestionId((prev) => (prev === id ? null : prev));
  }, []);

  const handleMoveQuestion = useCallback((index: number, direction: 'up' | 'down') => {
    setQuestions((prev) => {
      if (direction === 'up' && index === 0) return prev;
      if (direction === 'down' && index === prev.length - 1) return prev;
      const targetIdx = direction === 'up' ? index - 1 : index + 1;
      const next = [...prev];
      const temp = next[index];
      next[index] = next[targetIdx];
      next[targetIdx] = temp;
      return next.map((q, idx) => ({ ...q, order: idx + 1 }));
    });
  }, []);

  const handleDuplicateQuestion = useCallback((q: QuestionItem) => {
    const newId = `q-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    setQuestions((prev) => [
      ...prev,
      {
        ...q,
        id: newId,
        order: prev.length + 1,
        questionText: `${q.questionText} (Copy)`,
      },
    ]);
  }, []);

  const handleSetTargetQuestionCount = (targetCount: number) => {
    const count = Math.max(0, Math.min(100, Math.floor(targetCount)));
    if (count === questions.length) return;

    if (count < questions.length) {
      setQuestions((prev) => prev.slice(0, count));
    } else {
      const diff = count - questions.length;
      const startOrder = questions.length;
      const existingMark = questions.length > 0 && questions[0].marks ? questions[0].marks : 5;
      const formatted: QuestionItem[] = Array.from({ length: diff }, (_, idx) => {
        const orderNum = startOrder + idx + 1;
        return {
          id: `q-${Date.now()}-${orderNum}`,
          type: 'multiple_choice',
          questionText: '',
          options: ['', '', '', ''],
          correctAnswer: '',
          marks: existingMark,
          order: orderNum,
        };
      });
      setQuestions((prev) => [...prev, ...formatted]);
    }
  };

  const handleClearAllQuestions = () => {
    if (questions.length === 0) return;
    setQuestions([]);
    setEditingQuestionId(null);
  };

  const handleBulkImportQuestions = (
    newQuestions: QuestionItem[],
    mode: 'append' | 'replace',
    suggestedTitle?: string
  ) => {
    const sanitized = newQuestions.map((q) => ({
      ...q,
      options: Array.isArray(q.options) ? q.options : [],
      imageUrl: q.imageUrl || '',
      explanation: q.explanation || '',
    }));

    if (mode === 'replace' || questions.length === 0) {
      const reindexed = sanitized.map((q, idx) => ({ ...q, order: idx + 1 }));
      setQuestions(reindexed);
    } else {
      const startOrder = questions.length;
      const reindexed = sanitized.map((q, idx) => ({ ...q, order: startOrder + idx + 1 }));
      setQuestions((prev) => [...prev, ...reindexed]);
    }

    if (
      suggestedTitle &&
      (!title.trim() ||
        title.includes('Academic Speed Quiz') ||
        title.includes('Term Examination') ||
        title.includes('National Academic Olympiad') ||
        title.includes('Untitled'))
    ) {
      setTitle(suggestedTitle);
    }
  };

  const handleAiImportQuestions = (
    newQuestions: QuestionItem[],
    mode: 'append' | 'replace',
    meta?: {
      title?: string;
      category?: string;
      grade?: string;
      language?: string;
      duration?: number;
      curriculumVersion?: string;
      term?: string;
      examCategory?: any;
      gazetteNumber?: string;
    }
  ) => {
    handleBulkImportQuestions(newQuestions, mode, meta?.title);
    if (meta) {
      if (meta.grade) setGrade(meta.grade);
      if (meta.category && (!category.trim() || category === 'General' || category === 'Mathematics')) {
        setCategory(meta.category);
      }
      if (meta.language) {
        setLanguage(meta.language as any);
      }
      if (meta.duration && (!duration || duration === 30)) {
        setDuration(meta.duration);
      }
    }
    setShowAiExamGeneratorModal(false);
  };

  const handleImageUpload = useCallback((qId: string, file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (reader.result) {
        handleUpdateQuestion(qId, { imageUrl: reader.result as string });
      }
    };
    reader.readAsDataURL(file);
  }, [handleUpdateQuestion]);

  // Save competition to context/firestore
  const handleSubmit = async (targetStatus: CompetitionStatus) => {
    setValidationError(null);

    // If Paper Studio created questions without explicit title, assign sensible default
    let effectiveTitle = title.trim();
    if (!effectiveTitle && questions.length > 0) {
      effectiveTitle = `${competitionType} - ${category} (${grade})`;
      setTitle(effectiveTitle);
    }

    if (!effectiveTitle) {
      setValidationError(
        tr(
          'வினாத்தாள் / போட்டியின் பெயரை தயவுசெய்து உள்ளிடவும்.',
          'තරඟයේ / ප්‍රශ්න පත්‍රයේ නම ඇතුළත් කිරීම අනිවාර්යයි.',
          'Competition / Exam Paper Name is required.'
        )
      );
      if (activeTab !== 'questions') {
        setActiveTab('details');
      }
      return;
    }

    if (entryType === 'Paid' && (!entryFee || entryFee <= 0)) {
      setValidationError(
        tr(
          'கட்டணப் போட்டிகளுக்கு செல்லுபடியான நுழைவுக் கட்டணத்தை (LKR) உள்ளிடவும்.',
          'ගෙවීම් සහිත තරඟ සඳහා වලංගු ඇතුළත් වීමේ ගාස්තුවක් (LKR) ඇතුළත් කරන්න.',
          'Please specify a valid Entry Fee in LKR for Paid competitions.'
        )
      );
      setActiveTab('schedule');
      return;
    }

    setIsSubmitting(true);
    try {
      const cleanQuestions: QuestionItem[] = (questions || []).map((q, idx) => ({
        id: q.id || `q-${idx + 1}`,
        type: q.type || 'multiple_choice',
        questionText: String(q.questionText || '').trim(),
        options: Array.isArray(q.options) ? q.options.map((o) => String(o || '').trim()).filter(Boolean) : [],
        correctAnswer: String(q.correctAnswer || '').trim(),
        marks: typeof q.marks === 'number' && !isNaN(q.marks) ? q.marks : 1,
        order: idx + 1,
        imageUrl: q.imageUrl || '',
        explanation: q.explanation || '',
      }));

      const finalTotalMarks = cleanQuestions.reduce((sum, q) => sum + (q.marks || 0), 0);

      const targetId = initialCompetition?.id || (initialCompetition as any)?.competitionId;
      const compPayload: Partial<Competition> & { title: string } = {
        ...(targetId ? { id: targetId } : {}),
        title: effectiveTitle,
        description: description.trim(),
        competitionType,
        category,
        grade,
        language,
        duration: hasTimeLimit ? (Number(duration) > 0 ? Number(duration) : 60) : 0,
        hasTimeLimit,
        scheduleMode,
        entryType,
        entryFee: entryType === 'Paid' ? Number(entryFee) : 0,
        prizesEnabled,
        prizeDetails: {
          firstPrize: firstPrize.trim(),
          secondPrize: secondPrize.trim(),
          thirdPrize: thirdPrize.trim(),
          participationCertificate: participationCertificate.trim(),
        },
        registrationStart,
        registrationEnd,
        competitionStart,
        competitionEnd,
        competitionStartTime,
        competitionEndTime,
        registrationDeadline: registrationEnd,
        startDate: competitionStart,
        endDate: competitionEnd,
        status: targetStatus,
        questions: cleanQuestions,
        questionsCount: cleanQuestions.length,
        totalMarks: finalTotalMarks,
        evaluationMode,
        requireCameraVerification,
        requireVideoVerification,
        membershipRequired,
        district: district === 'All Island' ? undefined : district,
        scope: district === 'All Island' ? 'all_island' : 'district',
        gamingMode: gamingMode === 'standard' ? undefined : gamingMode,
      };

      await onSave(compPayload);

      try {
        localStorage.removeItem('hnc_exam_editor_draft_v2');
      } catch {}
      isDirtyRef.current = false;
      setAutoSaveStatus('idle');

      onClose();
    } catch (err) {
      console.error('Save competition failed:', err);
      setValidationError(
        tr(
          'போட்டியை சேமிப்பதில் பிழை ஏற்பட்டது. இணைய இணைப்பை சரிபார்க்கவும்.',
          'තරඟය සුරැකීමේදී දෝෂයක් ඇතිවිය. කරුණාකර ජාල සම්බන්ධතාවය පරීක්ෂා කරන්න.',
          'An error occurred while saving the competition. Please check the network.'
        )
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Compiled object for Preview
  const targetId = initialCompetition?.id || (initialCompetition as any)?.competitionId;
  const currentDraftObject: Partial<Competition> = {
    ...(targetId ? { id: targetId } : {}),
    title: title || tr('பெயரிடாத போட்டி முன்னோட்டம்', 'නම් නොකළ තරඟ පෙරදසුන', 'Untitled Competition Preview'),
    description,
    competitionType,
    category,
    grade,
    language,
    duration: hasTimeLimit ? duration : 0,
    hasTimeLimit,
    scheduleMode,
    requireCameraVerification,
    requireVideoVerification,
    membershipRequired,
    entryType,
    entryFee,
    prizesEnabled,
    prizeDetails: {
      firstPrize,
      secondPrize,
      thirdPrize,
      participationCertificate,
    },
    registrationStart,
    registrationEnd,
    competitionStart,
    competitionEnd,
    competitionStartTime,
    competitionEndTime,
    status: initialCompetition?.status || 'Draft',
    questions,
    questionsCount: questions.length,
    totalMarks,
    evaluationMode,
  };

  const handleDownloadDraftPdf = async (includeAnswerKey: boolean) => {
    if (!isSuperAdmin || pdfExportingMode) return;
    setPdfExportingMode(includeAnswerKey ? 'key' : 'paper');
    try {
      await exportCompetitionToPdf(currentDraftObject, {
        includeAnswerKey,
        uiLanguage: currentAppLanguage,
        isSuperAdmin,
      });
    } catch (err) {
      console.error('Editor PDF export failed:', err);
    } finally {
      setPdfExportingMode(null);
    }
  };

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={handleSafeClose}
        preventBackdropClose={true}
        title={initialCompetition ? initialCompetition.title : tr('புதிய போட்டி உருவாக்கல்', 'නව තරඟයක් නිර්මාණය කරන්න', 'Create New Competition')}
        maxWidthClass="max-w-4xl"
      >
        <div className="space-y-6">
          {/* Navigation Tabs with Auto-Save Status Indicator */}
          <div className="flex border-b border-slate-200 gap-1 sm:gap-2 overflow-x-auto pb-1 text-xs items-center justify-between">
            <div className="flex items-center gap-1 sm:gap-2 overflow-x-auto">
              <button
                type="button"
                onClick={() => setActiveTab('details')}
                className={`px-3.5 py-2 font-semibold rounded-t-lg transition-colors flex items-center gap-1.5 shrink-0 ${
                  activeTab === 'details'
                    ? 'bg-blue-50 text-blue-800 border-b-2 border-blue-700 font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <BookOpen className="w-4 h-4" />
                <span>{tr('1. போட்டி விபரங்கள்', '1. තරඟ විස්තර', '1. Contest Details')}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('schedule')}
                className={`px-3.5 py-2 font-semibold rounded-t-lg transition-colors flex items-center gap-1.5 shrink-0 ${
                  activeTab === 'schedule'
                    ? 'bg-blue-50 text-blue-800 border-b-2 border-blue-700 font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Calendar className="w-4 h-4" />
                <span>{tr('2. அட்டவணை & கட்டணம்', '2. කාලසටහන සහ ගාස්තුව', '2. Schedule & Entry Fee')}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('prizes')}
                className={`px-3.5 py-2 font-semibold rounded-t-lg transition-colors flex items-center gap-1.5 shrink-0 ${
                  activeTab === 'prizes'
                    ? 'bg-blue-50 text-blue-800 border-b-2 border-blue-700 font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Trophy className="w-4 h-4" />
                <span>{tr('3. பரிசுகள் & கௌரவங்கள்', '3. ත්‍යාග සහ ගෞරව', '3. Prizes & Honors')}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('questions')}
                className={`px-3.5 py-2 font-semibold rounded-t-lg transition-colors flex items-center gap-1.5 shrink-0 ${
                  activeTab === 'questions'
                    ? 'bg-blue-50 text-blue-800 border-b-2 border-blue-700 font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <FileQuestion className="w-4 h-4" />
                <span>{tr('4. வினாக்கள் உருவாக்கி', '4. ප්‍රශ්න සාදන්නා', '4. Question Builder')} ({questions.length})</span>
                <span className="ml-1 px-1.5 py-0.2 rounded-full bg-blue-200 text-blue-900 text-[10px] font-bold">
                  {totalMarks} {tr('புள்.', 'ලකුණු', 'pts')}
                </span>
              </button>
            </div>

            {/* Debounced Auto-Save Status Indicator */}
            <div className="shrink-0 pb-1">
              {autoSaveStatus === 'saving' && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-amber-50 text-amber-700 border border-amber-200 animate-pulse">
                  <RefreshCw className="w-3 h-3 animate-spin text-amber-600" />
                  <span>
                    {tr('சேமிக்கப்படுகிறது...', 'කෙටුම්පත සුරකිමින්...', 'Saving draft...')}
                  </span>
                </span>
              )}
              {autoSaveStatus === 'saved' && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  <span>
                    {tr(
                      `வரைவு தானாக சேமிக்கப்பட்டது (${lastAutoSavedAt || ''})`,
                      `කෙටුම්පත ස්වයංක්‍රීයව සුරකින ලදී (${lastAutoSavedAt || ''})`,
                      `Draft auto-saved (${lastAutoSavedAt || ''})`
                    )}
                  </span>
                </span>
              )}
            </div>
          </div>

          {/* Validation Alert Banner */}
          {validationError && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-800 text-xs rounded-xl flex items-center justify-between gap-2 shadow-2xs animate-in fade-in">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                <span className="font-semibold">{validationError}</span>
              </div>
              <button
                type="button"
                onClick={() => setValidationError(null)}
                className="text-red-500 hover:text-red-800 font-bold px-1.5 py-0.5 text-xs"
              >
                ✕
              </button>
            </div>
          )}

          {/* Unsaved Draft Recovery Prompt Banner */}
          {showRestorePrompt && availableDraft && (
            <div className="p-3.5 bg-amber-50 border border-amber-300 text-amber-900 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs animate-in fade-in">
              <div className="flex items-center gap-2.5">
                <Sparkles className="w-5 h-5 text-amber-600 shrink-0" />
                <div>
                  <p className="font-bold text-xs">
                    {tr(
                      'முந்தைய சேமிக்கப்படாத வினாத்தாள் வரைவு கண்டறியப்பட்டது!',
                      'පෙර සුරැකි නොකළ විභාග කෙටුම්පතක් හමුවිය!',
                      'Previous Unsaved Exam Draft Found!'
                    )}
                  </p>
                  <p className="text-[11px] text-amber-800 mt-0.5">
                    {availableDraft.title ? `"${availableDraft.title}" • ` : ''}
                    {availableDraft.questions?.length || 0} {tr('வினாக்கள்', 'ප්‍රශ්න', 'questions')} •{' '}
                    {tr('சேமிக்கப்பட்ட நேரம்:', 'සුරැකි වේලාව:', 'Saved at:')}{' '}
                    {new Date(availableDraft.lastSavedAt || Date.now()).toLocaleTimeString()}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                <button
                  type="button"
                  onClick={handleRestoreDraft}
                  className="px-3 py-1.5 bg-amber-700 hover:bg-amber-800 text-white font-bold rounded-lg text-xs shadow-2xs transition"
                >
                  {tr('வரைவை மீட்டெடு', 'කෙටුම්පත ප්‍රතිසාධනය කරන්න', 'Restore Draft')}
                </button>
                <button
                  type="button"
                  onClick={handleDiscardDraft}
                  className="px-2.5 py-1.5 bg-white border border-amber-300 text-amber-800 hover:bg-amber-100 font-semibold rounded-lg text-xs transition"
                >
                  {tr('புறக்கணி', 'ඉවතලන්න', 'Discard')}
                </button>
              </div>
            </div>
          )}

          {/* Exit Confirmation Warning Banner */}
          {confirmCloseNotice && (
            <div className="p-3.5 bg-rose-50 border border-rose-300 text-rose-900 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs animate-in fade-in">
              <div className="flex items-center gap-2.5">
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
                <div>
                  <p className="font-bold text-xs">
                    {tr(
                      'வினாத்தாளில் உள்ள வினாக்கள் உள்ளூர் வரைவாக சேமிக்கப்பட்டுள்ளன.',
                      'ඔබේ ප්‍රශ්න දේශීය කෙටුම්පතේ සුරකින ලදී.',
                      'Your questions are saved in local draft.'
                    )}
                  </p>
                  <p className="text-[11px] text-rose-700 mt-0.5">
                    {tr(
                      'நீங்கள் இப்போது மூடி வெளியேற விரும்புகிறீர்களா?',
                      'ඔබට වසා ඉවත් වීමට අවශ්‍ය බව විශ්වාසද?',
                      'Are you sure you want to close and exit?'
                    )}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                <button
                  type="button"
                  onClick={() => setConfirmCloseNotice(false)}
                  className="px-3 py-1.5 bg-white border border-slate-300 text-slate-700 font-semibold rounded-lg text-xs hover:bg-slate-50 transition"
                >
                  {tr('தொடர்ந்து தொகு', 'සංස්කරණය කරගෙන යන්න', 'Keep Editing')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmCloseNotice(false);
                    onClose();
                  }}
                  className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg text-xs shadow-2xs transition"
                >
                  {tr('ஆம், வெளியேறு', 'ඔව්, ඉවත් වන්න', 'Yes, Exit')}
                </button>
              </div>
            </div>
          )}

          {/* TAB 1: DETAILS */}
          {activeTab === 'details' && (
            <div className="space-y-4 text-xs">
              {/* Name */}
              <div>
                <label className="block font-semibold text-slate-800 mb-1">
                  {tr('போட்டியின் பெயர்', 'තරඟයේ නම', 'Competition Name')} <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder={tr(
                    'எ.கா. தேசிய பாடசாலை கணித ஒலிம்பியாட் 2026',
                    'උදා: ජාතික පාසල් ගණිත ඔලිම්පියාඩ් 2026',
                    'e.g. National High School Mathematics Olympiad 2026'
                  )}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block font-semibold text-slate-800 mb-1">
                  {tr('விளக்கம் & பாடத்திட்ட எல்லை', 'විස්තරය සහ විෂය නිර්දේශ පරාසය', 'Description & Syllabus Scope')}
                </label>
                <textarea
                  rows={3}
                  placeholder={tr(
                    'விரிவான கல்வி சவால் எல்லை, மதிப்பீட்டு அளவுகோல்கள், முன்நிபந்தனைகள்...',
                    'විස්තරාත්මක විෂය පරාසය, ඇගයීම් නිර්ණායක, පූර්ව අවශ්‍යතා...',
                    'Detailed academic challenge scope, assessment criteria, prerequisites...'
                  )}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Grid 1: Type & Category */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-800 mb-1">
                    {tr('போட்டி வகை', 'තරඟ වර්ගය', 'Competition Type')} <span className="text-red-500">*</span>
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['Quiz', 'Exam', 'Competition'] as CompetitionType[]).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => {
                          setCompetitionType(t);
                          if (t === 'Exam') {
                            setRequireCameraVerification(true);
                          } else if (t === 'Quiz') {
                            setRequireCameraVerification(false);
                          }
                        }}
                        className={`p-2.5 rounded-lg border text-xs font-semibold text-center transition-all ${
                          competitionType === t
                            ? 'bg-blue-50 border-blue-600 text-blue-900 ring-1 ring-blue-600'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {t === 'Quiz'
                          ? tr('வினாடி வினா', 'ප්‍රශ්නාවලිය', 'Quiz')
                          : t === 'Exam'
                          ? tr('பரீட்சை', 'විභාගය', 'Exam')
                          : tr('போட்டி', 'තරඟය', 'Competition')}
                      </button>
                    ))}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    {competitionType === 'Quiz' &&
                      tr(
                        'விரைவு வினாக்கள் மற்றும் உடனடி மதிப்பெண் மதிப்பீட்டுடன் கூடிய வேகமான தேர்வு.',
                        'ඉක්මන් ප්‍රශ්න සහ ක්ෂණික ලකුණු ඇගයීම සහිත වේගවත් පරීක්ෂණය.',
                        'Fast-paced testing with rapid questions and instant score evaluation.'
                      )}
                    {competitionType === 'Exam' &&
                      tr(
                        'கட்டமைக்கப்பட்ட பாடத்திட்ட மதிப்பீட்டுடன் கூடிய முறையான கல்விப் பரீட்சை வினாத்தாள்.',
                        'ව්‍යුහගත විෂය නිර්දේශ ලකුණු ක්‍රමය සහිත විධිමත් අධ්‍යයන විභාග ප්‍රශ්න පත්‍රය.',
                        'Formal academic examination paper with structured syllabus scoring.'
                      )}
                    {competitionType === 'Competition' &&
                      tr(
                        'கௌரவங்கள், விருதுகள் மற்றும் தரவரிசைகளுடன் கூடிய உயரிய ஒலிம்பியாட் சவால்.',
                        'ගෞරව, සම්මාන සහ ශ්‍රේණිගත කිරීම් සහිත උසස් ඔලිම්පියාඩ් අභියෝගය.',
                        'Prestigious Olympiad challenge with honors, awards, and podium rankings.'
                      )}
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-semibold text-slate-800">
                      {tr('பாடப்பிரிவு / வகை', 'විෂය / ප්‍රවර්ගය', 'Category')} <span className="text-red-500">*</span>
                    </label>
                    {currentAdmin?.assignedSubject && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-purple-100 text-purple-900 border border-purple-200">
                        {tr('நியமிக்கப்பட்டது:', 'පවරා ඇති:', 'Assigned:')} {currentAdmin.assignedSubject}
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    required
                    placeholder={tr(
                      'எ.கா. Mathematics, Science, Tamil, ICT, History...',
                      'උදා: Mathematics, Science, Sinhala, ICT, History...',
                      'e.g. Mathematics, Science, Tamil, ICT, History...'
                    )}
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-xs font-semibold text-slate-900"
                  />
                </div>
              </div>

              {/* Grid 2: Grade, Language, Duration */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-semibold text-slate-800">
                      {tr('வகுப்பு / நிலை', 'ශ්‍රේණිය / මට්ටම', 'Grade / Level')} <span className="text-red-500">*</span>
                    </label>
                    <span className="text-[10px] text-blue-700 font-bold">
                      {`🎯 ${grade}`}
                    </span>
                  </div>
                  <input
                    type="text"
                    list="grade-presets-list"
                    required
                    placeholder={tr(
                      'எ.கா. Grade 11 (O/L), Grade 10, Grade 6...',
                      'උදා: Grade 11 (O/L), Grade 10, Grade 6...',
                      'e.g. Grade 11 (O/L), Grade 10, Grade 6...'
                    )}
                    value={grade}
                    onChange={(e) => setGrade(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-xs font-semibold text-slate-900"
                  />
                  <datalist id="grade-presets-list">
                    <option value="Grade 1" />
                    <option value="Grade 2" />
                    <option value="Grade 3" />
                    <option value="Grade 4" />
                    <option value="Grade 5 (Scholarship / புலமைப்பரிசில்)" />
                    <option value="Grade 6" />
                    <option value="Grade 7" />
                    <option value="Grade 8" />
                    <option value="Grade 9" />
                    <option value="Grade 10" />
                    <option value="Grade 11 (O/L)" />
                    <option value="Grade 12 (A/L)" />
                    <option value="Grade 13 (A/L)" />
                    <option value="After School - Teaching Exam (ஆசிரியர் பரீட்சை)" />
                    <option value="After School - GS (Gramasewaka / கிராம உத்தியோகத்தர்)" />
                    <option value="After School - MA (Management Assistant / மேலாண்மை உதவியாளர்)" />
                    <option value="After School - SLEAS (SL Education Admin Service)" />
                    <option value="After School - SLAS (SL Administrative Service)" />
                    <option value="After School - General Competitive Exam (பொது போட்டிப் பரீட்சை)" />
                  </datalist>
                  <p className="text-[10px] text-slate-500 mt-1">
                    {tr(
                      'குறிப்பிட்ட வகுப்புக்கு மட்டும் தெரிய வேண்டுமெனில் தட்டச்சு செய்யவும் (எ.கா: Grade 11 (O/L), Grade 10).',
                      'නිශ්චිත ශ්‍රේණියකට පමණක් පෙන්වීමට ටයිප් කරන්න (උදා: Grade 11 (O/L), Grade 10).',
                      'Type a specific grade level to target only matching students (e.g. Grade 11 (O/L), Grade 10).'
                    )}
                  </p>
                </div>

                <div>
                  <label className="block font-semibold text-slate-800 mb-1">
                    {tr('மொழி ஊடகம்', 'භාෂා මාධ්‍යය', 'Language Medium')} <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="English">{tr('ஆங்கிலம்', 'ඉංග්‍රීසි', 'English')}</option>
                    <option value="Tamil">{tr('தமிழ்', 'දෙමළ', 'Tamil')}</option>
                    <option value="Sinhala">{tr('சிங்களம்', 'සිංහල', 'Sinhala')}</option>
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-semibold text-slate-800">
                      {tr('பரீட்சை கால அளவு / நேர வரம்பு', 'විභාග කාල සීමාව', 'Exam Duration / Time Limit')} {hasTimeLimit && <span className="text-red-500">*</span>}
                    </label>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      hasTimeLimit ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                    }`}>
                      {hasTimeLimit ? `⏱️ ${duration || 60} ${tr('நிமி.', 'මිනි.', 'mins')}` : tr('∞ வரம்பில்லை', '∞ සීමාවක් නැත', '∞ No Limit')}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 mb-2">
                    <button
                      type="button"
                      onClick={() => {
                        setHasTimeLimit(true);
                        if (!duration || duration <= 0) setDuration(30);
                      }}
                      className={`px-2 py-1.5 rounded-lg border text-[11px] font-bold transition cursor-pointer ${
                        hasTimeLimit
                          ? 'bg-blue-50 border-blue-600 text-blue-900 ring-1 ring-blue-600'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      ⏱️ {tr('நேர வரம்பு', 'කාල සීමාව', 'Time Limit')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setHasTimeLimit(false);
                        setDuration(0);
                      }}
                      className={`px-2 py-1.5 rounded-lg border text-[11px] font-bold transition cursor-pointer ${
                        !hasTimeLimit
                          ? 'bg-emerald-50 border-emerald-600 text-emerald-900 ring-1 ring-emerald-600'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      ∞ {tr('நேர வரம்பில்லை', 'කාල සීමාවක් නැත', 'No Time Limit')}
                    </button>
                  </div>
                  {hasTimeLimit ? (
                    <input
                      type="number"
                      min={1}
                      max={360}
                      value={duration || 60}
                      onChange={(e) => setDuration(Math.max(1, Number(e.target.value)))}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold text-slate-900"
                    />
                  ) : (
                    <div className="px-3 py-2 border border-emerald-200 bg-emerald-50/70 rounded-lg text-[11px] font-semibold text-emerald-800">
                      {tr(
                        'நேரக் கட்டுப்பாடு இல்லை — மாணவர்கள் அவசரமின்றி வினாக்களுக்கு விடையளிக்கலாம்.',
                        'කාල සීමාවක් නොමැත — සිසුන්ට කලබල නොවී ප්‍රශ්නවලට පිළිතුරු දිය හැක.',
                        'No time limit — students can answer questions freely without countdown pressure.'
                      )}
                    </div>
                  )}
                </div>

                {/* District Scope: All Island or 25 Sri Lankan Districts */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-semibold text-slate-800">
                      {tr('இலக்கு மாவட்டம்', 'ඉලක්ක දිස්ත්‍රික්කය', 'District Scope')}
                    </label>
                    <span className="text-[10px] text-emerald-700 font-bold">
                      {district === 'All Island' ? tr('🌐 அனைத்திலங்கை', '🌐 දිවයින පුරා', '🌐 All Island') : `📍 ${district}`}
                    </span>
                  </div>
                  <select
                    value={district}
                    onChange={(e) => {
                      setDistrict(e.target.value);
                      setScope(e.target.value === 'All Island' ? 'all_island' : 'district');
                    }}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-xs font-semibold text-slate-900"
                  >
                    <option value="All Island">{tr('🌐 அனைத்திலங்கை (தேசிய மட்டம்)', '🌐 දිවයින පුරා (ජාතික මට්ටම)', '🌐 All Island / National')}</option>
                    {PROVINCES_OF_SRI_LANKA.map((prov) => (
                      <optgroup key={prov.id} label={currentAppLanguage === 'ta' ? prov.nameTa : prov.nameEn}>
                        {prov.districts.map((dId) => {
                          const distInfo = SRI_LANKA_25_DISTRICTS.find((d) => d.id === dId);
                          if (!distInfo) return null;
                          return (
                            <option key={dId} value={distInfo.nameTa}>
                              {distInfo.icon} {currentAppLanguage === 'ta' ? distInfo.nameTa : distInfo.nameEn}
                            </option>
                          );
                        })}
                      </optgroup>
                    ))}
                  </select>
                  <p className="text-[10px] text-slate-500 mt-1">
                    {tr(
                      'குறிப்பிட்ட ஒரு மாவட்டத்திற்கு மட்டும் அல்லது அனைத்திலங்கை மாணவர்களுக்கும் பிரசுரிக்கலாம்.',
                      'නිශ්චිත දිස්ත්‍රික්කයකට පමණක් හෝ දිවයින පුරා සිටින සිසුන්ට ප්‍රකාශයට පත් කළ හැක.',
                      'Publish specifically for one district or across all students island-wide.'
                    )}
                  </p>
                </div>

                {/* Study Gaming Mode (HNC Arena Modes & Standard) */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-semibold text-slate-800">
                      {tr('விளையாட்டுப் படிப்பு முறை', 'ක්‍රීඩා අධ්‍යයන ක්‍රමය', 'Study Gaming Mode')}
                    </label>
                    <span className="text-[10px] text-indigo-700 font-bold">
                      {gamingMode === 'standard' ? tr('வழக்கமான முறை', 'සාමාන්‍ය ක්‍රමය', 'Standard Academic') : gamingMode.toUpperCase()}
                    </span>
                  </div>
                  <select
                    value={gamingMode}
                    onChange={(e) => setGamingMode(e.target.value as any)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-xs font-semibold text-slate-900"
                  >
                    <option value="standard">🏛️ {tr('வழக்கமான கல்வி மதிப்பீட்டு முறை', 'සාමාන්‍ය අධ්‍යයන ඇගයීම් ක්‍රමය', 'Standard Academic Assessment')}</option>
                    <option value="kahoot">▲ {tr('HNC வேகப் பந்தயம் (வடிவியல் பட்டன்கள்)', 'HNC වේග ධාවනය (ජ්‍යාමිතික බොත්තම්)', 'HNC Speed Rush (Rapid Geometric Buttons)')}</option>
                    <option value="quizizz">⚡ {tr('HNC பவர் போர் (50-50, நேரம் நிறுத்தல், கவசங்கள்)', 'HNC බල සටන (50-50, කාල නැවතුම, පලිහ)', 'HNC Power Battle (50-50, Time Freeze, Shields)')}</option>
                    <option value="trivia_crack">🎡 {tr('HNC சக்கரப் போட்டி (பாடச் சுழல் சக்கரம்)', 'HNC රෝද සටන (විෂය භ්‍රමණ රෝදය)', 'HNC Wheel Duel (Subject Spin Wheel & Crowns)')}</option>
                    <option value="brain_out">🧠 {tr('HNC மூளைத் தர்க்கம் (IQ புதிர்கள்)', 'HNC මොළ තර්කනය (IQ ප්‍රහේලිකා)', 'HNC Brain Logic (IQ & Logic Puzzles)')}</option>
                  </select>
                  <p className="text-[10px] text-slate-500 mt-1">
                    {tr(
                      'மாணவர்களுக்கு விளையாட்டு முறையில் ஈடுபாட்டை அதிகரிக்க Speed Rush, Power Battle, Wheel Duel அல்லது Brain Logic முறையைத் தேர்வு செய்யலாம்.',
                      'සිසුන්ගේ උනන්දුව වැඩි කිරීමට Speed Rush, Power Battle, Wheel Duel හෝ Brain Logic ක්‍රමයක් තෝරන්න.',
                      'Boost engagement with Speed Rush, Power Battle, Wheel Duel, or Brain Logic modes.'
                    )}
                  </p>
                </div>
              </div>

              {/* Camera Access & Student Verification Setting */}
              <div className="p-4 rounded-xl border border-indigo-200 bg-gradient-to-br from-indigo-50/70 via-blue-50/40 to-white shadow-2xs space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-indigo-100">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold text-sm shadow-2xs shrink-0">
                      <Camera className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-bold text-slate-900 text-xs sm:text-sm">
                          {tr(
                            'கேமரா அனுமதி & மாணவர் சரிபார்ப்பு',
                            'කැමරා ප්‍රවේශය සහ සිසුන් සත්‍යාපනය',
                            'Camera Access & Student Identity Verification'
                          )}
                        </h4>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold shadow-2xs ${
                            requireCameraVerification
                              ? 'bg-indigo-700 text-white'
                              : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {requireCameraVerification
                            ? tr('கட்டாயம்', 'අවශ්‍යයි', 'Required')
                            : tr('தேவையில்லை', 'අවශ්‍ය නැත', 'Disabled')}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 mt-0.5">
                        {tr(
                          'மாணவர்கள் போட்டியைத் தொடங்குவதற்கு முன் கேமரா மூலம் முகப் புகைப்படத்தை சரிபார்க்க வேண்டுமா என்பதை முடிவு செய்யுங்கள்.',
                          'තරඟය ආරම්භ කිරීමට පෙර සිසුන්ගේ අනන්‍යතාවය කැමරාවෙන් තහවුරු කළ යුතුද යන්න තෝරන්න.',
                          'Configure whether students must submit a real-time webcam identity photo before starting the assessment.'
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Quick Toggle switch button */}
                  <div className="flex items-center gap-2 self-start sm:self-auto">
                    <button
                      type="button"
                      onClick={() => setRequireCameraVerification(!requireCameraVerification)}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        requireCameraVerification ? 'bg-indigo-600' : 'bg-slate-300'
                      }`}
                      role="switch"
                      aria-checked={requireCameraVerification}
                      title={tr('கேமரா சரிபார்ப்பை மாற்றுக', 'කැමරා සත්‍යාපනය මාරු කරන්න', 'Toggle Camera Verification')}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                          requireCameraVerification ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                    <span className="text-xs font-bold text-slate-700">
                      {requireCameraVerification
                        ? tr('இயக்கப்பட்டுள்ளது', 'සක්‍රියයි', 'Enabled')
                        : tr('முடக்கப்பட்டுள்ளது', 'අක්‍රියයි', 'Disabled')}
                    </span>
                  </div>
                </div>

                {/* 2 Options Cards: Required vs Disabled */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setRequireCameraVerification(true)}
                    className={`p-3 rounded-xl border text-left transition flex flex-col justify-between ${
                      requireCameraVerification
                        ? 'bg-indigo-50 border-indigo-600 ring-2 ring-indigo-500/20 text-indigo-950 shadow-2xs'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="font-bold text-xs flex items-center gap-1.5 text-indigo-900">
                          <ShieldCheck className="w-4 h-4 text-indigo-600" />
                          <span>
                            {tr(
                              'கேமரா சரிபார்ப்பைக் கட்டாயமாக்கு',
                              'කැමරා සත්‍යාපනය අනිවාර්ය කරන්න',
                              'Require Camera Verification'
                            )}
                          </span>
                        </span>
                        {requireCameraVerification && <Check className="w-4 h-4 text-indigo-600 font-bold" />}
                      </div>
                      <p className="text-[11px] text-slate-600 leading-snug">
                        {tr(
                          'மாணவர் தேர்வு தொடங்கும் முன் கேமரா அனுமதி வழங்கி செல்ஃபி எடுக்க வேண்டும். ஆள்மாறாட்டத்தை தடுத்து உண்மைத்தன்மையை உறுதி செய்யும்.',
                          'විභාගය ආරම්භ කිරීමට පෙර සෙල්ෆි ඡායාරූපයක් ගත යුතුය. වංචා වැළැක්වීම සඳහා සුදුසුය.',
                          'Students must verify identity via live webcam selfie before timer starts. Best for formal exams, olympiads, and preventing impersonation.'
                        )}
                      </p>
                    </div>
                    <div className="mt-2 pt-2 border-t border-indigo-100 flex items-center justify-between text-[10px]">
                      <span className="text-indigo-700 font-semibold">
                        🔒 {tr('முறைகேடு தடுப்பு & தணிக்கை', 'වංචා වැළැක්වීම සහ විගණනය', 'Anti-Cheating & Audit')}
                      </span>
                      <span className="text-slate-500">
                        {tr('நீர்முத்திரை அடையாளப் படம்', 'ජල සලකුණු හැඳුනුම් ඡායාරූපය', 'Watermarked ID Photo')}
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRequireCameraVerification(false)}
                    className={`p-3 rounded-xl border text-left transition flex flex-col justify-between ${
                      !requireCameraVerification
                        ? 'bg-emerald-50 border-emerald-600 ring-2 ring-emerald-500/20 text-emerald-950 shadow-2xs'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="font-bold text-xs flex items-center gap-1.5 text-emerald-900">
                          <Zap className="w-4 h-4 text-emerald-600" />
                          <span>
                            {tr(
                              'கேமரா தேவையில்லை (உடனடி நுழைவு)',
                              'කැමරාවක් අවශ්‍ය නොවේ (ක්ෂණික)',
                              'No Camera Required (Instant Start)'
                            )}
                          </span>
                        </span>
                        {!requireCameraVerification && <Check className="w-4 h-4 text-emerald-600 font-bold" />}
                      </div>
                      <p className="text-[11px] text-slate-600 leading-snug">
                        {tr(
                          'கேமரா அனுமதி இன்றி மாணவர்கள் நேரடியாக தேர்வுக்கு செல்லலாம். விரைவு வினாடி வினாக்கள் மற்றும் குறைந்த இணைய வேகத்திற்கு ஏற்றது.',
                          'කැමරා ප්‍රවේශයකින් තොරව සෘජුවම ප්‍රශ්න ආරම්භ කළ හැක. ඉක්මන් ප්‍රශ්නාවලි සඳහා සුදුසුයි.',
                          'Direct entry into questions without webcam prompts. Ideal for quick quizzes, practice tests, and students with low bandwidth.'
                        )}
                      </p>
                    </div>
                    <div className="mt-2 pt-2 border-t border-emerald-100 flex items-center justify-between text-[10px]">
                      <span className="text-emerald-700 font-semibold">
                        ⚡ {tr('வேகமான & தடையற்ற நுழைவு', 'වේගවත් හා බාධාවකින් තොරව', 'Fast & Zero Friction')}
                      </span>
                      <span className="text-slate-500">
                        {tr('நேரடி நுழைவு', 'සෘජු පිවිසුම', 'Direct Entry')}
                      </span>
                    </div>
                  </button>
                </div>

                {/* Additional Video Verification Toggle */}
                {requireCameraVerification && (
                  <div className="p-3 rounded-xl bg-purple-50/80 border border-purple-200 flex items-center justify-between gap-3 text-xs mt-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-purple-600 text-white flex items-center justify-center shrink-0 font-bold shadow-2xs">
                        <Video className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="font-bold text-slate-900 block">
                          {tr(
                            'வீடியோ சரிபார்ப்பு அனுமதி (3 வினாடி நேரலை பதிவு)',
                            'වීඩියෝ සත්‍යාපන ප්‍රවේශය (තත්පර 3 සජීවී පටිගත කිරීම)',
                            'Video Verification Access (3s Live Clip)'
                          )}
                        </span>
                        <span className="text-[11px] text-slate-600">
                          {tr(
                            'மாணவர் புகைப்படத்துடன் 3 வினாடி நேரலை வீடியோ பதிவையும் சரிபார்ப்பிற்காக சமர்ப்பிக்க அனுமதிக்கிறது.',
                            'හැඳුනුම් ඡායාරූපය සමඟ තත්පර 3ක සජීවී වීඩියෝ පටයක් අවශ්‍ය වේ.',
                            'Requires a short 3-second live video verification clip along with the identity photo.'
                          )}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setRequireVideoVerification(!requireVideoVerification)}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        requireVideoVerification ? 'bg-purple-600' : 'bg-slate-300'
                      }`}
                      role="switch"
                      aria-checked={requireVideoVerification}
                      title={tr('வீடியோ சரிபார்ப்பை மாற்றுக', 'වීඩියෝ සත්‍යාපනය මාරු කරන්න', 'Toggle Video Verification')}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                          requireVideoVerification ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                )}
              </div>

              {/* Monthly Membership Requirement Control Card */}
              <div className="p-4 rounded-xl border border-slate-200 bg-white shadow-2xs space-y-3.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-purple-600 text-white flex items-center justify-center font-bold text-sm shadow-2xs shrink-0">
                      <Shield className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-bold text-slate-900 text-xs sm:text-sm">
                          {tr(
                            'மாதாந்த அங்கத்துவத் தேவை',
                            'මාසික සාමාජිකත්ව අවශ්‍යතාවය',
                            'Monthly Membership Pass Requirement'
                          )}
                        </h4>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold shadow-2xs ${
                            membershipRequired
                              ? 'bg-purple-700 text-white'
                              : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {membershipRequired
                            ? tr('அங்கத்துவம் தேவை: ஆம்', 'සාමාජිකත්වය අවශ්‍යයි: ඔව්', 'Membership Required: YES')
                            : tr('அங்கத்துவம் தேவை: இல்லை', 'සාමාජිකත්වය අවශ්‍යයි: නැත', 'Membership Required: NO')}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 mt-0.5">
                        {tr(
                          'மாணவர்கள் இப்போட்டியில் பங்கேற்க செல்லுபடியான மாதாந்த அங்கத்துவம் வைத்திருக்க வேண்டுமா என்பதை நிர்ணயிக்கவும்.',
                          'මෙම තරඟයට සහභාගී වීමට සිසුන් සතුව සක්‍රිය මාසික සාමාජිකත්වයක් තිබිය යුතුද යන්න තෝරන්න.',
                          'Configure whether students must hold an active monthly subscription pass to participate.'
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-start sm:self-auto">
                    <button
                      type="button"
                      onClick={() => setMembershipRequired(!membershipRequired)}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        membershipRequired ? 'bg-purple-600' : 'bg-slate-300'
                      }`}
                      role="switch"
                      aria-checked={membershipRequired}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                          membershipRequired ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                    <span className="text-xs font-bold text-slate-700">
                      {membershipRequired ? tr('தேவை', 'අවශ්‍යයි', 'Required') : tr('தேவையில்லை', 'අවශ්‍ය නොවේ', 'Not Required')}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setMembershipRequired(true)}
                    className={`p-3 rounded-xl border text-left transition flex flex-col justify-between ${
                      membershipRequired
                        ? 'bg-purple-50 border-purple-600 ring-2 ring-purple-500/20 text-purple-950 shadow-2xs'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs flex items-center gap-1.5 text-purple-900">
                          <Shield className="w-3.5 h-3.5 text-purple-600" />
                          <span>{tr('செயலில் உள்ள அங்கத்துவம் தேவை', 'සක්‍රිය සාමාජිකත්වය අවශ්‍යයි', 'Active Subscription Required')}</span>
                        </span>
                        {membershipRequired && <Check className="w-4 h-4 text-purple-600 font-bold" />}
                      </div>
                      <p className="text-[11px] text-slate-600 leading-snug">
                        {tr(
                          'செல்லுபடியான மாதாந்த அங்கத்துவம் உள்ள மாணவர்கள் மட்டுமே இப்போட்டியில் பதிவுசெய்து பங்கேற்க முடியும்.',
                          'සක්‍රිය මාසික සාමාජිකත්වය ඇති සිසුන්ට පමණක් මෙම තරඟයට ලියාපදිංචි වී සහභාගී විය හැක.',
                          'Only students with an active monthly membership can enroll and take this contest.'
                        )}
                      </p>
                    </div>
                    <div className="mt-2 pt-2 border-t border-purple-100 text-[10px] text-purple-700 font-semibold">
                      🔒 {tr('அங்கத்துவ மாணவர்களுக்குப் பாதுகாக்கப்பட்டது', 'සාමාජික සිසුන් සඳහා ආරක්ෂිතයි', 'Protected for Subscribed Students')}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setMembershipRequired(false)}
                    className={`p-3 rounded-xl border text-left transition flex flex-col justify-between ${
                      !membershipRequired
                        ? 'bg-emerald-50/70 border-emerald-600 ring-2 ring-emerald-500/20 text-emerald-950 shadow-2xs'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs flex items-center gap-1.5 text-emerald-900">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>{tr('வழக்கமான திறந்த அனுமதி', 'සාමාන්‍ය විවෘත ප්‍රවේශය', 'Standard Open Access')}</span>
                        </span>
                        {!membershipRequired && <Check className="w-4 h-4 text-emerald-600 font-bold" />}
                      </div>
                      <p className="text-[11px] text-slate-600 leading-snug">
                        {tr(
                          'பதிவுசெய்த அனைத்து மாணவர்களும் (இலவசம் அல்லது நுழைவுக் கட்டணம் செலுத்தி) பங்கேற்கலாம். மாதாந்த அங்கத்துவம் தேவையில்லை.',
                          'ලියාපදිංචි සියලුම සිසුන්ට (නොමිලේ හෝ ගාස්තු ගෙවා) ඇතුළත් විය හැක. මාසික සාමාජිකත්වය අවශ්‍ය නොවේ.',
                          'All registered students can enter (free or entry fee paid). No monthly membership needed.'
                        )}
                      </p>
                    </div>
                    <div className="mt-2 pt-2 border-t border-emerald-100 text-[10px] text-emerald-700 font-semibold">
                      ✨ {tr('வழக்கமான நுழைவு விதிகள்', 'සාමාන්‍ය ඇතුළත් වීමේ නීති', 'Standard Entry Rules')}
                    </div>
                  </button>
                </div>
              </div>

              {/* Quiz Questions Count, Marks & Evaluation Options Strip in Tab 1 */}
              <div className="p-4 rounded-xl border border-blue-200 bg-gradient-to-br from-blue-50/80 via-indigo-50/30 to-white shadow-2xs space-y-3.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-blue-200/70">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-sm shadow-2xs shrink-0">
                      <FileQuestion className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-bold text-slate-900 text-xs sm:text-sm">
                          {tr(
                            'வினாக்கள் எண்ணிக்கை & மதிப்பீட்டு அமைப்புகள்',
                            'ප්‍රශ්න ගණන සහ ඇගයීම් විකල්ප',
                            'Quiz Questions Count & Evaluation Options'
                          )}
                        </h4>
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-blue-700 text-white shadow-2xs">
                          {questions.length} {tr('வினாக்கள்', 'ප්‍රශ්න', 'Questions')}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 mt-0.5">
                        <span className="font-bold text-slate-900">
                          {tr('மொத்த புள்ளிகள்:', 'මුළු ලකුණු:', 'Total Marks:')} {totalMarks} {tr('புள்ளிகள்', 'ලකුණු', 'Points')}
                        </span>
                        {' • '}
                        <span className="text-blue-800 font-medium">
                          {evaluationMode === 'Automated'
                            ? tr(
                                'சமர்ப்பித்தவுடன் வினாக்கள் தானாக மதிப்பீடு செய்யப்படும்.',
                                'ඉදිරිපත් කළ පසු ප්‍රශ්න ස්වයංක්‍රීයව ඇගයීමට ලක් වේ.',
                                'Questions are evaluated automatically upon submission.'
                              )
                            : evaluationMode === 'Manual Panel'
                            ? tr(
                                'ஆசிரியர் குழுவினால் சமர்ப்பிப்புகள் கைமுறையாக மதிப்பிடப்படும்.',
                                'ගුරු මණ්ඩලය විසින් පිළිතුරු අතින් ඇගයීම සිදු කෙරේ.',
                                'Submissions are graded manually by instructor panel.'
                              )
                            : tr(
                                'தானியங்கி மதிப்பீடும் நடுவர் சரிபார்ப்பும் இணைந்த கலப்பு முறை.',
                                'පරීක්ෂක සමාලෝචනය සමඟ දෙමුහුන් ඇගයීම.',
                                'Hybrid evaluation with moderator review.'
                              )}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setIsOptionsExpanded(!isOptionsExpanded)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition border flex items-center gap-1.5 shadow-2xs ${
                        isOptionsExpanded
                          ? 'bg-blue-700 text-white border-blue-700 hover:bg-blue-800'
                          : 'bg-white text-blue-700 border-blue-300 hover:bg-blue-50'
                      }`}
                    >
                      <Settings2 className="w-3.5 h-3.5" />
                      <span>
                        {isOptionsExpanded
                          ? tr('சுருக்குக', 'හකුළන්න', 'Collapse')
                          : tr('விருப்பங்களைத் தொகு', 'විකල්ප සංස්කරණය', 'Edit Options')}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('questions')}
                      className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition shadow-2xs flex items-center gap-1"
                    >
                      <span>{tr('வினாக்கள் பட்டியல்', 'ප්‍රශ්න සාදන්නා', 'Questions Builder')} ({questions.length})</span>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
                    </button>
                  </div>
                </div>

                {isOptionsExpanded && (
                  <div className="space-y-3 pt-1">
                    {/* OPTION 1: Question Count Stepper and Presets */}
                    <div className="bg-white/90 rounded-xl p-3 border border-blue-100 shadow-2xs space-y-2">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <label className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-blue-600"></span>
                            <span>{tr('1. வினாக்கள் எண்ணிக்கை', '1. ප්‍රශ්න ගණන', '1. Quiz Questions Count')}</span>
                          </label>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            {tr(
                              'வினாக்கள் எண்ணிக்கையை கூட்டவோ குறைக்கவோ மாற்றலாம். வினாக்கள் தானாக சரிசெய்யப்படும்.',
                              'ප්‍රශ්න ගණන සකස් කරන්න. ප්‍රශ්න ස්වයංක්‍රීයව සකස් වේ.',
                              'Adjust question count. Questions are automatically populated from syllabus or trimmed.'
                            )}
                          </p>
                        </div>

                        {/* Stepper Input & Quick Presets */}
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2 self-start sm:self-auto">
                          <div className="flex flex-wrap items-center gap-1">
                            {[10, 20, 25, 40, 50, 75, 100].map((num) => (
                              <button
                                key={num}
                                type="button"
                                onClick={() => handleSetTargetQuestionCount(num)}
                                className={`px-2 py-0.5 rounded text-[11px] font-bold border transition cursor-pointer ${
                                  questions.length === num
                                    ? 'bg-blue-600 text-white border-blue-700 shadow-2xs'
                                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                                }`}
                              >
                                {num} {num === 100 ? '🔥' : ''}
                              </button>
                            ))}
                          </div>
                          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-lg border border-slate-200">
                            <button
                              type="button"
                              onClick={() => handleSetTargetQuestionCount(questions.length - 1)}
                              disabled={questions.length <= 1}
                              className="w-7 h-7 rounded-md bg-white text-slate-800 font-bold hover:bg-slate-200 disabled:opacity-40 transition flex items-center justify-center text-sm shadow-2xs cursor-pointer"
                              title={tr('1 வினாவை நீக்குக', 'ප්‍රශ්න 1ක් අඩු කරන්න', 'Remove 1 question')}
                            >
                              -
                            </button>
                            <input
                              type="number"
                              min="1"
                              max="100"
                              value={questions.length}
                              onChange={(e) => {
                                const val = parseInt(e.target.value, 10);
                                if (!isNaN(val)) handleSetTargetQuestionCount(val);
                              }}
                              className="w-14 text-center font-bold text-sm bg-white border border-slate-300 rounded px-1.5 py-0.5 text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-600"
                            />
                            <button
                              type="button"
                              onClick={() => handleSetTargetQuestionCount(questions.length + 1)}
                              disabled={questions.length >= 100}
                              className="w-7 h-7 rounded-md bg-blue-600 text-white font-bold hover:bg-blue-700 disabled:opacity-40 transition flex items-center justify-center text-sm shadow-2xs cursor-pointer"
                              title={tr('1 வினாவைச் சேர்க்க', 'ප්‍රශ්න 1ක් එක් කරන්න', 'Add 1 question')}
                            >
                              +
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* OPTION 2: Marks Summary */}
                    <div className="bg-white/90 rounded-xl p-3 border border-blue-100 shadow-2xs space-y-2">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <label className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-emerald-600"></span>
                            <span>{tr('2. வினா மதிப்பெண்கள் & மொத்தப் புள்ளிகள்', '2. ප්‍රශ්න ලකුණු සහ මුළු ලකුණු', '2. Question Marks & Total Points')}</span>
                          </label>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            {tr(
                              `தற்போதைய மொத்த மதிப்பெண்: ${totalMarks} புள்ளிகள் (${questions.length} வினாக்களின் கூட்டுத்தொகை).`,
                              `වත්මන් මුළු ලකුණු: ප්‍රශ්න ${questions.length}ක් සඳහා ලකුණු ${totalMarks}.`,
                              `Current Total Marks: ${totalMarks} pts across ${questions.length} questions.`
                            )}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                            {tr('மொத்தம்:', 'මුළු:', 'Total:')} {totalMarks} {tr('புள்.', 'ලකුණු', 'pts')}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* OPTION 3: Evaluation Mode */}
                    <div className="bg-white/90 rounded-xl p-3 border border-blue-100 shadow-2xs space-y-2">
                      <div>
                        <label className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-purple-600"></span>
                          <span>{tr('3. மதிப்பீட்டு முறை', '3. ඇගයීම් ක්‍රමය', '3. Evaluation Mode & Grading')}</span>
                        </label>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {tr(
                            'தேர்வு சமர்ப்பிக்கப்படும் போது வினாக்கள் எவ்வாறு மதிப்பீடு செய்யப்பட வேண்டும் என்பதைத் தேர்வு செய்யவும்.',
                            'පිළිතුරු පද්ධතිය මගින් ක්ෂණිකව හෝ ගුරුවරුන් විසින් ඇගයීමට ලක් කරන්නේද යන්න තෝරන්න.',
                            'Choose whether questions are graded instantly by system or reviewed by instructors.'
                          )}
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setEvaluationMode('Automated')}
                          className={`p-2.5 rounded-lg border text-left transition flex flex-col justify-between ${
                            evaluationMode === 'Automated'
                              ? 'bg-blue-50/90 border-blue-600 ring-1 ring-blue-600 text-blue-900 shadow-2xs'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center justify-between w-full">
                            <span className="font-bold text-xs">⚡ {tr('தானியங்கி மதிப்பீடு', 'ස්වයංක්‍රීය ඇගයීම', 'Automated Evaluation')}</span>
                            {evaluationMode === 'Automated' && <Check className="w-3.5 h-3.5 text-blue-700" />}
                          </div>
                          <span className="text-[10px] text-slate-500 mt-1 leading-snug">
                            {tr(
                              'சமர்ப்பித்தவுடன் கணினி மூலம் உடனடி திருத்தம் மற்றும் முடிவுகள் வெளியீடு.',
                              'ඉදිරිපත් කළ වහාම ස්වයංක්‍රීයව ලකුණු ගණනය කර ඇගයීමට ලක් කෙරේ.',
                              'Questions are evaluated automatically upon submission with instant score calculation.'
                            )}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setEvaluationMode('Manual Panel')}
                          className={`p-2.5 rounded-lg border text-left transition flex flex-col justify-between ${
                            evaluationMode === 'Manual Panel'
                              ? 'bg-blue-50/90 border-blue-600 ring-1 ring-blue-600 text-blue-900 shadow-2xs'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center justify-between w-full">
                            <span className="font-bold text-xs">✍️ {tr('ஆசிரியர் நேரடித் திருத்தம்', 'පරීක්ෂක අතින් ඇගයීම', 'Manual Examiner Review')}</span>
                            {evaluationMode === 'Manual Panel' && <Check className="w-3.5 h-3.5 text-blue-700" />}
                          </div>
                          <span className="text-[10px] text-slate-500 mt-1 leading-snug">
                            {tr(
                              'நியமிக்கப்பட்ட ஆசிரியர்கள்/பரீட்சகர்கள் வினாக்களை கைமுறையாக சரிபார்த்து மதிப்பெண் வழங்குவர்.',
                              'නම් කරන ලද ගුරුවරුන් හෝ පරීක්ෂකවරුන් විසින් පිළිතුරු අතින් පරීක්ෂා කර ලකුණු ලබා දෙනු ඇත.',
                              'Submissions are reviewed and graded manually by designated teachers or examiners.'
                            )}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setEvaluationMode('Hybrid')}
                          className={`p-2.5 rounded-lg border text-left transition flex flex-col justify-between ${
                            evaluationMode === 'Hybrid'
                              ? 'bg-blue-50/90 border-blue-600 ring-1 ring-blue-600 text-blue-900 shadow-2xs'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center justify-between w-full">
                            <span className="font-bold text-xs">🛡️ {tr('கலப்பு முறை', 'දෙමුහුන් ඇගයීම', 'Hybrid Moderation')}</span>
                            {evaluationMode === 'Hybrid' && <Check className="w-3.5 h-3.5 text-blue-700" />}
                          </div>
                          <span className="text-[10px] text-slate-500 mt-1 leading-snug">
                            {tr(
                              'தானியங்கி மதிப்பெண்களுடன் ஆசிரியர் சரிபார்ப்புக்குப் பின் இறுதி முடிவுகள் வெளியிடப்படும்.',
                              'ස්වයංක්‍රීය මූලික ඇගයීමෙන් පසු ගුරුවරුන් විසින් සමාලෝචනය කර ලකුණු තහවුරු කරනු ලැබේ.',
                              'Automated initial grading followed by instructor review and score moderation.'
                            )}
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: SCHEDULE & ENTRY FEE */}
          {activeTab === 'schedule' && (
            <div className="space-y-5 text-xs">
              {/* Schedule Mode & Time Limit Strategy Selector */}
              <div className="p-4 rounded-xl border border-indigo-200 bg-gradient-to-br from-indigo-50/70 via-blue-50/40 to-white space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-indigo-100">
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 text-indigo-600" />
                      <span>{tr('பரீட்சை அட்டவணை & நேர வரம்பு விதிகள்', 'කාලසටහන් ක්‍රමය සහ විභාග වේලා නීති', 'Schedule Mode & Exam Timing Rules')}</span>
                    </h4>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      {tr(
                        'குறிப்பிட்ட நேர அட்டவணையுடன் கூடிய பரீட்சையா அல்லது எந்நேரமும் நேரக் கட்டுப்பாடின்றி செய்யக்கூடிய வினாக்களா என்பதைத் தேர்ந்தெடுக்கவும்.',
                        'නිශ්චිත කාලසටහනකට අනුව පැවැත්වෙන විභාගයක්ද නැතහොත් ඕනෑම වේලාවක සීමාවකින් තොරව කළ හැකි ප්‍රශ්නාවලියක්ද යන්න තෝරන්න.',
                        'Choose whether this exam runs on a fixed schedule or allows open-ended anytime participation.'
                      )}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                      scheduleMode === 'open' ? 'bg-emerald-600 text-white' : 'bg-indigo-600 text-white'
                    }`}>
                      {scheduleMode === 'open'
                        ? tr('🌐 திறந்த அட்டவணை', '🌐 විවෘත කාලසටහන', '🌐 Open Schedule')
                        : tr('📅 குறிப்பிட்ட அட்டவணை', '📅 නියමිත කාලසටහන', '📅 Scheduled Window')}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                      hasTimeLimit ? 'bg-amber-100 text-amber-900 border border-amber-300' : 'bg-teal-100 text-teal-900 border border-teal-300'
                    }`}>
                      {hasTimeLimit ? `⏱️ ${duration || 60} ${tr('நிமி.', 'මිනි.', 'mins')}` : tr('∞ நேர வரம்பில்லை', '∞ කාල සීමාවක් නැත', '∞ No Time Limit')}
                    </span>
                  </div>
                </div>

                {/* Schedule Type: Scheduled Window vs Open Schedule */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setScheduleMode('scheduled')}
                    className={`p-3.5 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between ${
                      scheduleMode === 'scheduled'
                        ? 'bg-white border-indigo-600 ring-2 ring-indigo-500/20 text-slate-900 shadow-xs'
                        : 'bg-white/70 border-slate-200 text-slate-700 hover:bg-white'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs flex items-center gap-1.5 text-indigo-900">
                          <Calendar className="w-4 h-4 text-indigo-600" />
                          <span>{tr('குறிப்பிட்ட நேர அட்டவணை', 'නියමිත කාල පරාසය', 'Scheduled Time Window')}</span>
                        </span>
                        {scheduleMode === 'scheduled' && <Check className="w-4 h-4 text-indigo-600" />}
                      </div>
                      <p className="text-[11px] text-slate-600 leading-snug">
                        {tr(
                          'கண்டிப்பான ஆரம்ப/முடிவு திகதி, நேரம் மற்றும் பதிவு இறுதித் திகதியைக் கட்டாயமாக்குகிறது. முறையான பரீட்சைகள் & நேரடிப் போட்டிகளுக்கு ஏற்றது.',
                          'දැඩි ආරම්භක/අවසන් දිනය, වේලාව සහ ලියාපදිංචි අවසන් දිනය ක්‍රියාත්මක කරයි. විධිමත් විභාග සහ සජීවී තරඟ සඳහා සුදුසුය.',
                          'Enforces strict Start Date/Time, End Date/Time, and Registration deadline. Ideal for formal exams & live contests.'
                        )}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setScheduleMode('open')}
                    className={`p-3.5 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between ${
                      scheduleMode === 'open'
                        ? 'bg-emerald-50 border-emerald-600 ring-2 ring-emerald-500/20 text-emerald-950 shadow-xs'
                        : 'bg-white/70 border-slate-200 text-slate-700 hover:bg-white'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs flex items-center gap-1.5 text-emerald-900">
                          <Globe className="w-4 h-4 text-emerald-600" />
                          <span>{tr('திறந்த அட்டவணை — எப்போது வேண்டுமானாலும்', 'විවෘත කාලසටහන — ඕනෑම වේලාවක', 'Open Schedule — Anytime')}</span>
                        </span>
                        {scheduleMode === 'open' && <Check className="w-4 h-4 text-emerald-600" />}
                      </div>
                      <p className="text-[11px] text-slate-600 leading-snug">
                        {tr(
                          'ஆரம்ப/முடிவு திகதித் தடைகள் இல்லை! மாணவர்கள் எப்போது வேண்டுமானாலும் பதிவுசெய்து தங்கள் வேகத்தில் விடையளிக்கலாம்.',
                          'ආරම්භක/අවසන් දින සීමා නැත! සිසුන්ට ඕනෑම වේලාවක ලියාපදිංචි වී තමන්ගේම වේගයෙන් පිළිතුරු සැපයිය හැක.',
                          'No start/end date locks! Students can register and answer questions anytime at their own pace.'
                        )}
                      </p>
                    </div>
                  </button>
                </div>

                {/* Time Limit Toggle (Timed vs Untimed) */}
                <div className="pt-2 border-t border-indigo-100/80 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setHasTimeLimit(true);
                      if (!duration || duration <= 0) setDuration(45);
                    }}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer flex items-center justify-between gap-3 ${
                      hasTimeLimit
                        ? 'bg-amber-50/70 border-amber-500 ring-1 ring-amber-500 text-amber-950'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                      <div>
                        <p className="font-bold text-xs">{tr('கண்டிப்பான நேரக்கணிப்பு வரம்பு', 'දැඩි ගණන් කිරීමේ කාල සීමාව', 'Strict Countdown Timer')}</p>
                        <p className="text-[10px] text-slate-600">
                          {tr(
                            'ஒதுக்கப்பட்ட நிமிடங்கள் 00:00 ஆகும்போது தானாகச் சமர்ப்பிக்கப்படும்.',
                            'වෙන් කළ මිනිත්තු 00:00 වූ විට ස්වයංක්‍රීයව ඉදිරිපත් වේ.',
                            'Auto-submits when allotted minutes reach 00:00.'
                          )}
                        </p>
                      </div>
                    </div>
                    {hasTimeLimit && (
                      <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="number"
                          min={1}
                          max={360}
                          value={duration || 60}
                          onChange={(e) => setDuration(Math.max(1, Number(e.target.value)))}
                          className="w-16 px-2 py-1 border border-amber-300 rounded-md bg-white text-center font-bold text-slate-900"
                        />
                        <span className="text-[10px] font-bold text-amber-900">{tr('நிமி.', 'මිනි.', 'min')}</span>
                      </div>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setHasTimeLimit(false);
                      setDuration(0);
                    }}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer flex items-center justify-between gap-3 ${
                      !hasTimeLimit
                        ? 'bg-teal-50/80 border-teal-600 ring-1 ring-teal-600 text-teal-950'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <InfinityIcon className="w-4 h-4 text-teal-600 shrink-0" />
                      <div>
                        <p className="font-bold text-xs">{tr('நேரக் கட்டுப்பாடு இல்லை', 'කාල සීමාවක් නොමැත', 'No Time Limit / Untimed')}</p>
                        <p className="text-[10px] text-slate-600">
                          {tr(
                            'நேரக் கடிகாரம் அல்லது தானியங்கி முடிவு இல்லை; பயிற்சிக்கு சிறந்தது.',
                            'කාල ගණකයක් හෝ ස්වයංක්‍රීය අවසන් කිරීමක් නැත; පුහුණුව සඳහා සුදුසුය.',
                            'No countdown clock or timeout auto-submit; ideal for practice.'
                          )}
                        </p>
                      </div>
                    </div>
                    {!hasTimeLimit && <Check className="w-4 h-4 text-teal-600 shrink-0" />}
                  </button>
                </div>
              </div>

              {/* Entry Type & Fee */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
                <h4 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-blue-700" />
                  <span>{tr('நுழைவு வகை & கட்டண அமைப்பு', 'ඇතුළත් වීමේ වර්ගය සහ ගාස්තු', 'Entry Type & Assessment Pricing')}</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-slate-800 mb-1">{tr('நுழைவு வகை', 'ඇතුළත් වීමේ වර්ගය', 'Entry Type')}</label>
                    <div className="grid grid-cols-2 gap-2">
                      {(['Free', 'Paid'] as const).map((et) => (
                        <button
                          key={et}
                          type="button"
                          onClick={() => {
                            setEntryType(et);
                            if (et === 'Free') setEntryFee(0);
                          }}
                          className={`p-2.5 rounded-lg border text-xs font-bold text-center transition-all ${
                            entryType === et
                              ? 'bg-blue-50 border-blue-600 text-blue-900 ring-1 ring-blue-600'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {et === 'Free' ? tr('இலவச நுழைவு', 'නොමිලේ ප්‍රවේශය', 'Free Entry') : tr('கட்டண நுழைவு', 'ගෙවීම් ප්‍රවේශය', 'Paid Entry')}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-800 mb-1">
                      {tr('நுழைவுக் கட்டணம் (LKR)', 'ඇතුළත් වීමේ ගාස්තුව (LKR)', 'Entry Fee (LKR)')} {entryType === 'Paid' && <span className="text-red-500">*</span>}
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={50}
                      disabled={entryType === 'Free'}
                      placeholder={entryType === 'Free' ? tr('அனைத்து மாணவர்களுக்கும் இலவசம்', 'සියලු සිසුන්ට නොමිලේ', 'Free for all students') : tr('எ.கா. 1500', 'උදා: 1500', 'e.g. 1500')}
                      value={entryType === 'Free' ? '' : entryFee}
                      onChange={(e) => setEntryFee(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-slate-100 disabled:text-slate-400"
                    />
                    <p className="text-[11px] text-slate-500 mt-1">
                      {entryType === 'Free'
                        ? tr('பொது பங்கேற்பிற்கு கட்டணம் எதுவும் இல்லை.', 'පොදු සහභාගීත්වය සඳහා ලියාපදිංචි ගාස්තුවක් නොමැත.', 'Zero enrollment cost for public participation.')
                        : tr('இலங்கை ரூபாயில் (LKR) அதிகாரப்பூர்வ பதிவுக் கட்டணம்.', 'ශ්‍රී ලංකා රුපියල් (LKR) වලින් නිල ලියාපදිංචි ගාස්තුව.', 'Official registration fee in Sri Lankan Rupees (LKR).')}
                    </p>
                  </div>
                </div>
              </div>

              {scheduleMode === 'open' && (
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-center gap-2.5">
                  <Globe className="w-4 h-4 text-emerald-600 shrink-0" />
                  <p className="text-[11px] font-semibold">
                    🌐 {tr(
                      'திறந்த அட்டவணை இயக்கப்பட்டுள்ளது: மாணவர்கள் கீழே உள்ள திகதி/நேரக் கட்டுப்பாடுகள் இன்றி எப்போது வேண்டுமானாலும் இப்போட்டி/வினாத்தாளைச் செய்ய முடியும்.',
                      'විවෘත කාලසටහන සක්‍රියයි: පහත දින හා වේලා සීමාවන්ගෙන් තොරව සිසුන්ට ඕනෑම වේලාවක මෙම විභාගයට සහභාගී විය හැක.',
                      'Open Schedule enabled: Students can attempt this paper anytime without date/time locks (date fields below are optional).'
                    )}
                  </p>
                </div>
              )}

              {/* Dates */}
              <div className={`grid grid-cols-1 sm:grid-cols-2 gap-4 transition-opacity ${scheduleMode === 'open' ? 'opacity-55 pointer-events-none' : ''}`}>
                {/* Registration Window */}
                <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3">
                  <h4 className="font-bold text-slate-900 flex items-center gap-1.5 text-sm">
                    <Calendar className="w-4 h-4 text-emerald-600" />
                    <span>{tr('பதிவு காலம்', 'ලියාපදිංචි කාල සීමාව', 'Registration Window')}</span>
                  </h4>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1 text-xs">
                      {tr('பதிவு ஆரம்பத் திகதி', 'ලියාපදිංචි ආරම්භක දිනය', 'Registration Starts Date')}
                    </label>
                    <input
                      type="date"
                      value={registrationStart}
                      onChange={(e) => setRegistrationStart(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1 text-xs">
                      {tr('பதிவு முடிவுத் திகதி', 'ලියාපදිංචි අවසන් දිනය', 'Registration End Date')}
                    </label>
                    <input
                      type="date"
                      value={registrationEnd}
                      onChange={(e) => setRegistrationEnd(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-xs"
                    />
                  </div>
                </div>

                {/* Competition Window */}
                <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3">
                  <h4 className="font-bold text-slate-900 flex items-center gap-1.5 text-sm">
                    <Clock className="w-4 h-4 text-purple-600" />
                    <span>{tr('போட்டி / தேர்வு காலம் & நேரம்', 'තරඟ / විභාග කාලසීමාව සහ වේලාව', 'Competition Examination Window')}</span>
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1 text-xs">
                        {tr('ஆரம்பத் திகதி', 'ආරම්භක දිනය', 'Competition Starts Date')}
                      </label>
                      <input
                        type="date"
                        value={competitionStart}
                        onChange={(e) => setCompetitionStart(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1 text-xs">
                        {tr('ஆரம்ப நேரம்', 'ආරම්භක වේලාව', 'Competition Starts Time')}
                      </label>
                      <input
                        type="time"
                        value={competitionStartTime}
                        onChange={(e) => setCompetitionStartTime(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1 text-xs">
                        {tr('முடிவுத் திகதி', 'අවසන් දිනය', 'Competition End Date')}
                      </label>
                      <input
                        type="date"
                        value={competitionEnd}
                        onChange={(e) => setCompetitionEnd(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1 text-xs">
                        {tr('முடிவு நேரம்', 'අවසන් වේලාව', 'Competition End Time')}
                      </label>
                      <input
                        type="time"
                        value={competitionEndTime}
                        onChange={(e) => setCompetitionEndTime(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-xs"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: PRIZES & HONORS */}
          {activeTab === 'prizes' && (
            <div className="space-y-4 text-xs">
              <div className="flex items-center justify-between p-3.5 bg-amber-50/80 border border-amber-200 rounded-xl">
                <div className="flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-amber-600" />
                  <div>
                    <h4 className="font-bold text-amber-950">{tr('பரிசுகள் & சான்றிதழ் கட்டமைப்பு', 'ත්‍යාග සහ සහතික ව්‍යුහය', 'Prize & Certification Structure')}</h4>
                    <p className="text-[11px] text-amber-800">
                      {tr(
                        'பதக்கங்கள், பணப் பரிசுகள், கோப்பைகள் மற்றும் டிஜிட்டல் சான்றிதழ்களை இயக்கவும்.',
                        'පදක්කම්, මුදල් ත්‍යාග, කුසලාන සහ ඩිජිටල් සහතික සක්‍රිය කරන්න.',
                        'Enable medals, cash grants, trophies, and digital completion certificates.'
                      )}
                    </p>
                  </div>
                </div>
                <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-800">
                  <input
                    type="checkbox"
                    checked={prizesEnabled}
                    onChange={(e) => setPrizesEnabled(e.target.checked)}
                    className="rounded text-blue-600 h-4 w-4"
                  />
                  <span>{tr('பரிசுத் தொகுப்பை இயக்குக', 'ත්‍යාග සක්‍රිය කරන්න', 'Enable Prize Pool')}</span>
                </label>
              </div>

              {prizesEnabled ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-slate-800 mb-1">
                      🥇 {tr('முதலாம் பரிசு / தங்கப் பதக்கம்', 'පළමු ත්‍යාගය / රන් ගෞරවය', 'First Prize / Gold Honor')}
                    </label>
                    <input
                      type="text"
                      placeholder={tr('எ.கா. தங்கப் பதக்கம், கோப்பை & LKR 50,000 பணப் பரிசு', 'උදා: රන් පදක්කම, කුසලානය සහ රු. 50,000 ත්‍යාගය', 'e.g. Gold Medal, Trophy & LKR 50,000 Cash Award')}
                      value={firstPrize}
                      onChange={(e) => setFirstPrize(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-800 mb-1">
                      🥈 {tr('இரண்டாம் பரிசு / வெள்ளிப் பதக்கம்', 'දෙවන ත්‍යාගය / රිදී ගෞරවය', 'Second Prize / Silver Honor')}
                    </label>
                    <input
                      type="text"
                      placeholder={tr('எ.கா. வெள்ளிப் பதக்கம் & LKR 30,000', 'උදා: රිදී පදක්කම සහ රු. 30,000', 'e.g. Silver Medal & LKR 30,000')}
                      value={secondPrize}
                      onChange={(e) => setSecondPrize(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-800 mb-1">
                      🥉 {tr('மூன்றாம் பரிசு / வெண்கலப் பதக்கம்', 'තෙවන ත්‍යාගය / ලෝකඩ ගෞරවය', 'Third Prize / Bronze Honor')}
                    </label>
                    <input
                      type="text"
                      placeholder={tr('எ.கா. வெண்கலப் பதக்கம் & LKR 15,000', 'උදා: ලෝකඩ පදක්කම සහ රු. 15,000', 'e.g. Bronze Medal & LKR 15,000')}
                      value={thirdPrize}
                      onChange={(e) => setThirdPrize(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-800 mb-1">
                      📜 {tr('பங்கேற்புச் சான்றிதழ்', 'සහභාගීත්ව සහතිකය', 'Participation Certificate')}
                    </label>
                    <input
                      type="text"
                      placeholder={tr('எ.கா. அங்கீகரிக்கப்பட்ட சிறப்பு டிஜிட்டல் சான்றிதழ்', 'උදා: සත්‍යාපිත විශිෂ්ටත්වයේ ඩිජිටල් සහතිකය', 'e.g. Verified Digital Certificate of Excellence')}
                      value={participationCertificate}
                      onChange={(e) => setParticipationCertificate(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              ) : (
                <div className="p-6 text-center border-2 border-dashed border-slate-200 rounded-xl bg-slate-50 text-slate-500">
                  {tr(
                    'இப்போட்டிக்கு பரிசுகள் முடக்கப்பட்டுள்ளன. வழக்கமான பங்கேற்புப் பதிவுகள் மட்டுமே வழங்கப்படும்.',
                    'මෙම තරඟය සඳහා ත්‍යාග අක්‍රිය කර ඇත. සාමාන්‍ය සහභාගීත්ව වාර්තා පමණක් ලබා දෙනු ඇත.',
                    'Prizes are disabled for this competition. Standard participation records will be awarded.'
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: QUESTIONS BUILDER */}
          {activeTab === 'questions' && (
            <div className="space-y-4 text-xs">
              {/* Paper Studio Quick Header Config Bar */}
              <div className="p-3.5 bg-gradient-to-r from-blue-50 via-slate-50 to-indigo-50 border border-blue-200 rounded-xl space-y-2.5 shadow-2xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex-1 min-w-[220px]">
                    <label className="text-[11px] font-bold text-slate-800 flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-blue-700" />
                      <span>
                        {tr('வினாத்தாள் / போட்டிப் பெயர்:', 'ප්‍රශ්න පත්‍රයේ / තරඟයේ නම:', 'Question Paper / Competition Title:')}{' '}
                        <span className="text-red-500">*</span>
                      </span>
                    </label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder={tr(
                        'எ.கா. தரம் 10 கணித வினாத்தாள் 2026',
                        'උදා: 10 ශ්‍රේණිය ගණිත වාර පරීක්ෂණ ප්‍රශ්න පත්‍රය 2026',
                        'e.g. Grade 10 Mathematics Term Test Paper 2026'
                      )}
                      className="mt-1 w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-2xs"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div>
                      <label className="text-[10px] font-semibold text-slate-600 block">
                        {tr('பாடம்:', 'විෂය:', 'Subject:')}
                      </label>
                      <input
                        type="text"
                        list="quick-paper-subject-suggestions"
                        placeholder={tr('எ.கா. Mathematics...', 'උදා: Mathematics...', 'e.g. Mathematics...')}
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="mt-0.5 px-2.5 py-1 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-800 w-36 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-2xs"
                      />
                      <datalist id="quick-paper-subject-suggestions">
                        {['Mathematics', 'Science', 'English', 'Tamil', 'ICT', 'Commerce', 'History'].map((c) => (
                          <option key={c} value={c} />
                        ))}
                      </datalist>
                    </div>

                    <div>
                      <label className="text-[10px] font-semibold text-slate-600 block">
                        {tr('தரம்:', 'ශ්‍රේණිය:', 'Grade:')}
                      </label>
                      <input
                        type="text"
                        list="quick-paper-grade-suggestions"
                        placeholder={tr('எ.கா. Grade 10...', 'උදා: Grade 10...', 'e.g. Grade 10...')}
                        value={grade}
                        onChange={(e) => setGrade(e.target.value)}
                        className="mt-0.5 px-2.5 py-1 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-800 w-36 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-2xs"
                      />
                      <datalist id="quick-paper-grade-suggestions">
                        {['Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10', 'Grade 11 (O/L)', 'Grade 12 (A/L)', 'Grade 13 (A/L)'].map((g) => (
                          <option key={g} value={g} />
                        ))}
                      </datalist>
                    </div>

                    <div>
                      <label className="text-[10px] font-semibold text-slate-600 block">
                        {tr('நேர வரம்பு:', 'කාල සීමාව:', 'Time Limit:')}
                      </label>
                      <div className="flex items-center gap-1 mt-0.5">
                        {hasTimeLimit ? (
                          <>
                            <input
                              type="number"
                              min={1}
                              max={360}
                              value={duration || 60}
                              onChange={(e) => setDuration(Math.max(1, Number(e.target.value)))}
                              className="w-14 px-2 py-1 bg-white border border-slate-300 rounded-lg text-xs font-bold text-center text-slate-800"
                            />
                            <span className="text-[10px] text-slate-500 font-medium">{tr('நிமி.', 'මිනි.', 'mins')}</span>
                            <button
                              type="button"
                              onClick={() => {
                                setHasTimeLimit(false);
                                setDuration(0);
                              }}
                              className="ml-1 px-1.5 py-0.5 rounded bg-slate-100 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-[10px] font-bold text-slate-600 hover:text-emerald-800 cursor-pointer"
                              title={tr('நேர வரம்பில்லாத முறைக்கு மாற்றுக', 'කාල සීමාවක් නැති ක්‍රමයට මාරු කරන්න', 'Switch to No Time Limit (Untimed)')}
                            >
                              ∞
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setHasTimeLimit(true);
                              setDuration(30);
                            }}
                            className="px-2.5 py-1 bg-emerald-50 border border-emerald-300 rounded-lg text-[11px] font-bold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                            title={tr('நேர வரம்பை இயக்க கிளிக் செய்யவும்', 'කාල සීමාව සක්‍රිය කිරීමට ක්ලික් කරන්න', 'Click to enable a countdown time limit')}
                          >
                            {tr('∞ வரம்பில்லை', '∞ සීමාවක් නැත', '∞ No Limit')}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Top Controls Bar */}
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <FileQuestion className="w-5 h-5 text-blue-700" />
                    <div>
                      <span className="font-bold text-slate-900 text-sm flex items-center gap-2 flex-wrap">
                        <span>
                          {tr('வினாக்கள் எண்ணிக்கை:', 'ප්‍රශ්න ගණන:', 'Quiz Questions Count:')}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-blue-700 text-white shadow-2xs">
                          {questions.length} {tr('வினாக்கள்', 'ප්‍රශ්න', 'Questions')}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-700 text-white shadow-2xs">
                          {tr('மொத்தம்:', 'මුළු:', 'Total:')} {totalMarks} {tr('புள்ளிகள்', 'ලකුණු', 'Marks')}
                        </span>
                      </span>
                      <span className="text-slate-500 block text-[11px] mt-0.5">
                        {tr('பாடம்:', 'විෂය:', 'Subject:')} {category} • {tr('தரம்:', 'ශ්‍රේණිය:', 'Grade:')} {grade} • {tr('மதிப்பீடு:', 'ඇගයීම:', 'Evaluation:')} {evaluationMode}
                      </span>
                    </div>
                  </div>

                  {/* Stepper and Quick Presets */}
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex flex-wrap items-center gap-1">
                      {[10, 20, 25, 40, 50, 75, 100].map((num) => (
                        <button
                          key={num}
                          type="button"
                          onClick={() => handleSetTargetQuestionCount(num)}
                          className={`px-2 py-0.5 rounded text-[11px] font-bold border transition cursor-pointer ${
                            questions.length === num
                              ? 'bg-blue-600 text-white border-blue-700 shadow-2xs'
                              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                          }`}
                        >
                          {num} {num === 100 ? '🔥' : ''}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-slate-300 shadow-2xs">
                      <button
                        type="button"
                        onClick={() => handleSetTargetQuestionCount(questions.length - 1)}
                        disabled={questions.length <= 1}
                        className="w-6 h-6 rounded bg-slate-100 text-slate-700 font-bold hover:bg-slate-200 disabled:opacity-40 transition flex items-center justify-center text-xs cursor-pointer"
                        title={tr('1 வினாவை நீக்குக', 'ප්‍රශ්න 1ක් අඩු කරන්න', 'Reduce 1 question')}
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min="1"
                        max="100"
                        value={questions.length}
                        onChange={(e) => {
                          const val = parseInt(e.target.value, 10);
                          if (!isNaN(val)) handleSetTargetQuestionCount(val);
                        }}
                        className="w-12 text-center font-bold text-xs bg-white text-slate-900 border-0 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleSetTargetQuestionCount(questions.length + 1)}
                        disabled={questions.length >= 100}
                        className="w-6 h-6 rounded bg-blue-600 text-white font-bold hover:bg-blue-700 disabled:opacity-40 transition flex items-center justify-center text-xs cursor-pointer"
                        title={tr('1 வினாவைச் சேர்க்க', 'ප්‍රශ්න 1ක් එක් කරන්න', 'Add 1 question')}
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-semibold text-slate-500 mr-1">{tr('வினா உருவாக்குக:', 'ප්‍රශ්නයක් සාදන්න:', 'Create Question:')}</span>
                    <button
                      type="button"
                      onClick={() => handleAddQuestion('multiple_choice')}
                      className="px-2.5 py-1.5 rounded-lg bg-blue-700 text-white font-semibold hover:bg-blue-800 transition-colors flex items-center gap-1 shadow-2xs"
                    >
                      <Plus className="w-3.5 h-3.5" /> {tr('பல்தேர்வு', 'බහුවරණ', 'Multiple Choice')}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddQuestion('true_false')}
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50 transition-colors shadow-2xs"
                    >
                      {tr('சரி / தவறு', 'සත්‍ය / අසත්‍ය', 'True / False')}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddQuestion('short_answer')}
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50 transition-colors shadow-2xs"
                    >
                      {tr('குறுகிய விடை', 'කෙටි පිළිතුර', 'Short Answer')}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddQuestion('picture_question')}
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50 transition-colors flex items-center gap-1 shadow-2xs"
                    >
                      <ImageIcon className="w-3.5 h-3.5 text-blue-700" /> {tr('பட வினா', 'රූප ප්‍රශ්නය', 'Picture Question')}
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    {questions.length > 0 && (
                      <button
                        type="button"
                        onClick={handleClearAllQuestions}
                        className="px-3 py-1.5 rounded-lg bg-rose-50 border border-rose-200 hover:bg-rose-100 text-rose-700 font-bold text-xs transition-colors flex items-center gap-1.5 shadow-2xs"
                        title={tr('அனைத்து வினாக்களையும் நீக்குக', 'සියලුම ප්‍රශ්න මකන්න', 'Clear all questions')}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>
                          {tr('அனைத்தையும் நீக்குக', 'සියලු ප්‍රශ්න මකන්න', 'Clear All Questions')}
                        </span>
                      </button>
                    )}
                    <button
                      type="button"
                      id="btn-open-ai-exam-generator"
                      onClick={() => setShowAiExamGeneratorModal(true)}
                      className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-blue-700 via-indigo-700 to-purple-700 hover:from-blue-800 hover:to-purple-800 text-white font-bold text-xs transition-colors flex items-center gap-1.5 shadow-2xs cursor-pointer"
                      title={tr('இலங்கை பாடத்திட்ட & வர்த்தமானி வினாக்களை உருவாக்குக', 'ශ්‍රී ලංකා විෂය නිර්දේශ සහ ගැසට් පත්‍ර අනුකූල ප්‍රශ්න සාදන්න', 'Generate Sri Lankan Curriculum & Gazette Aligned Questions')}
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                      <span>
                        {tr(
                          '🇱🇰 இலங்கை AI வினா ஆக்கி',
                          '🇱🇰 ශ්‍රී ලංකා AI ප්‍රශ්න සාදනය',
                          '🇱🇰 Sri Lankan AI Generator'
                        )}
                      </span>
                    </button>
                    <button
                      type="button"
                      id="btn-open-bulk-import"
                      onClick={() => setShowBulkImportModal(true)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-colors flex items-center gap-1.5 shadow-2xs"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                      <span>
                        {tr(
                          'மொத்தமாக வினாக்கள் ஏற்று (Excel / Text)',
                          'තොග වශයෙන් ප්‍රශ්න උඩුගත කරන්න (Excel / Text)',
                          'Bulk Upload Questions (Excel / Text)'
                        )}
                      </span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Questions List */}
              <div className="space-y-4 max-h-[500px] overflow-y-auto pr-1">
                {questions.length === 0 ? (
                  <div className="text-center py-10 px-4 border-2 border-dashed border-slate-200 rounded-xl bg-slate-50/80 space-y-3">
                    <FileQuestion className="w-10 h-10 mx-auto text-slate-300" />
                    <div>
                      <p className="font-bold text-slate-800 text-sm">
                        {tr('வினாத்தாளில் வினாக்கள் எதுவும் இல்லை', 'ප්‍රශ්න පත්‍රය හිස්ය', 'Question paper is empty')}
                      </p>
                      <p className="text-slate-500 text-[11px] mt-1 max-w-md mx-auto">
                        {tr(
                          'இங்கு வினாக்கள் ஏதும் இல்லை. நீங்கள் புதிதாக வினாவைச் சேர்க்கலாம், AI மூலம் உருவாக்கலாம் அல்லது Excel/Text மூலம் மொத்தமாகப் பதிவேற்றலாம்.',
                          'මෙහි පෙර පිරවූ ප්‍රශ්න නොමැත. ශ්‍රී ලංකා AI මගින් සාදන්න, Excel/Text වෙතින් උඩුගත කරන්න හෝ තනි ප්‍රශ්න එක් කරන්න.',
                          'No pre-filled questions. Generate with Sri Lankan AI, upload from Excel/Text, or add single questions.'
                        )}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setShowAiExamGeneratorModal(true)}
                        className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-700 via-indigo-700 to-purple-700 hover:from-blue-800 hover:to-purple-800 text-white text-xs font-bold transition flex items-center gap-2 shadow-xs cursor-pointer"
                      >
                        <Sparkles className="w-4 h-4 text-amber-300" />
                        <span>
                          {tr(
                            '🇱🇰 இலங்கை பாடத்திட்ட AI வினா ஆக்கி',
                            '🇱🇰 ශ්‍රී ලංකා විෂය නිර්දේශ AI ප්‍රශ්න සාදනය',
                            '🇱🇰 Sri Lankan AI Auto Generator'
                          )}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowBulkImportModal(true)}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition flex items-center gap-2 shadow-xs cursor-pointer"
                      >
                        <FileSpreadsheet className="w-4 h-4" />
                        <span>
                          {tr(
                            'Excel / Text மூலம் பதிவேற்றுக',
                            'Excel / CSV / Text මගින් උඩුගත කරන්න',
                            'Bulk Upload (Excel / CSV / Text)'
                          )}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAddQuestion('multiple_choice')}
                        className="px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-2xs cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>
                          {tr('புதிய வினாவைச் சேர்க்க', 'තනි ප්‍රශ්නයක් එක් කරන්න', 'Add Single Question')}
                        </span>
                      </button>
                    </div>
                  </div>
                ) : (
                  questions.map((q, idx) => (
                    <QuestionEditorCard
                      key={q.id}
                      q={q}
                      idx={idx}
                      totalQuestions={questions.length}
                      appLanguage={currentAppLanguage}
                      onUpdateQuestion={handleUpdateQuestion}
                      onDeleteQuestion={handleDeleteQuestion}
                      onMoveQuestion={handleMoveQuestion}
                      onDuplicateQuestion={handleDuplicateQuestion}
                      onImageUpload={handleImageUpload}
                    />
                  ))
                )}
              </div>
            </div>
          )}

          {/* Footer Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={handleSafeClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors"
            >
              {tr('ரத்து செய்', 'අවලංගු කරන්න', 'Cancel')}
            </button>

            <div className="flex flex-wrap items-center gap-2">
              {isSuperAdmin && (
                <>
                  <button
                    type="button"
                    disabled={pdfExportingMode !== null}
                    onClick={() => handleDownloadDraftPdf(false)}
                    className="px-3.5 py-2 text-xs font-bold rounded-lg border border-indigo-200 text-indigo-800 bg-indigo-50 hover:bg-indigo-100 transition-colors flex items-center gap-1.5 shadow-2xs disabled:opacity-50 cursor-pointer"
                    title={tr(
                      'சூப்பர் அட்மின் மட்டும்: வினாத்தாள் PDF பதிவிறக்கு',
                      'ප්‍රධාන පරිපාලක පමණයි: ප්‍රශ්න පත්‍ර PDF බාගන්න',
                      'Super Admin Only: Download Question Paper PDF'
                    )}
                  >
                    {pdfExportingMode === 'paper' ? (
                      <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
                    ) : (
                      <Download className="w-4 h-4 text-indigo-600" />
                    )}
                    <span>{tr('வினாத்தாள் PDF', 'ප්‍රශ්න PDF', 'Paper PDF')}</span>
                  </button>

                  <button
                    type="button"
                    disabled={pdfExportingMode !== null}
                    onClick={() => handleDownloadDraftPdf(true)}
                    className="px-3.5 py-2 text-xs font-bold rounded-lg border border-emerald-200 text-emerald-800 bg-emerald-50 hover:bg-emerald-100 transition-colors flex items-center gap-1.5 shadow-2xs disabled:opacity-50 cursor-pointer"
                    title={tr(
                      'சூப்பர் அட்மின் மட்டும்: விடைக்குறிப்பு PDF பதிவிறக்கு',
                      'ප්‍රධාන පරිපාලක පමණයි: පිළිතුරු පත්‍ර PDF බාගන්න',
                      'Super Admin Only: Download Answer Key PDF'
                    )}
                  >
                    {pdfExportingMode === 'key' ? (
                      <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
                    ) : (
                      <KeyRound className="w-4 h-4 text-emerald-600" />
                    )}
                    <span>{tr('விடை PDF', 'පිළිතුරු PDF', 'Answer Key PDF')}</span>
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => setIsPreviewOpen(true)}
                className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 text-slate-700 bg-white hover:bg-slate-50 transition-colors flex items-center gap-1.5 shadow-2xs"
              >
                <Eye className="w-4 h-4 text-slate-500" />
                <span>{tr('முன்னோட்டம்', 'පෙරදසුන', 'Preview')}</span>
              </button>

              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => handleSubmit('Draft')}
                className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 text-slate-700 bg-white hover:bg-slate-50 transition-colors shadow-2xs"
              >
                {tr('வரைவாகச் சேமி', 'කෙටුම්පතක් ලෙස සුරකින්න', 'Save as Draft')}
              </button>

              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => handleSubmit('Published')}
                className="px-4 py-2 text-xs font-bold rounded-lg bg-blue-700 text-white hover:bg-blue-800 transition-colors flex items-center gap-2 shadow-xs disabled:opacity-50"
              >
                <img
                  src={APP_LOGO}
                  alt="HNC Logo"
                  className="w-4 h-4 object-contain filter brightness-0 invert"
                  referrerPolicy="no-referrer"
                />
                <span>
                  {isSubmitting
                    ? tr('வெளியிடப்படுகிறது...', 'ප්‍රකාශයට පත් වෙමින්...', 'Publishing...')
                    : tr('போட்டியை வெளியிடு', 'තරඟය ප්‍රකාශයට පත් කරන්න', 'Publish Competition')}
                </span>
              </button>
            </div>
          </div>
        </div>
      </Modal>

      {/* Embedded Preview Modal */}
      {isPreviewOpen && (
        <CompetitionPreviewModal
          isOpen={isPreviewOpen}
          onClose={() => setIsPreviewOpen(false)}
          competition={currentDraftObject}
          onSaveDraft={() => handleSubmit('Draft')}
          onPublish={() => handleSubmit('Published')}
        />
      )}

      {/* Bulk Question Import Modal (Excel / CSV / Text Copy-Paste) */}
      {showBulkImportModal && (
        <BulkQuestionImportModal
          isOpen={showBulkImportModal}
          onClose={() => setShowBulkImportModal(false)}
          onImportQuestions={(newQs, mode, suggestedTitle) => {
            handleBulkImportQuestions(newQs, mode, suggestedTitle);
            setShowBulkImportModal(false);
          }}
          existingCount={questions.length}
          currentLanguage={currentAppLanguage}
          defaultMarks={5}
          competitionType={competitionType}
        />
      )}

      {/* Sri Lankan AI Exam & Quiz Generator Modal */}
      {showAiExamGeneratorModal && (
        <SriLankanAiExamGeneratorModal
          isOpen={showAiExamGeneratorModal}
          onClose={() => setShowAiExamGeneratorModal(false)}
          onImportQuestions={handleAiImportQuestions}
          existingCount={questions.length}
          initialGrade={grade || 'Grade 10'}
          initialSubject={category || 'Mathematics'}
          initialLanguage={language || 'Tamil'}
        />
      )}
    </>
  );
};

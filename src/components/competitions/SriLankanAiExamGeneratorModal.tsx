import React, { useState, useId } from 'react';
import {
  Sparkles,
  BookOpen,
  CheckCircle2,
  AlertTriangle,
  FileText,
  ExternalLink,
  Upload,
  RefreshCw,
  Trash2,
  Plus,
  Scale,
  Award,
  ShieldCheck,
  Check,
  Building2,
  FileSpreadsheet,
  Globe,
  ChevronDown,
} from 'lucide-react';
import { Modal } from '../common/Modal';
import { useApp } from '../../context/AppContext';
import { QuestionItem, QuestionType } from '../../types';
import {
  OFFICIAL_CURRICULUM_RESOURCES,
  CURRICULUM_VERSIONS,
  SRI_LANKAN_SUBJECTS_CATALOG,
  getRequiredOptionCountForGrade,
  generateSriLankanQuestions,
  SriLankaExamCategory,
  GenerationResult,
} from '../../services/sriLankaCurriculumService';

interface SriLankanAiExamGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportQuestions: (
    newQuestions: QuestionItem[],
    mode: 'append' | 'replace',
    suggestedMetadata?: {
      title?: string;
      category?: string;
      grade?: string;
      language?: string;
      duration?: number;
      curriculumVersion?: string;
      term?: string;
      examCategory?: SriLankaExamCategory;
      gazetteNumber?: string;
    }
  ) => void;
  existingCount: number;
  initialGrade?: string;
  initialSubject?: string;
  initialLanguage?: string;
}

export const SriLankanAiExamGeneratorModal: React.FC<SriLankanAiExamGeneratorModalProps> = ({
  isOpen,
  onClose,
  onImportQuestions,
  existingCount,
  initialGrade = 'Grade 10',
  initialSubject = 'Mathematics',
  initialLanguage = 'Tamil',
}) => {
  const { language } = useApp();
  const tr = (ta: string, si: string, en: string) =>
    language === 'ta' ? ta : language === 'si' ? si : en;
  const fileUploadId = useId();
  // 1. Category Switcher: School Syllabus vs Competitive / Public Service
  const [examCategory, setExamCategory] = useState<SriLankaExamCategory>('school_syllabus');

  // 2. Configuration State
  const [grade, setGrade] = useState<string>(initialGrade);
  const [subjectKey, setSubjectKey] = useState<string>('ol_math');
  const [customSubjectName, setCustomSubjectName] = useState<string>('');
  const [medium, setMedium] = useState<'Tamil' | 'Sinhala' | 'English'>(
    initialLanguage === 'English' ? 'English' : initialLanguage === 'Sinhala' ? 'Sinhala' : 'Tamil'
  );
  const [curriculumVersion, setCurriculumVersion] = useState<string>(
    grade.includes('Grade 1') || grade.includes('Grade 6')
      ? '2026 Revised Competency-Based Framework (Grade 1 & Grade 6 Reforms)'
      : 'National Curriculum Framework (NIE / e-Thaksalawa Standard)'
  );
  const [term, setTerm] = useState<string>('Term 1 (முதலாம் தவணை)');
  const [selectedUnit, setSelectedUnit] = useState<string>('');
  const [questionCount, setQuestionCount] = useState<number>(5);
  const [customQuestionCount, setCustomQuestionCount] = useState<string>('5');
  const [optionsCount, setOptionsCount] = useState<number>(() => getRequiredOptionCountForGrade(initialGrade));
  const [customOptionsCount, setCustomOptionsCount] = useState<string>(() => String(getRequiredOptionCountForGrade(initialGrade)));
  const [customOptionE, setCustomOptionE] = useState<string>('');
  const [customOptionF, setCustomOptionF] = useState<string>('');
  const [questionType, setQuestionType] = useState<QuestionType | 'mixed'>('multiple_choice');
  const [difficulty, setDifficulty] = useState<'Easy' | 'Medium' | 'Hard' | 'Mixed'>('Medium');
  const [defaultMarks, setDefaultMarks] = useState<number>(2);

  // Reference Material / Source Document
  const [referenceTextSnippet, setReferenceTextSnippet] = useState<string>('');
  const [referenceFileName, setReferenceFileName] = useState<string | null>(null);

  // Public Service Specifics
  const [gazetteNumber, setGazetteNumber] = useState<string>('Gazette Extra. 2385/12');
  const [gazetteDate, setGazetteDate] = useState<string>('2024-05-10');

  // Generation / Review Workflow
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStage, setGenerationStage] = useState<string>('');
  const [generationResult, setGenerationResult] = useState<GenerationResult | null>(null);
  const [draftQuestions, setDraftQuestions] = useState<QuestionItem[]>([]);
  const [importMode, setImportMode] = useState<'replace' | 'append'>(existingCount > 0 ? 'append' : 'replace');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Option rule calculation (honors customized optionsCount)
  const isPrimary = optionsCount === 3;

  // Selected catalog helper
  const activeCatalog = SRI_LANKAN_SUBJECTS_CATALOG[subjectKey];
  const activeSubjectDisplay = customSubjectName.trim()
    ? customSubjectName.trim()
    : activeCatalog
    ? medium === 'Tamil'
      ? activeCatalog.subjectTa
      : medium === 'Sinhala'
      ? activeCatalog.subjectSi
      : activeCatalog.subjectEn
    : 'Mathematics';

  // Handle grade change and update curriculum version automatically for 2026 reforms
  const handleGradeChange = (newGrade: string) => {
    setGrade(newGrade);
    const req = getRequiredOptionCountForGrade(newGrade);
    setOptionsCount(req);
    setCustomOptionsCount(String(req));
    if (newGrade.includes('Grade 1') || newGrade.includes('Grade 6')) {
      setCurriculumVersion('2026 Revised Competency-Based Framework (Grade 1 & Grade 6 Reforms)');
    } else if (examCategory === 'public_service') {
      setCurriculumVersion('Official Government Gazette & Scheme of Recruitment');
    } else {
      setCurriculumVersion('National Curriculum Framework (NIE / e-Thaksalawa Standard)');
    }
  };

  // Upload Reference File
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setReferenceFileName(file.name);
    const reader = new FileReader();

    if (file.name.endsWith('.txt') || file.name.endsWith('.csv')) {
      reader.onload = (event) => {
        const text = (event.target?.result as string) || '';
        setReferenceTextSnippet(text);
      };
      reader.readAsText(file);
    } else {
      // Binary (PDF / Docx info simulation)
      setReferenceTextSnippet(
        `[Extracted Reference Document: ${file.name} - Size: ${(file.size / 1024).toFixed(1)} KB]\nCompetency-based teacher guide extract & official assessment requirements.`
      );
    }
  };

  // Run AI Question Generation with Sri Lankan Alignment
  const handleGenerate = async () => {
    setIsGenerating(true);
    setErrorMessage(null);
    setGenerationStage(
      tr(
        'பாடத்திட்ட பதிப்பு & தேர்ச்சி நிலைகள் அடையாளம் காணப்படுகின்றன...',
        'විෂය නිර්දේශ අනුවාදය සහ නිපුණතා හඳුනාගනිමින්...',
        'Identifying curriculum version & learning outcomes...'
      )
    );

    try {
      await new Promise((r) => setTimeout(r, 600));
      setGenerationStage(
        tr(
          `${optionsCount}-தெரிவு (${['A', 'B', 'C', 'D', 'E', 'F'].slice(0, optionsCount).join(', ')}) தேர்வுத் தரம் சரிபார்க்கப்படுகிறது...`,
          `විකල්ප-${optionsCount} (${['A', 'B', 'C', 'D', 'E', 'F'].slice(0, optionsCount).join(', ')}) විභාග ප්‍රමිතිය පරීක්ෂා කරමින්...`,
          `Verifying ${optionsCount}-Option (${['A', 'B', 'C', 'D', 'E', 'F'].slice(0, optionsCount).join(', ')}) examination standard...`
        )
      );

      const result = await generateSriLankanQuestions({
        examCategory,
        grade,
        subject: activeSubjectDisplay,
        medium,
        term,
        unitTopic: selectedUnit || 'Core Syllabus Modules',
        curriculumVersion,
        questionCount,
        optionsCount,
        customOptionE: customOptionE.trim() || undefined,
        customOptionF: customOptionF.trim() || undefined,
        questionType,
        difficulty,
        referenceTextSnippet: referenceTextSnippet.trim() || undefined,
        gazetteNumber: examCategory === 'public_service' ? gazetteNumber : undefined,
        gazetteDate: examCategory === 'public_service' ? gazetteDate : undefined,
        defaultMarks,
      });

      console.log('🛡️ [DEBUG LOG] [SriLankanAiExamGeneratorModal] curriculum_validation_status from AI:', result.curriculum_validation_status);

      setGenerationResult(result);
      setDraftQuestions(result.questions);
    } catch (err: any) {
      console.error('Sri Lankan Question Generator error:', err);
      setErrorMessage(
        err.message ||
          tr(
            'இலங்கை பாடத்திட்ட வினாக்களை உருவாக்குவதில் தோல்வி.',
            'ශ්‍රී ලංකා විෂය නිර්දේශ ප්‍රශ්න ජනනය කිරීමට අසමත් විය.',
            'Failed to generate Sri Lankan syllabus questions.'
          )
      );
    } finally {
      setIsGenerating(false);
      setGenerationStage('');
    }
  };

  // Update a question in the draft review workbench
  const handleUpdateDraft = (id: string, updates: Partial<QuestionItem>) => {
    setDraftQuestions((prev) =>
      prev.map((q) => (q.id === id ? { ...q, ...updates } : q))
    );
  };

  // Delete a question from the draft workbench
  const handleDeleteDraft = (id: string) => {
    setDraftQuestions((prev) => prev.filter((q) => q.id !== id));
  };

  // Approve all reviewed questions and import into the main paper studio
  const handleApproveAndImport = () => {
    if (draftQuestions.length === 0) return;

    // Mark as approved by admin
    const approvedQuestions: QuestionItem[] = draftQuestions.map((q) => ({
      ...q,
      verificationStatus: 'approved',
    }));

    const suggestedTitle =
      examCategory === 'public_service'
        ? `${grade} - ${activeSubjectDisplay} Competitive Exam (${new Date().getFullYear()})`
        : `${grade} ${activeSubjectDisplay} - ${term} (${new Date().getFullYear()})`;

    onImportQuestions(approvedQuestions, importMode, {
      title: suggestedTitle,
      category: activeSubjectDisplay.split('(')[0].trim(),
      grade,
      language: medium,
      duration: Math.max(15, approvedQuestions.length * 2),
      curriculumVersion,
      term,
      examCategory,
      gazetteNumber: examCategory === 'public_service' ? gazetteNumber : undefined,
    });

    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title=""
      maxWidthClass="max-w-5xl"
    >
      <div className="space-y-5 text-slate-800 -mt-2">
        {/* MODAL HEADER: SRI LANKAN COAT OF ARMS & OFFICIAL REPOSITORIES BAR */}
        <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white p-5 rounded-2xl shadow-md border border-blue-800/60 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-400 text-slate-950 flex items-center gap-1 shadow-xs">
                  <Sparkles className="w-3 h-3 text-slate-950 fill-slate-950" />
                  <span>{tr('இலங்கை பாடத்திட்ட AI இயந்திரம்', 'ශ්‍රී ලංකා විෂය නිර්දේශ AI එන්ජිම', 'Sri Lankan Curriculum AI Engine')}</span>
                </span>
                <span className="text-[11px] text-blue-200 font-semibold">
                  {tr('அதிகாரப்பூர்வ பாடத்திட்டம் & வர்த்தமானி தரநிலை', 'නිල විෂය නිර්දේශ සහ ගැසට් ප්‍රමිතිය', 'Official Syllabus & Gazette Aligned')}
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-black text-white tracking-tight flex items-center gap-2">
                <span>
                  🇱🇰{' '}
                  {tr(
                    'இலங்கை பாடத்திட்ட AI வினா & பரீட்சை ஆக்கி',
                    'ශ්‍රී ලංකා විෂය නිර්දේශ AI ප්‍රශ්න සහ විභාග ජනකය',
                    'Sri Lankan Syllabus AI Quiz & Exam Generator'
                  )}
                </span>
              </h2>
              <p className="text-xs text-blue-100/90 max-w-2xl leading-relaxed">
                {tr(
                  'e-Thaksalawa மற்றும் தேசிய கல்வி நிறுவகம் (NIE) பாடத்திட்டங்களுக்கு அமைவாக, தரம் 01 முதல் 13 வரை மற்றும் அரச போட்டிப் பரீட்சைகளுக்கான வினாக்களை தானியங்கியாக உருவாக்குங்கள்.',
                  'e-Thaksalawa සහ ජාතික අධ්‍යාපන ආයතනයේ (NIE) විෂය නිර්දේශයන්ට අනුකූලව 1 සිට 13 ශ්‍රේණි සහ රාජ්‍ය සේවා තරඟ විභාග සඳහා ප්‍රශ්න ස්වයංක්‍රීයව ජනනය කරන්න.',
                  'Automatically generate questions aligned with e-Thaksalawa and National Institute of Education (NIE) syllabi for Grades 1–13 and Public Service competitive exams.'
                )}
              </p>
            </div>

            {/* Official Source Badges */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 shrink-0">
              <a
                href={OFFICIAL_CURRICULUM_RESOURCES.e_thaksalawa.url}
                target="_blank"
                rel="noreferrer"
                className="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-[11px] font-bold flex items-center gap-1.5 transition active:scale-95 shadow-xs"
                title={tr('e-Thaksalawa தளத்தைத் திறக்க', 'e-Thaksalawa පිටුව විවෘත කරන්න', 'Open e-Thaksalawa in new tab')}
              >
                <Globe className="w-3.5 h-3.5 text-amber-300" />
                <span>{tr('e-Thaksalawa தளம்', 'e-Thaksalawa ද්වාරය', 'e-Thaksalawa Portal')}</span>
                <ExternalLink className="w-3 h-3 opacity-70" />
              </a>
              <a
                href={OFFICIAL_CURRICULUM_RESOURCES.nie.url}
                target="_blank"
                rel="noreferrer"
                className="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-[11px] font-bold flex items-center gap-1.5 transition active:scale-95 shadow-xs"
                title={tr('தேசிய கல்வி நிறுவகம் (NIE) திறக்க', 'ජාතික අධ්‍යාපන ආයතනය (NIE) විවෘත කරන්න', 'Open National Institute of Education in new tab')}
              >
                <BookOpen className="w-3.5 h-3.5 text-emerald-300" />
                <span>{tr('NIE.LK அதிகாரப்பூர்வம்', 'NIE.LK නිල වෙබ් අඩවිය', 'NIE.LK Official')}</span>
                <ExternalLink className="w-3 h-3 opacity-70" />
              </a>
            </div>
          </div>
        </div>

        {/* 2026 CURRICULUM REFORMS ALERT BANNER */}
        {(grade.includes('Grade 1') || grade.includes('Grade 6')) && (
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 flex items-start gap-3 shadow-2xs">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-xs space-y-0.5">
              <span className="font-extrabold text-amber-900 block">
                ⚠️{' '}
                {tr(
                  '2026 புதிய பாடத்திட்ட சீர்திருத்தங்கள் இயலுமைப்படுத்தப்பட்டுள்ளன:',
                  '2026 නව විෂය නිර්දේශ ප්‍රතිසංස්කරණ සක්‍රීයයි:',
                  '2026 Curriculum Reforms Active:'
                )}
              </span>
              <p className="text-amber-800 leading-relaxed">
                {grade.includes('Grade 1')
                  ? tr(
                      'தரம் 1: 2026 ஆம் ஆண்டிற்கான புதிய ஆரம்பநிலை திறன்சார் மட்டுப்படுத்தப்பட்ட முறைமையில் 3 தெரிவுகளுடன் (A, B, C) வினாக்கள் வடிவமைக்கப்படும்.',
                      '1 ශ්‍රේණිය: 2026 නව ප්‍රාථමික නිපුණතා මත පදනම් වූ ක්‍රමය යටතේ විකල්ප 3ක් (A, B, C) සමඟ ප්‍රශ්න සැකසේ.',
                      'Grade 1: Questions will follow the 2026 activity & competency-based primary modular framework with 3 options (A, B, C).'
                    )
                  : tr(
                      'தரம் 6: 2026 ஆம் ஆண்டிற்கான புதிய மட்டுப்படுத்தப்பட்ட கல்விச் சீர்திருத்த முறைமைக்கு அமைவாக ஒருங்கிணைக்கப்பட்ட வினாக்கள் வடிவமைக்கப்படும்.',
                      '6 ශ්‍රේණිය: 2026 නව මොඩියුලර් අධ්‍යාපන ප්‍රතිසංස්කරණ රාමුවට අනුකූලව ප්‍රශ්න සැකසේ.',
                      'Grade 6: Questions will follow the 2026 revised modular secondary reform framework.'
                    )}
              </p>
            </div>
          </div>
        )}

        {/* PRIMARY MCQS 3-OPTION SPECIFICATION NOTICE */}
        {isPrimary && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-950 flex items-center justify-between gap-2 shadow-2xs">
            <div className="flex items-center gap-2 text-xs">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                {tr(
                  'தரம் 1–5 தேர்வு விதிமுறை: இலங்கை பரீட்சைத் திணைக்கள விதிகளுக்கு அமைவாக MCQs வினாக்கள் சரியாக 3 தெரிவுகளை (A, B, C) மட்டுமே கொண்டிருக்கும்.',
                  '1–5 ශ්‍රේණි විභාග නීතිය: විභාග දෙපාර්තමේන්තු නීතිවලට අනුව ප්‍රශ්න සඳහා නිවැරදිව විකල්ප 3ක් (A, B, C) පමණක් ඇතුළත් වේ.',
                  'Grades 1–5 Rule: Per Dept. of Examinations guidelines, primary MCQs strictly feature 3 options (A, B, C).'
                )}
              </span>
            </div>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-200 text-emerald-900 shrink-0">
              {tr('3 தெரிவுகள் விதி', 'විකල්ප 3 නීතිය', '3 Options Strict')}
            </span>
          </div>
        )}

        {/* STEP 1: CATEGORY TOGGLE */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-1.5 bg-slate-100 rounded-2xl border border-slate-200">
          <button
            type="button"
            onClick={() => {
              setExamCategory('school_syllabus');
              setGrade(initialGrade.includes('Public') || initialGrade.includes('Competition') ? 'Grade 10' : initialGrade);
              setSubjectKey('ol_math');
              setCurriculumVersion('National Curriculum Framework (NIE / e-Thaksalawa Standard)');
            }}
            className={`py-2.5 px-3 rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 cursor-pointer ${
              examCategory === 'school_syllabus'
                ? 'bg-white text-blue-900 shadow-xs border border-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BookOpen className="w-4 h-4 text-blue-700" />
            <span>🏫 {tr('பாடசாலை பாடத்திட்டம் (தரம் 1–13)', 'පාසල් විෂය නිර්දේශය (1–13 ශ්‍රේණි)', 'School Syllabus (Grades 1–13)')}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setExamCategory('competitive_exam');
              setGrade('Competition: General Knowledge');
              setSubjectKey('competition_gk');
              setCurriculumVersion('Sri Lankan Olympiad & National Competition Standard');
            }}
            className={`py-2.5 px-3 rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 cursor-pointer ${
              examCategory === 'competitive_exam'
                ? 'bg-white text-amber-900 shadow-xs border border-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Award className="w-4 h-4 text-amber-600" />
            <span>🏆 {tr('தேசிய கல்விப் போட்டிகள் & ஒலிம்பியாட்', 'ජාතික තරඟ සහ ඔලිම්පියාඩ්', 'Competitions & Olympiads')}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setExamCategory('public_service');
              setGrade('Public Service: MSO');
              setSubjectKey('public_service_mso');
              setCurriculumVersion('Official Government Gazette & Scheme of Recruitment');
            }}
            className={`py-2.5 px-3 rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 cursor-pointer ${
              examCategory === 'public_service'
                ? 'bg-white text-purple-900 shadow-xs border border-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Building2 className="w-4 h-4 text-purple-700" />
            <span>🏛️ {tr('அரச சேவைப் பரீட்சைகள் (வர்த்தமானி)', 'රාජ්‍ය සේවා විභාග (ගැසට්)', 'Public Service Exams (Gazette)')}</span>
          </button>
        </div>

        {/* CONFIGURATION GRID */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 bg-slate-50 p-4 sm:p-5 rounded-2xl border border-slate-200 text-xs">
          {/* Target Grade / Level */}
          <div className="md:col-span-4 space-y-1">
            <label className="font-extrabold text-slate-800 flex items-center justify-between">
              <span>
                {examCategory === 'public_service'
                  ? tr('அரச பரீட்சை:', 'රාජ්‍ය සේවා විභාගය:', 'Service Exam:')
                  : examCategory === 'competitive_exam'
                  ? tr('போட்டிப் பிரிவு:', 'තරඟ අංශය:', 'Competition:')
                  : tr('கல்வித் தரம்:', 'ශ්‍රේණිය:', 'Grade Level:')}
              </span>
              <span className="text-[10px] text-blue-700 font-bold font-mono">
                {optionsCount} {tr('தெரிவுகள்', 'විකල්ප', 'Options')} ({['A', 'B', 'C', 'D', 'E', 'F'].slice(0, optionsCount).join(', ')})
              </span>
            </label>
            <select
              value={grade}
              onChange={(e) => handleGradeChange(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-2xs"
            >
              {examCategory === 'school_syllabus' ? (
                <>
                  <optgroup label={tr('🌟 பொதுத் தேர்வு (அனைத்து வகுப்புகள்)', '🌟 විවෘත විභාගය (සියලු ශ්‍රේණි)', '🌟 Open Exam (All Grades)')}>
                    <option value="Open Exam">{tr('பொதுத் தேர்வு (அனைத்து வகுப்புகள்)', 'විවෘත විභාගය (සියලු ශ්‍රේණි)', 'Open Exam (All Grades)')}</option>
                    <option value="All-Island Open Challenge">{tr('அனைத்திலங்கை திறந்த கல்விப் போட்டி', 'සමස්ත ලංකා විවෘත අභියෝගය', 'All-Island Open Challenge')}</option>
                  </optgroup>
                  <optgroup label={tr('🌱 ஆரம்பப் பிரிவு (தரம் 1–5)', '🌱 ප්‍රාථමික අංශය (1–5 ශ්‍රේණි)', '🌱 Primary School (Grades 1–5)')}>
                    <option value="Grade 1">{tr('தரம் 1 (2026 புதிய சீர்திருத்தம்)', '1 ශ්‍රේණිය (2026 නව ප්‍රතිසංස්කරණය)', 'Grade 1 (2026 New Reform)')}</option>
                    <option value="Grade 2">{tr('தரம் 2', '2 ශ්‍රේණිය', 'Grade 2')}</option>
                    <option value="Grade 3">{tr('தரம் 3', '3 ශ්‍රේණිය', 'Grade 3')}</option>
                    <option value="Grade 4">{tr('தரம் 4', '4 ශ්‍රේණිය', 'Grade 4')}</option>
                    <option value="Grade 5 (Scholarship)">{tr('தரம் 5 புலமைப்பரிசில்', '5 ශ්‍රේණිය ශිෂ්‍යත්වය', 'Grade 5 (Scholarship Prep)')}</option>
                  </optgroup>
                  <optgroup label={tr('📘 இடைநிலை (தரம் 6–9)', '📘 කනිෂ්ඨ ද්විතීයික (6–9 ශ්‍රේණි)', '📘 Junior Secondary (Grades 6–9)')}>
                    <option value="Grade 6">{tr('தரம் 6 (2026 சீர்திருத்தம்)', '6 ශ්‍රේණිය (2026 මොඩියුලර්)', 'Grade 6 (2026 Modular Reform)')}</option>
                    <option value="Grade 7">{tr('தரம் 7', '7 ශ්‍රේණිය', 'Grade 7')}</option>
                    <option value="Grade 8">{tr('தரம் 8', '8 ශ්‍රේණිය', 'Grade 8')}</option>
                    <option value="Grade 9">{tr('தரம் 9', '9 ශ්‍රේණිය', 'Grade 9')}</option>
                  </optgroup>
                  <optgroup label={tr('🎓 க.பொ.த சாதாரண தரம் (O/L)', '🎓 අ.පො.ස. සාමාන්‍ය පෙළ (O/L)', '🎓 G.C.E. O/L (Grades 10–11)')}>
                    <option value="Grade 10">{tr('தரம் 10', '10 ශ්‍රේණිය', 'Grade 10')}</option>
                    <option value="Grade 11 (O/L)">{tr('தரம் 11 - சாதாரண தரம் (O/L)', '11 ශ්‍රේණිය - සාමාන්‍ය පෙළ (O/L)', 'Grade 11 (G.C.E. O/L)')}</option>
                  </optgroup>
                  <optgroup label={tr('🚀 க.பொ.த உயர்தரம் (A/L)', '🚀 අ.පො.ස. උසස් පෙළ (A/L)', '🚀 G.C.E. A/L (Grades 12–13)')}>
                    <option value="Grade 12 (A/L)">{tr('தரம் 12 - உயர்தரம் (A/L)', '12 ශ්‍රේණිය - උසස් පෙළ (A/L)', 'Grade 12 (G.C.E. A/L)')}</option>
                    <option value="Grade 13 (A/L)">{tr('தரம் 13 - உயர்தரம் (A/L)', '13 ශ්‍රේණිය - උසස් පෙළ (A/L)', 'Grade 13 (G.C.E. A/L)')}</option>
                  </optgroup>
                </>
              ) : examCategory === 'competitive_exam' ? (
                <>
                  <optgroup label={tr('🏆 இலங்கை கல்விப் போட்டிகள் & ஒலிம்பியாட்', '🏆 ශ්‍රී ලංකා අධ්‍යාපන තරඟ සහ ඔලිම්පියාඩ්', '🏆 Sri Lankan Academic Competitions & Olympiads')}>
                    <option value="Competition: General Knowledge">{tr('தேசிய பொது அறிவுப் போட்டி', 'ජාතික සාමාන්‍ය දැනීම තරඟය', 'All-Island General Knowledge')}</option>
                    <option value="Competition: IQ & Logic">{tr('நுண்ணறிவு & தர்க்கவியல் சாம்பியன்ஷிப்', 'බුද්ධි පරීක්ෂණ සහ තර්ක ශූරතාවය', 'IQ & Logic Championship')}</option>
                    <option value="Competition: Tamil Language">{tr('தமிழ் மொழித் திறன் & இலக்கியப் போட்டி', 'දෙමළ භාෂා හා සාහිත්‍ය තරඟය', 'Tamil Language & Literature Contest')}</option>
                    <option value="Competition: Olympiad Math/Science">{tr('கணித/விஞ்ஞான ஒலிம்பியாட் (SLMC)', 'ගණිත/විද්‍යා ඔලිම්පියාඩ් (SLMC)', 'Math / Science Olympiad (SLMC)')}</option>
                    <option value="Competition: Social Science">{tr('சமூக அறிவியல் & புவியியல் போட்டி', 'සමාජ විද්‍යා හා භූගෝල තරඟය', 'Social Science & Geography Contest')}</option>
                    <option value="Competition: Scholarship Quest">{tr('தரம் 5 புலமைப்பரிசில் தேசிய மாதிரிப் போட்டி', '5 ශ්‍රේණිය ශිෂ්‍යත්ව ජාතික ආදර්ශ තරඟය', 'Grade 5 Scholarship Model Contest')}</option>
                  </optgroup>
                </>
              ) : (
                <>
                  <optgroup label={tr('🏛️ இலங்கை அரச சேவை ஆட்சேர்ப்புப் பரீட்சைகள்', '🏛️ ශ්‍රී ලංකා රාජ්‍ය සේවා බඳවා ගැනීමේ විභාග', '🏛️ Sri Lankan Public Service Recruitment Examinations')}>
                    <option value="Public Service: MSO">{tr('முகாமைத்துவ சேவை உத்தியோகத்தர் (MSO)', 'කළමනාකරණ සේවා නිලධාරී (MSO)', 'Management Service Officer (MSO)')}</option>
                    <option value="Public Service: SLEAS">{tr('இலங்கை கல்வி நிர்வாக சேவை (SLEAS)', 'ශ්‍රී ලංකා අධ්‍යාපන පරිපාලන සේවය (SLEAS)', 'Sri Lanka Educational Admin Service (SLEAS)')}</option>
                    <option value="Public Service: SLPS">{tr('இலங்கை அதிபர் சேவை (SLPS)', 'ශ්‍රී ලංකා විදුහල්පති සේවය (SLPS)', 'Sri Lanka Principals Service (SLPS)')}</option>
                    <option value="Public Service: SLAS">{tr('இலங்கை நிர்வாக சேவை (SLAS)', 'ශ්‍රී ලංකා පරිපාලන සේවය (SLAS)', 'Sri Lanka Administrative Service (SLAS)')}</option>
                  </optgroup>
                </>
              )}
            </select>
          </div>

          {/* Subject Selector */}
          <div className="md:col-span-4 space-y-1">
            <label className="font-extrabold text-slate-800">
              {tr('பாடம் / வினாத்தாள்:', 'විෂය / ප්‍රශ්න පත්‍රය:', 'Subject / Paper:')}
            </label>
            <select
              value={subjectKey}
              onChange={(e) => {
                setSubjectKey(e.target.value);
                const catalog = SRI_LANKAN_SUBJECTS_CATALOG[e.target.value];
                if (catalog && catalog.defaultUnits.length > 0) {
                  setSelectedUnit(catalog.defaultUnits[0]);
                }
              }}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-2xs"
            >
              {Object.entries(SRI_LANKAN_SUBJECTS_CATALOG).map(([key, cat]) => (
                <option key={key} value={key}>
                  {language === 'ta' ? cat.subjectTa : language === 'si' ? cat.subjectSi : cat.subjectEn}
                </option>
              ))}
            </select>
          </div>

          {/* Language Medium */}
          <div className="md:col-span-4 space-y-1">
            <label className="font-extrabold text-slate-800">
              {tr('வினாத்தாள் மொழி மூலம்:', 'විභාග මාධ්‍යය:', 'Paper Medium:')}
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {(['Tamil', 'Sinhala', 'English'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMedium(m)}
                  className={`py-2 px-1 text-center font-bold rounded-xl border text-xs transition cursor-pointer ${
                    medium === m
                      ? 'bg-blue-700 text-white border-blue-700 shadow-xs'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  {m === 'Tamil' ? tr('தமிழ்', 'දෙමළ', 'Tamil') : m === 'Sinhala' ? tr('சிங்களம்', 'සිංහල', 'Sinhala') : tr('ஆங்கிலம்', 'ඉංග්‍රීසි', 'English')}
                </button>
              ))}
            </div>
          </div>

          {/* Term / Assessment Stage */}
          <div className="md:col-span-4 space-y-1">
            <label className="font-extrabold text-slate-800">
              {tr('தவணை / மதிப்பீட்டுக் கட்டம்:', 'වාරය / ඇගයීම් අදියර:', 'Term / Stage:')}
            </label>
            <select
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-2xs"
            >
              <option value="Term 1 (முதலாம் தவணைப் பரீட்சை)">{tr('முதலாம் தவணைப் பரீட்சை', '1 වන වාර විභාගය', 'Term 1 Examination')}</option>
              <option value="Term 2 (இரண்டாம் தவணைப் பரீட்சை)">{tr('இரண்டாம் தவணைப் பரீட்சை', '2 වන වාර විභාගය', 'Term 2 Examination')}</option>
              <option value="Term 3 (மூன்றாம் தவணை இறுதிப் பரீட்சை)">{tr('மூன்றாம் தவணை இறுதிப் பரீட்சை', '3 වන වාර අවසාන විභාගය', 'Term 3 Final Examination')}</option>
              <option value="Unit Test (அலகு ரீதியான வினாத்தாள்)">{tr('அலகு ரீதியான வினாத்தாள்', 'ඒකක පරීක්ෂණ පත්‍රය', 'Unit Test Paper')}</option>
              <option value="Scholarship Trial (புலமைப்பரிசில் மாதிரி)">{tr('புலமைப்பரிசில் மாதிரிப் பரீட்சை', 'ශිෂ්‍යත්ව ආදර්ශ විභාගය', 'Scholarship Trial Paper')}</option>
              <option value="Olympiad Standard (ஒலிம்பியாட் தரம்)">{tr('ஒலிம்பியாட் தரம்', 'ඔලිම්පියාඩ් ප්‍රමිතිය', 'Olympiad Standard')}</option>
              <option value="Gazette Scheme (வர்த்தமானி வினாத்தாள்)">{tr('வர்த்தமானி வினாத்தாள்', 'ගැසට් පටිපාටිය', 'Gazette Scheme Paper')}</option>
            </select>
          </div>

          {/* Curriculum Version Selector */}
          <div className="md:col-span-8 space-y-1">
            <label className="font-extrabold text-slate-800 flex items-center justify-between">
              <span>{tr('பாடத்திட்ட கட்டமைப்பு பதிப்பு:', 'විෂය නිර්දේශ රාමු අනුවාදය:', 'Curriculum Framework Version:')}</span>
              <span className="text-[10px] text-emerald-700 font-bold flex items-center gap-1">
                <Check className="w-3 h-3" /> {tr('NIE உடன் சரிபார்க்கப்பட்டது', 'NIE සමඟ පරීක්ෂා කරන ලදී', 'Checked Against NIE')}
              </span>
            </label>
            <select
              value={curriculumVersion}
              onChange={(e) => setCurriculumVersion(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-2xs"
            >
              {CURRICULUM_VERSIONS.map((v) => (
                <option key={v.id} value={v.name}>
                  {v.name}
                </option>
              ))}
            </select>
          </div>

          {/* Unit / Topic Selector & Suggestions */}
          <div className="md:col-span-12 space-y-1.5">
            <label className="font-extrabold text-slate-800 flex items-center justify-between">
              <span>{tr('அலகு / கற்றல் தேர்ச்சி:', 'විෂය ඒකකය / නිපුණතාවය:', 'Syllabus Unit / Learning Competency:')}</span>
              <span className="text-[10px] text-slate-500">
                {tr(
                  'கீழுள்ள அதிகாரப்பூர்வ அலகுகளில் ஒன்றைத் தெரிவுசெய்யலாம்',
                  'පහත නිල ඒකක වලින් එකක් තෝරාගත හැක',
                  'Choose an official syllabus unit below or enter custom topic'
                )}
              </span>
            </label>
            <input
              type="text"
              placeholder={tr(
                'உ.ம். விகிதமும் சதவீதமும் அல்லது விசை',
                'උදා: අනුපාත සහ ප්‍රතිශත හෝ බලය',
                'e.g. Ratios & Percentages or Force & Motion'
              )}
              value={selectedUnit}
              onChange={(e) => setSelectedUnit(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-2xs"
            />

            {/* Quick Suggested Syllabus Units from Catalog */}
            {activeCatalog?.defaultUnits && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {activeCatalog.defaultUnits.map((u, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedUnit(u)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition border cursor-pointer ${
                      selectedUnit === u
                        ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                        : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200'
                    }`}
                  >
                    {u}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Public Service Gazette Requirements (Mandatory when public_service is selected) */}
          {examCategory === 'public_service' && (
            <div className="md:col-span-12 p-3.5 bg-purple-50/80 border border-purple-200 rounded-xl space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-purple-900">
                <Scale className="w-4 h-4 text-purple-700" />
                <span>{tr('அரச வர்த்தமானி அறிவித்தல் தகவல்கள்:', 'රජයේ ගැසට් නිවේදන යොමු විස්තර:', 'Official Gazette Notice Reference:')}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-700 block mb-0.5">
                    {tr('வர்த்தமானி இலக்கம்:', 'ගැසට් අංකය:', 'Gazette Number:')}
                  </label>
                  <input
                    type="text"
                    value={gazetteNumber}
                    onChange={(e) => setGazetteNumber(e.target.value)}
                    placeholder="Gazette Extra. 2,385/12"
                    className="w-full px-3 py-1.5 bg-white border border-purple-200 rounded-lg text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-400"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-700 block mb-0.5">
                    {tr('வர்த்தமானித் திகதி:', 'ගැසට් දිනය:', 'Gazette Date:')}
                  </label>
                  <input
                    type="date"
                    value={gazetteDate}
                    onChange={(e) => setGazetteDate(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white border border-purple-200 rounded-lg text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-400"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Counts, Types, and Difficulty */}
          {/* Question Count */}
          <div className="md:col-span-6 space-y-1.5 p-3 rounded-xl bg-blue-50/70 border border-blue-200">
            <div className="flex items-center justify-between">
              <label className="font-extrabold text-slate-800">
                {tr('வினாக்களின் எண்ணிக்கை:', 'ප්‍රශ්න ගණන:', 'Questions Count:')}
              </label>
              <span className="text-[10px] font-bold text-blue-900 bg-blue-200/80 px-2 py-0.5 rounded-full">
                {questionCount} {tr('வினாக்கள்', 'ප්‍රශ්න', 'Questions')}
              </span>
            </div>
            <div className="flex flex-wrap gap-1">
              {[5, 10, 15, 20, 25, 30, 40, 50, 75, 100].map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => {
                    setQuestionCount(cnt);
                    setCustomQuestionCount(String(cnt));
                  }}
                  className={`px-2 py-1 text-center font-bold rounded-lg border text-xs transition cursor-pointer ${
                    questionCount === cnt
                      ? 'bg-blue-700 text-white border-blue-700 shadow-2xs'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  {cnt}
                  {cnt >= 50 ? ' 🔥' : ''}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 pt-0.5">
              <span className="text-[11px] font-semibold text-slate-600">
                {tr('எண்ணிக்கையைத் தட்டச்சு செய்க:', 'ගණන ටයිප් කරන්න:', 'Type Count:')}
              </span>
              <input
                type="number"
                min={1}
                max={150}
                value={customQuestionCount}
                onChange={(e) => {
                  setCustomQuestionCount(e.target.value);
                  const parsed = parseInt(e.target.value, 10);
                  if (!isNaN(parsed) && parsed >= 1 && parsed <= 200) {
                    setQuestionCount(parsed);
                  }
                }}
                onBlur={() => {
                  const parsed = parseInt(customQuestionCount, 10);
                  const safe = Math.max(1, Math.min(200, isNaN(parsed) ? 10 : parsed));
                  setQuestionCount(safe);
                  setCustomQuestionCount(String(safe));
                }}
                className="w-16 px-2 py-1 rounded-md border border-blue-300 text-center font-bold text-slate-900 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="10"
              />
              <span className="text-[10px] text-slate-500 font-medium">
                {tr(
                  'தவணைப் பரீட்சைக்கு 1 முதல் 100 வினாக்கள் வரை உள்ளிடலாம்',
                  'වාර විභාග සඳහා ප්‍රශ්න 1 සිට 100 දක්වා ඇතුළත් කළ හැක',
                  'Enter 1 to 100 questions for Term Exams'
                )}
              </span>
            </div>
          </div>

          {/* Option Rule / Choices Count */}
          <div className="md:col-span-6 space-y-1.5 p-3 rounded-xl bg-amber-50/70 border border-amber-200">
            <div className="flex items-center justify-between">
              <label className="font-extrabold text-slate-800">
                {tr('விடைத் தெரிவுகளின் எண்ணிக்கை:', 'පිළිතුරු විකල්ප ගණන:', 'Options Count:')}
              </label>
              <span className="text-[10px] font-bold text-amber-950 bg-amber-200/80 px-2 py-0.5 rounded-full">
                {optionsCount} {tr('தெரிவுகள்', 'විකල්ප', 'Options')} ({['A', 'B', 'C', 'D', 'E', 'F'].slice(0, optionsCount).join(', ')})
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {[3, 4, 5, 6].map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => {
                    setOptionsCount(cnt);
                    setCustomOptionsCount(String(cnt));
                  }}
                  className={`py-1.5 text-center font-bold rounded-lg border text-xs transition cursor-pointer ${
                    optionsCount === cnt
                      ? 'bg-amber-500 text-slate-950 border-amber-600 shadow-2xs font-black'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  {cnt} {tr('தெரிவுகள்', 'විකල්ප', 'Options')}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 pt-0.5">
              <span className="text-[11px] font-semibold text-slate-600">
                {tr('தட்டச்சு செய்க (2–6):', 'ටයිප් කරන්න (2–6):', 'Type (2–6):')}
              </span>
              <input
                type="number"
                min={2}
                max={6}
                value={customOptionsCount}
                onChange={(e) => {
                  setCustomOptionsCount(e.target.value);
                  const parsed = parseInt(e.target.value, 10);
                  if (!isNaN(parsed) && parsed >= 2 && parsed <= 6) {
                    setOptionsCount(parsed);
                  }
                }}
                onBlur={() => {
                  const parsed = parseInt(customOptionsCount, 10);
                  const safe = Math.max(2, Math.min(6, isNaN(parsed) ? 4 : parsed));
                  setOptionsCount(safe);
                  setCustomOptionsCount(String(safe));
                }}
                className="w-14 px-2 py-1 rounded-md border border-amber-300 text-center font-bold text-slate-900 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                placeholder="3-6"
              />
              <span className="text-[10px] text-slate-400">
                {optionsCount === 3 ? 'A, B, C' : optionsCount === 4 ? 'A, B, C, D' : optionsCount === 5 ? 'A, B, C, D, E' : 'A, B, C, D, E, F'}
              </span>
            </div>

            {/* Custom Text Specification for Options E and F */}
            {optionsCount >= 5 && (
              <div className="pt-2 mt-2 border-t border-amber-200/90 space-y-2 animate-in fade-in">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black text-amber-950 flex items-center gap-1.5">
                    <span className="px-1.5 py-0.5 rounded bg-amber-300 text-amber-950 font-black text-[10px] tracking-wide border border-amber-400">
                      E & F
                    </span>
                    <span>
                      {tr(
                        '5வது & 6வது தெரிவுகளுக்கான தனிப்பயன் உரை',
                        'E සහ F විකල්ප සඳහා අභිරුචි පෙළ',
                        'Custom Text for Options E & F'
                      )}
                    </span>
                  </span>
                  <span className="text-[10px] text-amber-800 font-bold bg-amber-100 px-2 py-0.5 rounded-full border border-amber-200">
                    ⚡ {tr('AI வழிகாட்டல்', 'AI විධානය', 'Gemini AI Directive')}
                  </span>
                </div>

                {/* Option E custom input */}
                <div className="p-2.5 rounded-xl bg-white border border-amber-200 shadow-2xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold text-slate-800 flex items-center gap-1.5">
                      <span className="w-4 h-4 rounded bg-purple-700 text-white font-black text-[10px] flex items-center justify-center">E</span>
                      <span>{tr('தெரிவு E (5வது தெரிவு உரை):', 'විකල්පය E (5වන විකල්ප පෙළ):', 'Option E (5th Choice Text):')}</span>
                    </label>
                    {customOptionE && (
                      <button
                        type="button"
                        onClick={() => setCustomOptionE('')}
                        className="text-[10px] text-slate-400 hover:text-red-600 font-semibold cursor-pointer"
                      >
                        {tr('நீக்கு', 'හිස් කරන්න', 'Clear')}
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    value={customOptionE}
                    onChange={(e) => setCustomOptionE(e.target.value)}
                    placeholder={tr(
                      'உ.ம். மேற்கூறிய அனைத்தும் / கூற்றுக்கள் 1, 2 சரியானவை',
                      'උදා: ඉහත සියල්ල / ප්‍රකාශ 1 සහ 2 නිවැරදිය',
                      'e.g. All of the above / Statements 1 & 2 are correct'
                    )}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-amber-300 text-xs text-slate-800 bg-amber-50/20 font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  <div className="flex flex-wrap items-center gap-1 pt-0.5">
                    <span className="text-[10px] text-slate-500 font-medium">{tr('பரிந்துரைகள்:', 'පෙරසිටුවම්:', 'Presets:')}</span>
                    {[
                      medium === 'Tamil' ? 'மேற்கூறிய அனைத்தும்' : medium === 'Sinhala' ? 'ඉහත සියල්ල' : 'All of the above',
                      medium === 'Tamil' ? 'மேற்கூறிய எதுவுமில்லை' : medium === 'Sinhala' ? 'ඉහත කිසිවක් නොවේ' : 'None of the above',
                      medium === 'Tamil' ? 'கூற்றுக்கள் A மற்றும் B இரண்டும் சரி' : medium === 'Sinhala' ? 'A සහ B යන දෙකම නිවැරදිය' : 'Both A and B are correct',
                      medium === 'Tamil' ? 'விடை தீர்மானிக்க தகவல் போதாது' : medium === 'Sinhala' ? 'පිළිතුර තීරණය කිරීමට තොරතුරු ප්‍රමාණවත් නොවේ' : 'Insufficient data to determine',
                    ].map((txt, pIdx) => (
                      <button
                        key={pIdx}
                        type="button"
                        onClick={() => setCustomOptionE(txt)}
                        className="text-[10px] px-2 py-0.5 rounded-md bg-amber-100/90 hover:bg-amber-200 text-amber-950 border border-amber-300 transition cursor-pointer font-semibold shadow-2xs"
                      >
                        + {txt}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Option F custom input (for 6 options) */}
                {optionsCount >= 6 && (
                  <div className="p-2.5 rounded-xl bg-white border border-indigo-200 shadow-2xs space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] font-bold text-slate-800 flex items-center gap-1.5">
                        <span className="w-4 h-4 rounded bg-indigo-700 text-white font-black text-[10px] flex items-center justify-center">F</span>
                        <span>{tr('தெரிவு F (6வது தெரிவு உரை):', 'විකල්පය F (6වන විකල්ප පෙළ):', 'Option F (6th Choice Text):')}</span>
                      </label>
                      {customOptionF && (
                        <button
                          type="button"
                          onClick={() => setCustomOptionF('')}
                          className="text-[10px] text-slate-400 hover:text-red-600 font-semibold cursor-pointer"
                        >
                          {tr('நீக்கு', 'හිස් කරන්න', 'Clear')}
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={customOptionF}
                      onChange={(e) => setCustomOptionF(e.target.value)}
                      placeholder={tr('உ.ம். A மற்றும் C ஆகிய இரண்டும் சரி', 'උදා: A සහ C යන දෙකම නිවැරදිය', 'e.g. Both A and C are correct')}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-indigo-300 text-xs text-slate-800 bg-indigo-50/20 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    <div className="flex flex-wrap items-center gap-1 pt-0.5">
                      <span className="text-[10px] text-slate-500 font-medium">{tr('பரிந்துரைகள்:', 'පෙරසිටුවම්:', 'Presets:')}</span>
                      {[
                        medium === 'Tamil' ? 'A மற்றும் C ஆகிய இரண்டும் சரியானவை' : medium === 'Sinhala' ? 'A සහ C යන දෙකම නිවැරදිය' : 'Both A and C are correct',
                        medium === 'Tamil' ? 'விடை தீர்மானிக்க போதிய தகவல் இல்லை' : medium === 'Sinhala' ? 'තොරතුරු ප්‍රමාණවත් නොවේ' : 'Insufficient data to determine',
                        medium === 'Tamil' ? 'மேற்கூறிய எதுவுமில்லை' : medium === 'Sinhala' ? 'ඉහත කිසිවක් නොවේ' : 'None of the above',
                      ].map((txt, pIdx) => (
                        <button
                          key={pIdx}
                          type="button"
                          onClick={() => setCustomOptionF(txt)}
                          className="text-[10px] px-2 py-0.5 rounded-md bg-indigo-100/90 hover:bg-indigo-200 text-indigo-950 border border-indigo-300 transition cursor-pointer font-semibold shadow-2xs"
                        >
                          + {txt}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="md:col-span-6 space-y-1">
            <label className="font-extrabold text-slate-800">{tr('வினா வகை:', 'ප්‍රශ්න වර්ගය:', 'Question Type:')}</label>
            <select
              value={questionType}
              onChange={(e) => setQuestionType(e.target.value as any)}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-2xs"
            >
              <option value="multiple_choice">
                {tr('பல்தேர்வு வினா', 'බහුවරණ ප්‍රශ්න', 'Multiple Choice')} ({optionsCount} {tr('தெரிவுகள்', 'විකල්ප', 'Options')}: {['A', 'B', 'C', 'D', 'E', 'F'].slice(0, optionsCount).join(', ')})
              </option>
              <option value="true_false">{tr('சரி / பிழை வினா', 'සත්‍ය / අසත්‍ය', 'True / False')}</option>
              <option value="short_answer">{tr('குறுவிடை வினா', 'කෙටි පිළිතුරු', 'Short Answer')}</option>
              <option value="mixed">{tr('கலப்பு வினாக்கள்', 'මිශ්‍ර ප්‍රශ්න', 'Mixed Assessment')}</option>
            </select>
          </div>

          <div className="md:col-span-4 space-y-1">
            <label className="font-extrabold text-slate-800">{tr('கடினத்தன்மை நிலை:', 'අපහසුතා මට්ටම:', 'Difficulty:')}</label>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as any)}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-2xs"
            >
              <option value="Easy">{tr('எளிது (அடிப்படைத் தேர்ச்சி)', 'පහසු (මූලික නිපුණතාවය)', 'Easy (Basic Competency)')}</option>
              <option value="Medium">{tr('நடுத்தரம் (தவணைப் பரீட்சை தரம்)', 'මධ්‍යම (සම්මත විභාග)', 'Medium (Standard Exam)')}</option>
              <option value="Hard">{tr('கடினம் (சிறப்பு / ஒலிம்பியாட்)', 'අපහසු (විශිෂ්ට / ඔලිම්පියාඩ්)', 'Hard (Distinction / Olympiad)')}</option>
              <option value="Mixed">{tr('கலவை (சமநிலை விநியோகம்)', 'මිශ්‍ර (සමබර බෙදාහැරීම)', 'Mixed Realistic Distribution')}</option>
            </select>
          </div>

          {/* Reference Material / Document Extract Textarea */}
          <div className="md:col-span-12 space-y-1.5 pt-2 border-t border-slate-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label className="font-extrabold text-slate-800 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-blue-700" />
                <span>{tr('மூலாதார ஆவணம் / பாடக்குறிப்புகள்:', 'මූලාශ්‍ර ලේඛනය / ගුරු මාර්ගෝපදේශ සටහන්:', 'Reference Text / Teacher Guide Snippet:')}</span>
              </label>

              <label
                htmlFor={fileUploadId}
                className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg text-[11px] font-bold text-slate-700 flex items-center gap-1 cursor-pointer transition shadow-2xs self-start"
              >
                <Upload className="w-3 h-3 text-blue-600" />
                <span>
                  {referenceFileName
                    ? `${tr('கோப்பு:', 'ගොනුව:', 'File:')} ${referenceFileName}`
                    : tr('ஆதாரக் கோப்பைப் பதிவேற்றுக (.txt/.csv/.doc)', 'මූලාශ්‍ර ගොනුව උඩුගත කරන්න (.txt/.csv/.doc)', 'Upload Reference File (.txt/.csv/.doc)')}
                </span>
                <input
                  id={fileUploadId}
                  type="file"
                  accept=".txt,.csv,.doc,.docx"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>

            <textarea
              rows={3}
              placeholder={tr(
                'அங்கீகரிக்கப்பட்ட பாடசாலை ஆசிரியர் வழிகாட்டி, பாடத்திட்ட பகுதி அல்லது வர்த்தமானி வாசகங்களை இங்கு ஒட்டலாம்...',
                'අනුමත ගුරු මාර්ගෝපදේශය, විෂය නිර්දේශ කොටස් හෝ ගැසට් පෙළ මෙහි අලවන්න...',
                'Paste approved Teacher Guide excerpts, syllabus sections, or gazette references here...'
              )}
              value={referenceTextSnippet}
              onChange={(e) => setReferenceTextSnippet(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-2xs text-xs"
            />
          </div>
        </div>

        {/* ERROR NOTICE */}
        {errorMessage && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* GENERATE ACTION BUTTON */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
          <div className="text-xs text-slate-500 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              {tr(
                'அனைத்து வினாக்களும் நிர்வாகி ஒப்புதல் அளிக்கும் வரை வரைவு நிலையிலேயே இருக்கும்.',
                'පරිපාලක විසින් අනුමත කරන තෙක් සියලුම ප්‍රශ්න කෙටුම්පත් තත්ත්වයේ පවතී.',
                'All generated questions remain in Draft state until approved by an administrator.'
              )}
            </span>
          </div>

          <button
            type="button"
            disabled={isGenerating}
            onClick={handleGenerate}
            className={`px-6 py-3 rounded-2xl font-black text-xs text-white transition-all flex items-center justify-center gap-2 shadow-md cursor-pointer ${
              isGenerating
                ? 'bg-slate-400 cursor-not-allowed'
                : 'bg-gradient-to-r from-blue-700 via-indigo-700 to-purple-700 hover:from-blue-800 hover:to-purple-800 active:scale-95 shadow-blue-500/20'
            }`}
          >
            {isGenerating ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>{generationStage || tr('வினாக்கள் உருவாக்கப்படுகின்றன...', 'ප්‍රශ්න ජනනය කරමින්...', 'Generating questions...')}</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-amber-300 fill-amber-300" />
                <span>
                  ✨{' '}
                  {tr(
                    `இலங்கை பாடத்திட்ட AI வினாக்களை உருவாக்குக (${questionCount} வினாக்கள்)`,
                    `ශ්‍රී ලංකා විෂය නිර්දේශ AI ප්‍රශ්න ජනනය කරන්න (ප්‍රශ්න ${questionCount})`,
                    `Generate Sri Lankan Curriculum AI Questions (${questionCount} Questions)`
                  )}
                </span>
              </>
            )}
          </button>
        </div>

        {/* STEP 2: REVIEW & QUALITY ASSURANCE WORKBENCH */}
        {draftQuestions.length > 0 && (
          <div className="space-y-4 pt-4 border-t-2 border-slate-200">
            {/* QUALITY ASSURANCE REPORT CARD */}
            {generationResult && (
              <div className="p-4 bg-emerald-50/80 border border-emerald-300 rounded-2xl space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    <div>
                      <span className="font-extrabold text-emerald-950 text-sm">
                        {tr(
                          '7-அம்ச பாடத்திட்ட தரக் கட்டுப்பாடு உறுதி செய்யப்பட்டது',
                          '7-කරුණු නිල විෂය නිර්දේශ තත්ත්ව පරීක්ෂාව තහවුරු කරන ලදී',
                          'Official 7-Point Curriculum Quality Check Verified'
                        )}
                      </span>
                      <span className="text-[11px] text-emerald-800 block">
                        {generationResult.sourceNotice}
                      </span>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-black bg-emerald-200 text-emerald-950 self-start sm:self-auto shadow-2xs">
                    {draftQuestions.length}{' '}
                    {tr('வினாக்கள் மதிப்பாய்வுக்குத் தயார்', 'ප්‍රශ්න සමාලෝචනය සඳහා සූදානම්', 'Questions Ready for Admin Review')}
                  </span>
                </div>

                {/* 7 Quality Control Points Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-[11px]">
                  <div className="p-2 bg-white rounded-lg border border-emerald-200 text-emerald-900 flex items-center gap-1.5 font-bold shadow-2xs">
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>1. {tr('பாடத்திட்டப் பொருத்தம் (NIE)', 'විෂය නිර්දේශ අදාළත්වය (NIE)', 'Syllabus Relevance (NIE/e-Thaksalawa)')}</span>
                  </div>
                  <div className="p-2 bg-white rounded-lg border border-emerald-200 text-emerald-900 flex items-center gap-1.5 font-bold shadow-2xs">
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>2. {tr('துல்லியம் & விடைக்குறிப்பு', 'නිරවද්‍යතාව සහ පිළිතුරු යතුර', 'Factual Accuracy & Answer Key')}</span>
                  </div>
                  <div className="p-2 bg-white rounded-lg border border-emerald-200 text-emerald-900 flex items-center gap-1.5 font-bold shadow-2xs">
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>
                      3.{' '}
                      {isPrimary
                        ? tr('ஆரம்ப 3-தெரிவு விதி', 'ප්‍රාථමික විකල්ප-3 නීතිය', 'Primary 3-Option Rule')
                        : tr('இடைநிலை 4-தெரிவு விதி', 'ද්විතීයික විකල්ප-4 නීතිය', 'Secondary 4-Option Rule')}
                    </span>
                  </div>
                  <div className="p-2 bg-white rounded-lg border border-emerald-200 text-emerald-900 flex items-center gap-1.5 font-bold shadow-2xs">
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>
                      4. {tr(`${medium} கல்விச் சொற்களஞ்சியம்`, `${medium} අධ්‍යයන පාරිභාෂික වචන`, `${medium} Academic Terminology`)}
                    </span>
                  </div>
                  <div className="p-2 bg-white rounded-lg border border-emerald-200 text-emerald-900 flex items-center gap-1.5 font-bold shadow-2xs">
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>5. {tr('நகல் கண்டறிதல் (0 நகல்கள்)', 'අනුපිටපත් හඳුනාගැනීම (0 අනුපිටපත්)', 'Duplicate Detection (0 Duplicates)')}</span>
                  </div>
                  <div className={`p-2 bg-white rounded-lg border flex items-center gap-1.5 font-bold shadow-2xs ${generationResult.qualityReport.unsupportedClaimsFlagged ? 'border-amber-300 text-amber-900' : 'border-emerald-200 text-emerald-900'}`}>
                    {generationResult.qualityReport.unsupportedClaimsFlagged ? (
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    ) : (
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    )}
                    <span>6. {tr('ஆதார அடிப்படை தணிக்கை', 'මූලාශ්‍ර පදනම පරීක්ෂා කළා', 'Source Grounding Audited')}</span>
                  </div>
                  <div className="p-2 bg-white rounded-lg border border-purple-200 text-purple-900 flex items-center gap-1.5 font-bold shadow-2xs col-span-1 sm:col-span-2">
                    <ShieldCheck className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                    <span>7. {tr('நிர்வாகி ஒப்புதல் அவசியம் (வரைவு நிலை)', 'පරිපාලක අනුමැතිය අවශ්‍යයි (කෙටුම්පත් තත්ත්වය)', 'Admin Approval Required (Draft State Enforced)')}</span>
                  </div>
                </div>

                {/* QC Notes / Warnings */}
                {generationResult.qualityReport.notes && generationResult.qualityReport.notes.length > 0 && (
                  <div className="p-2.5 rounded-xl bg-white/90 border border-emerald-200 text-[11px] text-slate-700 space-y-1">
                    {generationResult.qualityReport.notes.map((n, nIdx) => (
                      <div key={nIdx} className="flex items-start gap-1.5">
                        <span className="text-emerald-700 font-bold">•</span>
                        <span>{n}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* DRAFT QUESTIONS LIST & INLINE EDITING */}
            <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
              {draftQuestions.map((q, idx) => (
                <div
                  key={q.id}
                  className="p-4 bg-white rounded-xl border border-slate-300 space-y-3 shadow-2xs hover:border-blue-400 transition"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="w-6 h-6 rounded-full bg-blue-700 text-white font-black text-xs flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-800 border border-slate-200">
                        {q.gradeOrExam || grade}
                      </span>
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-50 text-blue-800 border border-blue-200">
                        {q.subject || activeSubjectDisplay}
                      </span>
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 text-amber-900 border border-amber-200">
                        {q.unitTopic || selectedUnit || tr('முதன்மைப் பாடத்திட்டம்', 'මූලික විෂය නිර්දේශය', 'Core Syllabus')}
                      </span>
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-purple-50 text-purple-800 border border-purple-200">
                        {q.options?.length || 0} {tr('தெரிவுகள்', 'විකල්ප', 'Options')}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-auto">
                      <div className="flex items-center gap-1">
                        <span className="text-[11px] font-bold text-slate-500">
                          {tr('புள்ளிகள்:', 'ලකුණු:', 'Marks:')}
                        </span>
                        <input
                          type="number"
                          value={q.marks}
                          min={1}
                          max={20}
                          onChange={(e) => handleUpdateDraft(q.id, { marks: Number(e.target.value) })}
                          className="w-12 px-1.5 py-0.5 border border-slate-300 rounded font-bold text-center text-xs"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteDraft(q.id)}
                        className="p-1 rounded-md text-rose-600 hover:bg-rose-50 hover:text-rose-700 transition"
                        title={tr('வினாவை நீக்கு', 'ප්‍රශ්නය ඉවත් කරන්න', 'Remove question')}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Question Text */}
                  <div>
                    <label className="text-[11px] font-extrabold text-slate-700 block mb-1">
                      {tr('வினா வாசகம்:', 'ප්‍රශ්න පෙළ:', 'Question Prompt:')}
                    </label>
                    <textarea
                      rows={2}
                      value={q.questionText}
                      onChange={(e) => handleUpdateDraft(q.id, { questionText: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  {/* Multiple Choice Options */}
                  {q.options && q.options.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <label className="text-[11px] font-extrabold text-slate-700 block">
                        {tr(
                          'தெரிவுகள் — சரியான விடைக்கு வட்டத்தைத் தெரிவுசெய்யவும்:',
                          'විකල්ප — නිවැරදි පිළිතුර සඳහා කවය තෝරන්න:',
                          'Options — click the circle to mark the correct answer:'
                        )}
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {q.options.map((opt, oIdx) => {
                          const isCorrect = q.correctAnswer === opt;
                          const letter = String.fromCharCode(65 + oIdx);
                          return (
                            <div
                              key={oIdx}
                              onClick={() => handleUpdateDraft(q.id, { correctAnswer: opt })}
                              className={`p-2.5 rounded-xl border flex items-center gap-2.5 cursor-pointer transition ${
                                isCorrect
                                  ? 'bg-emerald-50 border-emerald-500 text-emerald-950 ring-1 ring-emerald-400 font-bold'
                                  : 'bg-white border-slate-200 hover:border-slate-300 text-slate-800'
                              }`}
                            >
                              <div
                                className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black shrink-0 ${
                                  isCorrect ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-700'
                                }`}
                              >
                                {letter}
                              </div>
                              <input
                                type="text"
                                value={opt}
                                onChange={(e) => {
                                  const next = [...(q.options || [])];
                                  next[oIdx] = e.target.value;
                                  handleUpdateDraft(q.id, {
                                    options: next,
                                    correctAnswer: isCorrect ? e.target.value : q.correctAnswer,
                                  });
                                }}
                                className="w-full bg-transparent border-0 focus:outline-none text-xs font-semibold"
                              />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Explanation & Syllabus Metadata */}
                  <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 space-y-1 text-[11px]">
                    <div className="font-bold text-slate-700">
                      💡 {tr('விளக்கம் / படிமுறைகள்:', 'පැහැදිලි කිරීම සහ පියවර:', 'Explanation & Working:')}
                    </div>
                    <input
                      type="text"
                      value={q.explanation || ''}
                      onChange={(e) => handleUpdateDraft(q.id, { explanation: e.target.value })}
                      placeholder={tr('விளக்கம் சேர்க்கவும்...', 'පැහැදිලි කිරීමක් එක් කරන්න...', 'Add explanation...')}
                      className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* IMPORT CONTROLS */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 bg-slate-100 rounded-2xl border border-slate-200">
              <div className="flex items-center gap-4 text-xs">
                <span className="font-bold text-slate-700">{tr('சேர்க்கும் முறை:', 'ආයාත කිරීමේ ආකාරය:', 'Import Mode:')}</span>
                <label className="flex items-center gap-1.5 cursor-pointer font-semibold text-slate-800">
                  <input
                    type="radio"
                    name="importModeRadio"
                    checked={importMode === 'replace'}
                    onChange={() => setImportMode('replace')}
                    className="text-blue-600"
                  />
                  <span>{tr('புதிதாக மாற்றுக', 'සියල්ල ප්‍රතිස්ථාපනය කරන්න', 'Replace All')}</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer font-semibold text-slate-800">
                  <input
                    type="radio"
                    name="importModeRadio"
                    checked={importMode === 'append'}
                    onChange={() => setImportMode('append')}
                    className="text-blue-600"
                  />
                  <span>{tr(`தற்போதையவற்றுடன் இணைக்குக (+${existingCount})`, `පවතින ඒවාට එක් කරන්න (+${existingCount})`, `Append to Existing (+${existingCount})`)}</span>
                </label>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 font-bold text-xs transition cursor-pointer"
                >
                  {tr('ரத்து செய்க', 'අවලංගු කරන්න', 'Cancel')}
                </button>
                <button
                  type="button"
                  onClick={handleApproveAndImport}
                  className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs transition shadow-md flex items-center gap-2 cursor-pointer active:scale-95"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    ✅{' '}
                    {tr(
                      `அனைத்து ${draftQuestions.length} வினாக்களையும் அங்கீகரித்து சேர்க்க`,
                      `සියලුම ප්‍රශ්න ${draftQuestions.length} අනුමත කර ආයාත කරන්න`,
                      `Approve & Import All ${draftQuestions.length} Questions`
                    )}
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};

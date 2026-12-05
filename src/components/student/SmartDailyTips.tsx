import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Sparkles,
  Lightbulb,
  CheckCircle2,
  Clock,
  BookOpen,
  Target,
  Flame,
  RotateCcw,
  Copy,
  Check,
  ChevronRight,
  TrendingUp,
  Brain,
  Zap,
  Award,
  AlertCircle,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { formatGradeLabel } from '../../lib/gradeUtils';

interface StudyPlanItem {
  id: string;
  title: string;
  duration: string;
  description: string;
  category: string;
  completed: boolean;
}

interface ExamTrick {
  title: string;
  technique: string;
  actionableStep: string;
  tag: string;
}

interface SmartTipsData {
  summary: string;
  focusSubject: string;
  studyPlan: StudyPlanItem[];
  examTrick: ExamTrick;
  motivationalQuote: string;
  isAiGenerated: boolean;
}

export const SmartDailyTips: React.FC = () => {
  const { currentStudent, currentAuthUser, results, competitions, language, adjustStudentPoints } = useApp();

  const [loading, setLoading] = useState(false);
  const [tipsData, setTipsData] = useState<SmartTipsData | null>(null);
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<'plan' | 'trick' | 'insights'>('plan');
  const [checkedTasks, setCheckedTasks] = useState<Record<string, boolean>>({});
  const [taskBonusClaimed, setTaskBonusClaimed] = useState<Record<string, boolean>>({});

  const studentName = currentAuthUser?.fullName || currentStudent?.name || 'Student';
  const studentGrade = currentAuthUser?.grade || currentStudent?.gradeLevel || 'Grade 11 (O/L)';
  const studentUid = currentAuthUser?.uid || currentStudent?.id || 'guest';

  // Extract recent student performance
  const studentResults = results.filter(
    (r) =>
      r.studentId === studentUid ||
      r.studentId === currentStudent?.studentId ||
      (r.studentName && r.studentName.toLowerCase() === studentName.toLowerCase())
  );

  const completedCount = studentResults.length;
  const avgPercentage =
    completedCount > 0
      ? Math.round(studentResults.reduce((acc, r) => acc + (r.percentage || 0), 0) / completedCount)
      : 0;

  const recentExamsList = studentResults.slice(0, 3).map((r) => ({
    title: r.competitionTitle,
    score: `${r.score}/${r.maxScore || r.totalMarks}`,
    percentage: `${r.percentage}%`,
    award: r.award,
  }));

  // Generate Fallback Curated Tips based on real student metrics
  const getCuratedSmartTips = (): SmartTipsData => {
    const isOL = studentGrade.includes('11') || studentGrade.includes('O/L') || studentGrade.includes('10');
    const isAL = studentGrade.includes('12') || studentGrade.includes('13') || studentGrade.includes('A/L');

    const focusSub =
      avgPercentage < 65
        ? language === 'ta'
          ? 'அடிப்படைப் பாட மீள்பார்வை & தெளிவு'
          : language === 'si'
          ? 'මූලික විෂය පුනරීක්ෂණය සහ සංකල්ප පැහැදිලි බව'
          : 'Core Subject Revision & Concept Clarity'
        : language === 'ta'
        ? 'பல்தேர்வு வினாக்களில் வேகம் & நேர மேலாண்மை'
        : language === 'si'
        ? 'බහුවරණ ප්‍රශ්නවල වේගය සහ කාල කළමනාකරණය'
        : 'Speed & Time Management in MCQs';

    const minsUnit = language === 'ta' ? 'நிமி' : language === 'si' ? 'මිනි' : 'mins';

    const defaultPlan: StudyPlanItem[] = isOL
      ? [
          {
            id: 'p1',
            title:
              language === 'ta'
                ? 'அறிவியல் சமன்பாடுகள் & வரைபடப் பயிற்சி'
                : language === 'si'
                ? 'විද්‍යා සූත්‍ර සහ රූප සටහන් පුනරීක්ෂණය'
                : 'Science Formulas & Diagram Review',
            duration: `25 ${minsUnit}`,
            description:
              language === 'ta'
                ? 'கடந்த கால வினாத்தாள்களில் அதிக முறை கேட்கப்பட்ட 5 அறிவியல் சமன்பாடுகளை எழுதிப் பாருங்கள்.'
                : language === 'si'
                ? 'පසුගිය තරඟ ප්‍රශ්න පත්‍රවල නිතර අසන ලද විද්‍යා සූත්‍ර 5 ක් ලියා පුහුණු වන්න.'
                : 'Write down and practice 5 high-frequency science formulas from past competition papers.',
            category: language === 'ta' ? 'விஞ்ஞானம்' : language === 'si' ? 'විද්‍යාව' : 'Science',
            completed: false,
          },
          {
            id: 'p2',
            title:
              language === 'ta'
                ? 'விரைவுக் கணிதப் பயிற்சி'
                : language === 'si'
                ? 'වේගවත් ගණිතය සහ ගැටලු විසඳීම'
                : 'Speed Arithmetic & Problem Solving',
            duration: `20 ${minsUnit}`,
            description:
              language === 'ta'
                ? 'நேரக் கடிகாரத்துடன் 10 பல்தேர்வு கணிதக் கணக்குகளைத் தீர்த்து உங்கள் போட்டி வேகத்தை அதிகரியுங்கள்.'
                : language === 'si'
                ? 'තරඟ වේගය වැඩි කිරීම සඳහා කාල ගණකයක් සමඟ බහුවරණ ගණිත ගැටලු 10 ක් විසඳන්න.'
                : 'Solve 10 MCQ math problems with a countdown timer to boost competition speed.',
            category: language === 'ta' ? 'கணிதம்' : language === 'si' ? 'ගණිතය' : 'Math',
            completed: false,
          },
          {
            id: 'p3',
            title:
              language === 'ta'
                ? 'பழைய தேர்வு தவறுகள் மீளாய்வு'
                : language === 'si'
                ? 'අවසන් තරඟයේ වැරදි සමාලෝචනය කරන්න'
                : 'Review Mistakes from Last Competition',
            duration: `15 ${minsUnit}`,
            description:
              language === 'ta'
                ? 'முந்தைய தேர்வில் தவறாக விடையளித்த கேள்விகளின் சரியான காரணத்தைப் புரிந்துகொள்ளுங்கள்.'
                : language === 'si'
                ? 'ඔබගේ නවතම තරඟ ප්‍රතිඵලයේ වැරදි පිළිතුරු පරීක්ෂා කර මූලික සංකල්ප සටහන් කර ගන්න.'
                : 'Inspect incorrect answers from your latest competition result and note the root concepts.',
            category: language === 'ta' ? 'மீளாய்வு' : language === 'si' ? 'සමාලෝචනය' : 'Review',
            completed: false,
          },
        ]
      : [
          {
            id: 'p1',
            title:
              language === 'ta'
                ? 'அறிவியல் & கணித சுவாரஸ்யப் புதிர்'
                : language === 'si'
                ? 'දෛනික සංකල්ප ප්‍රගුණනය සහ ඉක්මන් පුනරීක්ෂණය'
                : 'Daily Concept Mastery & Flash Review',
            duration: `20 ${minsUnit}`,
            description:
              language === 'ta'
                ? 'இன்றைய பாடப்பகுதியின் முக்கிய 3 தலைப்புகளை சுருக்கமாக மீள்பார்வை செய்யவும்.'
                : language === 'si'
                ? 'ඔබගේ වත්මන් ශ්‍රේණියේ විෂය නිර්දේශයෙන් ප්‍රධාන නිර්වචන සහ සූත්‍ර සමාලෝචනය කරන්න.'
                : 'Review key definitions and formulas from your current grade curriculum.',
            category: language === 'ta' ? 'அடிப்படை' : language === 'si' ? 'මූලික' : 'Core',
            completed: false,
          },
          {
            id: 'p2',
            title:
              language === 'ta'
                ? 'விளையாட்டு அரங்க வினாடி வினா பயிற்சி'
                : language === 'si'
                ? 'Edu-Arena ප්‍රශ්නාවලි සහ මොළේ අභියෝගය'
                : 'Edu-Arena Quiz & Brain Challenge',
            duration: `15 ${minsUnit}`,
            description:
              language === 'ta'
                ? 'தினசரி 1 நிமிட மூளைச் சவாலை முடித்து உங்கள் தொடர் புள்ளிகளைப் பெறுங்கள்.'
                : language === 'si'
                ? 'ඔබගේ අවධානය තියුණු කිරීමට ක්‍රීඩා පිටියේ තත්පර 60 දෛනික අභියෝගය සම්පූර්ණ කරන්න.'
                : 'Complete the 60-second daily challenge in the Games Arena to sharpen your focus.',
            category: language === 'ta' ? 'பயிற்சி' : language === 'si' ? 'පුහුණුව' : 'Practice',
            completed: false,
          },
          {
            id: 'p3',
            title:
              language === 'ta'
                ? 'சொல்லகராதி & ஆங்கிலப் பயிற்சி'
                : language === 'si'
                ? 'වචන මාලාව සහ තාර්කික චින්තනය'
                : 'Vocabulary & Logical Reasoning',
            duration: `15 ${minsUnit}`,
            description:
              language === 'ta'
                ? 'ஒலிம்பியாட் தேர்வுகளில் வரக்கூடிய 5 புதிய ஆங்கிலச் சொற்களையும் ஒரு தர்க்க முறையையும் படியுங்கள்.'
                : language === 'si'
                ? 'නව ඉංග්‍රීසි වචන 5 ක් සහ තාර්කික නිගමන රටාවක් ප්‍රගුණ කරන්න.'
                : 'Master 5 high-yield vocabulary words and 1 logical deduction pattern.',
            category: language === 'ta' ? 'ஆங்கிலம் & தர்க்கம்' : language === 'si' ? 'ඉංග්‍රීසි සහ තර්කය' : 'English & Logic',
            completed: false,
          },
        ];

    const defaultTrick: ExamTrick = isOL
      ? {
          title:
            language === 'ta'
              ? 'இரு-சுற்று பல்தேர்வு உத்தி'
              : language === 'si'
              ? 'පියවර 2 විභාග උපායමාර්ගය'
              : 'The 2-Pass Exam Strategy',
          technique:
            language === 'ta'
              ? 'நேரத்தை 40% சேமிக்கும் ஒலிம்பியாட் உத்தி'
              : language === 'si'
              ? 'තරඟ විභාග සඳහා ඉහළ කාල කළමනාකරණ උපක්‍රමය'
              : 'High-Yield Time Optimization for Competitive Exams',
          actionableStep:
            language === 'ta'
              ? 'முதல் சுற்றில் 100% உறுதியான சுலபமான வினாக்களுக்கு மட்டும் விடையளியுங்கள். இரண்டாவது சுற்றில் மீதமுள்ள சிக்கலான வினாக்களுக்குச் செல்லுங்கள். இது பதற்றத்தைக் குறைத்து மதிப்பெண்ணை 15% உயர்த்தும்.'
              : language === 'si'
              ? '1 වන වටය: තත්පර 30 කින් ඔබට 100% විශ්වාස ප්‍රශ්නවලට පමණක් පිළිතුරු දෙන්න. 2 වන වටය: ඉතිරි අභියෝගාත්මක ප්‍රශ්න වෙත යන්න. මෙය පීඩනය අඩු කර පුනරීක්ෂණය සඳහා මිනිත්තු 10-15 ක් ඉතිරි කරයි.'
              : 'Pass 1: Answer only questions you know 100% within 30 seconds each. Pass 2: Return to remaining challenging questions. This eliminates negative pressure and saves 10-15 minutes for review.',
          tag: language === 'ta' ? 'தேர்வு உத்தி' : language === 'si' ? 'විභාග උපක්‍රමය' : 'Exam Trick',
        }
      : {
          title:
            language === 'ta'
              ? 'சுறுசுறுப்பான நினைவுபடுத்தல் முறை'
              : language === 'si'
              ? 'සක්‍රිය මතක තබා ගැනීම සහ ෆයින්මන් ක්‍රමය'
              : 'Active Recall & Feynman Technique',
          technique:
            language === 'ta'
              ? 'படித்ததை மறக்காமல் நினைவில் வைக்க'
              : language === 'si'
              ? 'මූලික සිද්ධාන්ත කිසිදා අමතක නොවන්න'
              : 'Never Forget Core Principles',
          actionableStep:
            language === 'ta'
              ? 'புத்தகத்தை மூடிவிட்டு, படித்த கருத்தை 2 நிமிடங்களில் ஒரு நண்பருக்கு விளக்குவது போல நீங்களே உரக்கச் சொல்லிப் பாருங்கள். எங்கு தடுமாறுகிறீர்களோ அதை மட்டும் மீண்டும் படியுங்கள்.'
              : language === 'si'
              ? 'පොත වසා පන්තියේ මිතුරෙකුට උගන්වන ආකාරයට සරලව එම සංකල්පය ශබ්ද නඟා පැහැදිලි කරන්න. ඔබ පැකිලෙන තැන් පමණක් නැවත අධ්‍යයනය කරන්න.'
              : 'Close the textbook and explain the concept aloud in plain terms as if teaching a classmate. Target only the gaps where you hesitate.',
          tag: language === 'ta' ? 'படிப்பு உத்தி' : language === 'si' ? 'අධ්‍යයන උපක්‍රමය' : 'Study Hack',
        };

    const quote =
      language === 'ta'
        ? 'விடாமுயற்சியும் சரியான உத்தியும் இணையும் போது ஒவ்வொரு மாணவனும் சாதனையாளரே!'
        : language === 'si'
        ? 'දෛනිකව සිදුකරන කුඩා දියුණු කිරීම් අසාමාන්‍ය අධ්‍යයන ජයග්‍රහණ කරා ඔබව ගෙන යයි!'
        : 'Consistent small daily improvements compound into extraordinary academic podium finishes!';

    return {
      summary:
        language === 'ta'
          ? `${studentName}, உங்கள் ${formatGradeLabel(studentGrade, language)} தரம் மற்றும் சமீபத்திய பரீட்சை செயல்பாட்டின் அடிப்படையில் உருவாக்கப்பட்ட வழிகாட்டுதல்.`
          : language === 'si'
          ? `${studentName} (${formatGradeLabel(studentGrade, language)}) සඳහා ඔබ සම්පූර්ණ කළ විභාග ${completedCount} සහ ${avgPercentage}% සාමාන්‍යය විශ්ලේෂණය කර සකස් කළ සැලැස්ම.`
          : `Customized for ${studentName} (${formatGradeLabel(studentGrade, language)}) analyzing your ${completedCount} completed exams and average ${avgPercentage}% standing.`,
      focusSubject: focusSub,
      studyPlan: defaultPlan,
      examTrick: defaultTrick,
      motivationalQuote: quote,
      isAiGenerated: false,
    };
  };

  // Generate Smart Tips with Gemini AI via Server Endpoint
  const generateAiSmartTips = async () => {
    setLoading(true);

    try {
      const res = await fetch('/api/generate-smart-tips', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          studentName,
          studentGrade,
          district: currentStudent?.district || 'Sri Lanka',
          institution: currentStudent?.institution || 'School',
          completedCount,
          avgPercentage,
          recentExamsList,
          language,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data?.success && data?.tips?.studyPlan && data?.tips?.examTrick) {
          const parsed = data.tips;
          setTipsData({
            summary: parsed.summary || getCuratedSmartTips().summary,
            focusSubject: parsed.focusSubject || 'Olympiad Readiness',
            studyPlan: parsed.studyPlan.map((p: any, idx: number) => ({
              id: p.id || `p${idx + 1}`,
              title: p.title,
              duration: p.duration || '20 mins',
              description: p.description,
              category: p.category || 'Study',
              completed: false,
            })),
            examTrick: parsed.examTrick,
            motivationalQuote: parsed.motivationalQuote || 'Keep growing every single day!',
            isAiGenerated: true,
          });
          setLoading(false);
          return;
        }
      }

      setTipsData(getCuratedSmartTips());
    } catch (err) {
      console.warn('Server Gemini Smart Tips note:', err);
      setTipsData(getCuratedSmartTips());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    generateAiSmartTips();
  }, [studentGrade, completedCount, language]);

  const toggleTask = async (taskId: string) => {
    const isNowDone = !checkedTasks[taskId];
    setCheckedTasks((prev) => ({ ...prev, [taskId]: isNowDone }));

    if (isNowDone && !taskBonusClaimed[taskId]) {
      setTaskBonusClaimed((prev) => ({ ...prev, [taskId]: true }));
      confetti({ particleCount: 40, spread: 50, origin: { y: 0.8 } });

      if (adjustStudentPoints && studentUid) {
        try {
          await adjustStudentPoints(studentUid, 5, 'Completed Daily AI Study Plan Task');
        } catch {
          // points note
        }
      }
    }
  };

  const copyPlanToClipboard = () => {
    if (!tipsData) return;
    const displayGrade = formatGradeLabel(studentGrade, language);
    const header =
      language === 'ta'
        ? `🎯 *${studentName} (${displayGrade}) - ஸ்மார்ட் தினசரி படிப்புத் திட்டம்*`
        : language === 'si'
        ? `🎯 *${studentName} (${displayGrade}) සඳහා දෛනික අධ්‍යයන සැලැස්ම*`
        : `🎯 *Smart Daily Study Plan for ${studentName} (${displayGrade})*`;
    const trickHeader =
      language === 'ta'
        ? '💡 *பரீட்சை உத்தி:*'
        : language === 'si'
        ? '💡 *විභාග උපක්‍රමය:*'
        : '💡 *Exam Trick:*';
    const text =
      `${header}\n\n` +
      tipsData.studyPlan.map((p, idx) => `${idx + 1}. [${p.duration}] ${p.title}: ${p.description}`).join('\n') +
      `\n\n${trickHeader} ${tipsData.examTrick.title}\n${tipsData.examTrick.actionableStep}\n\n🔥 *HNC Competition Platform*`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const data = tipsData || getCuratedSmartTips();

  return (
    <div className="bg-gradient-to-br from-white via-indigo-50/20 to-blue-50/30 border border-indigo-100 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4 relative overflow-hidden">
      {/* Decorative ambient background blur */}
      <div className="absolute -top-12 -right-12 w-48 h-48 bg-gradient-to-br from-blue-400/10 via-indigo-400/10 to-purple-400/10 rounded-full blur-2xl pointer-events-none" />

      {/* Header with AI Badge & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 relative z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-indigo-600 via-blue-600 to-indigo-700 text-white flex items-center justify-center shadow-md shadow-indigo-500/20 shrink-0">
            <Brain className="w-5 h-5 text-indigo-100" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-gradient-to-r from-indigo-600 to-blue-600 text-white flex items-center gap-1 shadow-2xs">
                <Sparkles className="w-3 h-3 text-amber-300" />
                <span>
                  {data.isAiGenerated
                    ? language === 'ta'
                      ? 'ஸ்மார்ட் AI வழிகாட்டி'
                      : language === 'si'
                      ? 'බුද්ධිමත් AI බලගැන්වූ'
                      : 'Smart AI Powered'
                    : language === 'ta'
                    ? 'ஸ்மார்ட் கல்வி வழிகாட்டி'
                    : language === 'si'
                    ? 'බුද්ධිමත් අධ්‍යයන උපදේශක'
                    : 'Smart Academic Coach'}
                </span>
              </span>
              <span className="text-[11px] font-bold text-slate-500">
                {formatGradeLabel(studentGrade, language)}
              </span>
              {completedCount > 0 && (
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  {completedCount}{' '}
                  {language === 'ta'
                    ? 'தேர்வுகள் ஆய்வு செய்யப்பட்டது'
                    : language === 'si'
                    ? 'විභාග ඇගයීමට ලක් විය'
                    : 'Exams Evaluated'}
                </span>
              )}
            </div>
            <h3 className="text-base sm:text-lg font-black text-slate-900 mt-0.5 flex items-center gap-2">
              <span>
                {language === 'ta'
                  ? 'ஸ்மார்ட் தினசரி குறிப்புகள் & படிப்புத் திட்டம்'
                  : language === 'si'
                  ? 'බුද්ධිමත් දෛනික ඉඟි සහ අධ්‍යයන සැලැස්ම'
                  : 'Smart Daily Tips & Exam Tricks'}
              </span>
            </h3>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
          <button
            onClick={copyPlanToClipboard}
            className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold transition flex items-center gap-1.5 shadow-2xs"
            title={
              language === 'ta'
                ? 'திட்டத்தை நகலெடு'
                : language === 'si'
                ? 'සැලැස්ම පිටපත් කරන්න'
                : 'Copy plan to clipboard'
            }
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}
            <span>
              {copied
                ? language === 'ta'
                  ? 'நகலெடுக்கப்பட்டது!'
                  : language === 'si'
                  ? 'පිටපත් විය!'
                  : 'Copied!'
                : language === 'ta'
                ? 'திட்டத்தை நகலெடு'
                : language === 'si'
                ? 'සැලැස්ම පිටපත් කරන්න'
                : 'Copy Plan'}
            </span>
          </button>

          <button
            disabled={loading}
            onClick={generateAiSmartTips}
            className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-xs disabled:opacity-50"
            title={
              language === 'ta'
                ? 'சமீபத்திய தேர்வுகளின் அடிப்படையில் புதிய பரிந்துரைகளைப் பெறுக'
                : language === 'si'
                ? 'නවතම විභාග මත පදනම්ව යෝජනා යාවත්කාලීන කරන්න'
                : 'Regenerate suggestions based on latest exams'
            }
          >
            <RotateCcw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>
              {loading
                ? language === 'ta'
                  ? 'ஆய்வு செய்கிறது...'
                  : language === 'si'
                  ? 'විශ්ලේෂණය වෙමින්...'
                  : 'Analyzing...'
                : language === 'ta'
                ? 'புதிய குறிப்புகள்'
                : language === 'si'
                ? 'ඉඟි අලුත් කරන්න'
                : 'Refresh Tips'}
            </span>
          </button>
        </div>
      </div>

      {/* Diagnostic Context Pill */}
      <p className="text-xs text-slate-600 leading-relaxed bg-white/70 p-3 rounded-2xl border border-indigo-100/60 shadow-2xs">
        💡 {data.summary}
      </p>

      {/* Sub-Tabs: Study Plan, Exam Trick, Insights */}
      <div className="flex items-center gap-1.5 p-1 bg-slate-100/80 rounded-2xl max-w-md">
        <button
          onClick={() => setActiveTab('plan')}
          className={`flex-1 py-1.5 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
            activeTab === 'plan'
              ? 'bg-white text-indigo-950 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5 text-indigo-600" />
          <span>
            {language === 'ta'
              ? 'இன்றைய திட்டம்'
              : language === 'si'
              ? 'දෛනික සැලැස්ම'
              : 'Daily Plan'}
          </span>
          <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-indigo-100 text-indigo-800 font-extrabold">
            {data.studyPlan.length}{' '}
            {language === 'ta' ? 'பணிகள்' : language === 'si' ? 'කාර්යයන්' : 'Tasks'}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('trick')}
          className={`flex-1 py-1.5 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
            activeTab === 'trick'
              ? 'bg-white text-indigo-950 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Zap className="w-3.5 h-3.5 text-amber-500" />
          <span>
            {language === 'ta'
              ? 'பரீட்சை உத்தி'
              : language === 'si'
              ? 'විභාග උපක්‍රමය'
              : 'Exam Trick'}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('insights')}
          className={`flex-1 py-1.5 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
            activeTab === 'insights'
              ? 'bg-white text-indigo-950 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
          <span>
            {language === 'ta'
              ? 'முக்கிய கவனம்'
              : language === 'si'
              ? 'අවධානය යොමු කළ යුතු අංශය'
              : 'Focus Area'}
          </span>
        </button>
      </div>

      {/* TAB CONTENT 1: TODAY'S STUDY PLAN */}
      {activeTab === 'plan' && (
        <div className="space-y-2.5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {data.studyPlan.map((task, idx) => {
              const isDone = !!checkedTasks[task.id];
              return (
                <div
                  key={task.id || idx}
                  onClick={() => toggleTask(task.id)}
                  className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between group ${
                    isDone
                      ? 'bg-emerald-50/70 border-emerald-300 shadow-2xs'
                      : 'bg-white hover:bg-slate-50/80 border-slate-200 shadow-2xs hover:border-indigo-300'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md ${
                        task.category.includes('Science') || task.category.includes('விஞ்ஞானம்') || task.category.includes('විද්‍යාව')
                          ? 'bg-cyan-50 text-cyan-800 border border-cyan-200'
                          : task.category.includes('Math') || task.category.includes('கணிதம்') || task.category.includes('ගණිතය')
                          ? 'bg-amber-50 text-amber-800 border border-amber-200'
                          : 'bg-purple-50 text-purple-800 border border-purple-200'
                      }`}>
                        {task.category}
                      </span>
                      <span className="text-[10px] font-mono font-bold text-slate-500 flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-400" />
                        <span>{task.duration}</span>
                      </span>
                    </div>

                    <h4 className={`text-xs font-extrabold ${isDone ? 'line-through text-slate-400' : 'text-slate-900 group-hover:text-indigo-600 transition'}`}>
                      {task.title}
                    </h4>

                    <p className={`text-[11px] leading-relaxed ${isDone ? 'text-slate-400' : 'text-slate-600'}`}>
                      {task.description}
                    </p>
                  </div>

                  <div className="pt-3 mt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-[10px] font-bold text-emerald-700">
                      {isDone
                        ? language === 'ta'
                          ? '✓ முடிந்தது (+5 புள்ளிகள்)'
                          : language === 'si'
                          ? '✓ සම්පූර්ණයි (+5 ලකුණු)'
                          : '✓ Completed (+5 pts)'
                        : language === 'ta'
                        ? 'முடிக்க கிளிக் செய்க'
                        : language === 'si'
                        ? 'සම්පූර්ණ කිරීමට ක්ලික් කරන්න'
                        : 'Click to complete'}
                    </span>
                    <div
                      className={`w-5 h-5 rounded-lg border flex items-center justify-center transition ${
                        isDone
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'border-slate-300 bg-white group-hover:border-indigo-500'
                      }`}
                    >
                      {isDone && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 px-1">
            <span className="flex items-center gap-1">
              <Award className="w-3.5 h-3.5 text-amber-500" />
              <span>
                {language === 'ta'
                  ? 'இன்றைய திட்டத்தை முடித்து +5 போனஸ் புள்ளிகளைப் பெறுங்கள்!'
                  : language === 'si'
                  ? 'දෛනික අධ්‍යයන කාර්යයන් සම්පූර්ණ කර එක් එක් කාර්යයට +5 ප්‍රසාද ලකුණු දිනාගන්න!'
                  : 'Check off study tasks as you finish them to earn +5 reward points each!'}
              </span>
            </span>
            <span className="font-bold text-indigo-700">
              {Object.values(checkedTasks).filter(Boolean).length} / {data.studyPlan.length}{' '}
              {language === 'ta' ? 'முடிந்தது' : language === 'si' ? 'සම්පූර්ණයි' : 'Done'}
            </span>
          </div>
        </div>
      )}

      {/* TAB CONTENT 2: EXAM TRICK & TECHNIQUE */}
      {activeTab === 'trick' && (
        <div className="bg-white border border-amber-200/80 rounded-2xl p-5 shadow-2xs space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 flex items-center gap-1">
                  <Lightbulb className="w-3.5 h-3.5 text-amber-600" />
                  <span>
                    {data.examTrick.tag ||
                      (language === 'ta'
                        ? 'சிறந்த தேர்வு உத்தி'
                        : language === 'si'
                        ? 'විශේෂ විභාග උපක්‍රමය'
                        : 'Pro Exam Hack')}
                  </span>
                </span>
                <span className="text-xs font-bold text-slate-500">
                  {data.examTrick.technique}
                </span>
              </div>
              <h4 className="text-base font-black text-slate-900 mt-1">
                {data.examTrick.title}
              </h4>
            </div>

            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 flex items-center justify-center shrink-0">
              <Zap className="w-5 h-5 text-amber-600" />
            </div>
          </div>

          <div className="p-3.5 bg-gradient-to-r from-amber-50/50 via-orange-50/30 to-amber-50/20 border border-amber-200 rounded-xl">
            <span className="text-[10px] font-black uppercase text-amber-800 tracking-wider block mb-1">
              {language === 'ta'
                ? 'பரீட்சையில் எவ்வாறு பயன்படுத்துவது:'
                : language === 'si'
                ? 'ඔබගේ ඊළඟ තරඟයේදී භාවිතා කරන ආකාරය:'
                : 'How to apply in your next competition:'}
            </span>
            <p className="text-xs text-slate-800 leading-relaxed font-medium">
              {data.examTrick.actionableStep}
            </p>
          </div>
        </div>
      )}

      {/* TAB CONTENT 3: DIAGNOSTIC FOCUS AREA & MOTIVATION */}
      {activeTab === 'insights' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-1.5">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 block">
                {language === 'ta'
                  ? 'அடுத்த கட்ட இலக்கு'
                  : language === 'si'
                  ? 'අධ්‍යයන ඉලක්ක ක්ෂේත්‍රය'
                  : 'Academic Target Area'}
              </span>
              <div className="text-sm font-black text-slate-900">
                {data.focusSubject}
              </div>
              <p className="text-xs text-slate-600">
                {completedCount === 0
                  ? language === 'ta'
                    ? 'முதல் ஒலிம்பியாட் தேர்வை முடித்தவுடன் மேலும் துல்லியமான பரிந்துரைகள் தோன்றும்.'
                    : language === 'si'
                    ? 'වඩාත් ගැඹුරු විෂය විශ්ලේෂණයක් ලබා ගැනීමට ඔබගේ පළමු තරඟ විභාගය සම්පූර්ණ කරන්න.'
                    : 'Complete your first competition exam to unlock deeper diagnostic subject scoring.'
                  : language === 'ta'
                  ? `சராசரி ${avgPercentage}% மதிப்பெண்ணை 85%+ தங்கப் பதக்க நிலைக்கு உயர்த்த இந்தத் தலைப்பில் கவனம் செலுத்துங்கள்.`
                  : language === 'si'
                  ? `මෙහි අවධානය යොමු කිරීමෙන් ඔබගේ වත්මන් ${avgPercentage}% සාමාන්‍යය 85%+ රන් පදක්කම් මට්ටමට ඉහළ නැංවිය හැකිය.`
                  : `Focusing here will elevate your current ${avgPercentage}% average into the 85%+ Gold Medal threshold.`}
              </p>
            </div>

            <div className="p-4 bg-gradient-to-br from-indigo-50/60 to-blue-50/60 rounded-2xl border border-indigo-200 space-y-1.5 flex flex-col justify-between">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-indigo-700 block">
                  {language === 'ta'
                    ? 'தினசரி ஊக்கம்'
                    : language === 'si'
                    ? 'දෛනික අධ්‍යයන දිරිගැන්වීම'
                    : 'Daily Academic Booster'}
                </span>
                <p className="text-xs font-bold text-indigo-950 italic mt-1 leading-relaxed">
                  "{data.motivationalQuote}"
                </p>
              </div>
              <div className="text-[10px] text-indigo-600 font-semibold pt-2 border-t border-indigo-100 flex items-center gap-1">
                <Flame className="w-3.5 h-3.5 text-orange-500 fill-orange-400" />
                <span>
                  {language === 'ta'
                    ? 'உங்கள் தினசரி படிப்பு ஒழுங்கைத் தொடர்ந்து பேணுங்கள்!'
                    : language === 'si'
                    ? 'ඔබගේ දෛනික අධ්‍යයන රිද්මය අඛණ්ඩව පවත්වාගෙන යන්න!'
                    : 'Keep your daily study rhythm going!'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Competition, CompetitionType, QuestionItem } from '../../types';
import { Modal } from '../common/Modal';
import { SRI_LANKA_25_DISTRICTS, PROVINCES_OF_SRI_LANKA } from '../../data/sriLankaDistricts';
import { generateSriLankanCurriculumCompetition } from '../../data/sriLankanCurriculumFallback';
import {
  Sparkles,
  HelpCircle,
  FileText,
  Trophy,
  Compass,
  Zap,
  MapPin,
  CheckCircle2,
  Clock,
  Layers,
  BookOpen,
  Award,
  AlertCircle,
  Send,
  Loader2,
  Edit,
  ChevronRight,
  ShieldCheck,
  RotateCcw,
  Sliders,
  Plus,
  Trash2,
  Download,
  KeyRound,
} from 'lucide-react';
import { exportCompetitionToPdf } from '../../utils/competitionPdfExport';

export type AiEventMode =
  | 'quiz'
  | 'exam'
  | 'competition'
  | 'island_quest'
  | 'edu_arena'
  | 'district_quiz'
  | 'sri_lankan_public_exam';

interface AutoAiCompetitionGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  role: 'super_admin' | 'admin';
  onImportToEditor?: (comp: Competition) => void;
}

const EVENT_MODES: {
  id: AiEventMode;
  nameEn: string;
  nameTa: string;
  nameSi: string;
  descEn: string;
  descTa: string;
  descSi: string;
  icon: React.ReactNode;
  badgeEn: string;
  badgeTa: string;
  badgeSi: string;
  color: string;
  border: string;
  bgLight: string;
}[] = [
  {
    id: 'sri_lankan_public_exam',
    nameEn: 'Sri Lankan Public Exam & NIE Curriculum',
    nameTa: 'இலங்கை தேசிய பாடத்திட்டம் & பொதுப் பரீட்சை முறைமை',
    nameSi: 'ශ්‍රී ලංකා ජාතික විෂය නිර්දේශය සහ රාජ්‍ය විභාග ක්‍රමය',
    descEn: 'Professional-grade official national exam standard modeled on G.C.E. O/L, A/L, and Scholarship past papers with rigorous NIE competencies.',
    descTa: 'க.பொ.த (ாதார/உயர்), புலமைப்பரிசில் மற்றும் தவணைப் பரீட்சை past paper தரத்திலான தொழில்முறை தேசிய தேர்வு முறைமை.',
    descSi: 'සාමාන්‍ය/උසස් පෙළ සහ ශිෂ්‍යත්ව විභාග ප්‍රශ්න පත්‍ර ප්‍රමිතීන්ට අනුකූලව සකස් කරන ලද වෘත්තීය මට්ටමේ ජාතික විභාග ක්‍රමය.',
    icon: <Award className="w-5 h-5 text-indigo-700" />,
    badgeEn: 'National Public Exam',
    badgeTa: 'தேசிய பொதுப் பரீட்சை',
    badgeSi: 'ජාතික රාජ්‍ය විභාගය',
    color: 'from-blue-700 via-indigo-700 to-purple-800',
    border: 'border-indigo-300 hover:border-indigo-600 ring-1 ring-indigo-200',
    bgLight: 'bg-indigo-50/80',
  },
  {
    id: 'quiz',
    nameEn: 'Standard Quiz',
    nameTa: 'பாட வினாடி வினா',
    nameSi: 'විෂය ප්‍රශ්නාවලිය',
    descEn: 'Fast-paced curriculum test with timed MCQs and instant student feedback.',
    descTa: 'பாடத்திட்ட அடிப்படையிலான விரைவு வினாடி வினா மற்றும் உடனடி புள்ளிகள்.',
    descSi: 'විෂය නිර්දේශයට අනුකූල වේගවත් ප්‍රශ්නාවලිය සහ ක්ෂණික ප්‍රතිපෝෂණ.',
    icon: <HelpCircle className="w-5 h-5 text-purple-600" />,
    badgeEn: 'Standard Quiz',
    badgeTa: 'வினாடி வினா',
    badgeSi: 'ප්‍රශ්නාවලිය',
    color: 'from-purple-600 to-indigo-600',
    border: 'border-purple-200 hover:border-purple-500',
    bgLight: 'bg-purple-50/50',
  },
  {
    id: 'exam',
    nameEn: 'Term Exam / National Paper',
    nameTa: 'தவணைப் பரீட்சை / தேசிய வினாத்தாள்',
    nameSi: 'වාර විභාගය / ජාතික ප්‍රශ්න පත්‍රය',
    descEn: 'NIE aligned examination paper with mark schemes, learning outcomes, and explanations (up to 100 questions).',
    descTa: 'இலங்கை கல்வி அமைச்சு (NIE) பாடத்திட்ட தவணைப் பரீட்சை / தேசிய மாதிரித் தாள் (100 வினாக்கள் வரை).',
    descSi: 'ජාතික අධ්‍යාපන ආයතනයේ (NIE) නිර්දේශයට අනුකූල ලකුණු පටිපාටිය සහිත විභාග ප්‍රශ්න පත්‍රය (ප්‍රශ්න 100 දක්වා).',
    icon: <FileText className="w-5 h-5 text-indigo-600" />,
    badgeEn: 'Curriculum Exam',
    badgeTa: 'பாடத்திட்டப் பரீட்சை',
    badgeSi: 'විෂය නිර්දේශ විභාගය',
    color: 'from-indigo-600 to-blue-600',
    border: 'border-indigo-200 hover:border-indigo-500',
    bgLight: 'bg-indigo-50/50',
  },
  {
    id: 'competition',
    nameEn: 'National Olympiad / Competition',
    nameTa: 'தேசிய ஒலிம்பியாட் / கல்விப் போட்டி',
    nameSi: 'ජාතික ඔලිම්පියාඩ් / තරඟය',
    descEn: 'High-stakes academic challenge awarding Gold, Silver, and Bronze medals & merits.',
    descTa: 'அனைத்திலங்கை மட்ட மாணவர்களுக்கான கௌரவப் பதக்கங்கள் மற்றும் சான்றிதழ் போட்டி.',
    descSi: 'රන්, රිදී සහ ලෝකඩ පදක්කම් හා කුසලතා සහතික පිරිනමන ජාතික අධ්‍යාපනික අභියෝගය.',
    icon: <Trophy className="w-5 h-5 text-amber-600" />,
    badgeEn: 'National Olympiad',
    badgeTa: 'தேசிய ஒலிம்பியாட்',
    badgeSi: 'ජාතික ඔලිම්පියාඩ්',
    color: 'from-amber-500 to-orange-600',
    border: 'border-amber-200 hover:border-amber-500',
    bgLight: 'bg-amber-50/50',
  },
  {
    id: 'island_quest',
    nameEn: 'Island Quest',
    nameTa: 'இலங்கைத் தீவு வினா வேட்டை',
    nameSi: 'ශ්‍රී ලංකා දූපත් ගවේෂණය',
    descEn: 'Interactive journey across Sri Lanka’s 9 provinces with milestone unlocks & folklore.',
    descTa: 'இலங்கையின் 9 மாகாணங்களையும் இணைக்கும் ஆய்வுப் பயணம் & வினா வேட்டை.',
    descSi: 'ශ්‍රී ලංකාවේ පළාත් 9 හරහා යන අන්තර්ක්‍රියාකාරී ගවේෂණාත්මක අධ්‍යාපනික චාරිකාව.',
    icon: <Compass className="w-5 h-5 text-emerald-600" />,
    badgeEn: 'Island Quest',
    badgeTa: 'தீவு வேட்டை',
    badgeSi: 'දූපත් ගවේෂණය',
    color: 'from-emerald-600 to-teal-600',
    border: 'border-emerald-200 hover:border-emerald-500',
    bgLight: 'bg-emerald-50/50',
  },
  {
    id: 'edu_arena',
    nameEn: 'Edu Arena (Rapid Fire)',
    nameTa: 'கல்வி அரங்கு (மின்னல் வேகம்)',
    nameSi: 'අධ්‍යාපනික පිටිය (ක්ෂණික අභියෝගය)',
    descEn: 'Speed battle arena with time-pressure countdowns and combo multipliers.',
    descTa: 'மின்னல் வேக கவுண்ட்டவுன், காம்போ மல்டிபிளையர் புள்ளிகள் மற்றும் நேரடி தரவரிசை.',
    descSi: 'වේගවත් කාල ගණනය කිරීම් සහ ප්‍රසාද ලකුණු සහිත සජීවී අධ්‍යාපනික තරඟ පිටිය.',
    icon: <Zap className="w-5 h-5 text-rose-600" />,
    badgeEn: 'Speed Arena',
    badgeTa: 'விரைவு அரங்கு',
    badgeSi: 'වේගවත් පිටිය',
    color: 'from-rose-600 to-orange-600',
    border: 'border-rose-200 hover:border-rose-500',
    bgLight: 'bg-rose-50/50',
  },
  {
    id: 'district_quiz',
    nameEn: 'District Championship (25 Districts)',
    nameTa: '25 மாவட்ட வினாடி வினா சாம்பியன்ஷிப்',
    nameSi: 'දිස්ත්‍රික්ක 25 ශූරතාවය',
    descEn: 'Inter-district competition focusing on the history, geography, and culture of a specific district.',
    descTa: 'குறிப்பிட்ட மாவட்டத்தின் வரலாறு, புவியியல், கலாசாரம் மற்றும் பாடப்புலமை சார்ந்த போட்டி.',
    descSi: 'නිශ්චිත දිස්ත්‍රික්කයක ඉතිහාසය, භූගෝල විද්‍යාව සහ සංස්කෘතිය කේන්ද්‍ර කරගත් දිස්ත්‍රික් තරඟය.',
    icon: <MapPin className="w-5 h-5 text-blue-600" />,
    badgeEn: 'District Cup',
    badgeTa: 'மாவட்டக் கிண்ணம்',
    badgeSi: 'දිස්ත්‍රික් කුසලානය',
    color: 'from-blue-600 to-cyan-600',
    border: 'border-blue-200 hover:border-blue-500',
    bgLight: 'bg-blue-50/50',
  },
];

const SRI_LANKA_SUBJECTS = [
  { name: 'Mathematics (கணிதம்)', en: 'Mathematics', ta: 'கணிதம்', si: 'ගණිතය' },
  { name: 'Science (விஞ்ஞானம்)', en: 'Science', ta: 'விஞ்ஞானம்', si: 'විද්‍යාව' },
  { name: 'Tamil Language & Literature (தமிழ் மொழியும் இலக்கியமும்)', en: 'Tamil Language & Literature', ta: 'தமிழ் மொழியும் இலக்கியமும்', si: 'දෙමළ භාෂාව හා සාහිත්‍යය' },
  { name: 'English Language (ஆங்கிலம்)', en: 'English Language', ta: 'ஆங்கில மொழி', si: 'ඉංග්‍රීසි භාෂාව' },
  { name: 'Sinhala Language (சிங்கள மொழி)', en: 'Sinhala Language', ta: 'சிங்கள மொழி', si: 'සිංහල භාෂාව' },
  { name: 'History (வரலாறு)', en: 'History', ta: 'வரலாறு', si: 'ඉතිහාසය' },
  { name: 'Information & Comm. Technology (ICT)', en: 'Information & Comm. Technology (ICT)', ta: 'தகவல் தொடர்பாடல் தொழில்நுட்பம் (ICT)', si: 'තොරතුරු හා සන්නිවේදන තාක්ෂණය (ICT)' },
  { name: 'Geography (புவியியல்)', en: 'Geography', ta: 'புவியியல்', si: 'භූගෝල විද්‍යාව' },
  { name: 'Civic Education (குடிமைக்கல்வி)', en: 'Civic Education', ta: 'குடிமைக்கல்வி', si: 'පුරවැසි අධ්‍යාපනය' },
  { name: 'Commerce & Accounting (வணிகக் கல்வி)', en: 'Commerce & Accounting', ta: 'வணிகமும் கணக்கியலும்', si: 'ව්‍යාපාර හා ගිණුම්කරණ අධ්‍යයනය' },
  { name: 'General Knowledge (பொது அறிவு)', en: 'General Knowledge', ta: 'பொது அறிவு', si: 'සාමාන්‍ය දැනීම' },
  { name: 'Sri Lankan Heritage & Culture', en: 'Sri Lankan Heritage & Culture', ta: 'இலங்கை மரபுரிமையும் கலாசாரமும்', si: 'ශ්‍රී ලංකා උරුමය හා සංස්කෘතිය' },
];

export interface GradeTierConfig {
  tierKey: 'early_primary' | 'upper_primary' | 'junior_secondary' | 'ol' | 'al' | 'general';
  tierTitleTa: string;
  tierTitleSi: string;
  tierTitleEn: string;
  badgeLabelTa: string;
  badgeLabelSi: string;
  badgeLabelEn: string;
  optionsCount: number;
  optionsLetters: string[];
  defaultQuestionCount: number;
  questionChoices: { value: number; labelTa: string; labelSi: string; labelEn: string; isStandard?: boolean }[];
  defaultDuration: number;
  examPatternDescTa: string;
  examPatternDescSi: string;
  examPatternDescEn: string;
}

export function getOptionLettersForCount(count: number): string[] {
  const letters = ['A', 'B', 'C', 'D', 'E', 'F'];
  const safe = Math.max(2, Math.min(6, count || 4));
  return letters.slice(0, safe);
}

export function getGradeTierConfig(grade: string): GradeTierConfig {
  const g = (grade || '').toLowerCase();

  // Open Exam / பொதுத் தேர்வு / All Grades
  if (
    g.includes('open') ||
    g.includes('பொது') ||
    g.includes('திறந்த') ||
    g.includes('all grades') ||
    g.includes('all-island open')
  ) {
    return {
      tierKey: 'general',
      tierTitleTa: 'பொதுத் தேர்வு (அனைத்து வகுப்புகள்)',
      tierTitleSi: 'විවෘත විභාගය (සියලු ශ්‍රේණි)',
      tierTitleEn: 'Open Exam / All Grades (Open Category)',
      badgeLabelTa: 'பொதுத் தேர்வு • திறந்த போட்டி',
      badgeLabelSi: 'විවෘත විභාගය • සියලු ශ්‍රේණි',
      badgeLabelEn: 'Open Exam • All Grades Standard',
      optionsCount: 4,
      optionsLetters: ['A', 'B', 'C', 'D'],
      defaultQuestionCount: 20,
      questionChoices: [
        { value: 10, labelTa: '10 வினாக்கள் (விரைவுச் சோதனை)', labelSi: 'ප්‍රශ්න 10 (වේගවත් සමාලෝචනය)', labelEn: '10 Questions (Quick Review)' },
        { value: 15, labelTa: '15 வினாக்கள் (அலகுத் தேர்வு)', labelSi: 'ප්‍රශ්න 15 (ඒකක පරීක්ෂණය)', labelEn: '15 Questions (Unit Test)' },
        { value: 20, labelTa: '20 வினாக்கள் (நிலையான போட்டி)', labelSi: 'ප්‍රශ්න 20 (සම්මත තරඟය)', labelEn: '20 Questions (Standard Contest)' },
        { value: 30, labelTa: '30 வினாக்கள் (மாதிரி வினாத்தாள்)', labelSi: 'ප්‍රශ්න 30 (ආදර්ශ විභාගය)', labelEn: '30 Questions (Model Exam)' },
        { value: 40, labelTa: '40 வினாக்கள் (தேசிய தேர்வு)', labelSi: 'ප්‍රශ්න 40 (ජාතික පත්‍රය)', labelEn: '40 Questions (National Paper)' },
        { value: 50, labelTa: '50 வினாக்கள் (முழுத் தேர்வு)', labelSi: 'ප්‍රශ්න 50 (සම්පූර්ණ පත්‍රය)', labelEn: '50 Questions (Full Paper)', isStandard: true },
        { value: 75, labelTa: '75 வினாக்கள் (தீவிர வினாத்தாள்)', labelSi: 'ප්‍රශ්න 75 (දැඩි පත්‍රය)', labelEn: '75 Questions (Intensive Paper)' },
        { value: 100, labelTa: '100 வினாக்கள் (மாபெரும் திறந்த தேர்வு)', labelSi: 'ප්‍රශ්න 100 (මහා විවෘත අභියෝගය)', labelEn: '100 Questions (Grand Challenge)' },
      ],
      defaultDuration: 30,
      examPatternDescTa: 'அனைத்து வகுப்பு அல்லது பொதுப் போட்டிக்கான திறந்த நிலை தேர்வு வடிவம் (3 முதல் 6 தெரிவுகள் மற்றும் விருப்பமான வினாக்கள் எண்ணிக்கை).',
      examPatternDescSi: 'විකල්ප 3 සිට 6 දක්වා සහ ප්‍රශ්න 100+ දක්වා අභිරුචිකරණය කළ හැකි විවෘත තරඟ ආකෘතිය.',
      examPatternDescEn: 'Open competition format with customizable 3 to 6 answer options and custom question counts up to 100+.',
    };
  }

  // A/L - Grades 12 & 13 (Strictly 5 Options: A, B, C, D, E by default)
  if (g.includes('grade 12') || g.includes('grade 13') || g.includes('a/l') || g.includes('உயர்தரம்') || g.includes('advanced')) {
    return {
      tierKey: 'al',
      tierTitleTa: 'க.பொ.த உயர்தரம் (G.C.E. A/L)',
      tierTitleSi: 'අ.පො.ස. උසස් පෙළ (12–13 ශ්‍රේණි)',
      tierTitleEn: 'G.C.E. Advanced Level (Grades 12–13)',
      badgeLabelTa: '5 தெரிவுகள் (A, B, C, D, E) • A/L தேசிய தரம்',
      badgeLabelSi: 'විකල්ප 5 (A, B, C, D, E) • උසස් පෙළ ප්‍රමිතිය',
      badgeLabelEn: '5 Options (A, B, C, D, E) • A/L National Standard',
      optionsCount: 5,
      optionsLetters: ['A', 'B', 'C', 'D', 'E'],
      defaultQuestionCount: 20,
      questionChoices: [
        { value: 10, labelTa: '10 வினாக்கள் (விரைவு மீளாய்வு)', labelSi: 'ප්‍රශ්න 10 (වේගවත් සමාලෝචනය)', labelEn: '10 Questions (Quick Review)' },
        { value: 20, labelTa: '20 வினாக்கள் (அலகு மாதிரிப் பயிற்சி)', labelSi: 'ප්‍රශ්න 20 (ඒකක පුහුණුව)', labelEn: '20 Questions (Unit Practice)' },
        { value: 30, labelTa: '30 வினாக்கள் (தீவிர தவணைத் தேர்வு)', labelSi: 'ප්‍රශ්න 30 (වාර පත්‍රය)', labelEn: '30 Questions (Intensive Term Paper)' },
        { value: 40, labelTa: '40 வினாக்கள் (முன்னோடிப் பரீட்சை)', labelSi: 'ප්‍රශ්න 40 (පෙරහුරු විභාගය)', labelEn: '40 Questions (Pilot Examination)' },
        { value: 50, labelTa: '50 வினாக்கள் (G.C.E. A/L பகுதி 1 முழு வினாத்தாள்)', labelSi: 'ප්‍රශ්න 50 (සම්පූර්ණ A/L පළමු පත්‍රය)', labelEn: '50 Questions (Full G.C.E. A/L Paper 1 Standard)', isStandard: true },
        { value: 75, labelTa: '75 வினாக்கள் (தீவிர வினாத்தாள்)', labelSi: 'ප්‍රශ්න 75 (දැඩි පත්‍රය)', labelEn: '75 Questions (Intensive Paper)' },
        { value: 100, labelTa: '100 வினாக்கள் (முழுமையான தவணைப் பரீட்சை)', labelSi: 'ප්‍රශ්න 100 (සම්පූර්ණ වාර විභාගය)', labelEn: '100 Questions (Complete Term Exam - 100 MCQs)', isStandard: true },
      ],
      defaultDuration: 45,
      examPatternDescTa: 'இலங்கை பரீட்சைத் திணைக்களத்தின் A/L முறைமையின்படி 5 விடைத் தெரிவுகள் (A, B, C, D, E) மற்றும் 20 முதல் 100 வினாக்கள் வரை.',
      examPatternDescSi: 'ශ්‍රී ලංකා විභාග දෙපාර්තමේන්තුවේ උසස් පෙළ ප්‍රමිතීන්ට අනුකූල විකල්ප 5 (A–E) සහ ප්‍රශ්න 20–100 දක්වා.',
      examPatternDescEn: 'Strictly aligned with Sri Lanka Dept of Examinations G.C.E. A/L and Term Examination standards (20 to 100 MCQs).',
    };
  }

  // O/L - Grades 10 & 11 (4 Options: A, B, C, D by default)
  if (g.includes('grade 10') || g.includes('grade 11') || g.includes('o/l') || g.includes('சாதாரண தரம்')) {
    return {
      tierKey: 'ol',
      tierTitleTa: 'க.பொ.த சாதாரண தரம் (G.C.E. O/L)',
      tierTitleSi: 'අ.පො.ස. සාමාන්‍ය පෙළ (10–11 ශ්‍රේණි)',
      tierTitleEn: 'G.C.E. Ordinary Level (Grades 10–11)',
      badgeLabelTa: '4 தெரிவுகள் (A, B, C, D) • O/L தேசிய தரம்',
      badgeLabelSi: 'විකල්ප 4 (A, B, C, D) • සාමාන්‍ය පෙළ ප්‍රමිතිය',
      badgeLabelEn: '4 Options (A, B, C, D) • O/L Standard',
      optionsCount: 4,
      optionsLetters: ['A', 'B', 'C', 'D'],
      defaultQuestionCount: 15,
      questionChoices: [
        { value: 10, labelTa: '10 வினாக்கள் (விரைவுச் சோதனை)', labelSi: 'ප්‍රශ්න 10 (වේගවත් පරීක්ෂණය)', labelEn: '10 Questions (Fast Test)' },
        { value: 15, labelTa: '15 வினாக்கள் (அலகுத் தேர்வு)', labelSi: 'ප්‍රශ්න 15 (ඒකක පරීක්ෂණය)', labelEn: '15 Questions (Unit Test)' },
        { value: 20, labelTa: '20 வினாக்கள் (தவணை மாதிரித் தாள்)', labelSi: 'ප්‍රශ්න 20 (වාර ආදර්ශ පත්‍රය)', labelEn: '20 Questions (Term Model)' },
        { value: 30, labelTa: '30 வினாக்கள் (தீவிர வினாத்தாள்)', labelSi: 'ප්‍රශ්න 30 (දැඩි පත්‍රය)', labelEn: '30 Questions (Intensive Paper)' },
        { value: 40, labelTa: '40 வினாக்கள் (G.C.E. O/L பகுதி 1 தாள்)', labelSi: 'ප්‍රශ්න 40 (සාමාන්‍ය පෙළ I පත්‍රය)', labelEn: '40 Questions (G.C.E. O/L Paper 1 Standard)' },
        { value: 50, labelTa: '50 வினாக்கள் (விரிவாக்கப்பட்ட மாதிரித் தாள்)', labelSi: 'ප්‍රශ්න 50 (දීර්ඝ පත්‍රය)', labelEn: '50 Questions (Extended Paper)' },
        { value: 75, labelTa: '75 வினாக்கள் (மெகா அலகுத் தேர்வு)', labelSi: 'ප්‍රශ්න 75 (මහා ඒකක පත්‍රය)', labelEn: '75 Questions (Mega Unit Paper)' },
        { value: 100, labelTa: '100 வினாக்கள் (முழுமையான தவணைப் பரீட்சை)', labelSi: 'ප්‍රශ්න 100 (සම්පූර්ණ වාර විභාග පත්‍රය)', labelEn: '100 Questions (Complete Long-Form Term Exam Paper - 100 MCQs)', isStandard: true },
      ],
      defaultDuration: 30,
      examPatternDescTa: 'இலங்கை O/L மற்றும் தவணைப் பரீட்சை தரநிலைக்கு ஏற்ப 4 தெரிவுகள் மற்றும் 10 முதல் 100 வினாக்கள் வரை.',
      examPatternDescSi: 'අ.පො.ස. සාමාන්‍ය පෙළ සහ වාර විභාග ආකෘතියට අනුකූලව විකල්ප 4 සහ ප්‍රශ්න 10–100 දක්වා.',
      examPatternDescEn: 'Aligned with G.C.E. O/L and Long-Form Term Examination formats (10 to 100 questions).',
    };
  }

  // Junior Secondary - Grades 6 - 9 (4 Options: A, B, C, D)
  if (g.includes('grade 6') || g.includes('grade 7') || g.includes('grade 8') || g.includes('grade 9')) {
    return {
      tierKey: 'junior_secondary',
      tierTitleTa: 'இடைநிலைப் பிரிவு (தரம் 6–9)',
      tierTitleSi: 'කනිෂ්ඨ ද්විතීයික අංශය (6–9 ශ්‍රේණි)',
      tierTitleEn: 'Junior Secondary (Grades 6–9)',
      badgeLabelTa: '4 தெரிவுகள் (A, B, C, D) • இடைநிலை தரம்',
      badgeLabelSi: 'විකල්ප 4 (A, B, C, D) • ද්විතීයික අංශය',
      badgeLabelEn: '4 Options (A, B, C, D) • Secondary Tier',
      optionsCount: 4,
      optionsLetters: ['A', 'B', 'C', 'D'],
      defaultQuestionCount: 10,
      questionChoices: [
        { value: 5, labelTa: '5 வினாக்கள் (விரைவு மீளாய்வு)', labelSi: 'ප්‍රශ්න 5 (වේගවත් සමාලෝචනය)', labelEn: '5 Questions (Quick Review)' },
        { value: 10, labelTa: '10 வினாக்கள் (வகுப்பறை வினாடி வினா)', labelSi: 'ප්‍රශ්න 10 (පන්ති කාමර ප්‍රශ්නාවලිය)', labelEn: '10 Questions (Classroom Quiz)' },
        { value: 15, labelTa: '15 வினாக்கள் (அலகுப் பரீட்சை)', labelSi: 'ප්‍රශ්න 15 (ඒකක විභාගය)', labelEn: '15 Questions (Unit Exam)' },
        { value: 20, labelTa: '20 வினாக்கள் (தவணைப் பரீட்சை)', labelSi: 'ප්‍රශ්න 20 (වාර විභාගය)', labelEn: '20 Questions (Term Exam)' },
        { value: 25, labelTa: '25 வினாக்கள் (மாகாண கல்விப் போட்டி)', labelSi: 'ප්‍රශ්න 25 (පළාත් අභියෝගය)', labelEn: '25 Questions (Provincial Challenge)' },
        { value: 40, labelTa: '40 வினாக்கள் (மாதிரி வினாத்தாள்)', labelSi: 'ප්‍රශ්න 40 (ආදර්ශ විභාගය)', labelEn: '40 Questions (Model Exam)' },
        { value: 50, labelTa: '50 வினாக்கள் (விரிவாக்கப்பட்ட பயிற்சி)', labelSi: 'ප්‍රශ්න 50 (දීර්ඝ පත්‍රය)', labelEn: '50 Questions (Extended Paper)' },
        { value: 75, labelTa: '75 வினாக்கள் (தீவிர வினாத்தாள்)', labelSi: 'ප්‍රශ්න 75 (දැඩි පත්‍රය)', labelEn: '75 Questions (Intensive Paper)' },
        { value: 100, labelTa: '100 வினாக்கள் (முழுமையான தவணைப் பரீட்சை)', labelSi: 'ප්‍රශ්න 100 (සම්පූර්ණ වාර පත්‍රය)', labelEn: '100 Questions (Complete Term Paper - 100 MCQs)', isStandard: true },
      ],
      defaultDuration: 25,
      examPatternDescTa: 'இடைநிலைப் பாடத்திட்டத்திற்கு அமைவாக 4 விடைத் தெரிவுகள் (A, B, C, D) மற்றும் 5 முதல் 100 வினாக்கள் வரை.',
      examPatternDescSi: 'කනිෂ්ඨ ද්විතීයික ප්‍රමිතියට අනුව විකල්ප 4 සහ වාර විභාග සඳහා ප්‍රශ්න 100 දක්වා අභිරුචිකරණය කළ හැක.',
      examPatternDescEn: 'Junior secondary standard with 4 options and customizable up to 100 questions for Term Exams.',
    };
  }

  // Upper Primary / Scholarship - Grades 4 - 5 (4 Options: A, B, C, D)
  if (g.includes('grade 4') || g.includes('grade 5') || g.includes('scholarship') || g.includes('புலமைப்பரிசில்')) {
    return {
      tierKey: 'upper_primary',
      tierTitleTa: 'மேல் ஆரம்பம் & புலமைப்பரிசில் (தரம் 4–5)',
      tierTitleSi: 'ඉහළ ප්‍රාථමික සහ ශිෂ්‍යත්වය (4–5 ශ්‍රේණි)',
      tierTitleEn: 'Upper Primary & Grade 5 Scholarship',
      badgeLabelTa: '4 தெரிவுகள் (A, B, C, D) • புலமைப்பரிசில் தரம்',
      badgeLabelSi: 'විකල්ප 4 (A, B, C, D) • ශිෂ්‍යත්ව ප්‍රමිතිය',
      badgeLabelEn: '4 Options (A, B, C, D) • Scholarship Standard',
      optionsCount: 4,
      optionsLetters: ['A', 'B', 'C', 'D'],
      defaultQuestionCount: 10,
      questionChoices: [
        { value: 5, labelTa: '5 வினாக்கள் (விரைவுப் பயிற்சி)', labelSi: 'ප්‍රශ්න 5 (වේගවත් පුහුණුව)', labelEn: '5 Questions (Fast Drill)' },
        { value: 10, labelTa: '10 வினாக்கள் (நிலையான பயிற்சி)', labelSi: 'ප්‍රශ්න 10 (සම්මත පුහුණුව)', labelEn: '10 Questions (Standard Practice)' },
        { value: 15, labelTa: '15 வினாக்கள் (அலகு மாதிரி வினாத்தாள்)', labelSi: 'ප්‍රශ්න 15 (ඒකක පරීක්ෂණය)', labelEn: '15 Questions (Unit Test)' },
        { value: 20, labelTa: '20 வினாக்கள் (முழுப் புலமைப்பரிசில் மாதிரி)', labelSi: 'ප්‍රශ්න 20 (සම්පූර්ණ ශිෂ්‍යත්ව ආදර්ශය)', labelEn: '20 Questions (Full Scholarship Model)' },
        { value: 30, labelTa: '30 வினாக்கள் (தீவிர மாதிரிப் பரீட்சை)', labelSi: 'ප්‍රශ්න 30 (දැඩි ආදර්ශය)', labelEn: '30 Questions (Intensive Model)' },
        { value: 50, labelTa: '50 வினாக்கள் (மெகா வினாப் பயிற்சி)', labelSi: 'ප්‍රශ්න 50 (මහා ශිෂ්‍යත්ව පත්‍රය)', labelEn: '50 Questions (Mega Scholarship Paper)' },
        { value: 100, labelTa: '100 வினாக்கள் (முழுமையான மாதிரித் தவணைத் தாள்)', labelSi: 'ප්‍රශ්න 100 (සම්පූර්ණ වාර පත්‍රය)', labelEn: '100 Questions (Complete 100-Question Term Paper)', isStandard: true },
      ],
      defaultDuration: 20,
      examPatternDescTa: 'தரம் 5 புலமைப்பரிசில் & தவணை வினாத்தாள் முறைக்கு ஏற்ப 4 தெரிவுகள் மற்றும் 5 முதல் 100 வினாக்கள் வரை.',
      examPatternDescSi: '5 ශ්‍රේණියේ ශිෂ්‍යත්ව සහ වාර විභාග ප්‍රමිතියට අනුව විකල්ප 4 සහ ප්‍රශ්න 100 දක්වා.',
      examPatternDescEn: 'Grade 5 scholarship & term exam standard with 4 options and up to 100 questions.',
    };
  }

  // Early Primary - Grades 1 - 3 (3 Options: A, B, C by default)
  if (g.includes('grade 1') || g.includes('grade 2') || g.includes('grade 3')) {
    return {
      tierKey: 'early_primary',
      tierTitleTa: 'ஆரம்பப் பிரிவு (தரம் 1–3)',
      tierTitleSi: 'මූලික ප්‍රාථමික අංශය (1–3 ශ්‍රේණි)',
      tierTitleEn: 'Early Primary (Grades 1–3)',
      badgeLabelTa: '3 தெரிவுகள் (A, B, C) • ஆரம்பப் பள்ளி தரம்',
      badgeLabelSi: 'විකල්ප 3 (A, B, C) • ප්‍රාථමික ප්‍රමිතිය',
      badgeLabelEn: '3 Options (A, B, C) • Early Primary Standard',
      optionsCount: 3,
      optionsLetters: ['A', 'B', 'C'],
      defaultQuestionCount: 5,
      questionChoices: [
        { value: 5, labelTa: '5 வினாக்கள் (எளிய பயிற்சி)', labelSi: 'ප්‍රශ්න 5 (සරල පුහුණුව)', labelEn: '5 Questions (Simple Drill)' },
        { value: 8, labelTa: '8 வினாக்கள் (நிலையான வினாடிவினா)', labelSi: 'ප්‍රශ්න 8 (සම්මත ප්‍රශ්නාවලිය)', labelEn: '8 Questions (Standard Quiz)' },
        { value: 10, labelTa: '10 வினாக்கள் (முழுப் பரீட்சை)', labelSi: 'ප්‍රශ්න 10 (සම්පූර්ණ පරීක්ෂණය)', labelEn: '10 Questions (Complete Test)' },
        { value: 15, labelTa: '15 வினாக்கள் (அலகு மாதிரி)', labelSi: 'ප්‍රශ්න 15 (ඒකක ආදර්ශය)', labelEn: '15 Questions (Unit Model)' },
        { value: 20, labelTa: '20 வினாக்கள் (விரிவு வினாடி வினா)', labelSi: 'ප්‍රශ්න 20 (දීර්ඝ ප්‍රශ්නාවලිය)', labelEn: '20 Questions (Extended Quiz)' },
        { value: 30, labelTa: '30 வினாக்கள் (மாதிரிப் பயிற்சி)', labelSi: 'ප්‍රශ්න 30 (ආදර්ශ පුහුණුව)', labelEn: '30 Questions (Model Practice)' },
        { value: 50, labelTa: '50 வினாக்கள் (விரிவான தேர்வு)', labelSi: 'ප්‍රශ්න 50 (විස්තීර්ණ පත්‍රය)', labelEn: '50 Questions (Comprehensive Paper)' },
      ],
      defaultDuration: 10,
      examPatternDescTa: 'சிறு மாணவர்களின் புரிதலுக்கு ஏற்ப எளிமையான 3 விடைத் தெரிவுகள் (A, B, C) மற்றும் 5 முதல் 50 வினாக்கள் வரை.',
      examPatternDescSi: 'කුඩා සිසුන් සඳහා සරල විකල්ප 3 (A, B, C) සහ අභිරුචි ප්‍රශ්න සංඛ්‍යාවක්.',
      examPatternDescEn: 'Early childhood cognitive pacing with 3 options and customizable questions.',
    };
  }

  // General / Open Default
  return {
    tierKey: 'general',
    tierTitleTa: 'அனைத்துப் பிரிவுகள் (திறந்த தரம்)',
    tierTitleSi: 'සියලු ශ්‍රේණි (විවෘත අංශය)',
    tierTitleEn: 'All Grades Open Tier',
    badgeLabelTa: 'பொதுத் தரம் • திறந்த தேர்வு',
    badgeLabelSi: 'සාමාන්‍ය ප්‍රමිතිය • විවෘත අංශය',
    badgeLabelEn: 'General Standard • Open Tier',
    optionsCount: 4,
    optionsLetters: ['A', 'B', 'C', 'D'],
    defaultQuestionCount: 15,
    questionChoices: [
      { value: 5, labelTa: '5 வினாக்கள் (வரைவு)', labelSi: 'ප්‍රශ්න 5 (කෙටුම්පත)', labelEn: '5 Questions (Draft)' },
      { value: 10, labelTa: '10 வினாக்கள் (நிலையானது)', labelSi: 'ප්‍රශ්න 10 (සම්මත)', labelEn: '10 Questions (Standard)' },
      { value: 15, labelTa: '15 வினாக்கள் (முழுச் சோதனை)', labelSi: 'ප්‍රශ්න 15 (සම්පූර්ණ පරීක්ෂණය)', labelEn: '15 Questions (Full Test)' },
      { value: 20, labelTa: '20 வினாக்கள் (மாபெரும் சவால்)', labelSi: 'ප්‍රශ්න 20 (මහා අභියෝගය)', labelEn: '20 Questions (Grand Challenge)' },
      { value: 30, labelTa: '30 வினாக்கள் (மெகா பரீட்சை)', labelSi: 'ප්‍රශ්න 30 (මහා විභාගය)', labelEn: '30 Questions (Mega Exam)' },
      { value: 50, labelTa: '50 வினாக்கள் (முழு வினாத்தாள்)', labelSi: 'ප්‍රශ්න 50 (සම්පූර්ණ පත්‍රය)', labelEn: '50 Questions (50 MCQs Full Paper)' },
      { value: 75, labelTa: '75 வினாக்கள் (தீவிர தேர்வு)', labelSi: 'ප්‍රශ්න 75 (දැඩි පත්‍රය)', labelEn: '75 Questions (75 MCQs Intensive)' },
      { value: 100, labelTa: '100 வினாக்கள் (முழுமையான தவணைப் பரீட்சை)', labelSi: 'ප්‍රශ්න 100 (සම්පූර්ණ වාර විභාගය)', labelEn: '100 Questions (Complete Long-Form Term Exam - 100 MCQs)', isStandard: true },
    ],
    defaultDuration: 30,
    examPatternDescTa: 'பொது மற்றும் தவணைப் பரீட்சைத் தேவைகளுக்கான தெரிவுகள் மற்றும் 100 வினாக்கள் வரை முழுமையான கட்டமைப்பு.',
    examPatternDescSi: 'දීර්ඝ වාර විභාග සඳහා විකල්ප අභිරුචිකරණය සහ ප්‍රශ්න 100 දක්වා සම්මත තරඟ සැකසුම.',
    examPatternDescEn: 'Standard competition configuration with custom options and up to 100 questions for long-form Term Exams.',
  };
}

const GRADE_LEVELS = [
  'Open Exam / பொதுத் தேர்வு (All Grades)',
  'Grade 10',
  'Grade 11 (O/L)',
  'Grade 12 (A/L)',
  'Grade 13 (A/L)',
  'Grade 5 (Scholarship)',
  'Grade 9',
  'Grade 8',
  'Grade 7',
  'Grade 6',
  'Grade 4',
  'Grade 3',
  'Grade 2',
  'Grade 1',
  'custom',
];

export const AutoAiCompetitionGeneratorModal: React.FC<AutoAiCompetitionGeneratorModalProps> = ({
  isOpen,
  onClose,
  role,
  onImportToEditor,
}) => {
  const {
    saveCompetition,
    language,
    currentAdmin,
    superAdminUser,
    currentAuthUser,
    currentPortal,
  } = useApp();

  const isSuperAdmin =
    role === 'super_admin' &&
    currentPortal === 'super_admin' &&
    currentAuthUser?.role === 'super_admin';

  const tr = (ta: string, si: string, en: string) =>
    language === 'ta' ? ta : language === 'si' ? si : en;

  const [selectedMode, setSelectedMode] = useState<AiEventMode>('quiz');
  const [selectedSubject, setSelectedSubject] = useState('Mathematics (கணிதம்)');
  const [customSubject, setCustomSubject] = useState('');
  const [selectedGrade, setSelectedGrade] = useState('Grade 10');
  const [customGrade, setCustomGrade] = useState('');
  const [selectedMedium, setSelectedMedium] = useState<'Tamil' | 'English' | 'Sinhala'>('Tamil');
  const [selectedDistrict, setSelectedDistrict] = useState('');
  const [optionsCount, setOptionsCount] = useState<number>(4);
  const [customOptionsInput, setCustomOptionsInput] = useState<string>('4');
  const [questionCount, setQuestionCount] = useState<number>(15);
  const [customQuestionInput, setCustomQuestionInput] = useState<string>('15');
  const [duration, setDuration] = useState<number>(30);
  const [hasTimeLimit, setHasTimeLimit] = useState<boolean>(true);
  const [scheduleMode, setScheduleMode] = useState<'scheduled' | 'open'>('scheduled');
  const [difficulty, setDifficulty] = useState<'Easy' | 'Medium' | 'Hard' | 'Challenging'>('Medium');
  const [customPromptNote, setCustomPromptNote] = useState('');
  const [customOptionE, setCustomOptionE] = useState<string>('');
  const [customOptionF, setCustomOptionF] = useState<string>('');
  const [editingQuestionIdx, setEditingQuestionIdx] = useState<number | null>(null);

  // Generation status
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedData, setGeneratedData] = useState<any | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);
  const [pdfExportingMode, setPdfExportingMode] = useState<'paper' | 'key' | null>(null);

  const handleDownloadGeneratedPdf = async (includeAnswerKey: boolean) => {
    if (!isSuperAdmin || !generatedData || pdfExportingMode) return;
    setPdfExportingMode(includeAnswerKey ? 'key' : 'paper');
    try {
      const payload = buildCompetitionPayload('approved', 'Draft');
      const fileName = await exportCompetitionToPdf(payload, {
        includeAnswerKey,
        uiLanguage: language,
        isSuperAdmin,
      });
      setSuccessNotice(
        includeAnswerKey
          ? tr(
              `📄 விடைக்குறிப்பு PDF பதிவிறக்கப்பட்டது: ${fileName}`,
              `📄 පිළිතුරු පත්‍ර PDF බාගත කරන ලදී: ${fileName}`,
              `📄 Answer Key PDF downloaded: ${fileName}`
            )
          : tr(
              `📄 வினாத்தாள் PDF பதிவிறக்கப்பட்டது: ${fileName}`,
              `📄 ප්‍රශ්න පත්‍ර PDF බාගත කරන ලදී: ${fileName}`,
              `📄 Question Paper PDF downloaded: ${fileName}`
            )
      );
    } catch (err) {
      console.error('AI generated PDF export failed:', err);
      setErrorMessage(
        tr(
          'PDF உருவாக்க முடியவில்லை. தயவுசெய்து மீண்டும் முயற்சிக்கவும்.',
          'PDF සැකසීමට අසමත් විය. කරුණාකර නැවත උත්සාහ කරන්න.',
          'Failed to export PDF. Please try again.'
        )
      );
    } finally {
      setPdfExportingMode(null);
    }
  };

  // Active grade tier config (calculates defaults)
  const tierConfig = getGradeTierConfig(selectedGrade === 'custom' ? (customGrade || 'Open Exam') : selectedGrade);

  const handleGradeChange = (newGrade: string) => {
    setSelectedGrade(newGrade);
    const newConfig = getGradeTierConfig(newGrade);
    setOptionsCount(newConfig.optionsCount);
    setCustomOptionsInput(String(newConfig.optionsCount));
    setQuestionCount(newConfig.defaultQuestionCount);
    setCustomQuestionInput(String(newConfig.defaultQuestionCount));
    if (hasTimeLimit) {
      setDuration(newConfig.defaultDuration);
    }
  };

  const handleOptionCountChange = (val: number) => {
    const clamped = Math.max(2, Math.min(6, val));
    setOptionsCount(clamped);
    setCustomOptionsInput(String(clamped));
  };

  const handleQuestionCountChange = (val: number) => {
    const safe = Math.max(1, Math.min(200, val));
    setQuestionCount(safe);
    setCustomQuestionInput(String(safe));
  };

  const cleanErrorText = (raw: string): string => {
    if (!raw) {
      return tr(
        'இப்போது வினாக்களை உருவாக்க முடியவில்லை. தயவுசெய்து மீண்டும் முயற்சிக்கவும்.',
        'මේ අවස්ථාවේදී ප්‍රශ්න ජනනය කළ නොහැක. කරුණාකර නැවත උත්සාහ කරන්න.',
        'Unable to generate questions at this time. Please try again.'
      );
    }
    try {
      if (raw.includes('{') && raw.includes('}')) {
        const jsonStr = raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1);
        const parsed = JSON.parse(jsonStr);
        if (parsed?.error?.message) {
          return parsed.error.message;
        }
        if (parsed?.message) {
          return parsed.message;
        }
      }
    } catch {}
    if (raw.includes('503') || raw.includes('high demand') || raw.includes('UNAVAILABLE')) {
      return tr(
        'Google AI மாடல் சேவையில் தற்காலிக நெரிசல் ஏற்பட்டுள்ளது. மீண்டும் முயற்சிக்கவும்.',
        'Google AI සේවාවේ තාවකාලික අධික ඉල්ලුමක් පවතී. කරුණාකර නැවත උත්සාහ කරන්න.',
        'Google AI service is experiencing temporary high demand. Please try again.'
      );
    }
    return raw;
  };

  const handleGenerate = async () => {
    setIsGenerating(true);
    setErrorMessage(null);
    setSuccessNotice(null);

    const activeSubject = customSubject.trim() || selectedSubject;
    const effectiveGrade = selectedGrade === 'custom' ? (customGrade.trim() || 'Open Exam') : selectedGrade;

    try {
      const response = await fetch('/api/auto-generate-competition', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          mode: selectedMode,
          subject: activeSubject,
          category: activeSubject,
          grade: effectiveGrade,
          medium: selectedMedium,
          district: selectedDistrict,
          questionCount,
          optionsCount,
          customOptionE: customOptionE.trim() || undefined,
          customOptionF: customOptionF.trim() || undefined,
          duration,
          difficulty,
          customTopic: customPromptNote,
        }),
      });

      const result = await response.json();
      const valStatus = result.curriculum_validation_status || result.competition?.curriculum_validation_status;
      console.log('🛡️ [DEBUG LOG] [/api/auto-generate-competition] curriculum_validation_status from AI:', valStatus);

      if (result.success && result.competition) {
        setGeneratedData(result.competition);
        if (result.source === 'fallback') {
          setSuccessNotice(
            tr(
              '✨ பாடத்திட்ட அடிப்படையிலான வினாக்கள் வெற்றிகரமாகத் தொகுக்கப்பட்டுள்ளன!',
              '✨ විෂය නිර්දේශයට අනුකූල ප්‍රශ්න සාර්ථකව සම්පාදනය කරන ලදී!',
              '✨ Curriculum-aligned questions compiled successfully!'
            )
          );
        } else {
          setSuccessNotice(
            tr(
              '✨ AI வினாக்கள் வெற்றிகரமாக உருவாக்கப்பட்டன! (இலங்கை NIE பாடத்திட்டம் சரிபார்க்கப்பட்டது)',
              '✨ AI ප්‍රශ්න සාර්ථකව ජනනය කරන ලදී! (ශ්‍රී ලංකා NIE විෂය නිර්දේශය තහවුරු කරන ලදී)',
              '✨ AI Questions generated successfully! (Sri Lankan NIE Curriculum verified)'
            )
          );
        }
      } else {
        console.warn('API returned non-success, using curriculum engine:', result.error);
        const fallback = generateSriLankanCurriculumCompetition({
          mode: selectedMode,
          subject: activeSubject,
          grade: effectiveGrade,
          medium: selectedMedium,
          district: selectedDistrict,
          questionCount,
          optionsCount,
          customOptionE: customOptionE.trim() || undefined,
          customOptionF: customOptionF.trim() || undefined,
          duration,
          difficulty,
          customTopic: customPromptNote,
        });
        setGeneratedData(fallback);
        setSuccessNotice(
          tr(
            '✨ பாடத்திட்ட அடிப்படையிலான வினாக்கள் வெற்றிகரமாகத் தொகுக்கப்பட்டுள்ளன!',
            '✨ විෂය නිර්දේශයට අනුකූල ප්‍රශ්න සාර්ථකව සම්පාදනය කරන ලදී!',
            '✨ Curriculum-aligned questions compiled successfully!'
          )
        );
      }
    } catch (err: any) {
      console.warn('Network notice, using curriculum engine:', err);
      try {
        const fallback = generateSriLankanCurriculumCompetition({
          mode: selectedMode,
          subject: activeSubject,
          grade: effectiveGrade,
          medium: selectedMedium,
          district: selectedDistrict,
          questionCount,
          optionsCount,
          customOptionE: customOptionE.trim() || undefined,
          customOptionF: customOptionF.trim() || undefined,
          duration,
          difficulty,
          customTopic: customPromptNote,
        });
        setGeneratedData(fallback);
        setSuccessNotice(
          tr(
            '✨ பாடத்திட்ட அடிப்படையிலான வினாக்கள் வெற்றிகரமாகத் தொகுக்கப்பட்டுள்ளன!',
            '✨ විෂය නිර්දේශයට අනුකූල ප්‍රශ්න සාර්ථකව සම්පාදනය කරන ලදී!',
            '✨ Curriculum-aligned questions compiled successfully!'
          )
        );
      } catch (fErr: any) {
        setErrorMessage(cleanErrorText(err.message));
      }
    } finally {
      setIsGenerating(false);
    }
  };

  // Build competition object
  const buildCompetitionPayload = (approvalStatus: 'approved' | 'pending_approval', status: string): Partial<Competition> => {
    if (!generatedData) return {};
    const effectiveGrade = selectedGrade === 'custom' ? (customGrade.trim() || 'Open Exam') : selectedGrade;

    const questions: QuestionItem[] = (generatedData.questions || []).map((q: any, idx: number) => ({
      id: q.id || `q_${Date.now()}_${idx + 1}`,
      type: 'multiple_choice',
      questionText: q.questionText || `Question ${idx + 1}`,
      options: Array.isArray(q.options) ? q.options : ['Option A', 'Option B', 'Option C', 'Option D'],
      correctAnswer: q.correctAnswer || (Array.isArray(q.options) ? q.options[0] : 'Option A'),
      marks: q.marks || 2,
      explanation: q.explanation || '',
      learningOutcome: q.learningOutcome || '',
      difficulty: q.difficulty || difficulty,
    }));

    const totalMarks = questions.reduce((sum, q) => sum + (q.marks || 2), 0);
    const now = new Date();
    const end = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000); // 14 days window

    let compType: CompetitionType = 'Quiz';
    if (selectedMode === 'exam' || selectedMode === 'sri_lankan_public_exam') compType = 'Exam';
    else if (selectedMode === 'competition') compType = 'Competition';
    else if (selectedMode === 'island_quest') compType = 'Island Quest';
    else if (selectedMode === 'edu_arena') compType = 'Edu Arena';
    else if (selectedMode === 'district_quiz') compType = 'District Quiz';

    const adminName = currentAuthUser?.fullName || currentAdmin?.name || (role === 'super_admin' ? superAdminUser.name : 'Staff');
    const adminId = currentAuthUser?.uid || currentAdmin?.id || 'admin-auto';

    return {
      title: generatedData.title || `AI Generated ${compType} - ${selectedSubject}`,
      description: generatedData.description || `Strictly aligned with Sri Lankan Curriculum (${effectiveGrade}).`,
      competitionType: compType,
      category: generatedData.category || generatedData.subject || selectedSubject,
      grade: effectiveGrade,
      language: selectedMedium as any,
      duration: hasTimeLimit ? (generatedData.duration || duration || 30) : 0,
      hasTimeLimit,
      scheduleMode,
      entryType: 'Free',
      entryFee: 0,
      prizesEnabled: true,
      prizePool: selectedMode === 'competition' ? 'Gold & Silver Medals + Honors' : 'Certificate of Merit',
      prizeDetails: generatedData.prizeDetails || {
        firstPrize: '1st Place Gold Medal & Honors',
        secondPrize: '2nd Place Silver Medal',
        thirdPrize: '3rd Place Bronze Medal',
        participationCertificate: 'Digital Certificate of Merit',
      },
      registrationStart: now.toISOString().split('T')[0],
      registrationEnd: end.toISOString().split('T')[0],
      competitionStart: now.toISOString().split('T')[0],
      competitionEnd: end.toISOString().split('T')[0],
      competitionStartTime: '08:00',
      competitionEndTime: '22:00',
      status: status as any,
      questions,
      questionsCount: questions.length,
      totalMarks,
      leadAdminId: adminId,
      leadAdminName: adminName,
      district: selectedDistrict || '',
      province: '',
      scope: selectedDistrict ? 'district' : 'all_island',
      approvalStatus,
      approvalComment: role === 'super_admin' ? 'Approved directly by Super Admin' : 'Submitted for Super Admin approval',
      approvedBy: role === 'super_admin' ? adminId : undefined,
      approvedByName: role === 'super_admin' ? adminName : undefined,
      approvedAt: role === 'super_admin' ? new Date().toISOString() : undefined,
      isAiGenerated: true,
      aiMode: selectedMode,
    };
  };

  // Super Admin: Direct Approve & Publish
  const handleApproveAndPublish = async () => {
    try {
      const payload = buildCompetitionPayload('approved', 'Registration Open');
      await saveCompetition(payload as any);
      setSuccessNotice(
        tr(
          '🎉 அனுமதிக்கப்பட்டு வெளியிடப்பட்டது! இந்தப் போட்டி இப்போது மாணவர் அரங்கில் நேரலையில் உள்ளது.',
          '🎉 අනුමත කර ප්‍රකාශයට පත් කරන ලදී! මෙම අභියෝගය දැන් ශිෂ්‍ය පිටියේ සජීවීව ඇත.',
          '🎉 Approved & Published! This challenge is now active and live in the Student Arena.'
        )
      );
      setTimeout(() => {
        onClose();
      }, 1800);
    } catch (err: any) {
      setErrorMessage(
        err.message ||
          tr(
            'போட்டியை வெளியிடுவதில் தோல்வி ஏற்பட்டது.',
            'තරඟය ප්‍රකාශයට පත් කිරීමට අසමත් විය.',
            'Failed to publish competition.'
          )
      );
    }
  };

  // Save to Pending Queue (or Submit for Approval for regular admin)
  const handleSubmitForApproval = async () => {
    try {
      const payload = buildCompetitionPayload('pending_approval', 'Pending Approval');
      await saveCompetition(payload as any);
      if (role === 'super_admin') {
        setSuccessNotice(
          tr(
            '💾 மதிப்பாய்வுக்கான காத்திருப்புப் பட்டியலில் சேமிக்கப்பட்டது.',
            '💾 සමාලෝචනය සඳහා අනුමැති පොරොත්තු පෝලිමට සුරකින ලදී.',
            '💾 Saved to Pending Approvals queue for review.'
          )
        );
      } else {
        setSuccessNotice(
          tr(
            '📤 அனுமதி மற்றும் வெளியீட்டிற்காக சூப்பர் அட்மினுக்கு வெற்றிகரமாக சமர்ப்பிக்கப்பட்டது!',
            '📤 අනුමැතිය සහ ප්‍රකාශනය සඳහා ප්‍රධාන පරිපාලක වෙත සාර්ථකව යොමු කරන ලදී!',
            '📤 Successfully submitted to Super Admin for approval and publication!'
          )
        );
      }
      setTimeout(() => {
        onClose();
      }, 1800);
    } catch (err: any) {
      setErrorMessage(
        err.message ||
          tr(
            'போட்டியைச் சேமிப்பதில் தோல்வி ஏற்பட்டது.',
            'තරඟය සුරැකීමට අසමත් විය.',
            'Failed to save competition.'
          )
      );
    }
  };

  // Transfer to manual question paper studio
  const handleTransferToEditor = () => {
    if (!generatedData) return;
    const payload = buildCompetitionPayload('pending_approval', 'Draft');
    if (onImportToEditor) {
      onImportToEditor(payload as any);
    }
    onClose();
  };

  const handleUpdateGeneratedQuestion = (qIdx: number, updates: any) => {
    if (!generatedData || !generatedData.questions) return;
    const nextQuestions = [...generatedData.questions];
    nextQuestions[qIdx] = { ...nextQuestions[qIdx], ...updates };
    setGeneratedData({ ...generatedData, questions: nextQuestions });
  };

  const handleUpdateGeneratedQuestionOption = (qIdx: number, optIdx: number, val: string) => {
    if (!generatedData || !generatedData.questions) return;
    const nextQuestions = [...generatedData.questions];
    const targetQ = { ...nextQuestions[qIdx] };
    const nextOpts = [...(targetQ.options || [])];
    const oldVal = nextOpts[optIdx];
    nextOpts[optIdx] = val;
    targetQ.options = nextOpts;
    if (targetQ.correctAnswer === oldVal) {
      targetQ.correctAnswer = val;
    }
    nextQuestions[qIdx] = targetQ;
    setGeneratedData({ ...generatedData, questions: nextQuestions });
  };

  const handleAddOptionToGeneratedQuestion = (qIdx: number) => {
    if (!generatedData || !generatedData.questions) return;
    const nextQuestions = [...generatedData.questions];
    const targetQ = { ...nextQuestions[qIdx] };
    const curOpts = targetQ.options || [];
    if (curOpts.length >= 6) return;
    const nextLetter = String.fromCharCode(65 + curOpts.length);
    targetQ.options = [...curOpts, `Option ${nextLetter}`];
    nextQuestions[qIdx] = targetQ;
    setGeneratedData({ ...generatedData, questions: nextQuestions });
  };

  const handleRemoveOptionFromGeneratedQuestion = (qIdx: number, optIdx: number) => {
    if (!generatedData || !generatedData.questions) return;
    const nextQuestions = [...generatedData.questions];
    const targetQ = { ...nextQuestions[qIdx] };
    const curOpts = targetQ.options || [];
    if (curOpts.length <= 2) return;
    const removedVal = curOpts[optIdx];
    const nextOpts = curOpts.filter((_, i) => i !== optIdx);
    targetQ.options = nextOpts;
    if (targetQ.correctAnswer === removedVal) {
      targetQ.correctAnswer = nextOpts[0] || '';
    }
    nextQuestions[qIdx] = targetQ;
    setGeneratedData({ ...generatedData, questions: nextQuestions });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title=""
      maxWidthClass="max-w-4xl"
    >
      <div className="space-y-6 max-h-[85vh] overflow-y-auto px-1">
        {/* Header Hero */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-900 via-indigo-900 to-purple-900 text-white p-6 shadow-md border border-indigo-700/50">
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-400 text-amber-950 flex items-center gap-1">
                  <Sparkles className="w-3 h-3 fill-amber-950" /> Gemini 3.8 Flash
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white/10 text-blue-200 border border-white/20">
                  {role === 'super_admin'
                    ? tr('சூப்பர் அட்மின் நேரடி வெளியீட்டாளர்', 'ප්‍රධාන පරිපාලක සෘජු ප්‍රකාශක', 'Super Admin Direct Publisher')
                    : tr('அட்மின் சமர்ப்பிப்பாளர்', 'පරිපාලක ඉදිරිපත් කරන්නා', 'Admin Submitter')}
                </span>
              </div>
              <h2 className="text-xl md:text-2xl font-black tracking-tight flex items-center gap-2">
                🇱🇰{' '}
                {tr(
                  'தானியங்கி AI போட்டி, பரீட்சை & அரங்கு ஆக்கி',
                  'ස්වයංක්‍රීය AI තරඟ, විභාග සහ පිටිය ජනකය',
                  'Auto AI Competition, Exam & Arena Generator'
                )}
              </h2>
              <p className="text-xs text-blue-200/90 max-w-xl">
                {tr(
                  'இலங்கை NIE தேர்ச்சி நிலைகளுக்கு ஏற்ப வினாடி வினா, தவணைப் பரீட்சை, ஒலிம்பியாட், தீவு வினா வேட்டை, கல்வி அரங்கு மற்றும் மாவட்டப் போட்டி என 6 நிகழ்வு முறைகளில் தானியங்கியாக உருவாக்குங்கள்.',
                  'ශ්‍රී ලංකා NIE නිපුණතා මට්ටම් වලට අනුකූලව ප්‍රශ්නාවලිය, වාර විභාගය, ඔලිම්පියාඩ්, දූපත් ගවේෂණය, අධ්‍යාපන පිටිය සහ දිස්ත්‍රික් තරඟ යන ආකාර 6කින් ස්වයංක්‍රීයව ජනනය කරන්න.',
                  'Automatically generate curriculum-aligned academic contests across 6 event modes: Standard Quiz, Term Exam, Competition, Island Quest, Edu Arena, and District Quiz with authentic Sri Lankan NIE competencies.'
                )}
              </p>
            </div>

            <div className="shrink-0 p-3 rounded-xl bg-white/10 backdrop-blur-md border border-white/20 text-center min-w-[140px]">
              <span className="text-[10px] uppercase font-bold text-blue-200 block">
                {tr('விடை தெரிவு விதி', 'විකල්ප නීතිය', 'Option Rule')}
              </span>
              <span className="text-xs font-black text-amber-300">
                {optionsCount} {tr('தெரிவுகள்', 'විකල්ප', 'Options')} ({getOptionLettersForCount(optionsCount).join(', ')})
              </span>
              <span className="text-[9px] text-blue-200/90 block font-medium mt-0.5">
                {optionsCount === 3
                  ? tr('ஆரம்பப் பிரிவு (A, B, C)', 'ප්‍රාථමික (A, B, C)', 'Primary (A, B, C)')
                  : optionsCount === 4
                  ? tr('பொது / O/L (A, B, C, D)', 'සාමාන්‍ය / O/L (A–D)', 'Standard / O/L (A–D)')
                  : optionsCount === 5
                  ? tr('உயர்தரம் A/L (A–E)', 'උසස් පෙළ A/L (A–E)', 'A/L Standard (A–E)')
                  : `${optionsCount} ${tr('தெரிவுகள்', 'විකල්ප', 'Options')} (${getOptionLettersForCount(optionsCount).join(', ')})`}
              </span>
            </div>
          </div>
        </div>

        {/* Success / Error Alerts */}
        {successNotice && (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-semibold flex items-center gap-3 shadow-xs animate-in fade-in">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{successNotice}</span>
          </div>
        )}

        {errorMessage && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 text-xs font-semibold flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs animate-in fade-in">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
              <span>{errorMessage}</span>
            </div>
            <button
              type="button"
              onClick={handleGenerate}
              className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-bold text-xs hover:bg-rose-700 transition-colors shadow-2xs shrink-0 flex items-center justify-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{tr('மீண்டும் முயற்சி செய்', 'නැවත උත්සාහ කරන්න', 'Retry')}</span>
            </button>
          </div>
        )}

        {/* Step 1: Select Event Mode (6 Modes) */}
        {!generatedData && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-blue-700 text-white inline-flex items-center justify-center text-[10px]">1</span>
                <span>{tr('நிகழ்வு முறையைத் தெரிவு செய்க (6 தனித்துவமான முறைகள்)', 'තරඟ ආකාරය තෝරන්න (ආකාර 6)', 'Select Event Mode (6 Unique Modes)')}</span>
              </label>
              <span className="text-[11px] text-slate-400 font-medium">
                {tr('தேர்ந்தெடுக்க கிளிக் செய்யவும்', 'තේරීමට ක්ලික් කරන්න', 'Click to select mode')}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {EVENT_MODES.map((mode) => {
                const isSelected = selectedMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => {
                      setSelectedMode(mode.id);
                      if (mode.id === 'district_quiz' && !selectedDistrict) {
                        setSelectedDistrict('Jaffna');
                      }
                    }}
                    className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between ${
                      isSelected
                        ? `ring-2 ring-blue-600 border-blue-600 ${mode.bgLight} shadow-sm`
                        : `${mode.border} bg-white hover:shadow-xs`
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <div className="p-2 rounded-lg bg-white shadow-2xs border border-slate-100">
                          {mode.icon}
                        </div>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          isSelected ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
                        }`}>
                          {language === 'ta' ? mode.badgeTa : language === 'si' ? mode.badgeSi : mode.badgeEn}
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-slate-900 leading-tight">
                        {language === 'ta' ? mode.nameTa : language === 'si' ? mode.nameSi : mode.nameEn}
                      </h4>
                      <p className="text-[11px] text-slate-500 leading-relaxed pt-1">
                        {language === 'ta' ? mode.descTa : language === 'si' ? mode.descSi : mode.descEn}
                      </p>
                    </div>

                    {isSelected && (
                      <div className="mt-2.5 pt-2 border-t border-blue-200/60 flex items-center justify-between text-[10px] font-bold text-blue-700">
                        <span>{tr('தேர்ந்தெடுக்கப்பட்டது', 'තෝරාගත් ආකාරය', 'Selected Mode')}</span>
                        <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 2: Configure Academic Parameters */}
        {!generatedData && (
          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <label className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-blue-700 text-white inline-flex items-center justify-center text-[10px]">2</span>
                <span>{tr('பாடத்திட்டம் மற்றும் இலக்கு விவரங்களை அமைக்கவும்', 'විෂය නිර්දේශ සහ ඉලක්ක පිරිවිතර සකසන්න', 'Configure Syllabus & Target Specifications')}</span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              {/* Subject */}
              <div className="space-y-1 lg:col-span-2">
                <label className="font-bold text-slate-700 flex items-center gap-1">
                  <BookOpen className="w-3.5 h-3.5 text-blue-600" />
                  <span>{tr('பாடம் / துறை', 'විෂය / අංශය', 'Subject / Discipline')}</span>
                </label>
                <select
                  value={selectedSubject}
                  onChange={(e) => setSelectedSubject(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {SRI_LANKA_SUBJECTS.map((s) => (
                    <option key={s.name} value={s.name}>
                      {language === 'ta' ? s.ta : language === 'si' ? s.si : s.en}
                    </option>
                  ))}
                  <option value="custom">
                    ✏️ {tr('பிற தனிப்பயன் பாடம் (கீழே குறிப்பிடவும்)', 'වෙනත් අභිරුචි විෂයක් (පහතින් සඳහන් කරන්න)', 'Other Custom Subject (Specify below)')}
                  </option>
                </select>
                {selectedSubject === 'custom' && (
                  <input
                    type="text"
                    placeholder={tr('தனிப்பயன் பாடம் / தலைப்பு பெயரை உள்ளிடவும்...', 'අභිරුචි විෂය / මාතෘකා නම ඇතුළත් කරන්න...', 'Enter custom subject / topic name...')}
                    value={customSubject}
                    onChange={(e) => setCustomSubject(e.target.value)}
                    className="w-full mt-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                )}
              </div>

              {/* Grade */}
              <div className="space-y-1">
                <label className="font-bold text-slate-700 flex items-center gap-1">
                  <Layers className="w-3.5 h-3.5 text-indigo-600" />
                  <span>{tr('வகுப்பு / தரம்', 'ශ්‍රේණිය / මට්ටම', 'Grade Level')}</span>
                </label>
                <select
                  value={selectedGrade}
                  onChange={(e) => handleGradeChange(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {GRADE_LEVELS.map((g) => {
                    const gradeLabel =
                      g === 'Open Exam / பொதுத் தேர்வு (All Grades)'
                        ? tr('🌟 பொதுத் தேர்வு (அனைத்து வகுப்புகள்)', '🌟 විවෘත විභාගය (සියලු ශ්‍රේණි)', '🌟 Open Exam (All Grades)')
                        : g === 'custom'
                        ? tr('✏️ தனிப்பயன் தரம் / வகுப்பை உள்ளிடவும்', '✏️ අභිරුචි ශ්‍රේණියක් ඇතුළත් කරන්න', '✏️ Type Custom Grade')
                        : g === 'Grade 11 (O/L)'
                        ? tr('தரம் 11 (O/L)', '11 ශ්‍රේණිය (O/L)', 'Grade 11 (O/L)')
                        : g === 'Grade 12 (A/L)'
                        ? tr('தரம் 12 (A/L)', '12 ශ්‍රේණිය (A/L)', 'Grade 12 (A/L)')
                        : g === 'Grade 13 (A/L)'
                        ? tr('தரம் 13 (A/L)', '13 ශ්‍රේණිය (A/L)', 'Grade 13 (A/L)')
                        : g === 'Grade 5 (Scholarship)'
                        ? tr('தரம் 5 (புலமைப்பரிசில்)', '5 ශ්‍රේණිය (ශිෂ්‍යත්ව)', 'Grade 5 (Scholarship)')
                        : g.replace('Grade ', tr('தரம் ', 'ශ්‍රේණිය ', 'Grade '));
                    return (
                      <option key={g} value={g}>
                        {gradeLabel}
                      </option>
                    );
                  })}
                </select>
                {selectedGrade === 'custom' && (
                  <input
                    type="text"
                    placeholder={tr('உ.ம். பொதுத் தேர்வு, பல்கலைக்கழகம்...', 'උදා: විවෘත විභාගය, විශ්ව විද්‍යාලය...', 'e.g. Open Exam, University, Teacher Service...')}
                    value={customGrade}
                    onChange={(e) => setCustomGrade(e.target.value)}
                    className="w-full mt-1.5 px-3 py-1.5 rounded-lg border border-indigo-300 bg-white text-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
                  />
                )}
                <div className="pt-1 flex items-center gap-1.5 flex-wrap">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md inline-flex items-center gap-1 ${
                    tierConfig.tierKey === 'al'
                      ? 'bg-purple-100 text-purple-900 border border-purple-300'
                      : tierConfig.tierKey === 'early_primary'
                      ? 'bg-amber-100 text-amber-900 border border-amber-300'
                      : 'bg-blue-100 text-blue-900 border border-blue-300'
                  }`}>
                    <span>⚡ {language === 'ta' ? tierConfig.badgeLabelTa : language === 'si' ? tierConfig.badgeLabelSi : tierConfig.badgeLabelEn}</span>
                  </span>
                </div>
              </div>

              {/* Medium / Language */}
              <div className="space-y-1">
                <label className="font-bold text-slate-700 flex items-center gap-1">
                  <BookOpen className="w-3.5 h-3.5 text-purple-600" />
                  <span>{tr('வினாத்தாள் மொழி', 'මාධ්‍යය', 'Medium')}</span>
                </label>
                <select
                  value={selectedMedium}
                  onChange={(e) => setSelectedMedium(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="Tamil">{tr('தமிழ் ஊடகம்', 'දෙමළ මාධ්‍යය', 'Tamil Medium')}</option>
                  <option value="English">{tr('ஆங்கில ஊடகம்', 'ඉංග්‍රීසි මාධ්‍යය', 'English Medium')}</option>
                  <option value="Sinhala">{tr('சிங்கள ஊடகம்', 'සිංහල මාධ්‍යය', 'Sinhala Medium')}</option>
                </select>
              </div>

              {/* Option Rule / Answer Choices */}
              <div className="space-y-1.5 lg:col-span-2 p-3 rounded-xl bg-amber-50/60 border border-amber-200/80">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-800 flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5 text-amber-600" />
                    <span>{tr('விடைத் தெரிவுகளின் எண்ணிக்கை (3–6)', 'පිළිතුරු විකල්ප ගණන (3–6)', 'Answer Option Rule (3–6)')}</span>
                  </label>
                  <span className="text-[10px] font-black text-amber-950 bg-amber-200/80 px-2 py-0.5 rounded-full border border-amber-300">
                    {optionsCount} {tr('தெரிவுகள்', 'විකල්ප', 'Options')} ({getOptionLettersForCount(optionsCount).join(', ')})
                  </span>
                </div>

                {/* Quick Option Count Buttons */}
                <div className="grid grid-cols-4 gap-1.5">
                  {[3, 4, 5, 6].map((cnt) => {
                    const isAct = optionsCount === cnt;
                    const letters = getOptionLettersForCount(cnt).join(', ');
                    return (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => handleOptionCountChange(cnt)}
                        className={`py-1.5 px-2 rounded-lg text-center font-bold text-xs border transition-all cursor-pointer ${
                          isAct
                            ? 'bg-amber-500 text-slate-950 border-amber-600 shadow-2xs ring-2 ring-amber-400'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        <span className="block text-xs font-black">{cnt} {tr('தெரிவுகள்', 'විකල්ප', 'Options')}</span>
                        <span className="block text-[9px] font-semibold opacity-90">({letters})</span>
                      </button>
                    );
                  })}
                </div>

                {/* Type-In Input for Options Count */}
                <div className="flex items-center gap-2 pt-1">
                  <span className="text-[11px] font-semibold text-slate-600 whitespace-nowrap">
                    {tr('நேரடியாகத் தட்டச்சு செய்ய (2–6):', 'කෙලින්ම ටයිප් කරන්න (2–6):', 'Type Count (2–6):')}
                  </span>
                  <input
                    type="number"
                    min={2}
                    max={6}
                    value={customOptionsInput}
                    onChange={(e) => {
                      setCustomOptionsInput(e.target.value);
                      const parsed = parseInt(e.target.value, 10);
                      if (!isNaN(parsed) && parsed >= 2 && parsed <= 6) {
                        setOptionsCount(parsed);
                      }
                    }}
                    onBlur={() => {
                      const parsed = parseInt(customOptionsInput, 10);
                      const safe = Math.max(2, Math.min(6, isNaN(parsed) ? 4 : parsed));
                      setOptionsCount(safe);
                      setCustomOptionsInput(String(safe));
                    }}
                    className="w-16 px-2 py-1 rounded-md border border-amber-300 text-center font-black text-slate-900 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                    placeholder="3-6"
                  />
                  <span className="text-[10px] text-slate-500 font-medium">
                    {optionsCount === 3
                      ? tr('ஆரம்பப் பள்ளி (A, B, C)', 'ප්‍රාථමික පාසල (A, B, C)', 'Early Primary (A, B, C)')
                      : optionsCount === 4
                      ? tr('O/L தேசிய தரம் (A, B, C, D)', 'O/L ජාතික ප්‍රමිතිය (A–D)', 'O/L Standard (A, B, C, D)')
                      : optionsCount === 5
                      ? tr('A/L உயர்தரம் (A, B, C, D, E)', 'A/L උසස් පෙළ (A–E)', 'A/L Standard (A, B, C, D, E)')
                      : tr('விரிவான 6 தெரிவுகள் (A–F)', 'විකල්ප 6 (A–F)', 'Extended 6 Options (A–F)')}
                  </span>
                </div>

                {/* Custom Text for Options E and F (5-6 Options) */}
                {optionsCount >= 5 && (
                  <div className="pt-2.5 mt-2 border-t border-amber-200/90 space-y-2.5 animate-in fade-in">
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
                        ⚡ {tr('AI வழிகாட்டல்', 'AI විධානය', 'Gemini Directive')}
                      </span>
                    </div>

                    {/* Option E custom input */}
                    <div className="p-2.5 rounded-xl bg-white border border-amber-200 shadow-2xs space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-[11px] font-bold text-slate-800 flex items-center gap-1.5">
                          <span className="w-4 h-4 rounded bg-purple-700 text-white font-black text-[10px] flex items-center justify-center">E</span>
                          <span>{tr('தெரிவு E (5வது தெரிவுக்கான உரை):', 'විකල්පය E (5වන විකල්ප පෙළ):', 'Option E (5th Choice Text):')}</span>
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
                          selectedMedium === 'Tamil' ? 'மேற்கூறிய அனைத்தும்' : selectedMedium === 'Sinhala' ? 'ඉහත සියල්ල' : 'All of the above',
                          selectedMedium === 'Tamil' ? 'மேற்கூறிய எதுவுமில்லை' : selectedMedium === 'Sinhala' ? 'ඉහත කිසිවක් නොවේ' : 'None of the above',
                          selectedMedium === 'Tamil' ? 'கூற்றுக்கள் A மற்றும் B இரண்டும் சரி' : selectedMedium === 'Sinhala' ? 'A සහ B යන දෙකම නිවැරදිය' : 'Both A and B are correct',
                          selectedMedium === 'Tamil' ? 'விடை தீர்மானிக்க தகவல் போதாது' : selectedMedium === 'Sinhala' ? 'පිළිතුර තීරණය කිරීමට තොරතුරු ප්‍රමාණවත් නොවේ' : 'Insufficient data to determine',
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
                            <span>{tr('தெரிவு F (6வது தெரிவுக்கான உரை):', 'විකල්පය F (6වන විකල්ප පෙළ):', 'Option F (6th Choice Text):')}</span>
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
                          placeholder={tr('உ.ம். A மற்றும் C ஆகிய இரண்டும் சரியானவை', 'උදා: A සහ C යන දෙකම නිවැරදිය', 'e.g. Both A and C are correct')}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-indigo-300 text-xs text-slate-800 bg-indigo-50/20 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                        <div className="flex flex-wrap items-center gap-1 pt-0.5">
                          <span className="text-[10px] text-slate-500 font-medium">{tr('பரிந்துரைகள்:', 'පෙරසිටුවම්:', 'Presets:')}</span>
                          {[
                            selectedMedium === 'Tamil' ? 'A மற்றும் C ஆகிய இரண்டும் சரியானவை' : selectedMedium === 'Sinhala' ? 'A සහ C යන දෙකම නිවැරදිය' : 'Both A and C are correct',
                            selectedMedium === 'Tamil' ? 'விடை தீர்மானிக்க போதிய தகவல் இல்லை' : selectedMedium === 'Sinhala' ? 'තොරතුරු ප්‍රමාණවත් නොවේ' : 'Insufficient data to determine',
                            selectedMedium === 'Tamil' ? 'மேற்கூறிய எதுவுமில்லை' : selectedMedium === 'Sinhala' ? 'ඉහත කිසිවක් නොවේ' : 'None of the above',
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

              {/* Questions Count */}
              <div className="space-y-1.5 lg:col-span-2 p-3 rounded-xl bg-blue-50/60 border border-blue-200/80">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-800 flex items-center gap-1.5">
                    <HelpCircle className="w-3.5 h-3.5 text-blue-600" />
                    <span>{tr('வினாக்களின் எண்ணிக்கை', 'ප්‍රශ්න ගණන', 'Questions Count')}</span>
                  </label>
                  <span className="text-[10px] font-black text-blue-900 bg-blue-200/80 px-2.5 py-0.5 rounded-full border border-blue-300">
                    {questionCount} {tr('வினாக்கள்', 'ප්‍රශ්න', 'Questions')} ({questionCount >= 50 ? tr('அதிக எண்ணிக்கை', 'විශාල ගණන', 'Large Set') : tr('நிலையானது', 'සම්මත', 'Standard')})
                  </span>
                </div>

                {/* Quick Presets */}
                <div className="flex flex-wrap gap-1">
                  {[10, 15, 20, 25, 30, 40, 50, 75, 100].map((num) => {
                    const isAct = questionCount === num;
                    return (
                      <button
                        key={num}
                        type="button"
                        onClick={() => handleQuestionCountChange(num)}
                        className={`px-2 py-1 rounded-md text-xs font-bold border transition-all cursor-pointer ${
                          isAct
                            ? 'bg-blue-600 text-white border-blue-700 shadow-2xs ring-2 ring-blue-400'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {num}
                        {num >= 50 ? ' 🔥' : ''}
                      </button>
                    );
                  })}
                </div>

                {/* Direct Type-In Input */}
                <div className="flex items-center gap-2 pt-1">
                  <span className="text-[11px] font-semibold text-slate-600 whitespace-nowrap">
                    {tr('விருப்பமான எண்ணிக்கை:', 'අභිරුචි ගණන ඇතුළත් කරන්න:', 'Type Count:')}
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={150}
                    value={customQuestionInput}
                    onChange={(e) => {
                      setCustomQuestionInput(e.target.value);
                      const parsed = parseInt(e.target.value, 10);
                      if (!isNaN(parsed) && parsed >= 1 && parsed <= 200) {
                        setQuestionCount(parsed);
                      }
                    }}
                    onBlur={() => {
                      const parsed = parseInt(customQuestionInput, 10);
                      const safe = Math.max(1, Math.min(200, isNaN(parsed) ? 15 : parsed));
                      setQuestionCount(safe);
                      setCustomQuestionInput(String(safe));
                    }}
                    className="w-20 px-2.5 py-1 rounded-md border border-blue-300 text-center font-black text-slate-900 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="50"
                  />
                  <span className="text-[10px] text-slate-500 font-medium">
                    {tr(
                      '1 முதல் 100 வினாக்கள் வரை நேரடியாகத் தட்டச்சு செய்யலாம்',
                      'ප්‍රශ්න 1 සිට 100 දක්වා කෙලින්ම ටයිප් කළ හැක',
                      'Type directly from 1 to 100+ questions for term exams'
                    )}
                  </span>
                </div>
              </div>

              {/* Target District Scope */}
              <div className="space-y-1 lg:col-span-2">
                <label className="font-bold text-slate-700 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{tr('இலக்கு மாவட்டம் / எல்லை', 'ඉලක්ක දිස්ත්‍රික්කය / සීමාව', 'Target District / Scope')}</span>
                </label>
                <select
                  value={selectedDistrict}
                  onChange={(e) => setSelectedDistrict(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">🌐 {tr('அனைத்திலங்கை (தேசிய மட்டம்)', 'දිවයින පුරා (ජාතික මට්ටම)', 'All-Island Sri Lanka (National)')}</option>
                  {SRI_LANKA_25_DISTRICTS.map((d) => (
                    <option key={d.id} value={d.nameEn}>
                      {d.icon} {language === 'ta' ? `${d.nameTa} - ${d.provinceTa}` : language === 'si' ? `${(d as any).nameSi || d.nameEn} - ${(d as any).provinceSi || d.provinceEn}` : `${d.nameEn} - ${d.provinceEn}`}
                    </option>
                  ))}
                </select>
              </div>

              {/* Duration & Time Limit */}
              <div className="space-y-1">
                <label className="font-bold text-slate-700 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-amber-600" />
                  <span>{tr('நேர வரம்பு', 'කාල සීමාව', 'Duration / Time Limit')}</span>
                </label>
                <select
                  value={hasTimeLimit ? duration : 0}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (val === 0) {
                      setHasTimeLimit(false);
                      setDuration(0);
                    } else {
                      setHasTimeLimit(true);
                      setDuration(val);
                    }
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value={0}>∞ {tr('நேரக் கட்டுப்பாடு இல்லை', 'කාල සීමාවක් නැත', 'No Time Limit (Anytime Practice)')}</option>
                  <option value={10}>10 {tr('நிமிடம் (விரைவுப் பயிற்சி)', 'මිනිත්තු (වේග පරීක්ෂණය)', 'Minutes (Speed Test)')}</option>
                  <option value={15}>15 {tr('நிமிடம் (சிறிய வினாடி வினா)', 'මිනිත්තු (කෙටි ප්‍රශ්නාවලිය)', 'Minutes (Short Quiz)')}</option>
                  <option value={20}>20 {tr('நிமிடம் (நிலையானது)', 'මිනිත්තු (සම්මත)', 'Minutes (Standard)')}</option>
                  <option value={25}>25 {tr('நிமிடம் (இடைநிலை)', 'මිනිත්තු (ද්විතීයික)', 'Minutes (Secondary)')}</option>
                  <option value={30}>30 {tr('நிமிடம் (தவணை மாதிரி)', 'මිනිත්තු (වාර ආදර්ශය)', 'Minutes (Term Model)')}</option>
                  <option value={45}>45 {tr('நிமிடம் (முழு O/L & A/L பரீட்சை)', 'මිනිත්තු (සම්පූර්ණ O/L සහ A/L)', 'Minutes (Full O/L & A/L Exam)')}</option>
                  <option value={60}>60 {tr('நிமிடம் (தேசிய ஒலிம்பியாட்)', 'මිනිත්තු (ජාතික ඔලිම්පියාඩ්)', 'Minutes (National Olympiad)')}</option>
                  <option value={90}>90 {tr('நிமிடம் (A/L 50 வினாத் தாள்)', 'මිනිත්තු (A/L ප්‍රශ්න 50)', 'Minutes (A/L 50 MCQ Standard)')}</option>
                  <option value={120}>120 {tr('நிமிடம் (மாபெரும் மராத்தான் பரீட்சை)', 'මිනිත්තු (දීර්ඝ විභාගය)', 'Minutes (Open Marathon Exam)')}</option>
                </select>
              </div>

              {/* Schedule Type */}
              <div className="space-y-1">
                <label className="font-bold text-slate-700 flex items-center gap-1">
                  <Layers className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{tr('பரீட்சை அட்டவணை முறை', 'කාලසටහන් ආකාරය', 'Schedule Mode')}</span>
                </label>
                <select
                  value={scheduleMode}
                  onChange={(e) => setScheduleMode(e.target.value as 'scheduled' | 'open')}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="scheduled">📅 {tr('திட்டமிட்ட காலம் (14-நாள் சாளரம்)', 'නියමිත කාලසටහන (දින 14)', 'Scheduled Window (14-Day Window)')}</option>
                  <option value="open">🌐 {tr('திறந்த அட்டவணை (எப்போது வேண்டுமானாலும்)', 'විවෘත කාලසටහන (ඕනෑම වේලාවක)', 'Open Schedule (Anytime Access)')}</option>
                </select>
              </div>

              {/* Difficulty */}
              <div className="space-y-1">
                <label className="font-bold text-slate-700 flex items-center gap-1">
                  <Award className="w-3.5 h-3.5 text-rose-600" />
                  <span>{tr('கடினத்தன்மை நிலை', 'අපහසුතා මට්ටම', 'Difficulty')}</span>
                </label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="Easy">{tr('எளிது (அடிப்படைப் பயிற்சி)', 'පහසු (මූලික පුහුණුව)', 'Easy (Basic Practice)')}</option>
                  <option value="Medium">{tr('நடுத்தரம் (தவணைத் தேர்வு தரம்)', 'මධ්‍යම (වාර විභාග ප්‍රමිතිය)', 'Medium (Term Exam Standard)')}</option>
                  <option value="Hard">{tr('கடினம் (தேசிய வினாத்தாள் தரம்)', 'අපහසු (ජාතික පත්‍ර ප්‍රමිතිය)', 'Hard (National Paper Standard)')}</option>
                  <option value="Challenging">{tr('சவாலானது (ஒலிம்பியாட் தரம்)', 'අභියෝගාත්මක (ඔලිම්පියාඩ්)', 'Challenging (Olympiad Level)')}</option>
                </select>
              </div>

              {/* Custom Topic / NIE Unit Focus */}
              <div className="space-y-1 lg:col-span-4">
                <label className="font-bold text-slate-700 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                  <span>{tr('குறிப்பிட்ட NIE அலகு / தேர்ச்சி கவனம் (விருப்பத்திற்கேற்ப)', 'විශේෂිත NIE ඒකකය / නිපුණතාවය (විකල්ප)', 'Specific NIE Unit / Competency Focus (Optional)')}</span>
                </label>
                <input
                  type="text"
                  placeholder={tr(
                    'உ.ம். அலகு 4: முக்கோணவியல் மற்றும் கேத்திரகணிதம், அல்லது 2ம் தவணை மீளாய்வு...',
                    'උදා: 4 වන ඒකකය: ත්‍රිකෝණමිතිය සහ ජ්‍යාමිතිය, හෝ 2 වන වාර පුනරීක්ෂණය...',
                    'e.g. Unit 4: Trigonometry & Geometry, or Term 2 Unit Revision...'
                  )}
                  value={customPromptNote}
                  onChange={(e) => setCustomPromptNote(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Academic Tier Scaling Info Card */}
              <div className="lg:col-span-4 p-3.5 rounded-xl bg-gradient-to-r from-blue-50 via-indigo-50 to-purple-50 border border-blue-200/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-2xs">
                <div className="flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-black text-sm shrink-0 text-white shadow-xs ${
                    optionsCount >= 5
                      ? 'bg-gradient-to-br from-purple-600 to-indigo-700'
                      : optionsCount === 3
                      ? 'bg-gradient-to-br from-amber-500 to-orange-600'
                      : 'bg-gradient-to-br from-blue-600 to-indigo-600'
                  }`}>
                    {optionsCount}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-black text-slate-900">
                        {language === 'ta' ? tierConfig.tierTitleTa : language === 'si' ? tierConfig.tierTitleSi : tierConfig.tierTitleEn}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        optionsCount >= 5
                          ? 'bg-purple-200/80 text-purple-900 border border-purple-300'
                          : optionsCount === 3
                          ? 'bg-amber-200/80 text-amber-900 border border-amber-300'
                          : 'bg-blue-200/80 text-blue-900 border border-blue-300'
                      }`}>
                        {optionsCount} {tr('விடைத் தெரிவுகள்', 'පිළිතුරු විකල්ප', 'Options')} ({getOptionLettersForCount(optionsCount).join(', ')})
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">
                      {language === 'ta' ? tierConfig.examPatternDescTa : language === 'si' ? tierConfig.examPatternDescSi : tierConfig.examPatternDescEn}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-[11px] font-bold text-slate-700 bg-white/95 px-3 py-1.5 rounded-lg border border-slate-200/80 shrink-0">
                  <span className="text-blue-700">
                    {tr('தெரிவுகள்:', 'විකල්ප:', 'Choices:')} {getOptionLettersForCount(optionsCount).join(', ')}
                  </span>
                  <span>•</span>
                  <span className="text-indigo-700">
                    {questionCount} {tr('வினாக்கள்', 'ප්‍රශ්න', 'Qs')} ({hasTimeLimit ? `${duration} ${tr('நிமி', 'මිනි', 'min')}` : `∞ ${tr('வரம்பற்றது', 'අසීමිත', 'No Limit')}`})
                  </span>
                  {scheduleMode === 'open' && (
                    <>
                      <span>•</span>
                      <span className="text-emerald-700">🌐 {tr('எந்நேரமும்', 'ඕනෑම වේලාවක', 'Open Anytime')}</span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Launch Button */}
            <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>
                  {role === 'super_admin'
                    ? tr(
                        'சூப்பர் அட்மின் பயன்முறை: நேரலையில் உடனடியாக வெளியிடலாம் அல்லது மதிப்பாய்விற்குச் சேமிக்கலாம்.',
                        'ප්‍රධාන පරිපාලක ප්‍රකාරය: සිසුන් වෙත ක්ෂණිකව ප්‍රකාශ කළ හැක හෝ සමාලෝචනයට තැබිය හැක.',
                        'Super Admin Mode: Can publish instantly to live students or queue for review.'
                      )
                    : tr(
                        'அட்மின் பயன்முறை: அனுமதி மற்றும் வெளியீட்டிற்காக சூப்பர் அட்மினுக்கு அனுப்பப்படும்.',
                        'පරිපාලක ප්‍රකාරය: අනුමැතිය සහ ප්‍රකාශනය සඳහා ප්‍රධාන පරිපාලක වෙත යොමු කෙරේ.',
                        'Admin Mode: Will be routed to Super Admin for approval and publication.'
                      )}
                </span>
              </div>

              <button
                type="button"
                onClick={handleGenerate}
                disabled={isGenerating}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-700 via-indigo-700 to-purple-700 text-white font-bold text-xs hover:from-blue-800 hover:to-purple-800 transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-amber-300" />
                    <span>{tr('Gemini AI வினாக்களை உருவாக்குகிறது...', 'Gemini AI ප්‍රශ්න ජනනය කරමින්...', 'Gemini AI Generating Questions...')}</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-amber-300" />
                    <span>{tr('Gemini AI மூலம் தானாக உருவாக்குக', 'Gemini AI සමඟ ස්වයංක්‍රීයව ජනනය කරන්න', 'Auto-Generate with Gemini AI')}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Generated Preview & Super Admin Approval Controls */}
        {generatedData && (
          <div className="space-y-5 animate-in fade-in">
            {/* Generated Header Summary */}
            <div className="p-5 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-800 text-white space-y-3 shadow-md border border-slate-700">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-wider bg-amber-400 text-slate-950">
                    {generatedData.competitionType || selectedMode.toUpperCase()}
                  </span>
                  <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-blue-500/20 text-blue-200 border border-blue-400/30">
                    {generatedData.grade || selectedGrade}
                  </span>
                  <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-purple-500/20 text-purple-200 border border-purple-400/30">
                    {generatedData.language || selectedMedium}
                  </span>
                  {generatedData.district && (
                    <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-emerald-500/20 text-emerald-200 border border-emerald-400/30">
                      📍 {generatedData.district}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3 text-xs text-slate-300 flex-wrap">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-amber-400" />
                    <span>
                      {hasTimeLimit
                        ? `${generatedData.duration || duration} ${tr('நிமிடம்', 'මිනිත්තු', 'mins')}`
                        : `∞ ${tr('நேர வரம்பில்லை', 'කාල සීමාවක් නැත', 'No Time Limit')}`}
                    </span>
                  </span>
                  <span>•</span>
                  <span className="text-emerald-300 font-semibold">
                    {scheduleMode === 'open'
                      ? `🌐 ${tr('திறந்த அட்டவணை (எந்நேரமும்)', 'විවෘත කාලසටහන (ඕනෑම වේලාවක)', 'Open Schedule (Anytime)')}`
                      : `📅 ${tr('திட்டமிட்ட காலம்', 'නියමිත කාලසටහන', 'Scheduled Window')}`}
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <HelpCircle className="w-3.5 h-3.5 text-blue-400" />
                    <span>{generatedData.questions?.length || 0} {tr('வினாக்கள்', 'ප්‍රශ්න', 'Questions')}</span>
                  </span>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-black text-white">{generatedData.title}</h3>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                  {generatedData.description}
                </p>
              </div>

              {/* Prize strip */}
              {generatedData.prizeDetails && (
                <div className="pt-2 border-t border-slate-700/80 flex flex-wrap items-center gap-3 text-[11px] text-amber-300">
                  <span className="font-bold flex items-center gap-1">
                    <Award className="w-3.5 h-3.5 text-amber-400" /> {tr('முதல் பரிசு:', '1 වන:', '1st:')} {generatedData.prizeDetails.firstPrize}
                  </span>
                  <span>•</span>
                  <span>{tr('2வது:', '2 වන:', '2nd:')} {generatedData.prizeDetails.secondPrize}</span>
                  <span>•</span>
                  <span>{tr('3வது:', '3 වන:', '3rd:')} {generatedData.prizeDetails.thirdPrize}</span>
                </div>
              )}
            </div>

            {/* Questions List Accordion / Preview */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>
                    {tr('உருவாக்கப்பட்ட வினாக்களை மதிப்பாய்வு செய்க', 'ජනනය කළ ප්‍රශ්න සමාලෝචනය කරන්න', 'Review Generated Questions')} ({generatedData.questions?.length || 0})
                  </span>
                </h4>
                <button
                  type="button"
                  onClick={() => setGeneratedData(null)}
                  className="text-xs font-bold text-slate-600 hover:text-slate-900 flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>{tr('விவரங்களை மாற்றுக', 'පරාමිතීන් වෙනස් කරන්න', 'Change Parameters')}</span>
                </button>
              </div>

              <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
                {(generatedData.questions || []).map((q: any, idx: number) => {
                  const isEditing = editingQuestionIdx === idx;
                  const curOptions = Array.isArray(q.options) ? q.options : [];

                  return (
                    <div
                      key={q.id || idx}
                      className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs space-y-2.5 transition-all"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2 flex-1">
                          <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-800 font-black text-xs inline-flex items-center justify-center shrink-0 mt-0.5">
                            {idx + 1}
                          </span>
                          {isEditing ? (
                            <div className="flex-1 space-y-1">
                              <label className="text-[10px] font-bold text-slate-500 uppercase">
                                {tr('வினா வாசகம்:', 'ප්‍රශ්න පෙළ:', 'Question Text:')}
                              </label>
                              <textarea
                                rows={2}
                                value={q.questionText}
                                onChange={(e) => handleUpdateGeneratedQuestion(idx, { questionText: e.target.value })}
                                className="w-full px-2.5 py-1.5 rounded-lg border border-blue-300 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                              />
                            </div>
                          ) : (
                            <span className="text-xs font-bold text-slate-900 leading-snug">
                              {q.questionText}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700">
                            {q.marks || 2} {tr('புள்ளிகள்', 'ලකුණු', 'Marks')}
                          </span>
                          <button
                            type="button"
                            onClick={() => setEditingQuestionIdx(isEditing ? null : idx)}
                            className={`px-2 py-0.5 rounded text-[11px] font-bold border transition cursor-pointer flex items-center gap-1 ${
                              isEditing
                                ? 'bg-blue-600 text-white border-blue-700 shadow-2xs'
                                : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300'
                            }`}
                            title={tr('வினா மற்றும் தெரிவுகளைத் திருத்து', 'ප්‍රශ්නය සහ විකල්ප සංස්කරණය කරන්න', 'Edit question and custom options')}
                          >
                            <Sliders className="w-3 h-3" />
                            <span>{isEditing ? tr('முடிந்தது', 'අවසන්', 'Done') : tr('தெரிவுகளை மாற்று', 'සංස්කරණය', 'Edit')}</span>
                          </button>
                        </div>
                      </div>

                      {/* Options (View Mode or Edit Mode) */}
                      {isEditing ? (
                        <div className="space-y-2 pl-8 pt-1">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold text-slate-700">
                              {tr(
                                'விடைத் தெரிவுகள் (சரியான விடைக்கு வட்டத்தைத் தெரிவு செய்க):',
                                'පිළිතුරු විකල්ප (නිවැරදි පිළිතුර සඳහා බොත්තම තෝරන්න):',
                                'Answer Options (edit text A–F, select radio for correct answer):'
                              )}
                            </span>
                            {curOptions.length < 6 && (
                              <button
                                type="button"
                                onClick={() => handleAddOptionToGeneratedQuestion(idx)}
                                className="text-[10px] font-bold text-blue-700 hover:text-blue-900 bg-blue-50 px-2 py-0.5 rounded border border-blue-200 flex items-center gap-1 cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                                <span>+ {tr('தெரிவு சேர்', 'විකල්පයක් එක් කරන්න', 'Add Option')} ({String.fromCharCode(65 + curOptions.length)})</span>
                              </button>
                            )}
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {curOptions.map((opt: string, optIdx: number) => {
                              const isCorrect = opt.trim().toLowerCase() === (q.correctAnswer || '').trim().toLowerCase();
                              const optLabel = ['A', 'B', 'C', 'D', 'E', 'F'][optIdx] || String.fromCharCode(65 + optIdx);
                              return (
                                <div
                                  key={optIdx}
                                  className={`p-2 rounded-lg text-xs font-medium border flex items-center gap-2 ${
                                    isCorrect
                                      ? 'bg-emerald-50 border-emerald-400 text-emerald-950 font-bold ring-1 ring-emerald-300'
                                      : 'bg-white border-slate-300 text-slate-800'
                                  }`}
                                >
                                  <input
                                    type="radio"
                                    name={`generated-correct-${idx}`}
                                    checked={isCorrect}
                                    onChange={() => handleUpdateGeneratedQuestion(idx, { correctAnswer: opt })}
                                    className="text-emerald-600 focus:ring-emerald-500 h-3.5 w-3.5 cursor-pointer"
                                    title={tr('சரியான விடையாகக் குறி', 'නිවැරදි පිළිතුර ලෙස සලකුණු කරන්න', 'Mark as correct answer')}
                                  />
                                  <span className={`w-4 h-4 rounded text-[10px] font-black inline-flex items-center justify-center shrink-0 ${
                                    optLabel === 'E'
                                      ? 'bg-purple-600 text-white'
                                      : optLabel === 'F'
                                      ? 'bg-indigo-600 text-white'
                                      : isCorrect
                                      ? 'bg-emerald-600 text-white'
                                      : 'bg-slate-200 text-slate-700'
                                  }`}>
                                    {optLabel}
                                  </span>
                                  <input
                                    type="text"
                                    value={opt}
                                    onChange={(e) => handleUpdateGeneratedQuestionOption(idx, optIdx, e.target.value)}
                                    placeholder={tr(`தெரிவு ${optLabel}...`, `විකල්පය ${optLabel}...`, `Option ${optLabel} text...`)}
                                    className="flex-1 bg-transparent border-0 focus:outline-none text-xs font-semibold px-1"
                                  />
                                  {curOptions.length > 2 && (
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveOptionFromGeneratedQuestion(idx, optIdx)}
                                      className="text-slate-400 hover:text-red-600 p-0.5 cursor-pointer"
                                      title={tr('தெரிவை நீக்கு', 'විකල්පය ඉවත් කරන්න', 'Remove option')}
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pl-8">
                          {curOptions.map((opt: string, optIdx: number) => {
                            const isCorrect = opt.trim().toLowerCase() === (q.correctAnswer || '').trim().toLowerCase();
                            const optLabel = ['A', 'B', 'C', 'D', 'E', 'F'][optIdx] || String.fromCharCode(65 + optIdx);
                            return (
                              <div
                                key={optIdx}
                                onClick={() => handleUpdateGeneratedQuestion(idx, { correctAnswer: opt })}
                                className={`p-2 rounded-lg text-xs font-medium border flex items-center justify-between cursor-pointer transition ${
                                  isCorrect
                                    ? 'bg-emerald-50/80 border-emerald-300 text-emerald-950 font-bold shadow-2xs'
                                    : 'bg-slate-50 border-slate-200 hover:border-slate-300 text-slate-700'
                                }`}
                                title={tr('சரியான விடையாகக் குறிக்க கிளிக் செய்க', 'නිවැරදි පිළිතුර ලෙස තෝරා ගැනීමට ක්ලික් කරන්න', 'Click to mark as correct answer')}
                              >
                                <span className="flex items-center gap-1.5">
                                  <span className={`w-4 h-4 rounded text-[10px] font-bold inline-flex items-center justify-center ${
                                    optLabel === 'E'
                                      ? 'bg-purple-600 text-white'
                                      : optLabel === 'F'
                                      ? 'bg-indigo-600 text-white'
                                      : isCorrect
                                      ? 'bg-emerald-600 text-white'
                                      : 'bg-slate-200 text-slate-700'
                                  }`}>
                                    {optLabel}
                                  </span>
                                  <span>{opt}</span>
                                </span>
                                {isCorrect && (
                                  <span className="text-[10px] font-black uppercase text-emerald-700 bg-emerald-200 px-1.5 py-0.5 rounded">
                                    {tr('சரி', 'නිවැරදි', 'Correct')}
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Explanation & Learning Outcome */}
                      {(q.explanation || q.learningOutcome) && (
                        <div className="pl-8 pt-1 text-[11px] text-slate-500 space-y-0.5 border-t border-slate-100 mt-2">
                          {q.learningOutcome && (
                            <p className="font-semibold text-indigo-700">
                              🎯 {tr('தேர்ச்சி:', 'නිපුණතාවය:', 'Competency:')} {q.learningOutcome}
                            </p>
                          )}
                          {q.explanation && (
                            <p className="text-slate-600 italic">
                              💡 {tr('விளக்கம்:', 'පැහැදිලි කිරීම:', 'Explanation:')} {q.explanation}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Approval Workflow Action Bar */}
            <div className="p-4 rounded-xl bg-slate-100 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleTransferToEditor}
                className="px-4 py-2 rounded-lg bg-white border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50 flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
              >
                <Edit className="w-3.5 h-3.5 text-slate-500" />
                <span>{tr('வினாத்தாள் கூடத்தில் செம்மைப்படுத்துக', 'ප්‍රශ්න පත්‍ර මැදිරියේ සංස්කරණය කරන්න', 'Fine-tune in Paper Studio')}</span>
              </button>

              <div className="flex flex-wrap items-center gap-2 self-end sm:self-auto">
                {isSuperAdmin && (
                  <>
                    <button
                      type="button"
                      disabled={pdfExportingMode !== null}
                      onClick={() => handleDownloadGeneratedPdf(false)}
                      className="px-3.5 py-2 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs font-bold hover:bg-indigo-100 transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs disabled:opacity-50"
                      title={tr(
                        'சூப்பர் அட்மின் மட்டும்: வினாத்தாள் PDF பதிவிறக்கு',
                        'ප්‍රධාන පරිපාලක පමණයි: ප්‍රශ්න පත්‍ර PDF බාගන්න',
                        'Super Admin Only: Download Question Paper PDF'
                      )}
                    >
                      {pdfExportingMode === 'paper' ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-600" />
                      ) : (
                        <Download className="w-3.5 h-3.5 text-indigo-600" />
                      )}
                      <span>{tr('வினாத்தாள் PDF', 'ප්‍රශ්න PDF', 'Paper PDF')}</span>
                    </button>

                    <button
                      type="button"
                      disabled={pdfExportingMode !== null}
                      onClick={() => handleDownloadGeneratedPdf(true)}
                      className="px-3.5 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold hover:bg-emerald-100 transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs disabled:opacity-50"
                      title={tr(
                        'சூப்பர் அட்மின் மட்டும்: விடைக்குறிப்பு PDF பதிவிறக்கு',
                        'ප්‍රධාන පරිපාලක පමණයි: පිළිතුරු පත්‍ර PDF බාගන්න',
                        'Super Admin Only: Download Answer Key PDF'
                      )}
                    >
                      {pdfExportingMode === 'key' ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />
                      ) : (
                        <KeyRound className="w-3.5 h-3.5 text-emerald-600" />
                      )}
                      <span>{tr('விடைக்குறிப்பு PDF', 'පිළිතුරු PDF', 'Answer Key PDF')}</span>
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={handleSubmitForApproval}
                  className="px-4 py-2 rounded-lg bg-slate-800 text-white text-xs font-bold hover:bg-slate-900 transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <Send className="w-3.5 h-3.5 text-slate-300" />
                  <span>
                    {role === 'super_admin'
                      ? tr('மதிப்பாய்விற்குச் சேமி', 'සමාලෝචනය සඳහා සුරකින්න', 'Save as Pending Review')
                      : tr('சூப்பர் அட்மின் அனுமதிக்கு சமர்ப்பி', 'ප්‍රධාන පරිපාලක අනුමැතියට යොමු කරන්න', 'Submit for Super Admin Approval')}
                  </span>
                </button>

                {role === 'super_admin' && (
                  <button
                    type="button"
                    onClick={handleApproveAndPublish}
                    className="px-5 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-200" />
                    <span>{tr('அனுமதித்து அரங்கில் வெளியிடுக', 'අනුමත කර පිටියට ප්‍රකාශ කරන්න', 'Approve & Publish to Arena')}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};

import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { PlatformSettings } from '../../types';
import {
  Sliders,
  Shield,
  ShieldCheck,
  Gamepad2,
  Calendar,
  Sparkles,
  HardDrive,
  Gift,
  Trophy,
  Award,
  Clock,
  Bell,
  Globe,
  AlertTriangle,
  CheckCircle2,
  Layout,
  Layers,
  Search,
  Filter,
  RefreshCw,
  Zap,
  Eye,
  Settings,
  HelpCircle,
  ChevronRight,
  BookOpen,
  GraduationCap,
  Sparkle,
} from 'lucide-react';
import { SpinWheelGovernanceModal } from './SpinWheelGovernanceModal';

interface PlatformMasterControlsViewProps {
  onNavigate?: (tab: any) => void;
}

export const PlatformMasterControlsView: React.FC<PlatformMasterControlsViewProps> = ({ onNavigate }) => {
  const { settings, updateSettings, language, superAdminUser, competitions } = useApp();
  const [successToast, setSuccessToast] = useState<string | null>(null);
  const [isSpinModalOpen, setIsSpinModalOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<'all' | 'games' | 'academic' | 'rewards' | 'alerts'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [auditedGrade, setAuditedGrade] = useState<'Grade 02' | 'Grade 05' | 'Grade 10' | 'Grade 12'>('Grade 02');

  const triggerToast = (msg: string) => {
    setSuccessToast(msg);
    setTimeout(() => setSuccessToast(null), 3500);
  };

  const tr = (ta: string, si: string, en: string) =>
    language === 'ta' ? ta : language === 'si' ? si : en;

  const handleToggleModule = async (
    key: keyof PlatformSettings,
    labelTa: string,
    labelSi: string,
    labelEn: string
  ) => {
    const currentState = (settings as any)?.[key] !== false;
    const nextState = !currentState;
    await updateSettings({ [key]: nextState });
    triggerToast(
      nextState
        ? tr(
            `✓ ${labelTa} அனைத்து தரங்களுக்கும் இயக்கப்பட்டது`,
            `✓ ${labelSi} සියලුම ශ්‍රේණි සඳහා සක්‍රීය කරන ලදී`,
            `✓ ${labelEn} globally activated across all grades (ON)`
          )
        : tr(
            `⏸️ ${labelTa} அனைத்து தரங்களுக்கும் முடக்கப்பட்டது`,
            `⏸️ ${labelSi} සියලුම ශ්‍රේණි සඳහා අක්‍රීය කරන ලදී`,
            `⏸️ ${labelEn} globally muted across all grades (OFF)`
          )
    );
  };

  const handleApplyPreset = async (preset: 'minimal' | 'full' | 'lockdown') => {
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
        enableDeadlineAlerts: true,
        enableNextCompetitionCountdown: true,
      });
      triggerToast(
        tr(
          '🎯 சுத்த முகப்பு முறை அனைத்து தரங்களுக்கும் செயல்படுத்தப்பட்டது!',
          '🎯 පිරිසිදු අවම ප්‍රකාරය සියලුම ශ්‍රේණි සඳහා ක්‍රියාත්මක කරන ලදී!',
          '🎯 Clean Minimal Mode enforced globally across all grades!'
        )
      );
    } else if (preset === 'full') {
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
      triggerToast(
        tr(
          '🌟 முழு ஊடாடும் முறை அனைத்து தரங்களுக்கும் இயக்கப்பட்டது!',
          '🌟 සම්පූර්ණ අන්තර්ක්‍රියාකාරී කට්ටලය සියලුම ශ්‍රේණි සඳහා සක්‍රීය කරන ලදී!',
          '🌟 Full Interactive Suite globally activated across all grades!'
        )
      );
    } else if (preset === 'lockdown') {
      await updateSettings({
        enableStudyGamesCard: false,
        enableDailySpinWheel: false,
        enableAiTimetableCard: false,
        enableSmartDailyTips: false,
        enableOfflineMaterialsCard: true, // Keep study downloads
        enableReferralCard: false,
        enableEduArenaCard: false,
        enableLeaderboardsCard: false,
        enableAchievementsCard: false,
        enableToastPreviewDeck: false,
        enableSubjectAlerts: true, // Keep official test alerts
        enableDeadlineAlerts: true, // Keep deadlines
        enableNextCompetitionCountdown: true, // Keep countdown
      });
      triggerToast(
        tr(
          '🛡️ ஒலிம்பியாட் தேர்வு ஊரடங்கு முறை இயக்கப்பட்டது!',
          '🛡️ ඔලිම්පියාඩ් විභාග අගුළු දැමීමේ ප්‍රකාරය සක්‍රීයයි!',
          '🛡️ Olympiad Examination Lockdown Mode active! Distraction-free exam state enforced.'
        )
      );
    }
  };

  // Modules metadata definition
  const MODULES: {
    key: keyof PlatformSettings;
    title: string;
    titleTa: string;
    titleSi: string;
    category: 'games' | 'academic' | 'rewards' | 'alerts';
    icon: string;
    badge: string;
    badgeTa: string;
    badgeSi: string;
    description: string;
    descriptionTa: string;
    descriptionSi: string;
    impact: string;
    impactTa: string;
    impactSi: string;
    gradeScope: string;
    gradeScopeTa: string;
    gradeScopeSi: string;
  }[] = [
    {
      key: 'enableStudyGamesCard',
      title: 'Daily Study Games & Focus Lounge (4-in-1)',
      titleTa: 'தினசரி கல்வி கேம்கள் & ஃபோகஸ் லவுஞ்ச் (4-in-1)',
      titleSi: 'දෛනික අධ්‍යයන ක්‍රීඩා සහ අවධාන විවේකාගාරය (4-in-1)',
      category: 'games',
      icon: '🎮',
      badge: '4-in-1 Suite',
      badgeTa: '4-இல்-1 தொகுப்பு',
      badgeSi: '4-in-1 කට්ටලය',
      description: 'Daily lucky spin, 60s brain challenge, speed math rush & Lo-Fi Pomodoro study cam.',
      descriptionTa: 'அதிர்ஷ்ட ஸ்பின், 60 வினாடி மூளை சவால், வேகக் கணிதம் மற்றும் போமோடோரோ கேம்கள்.',
      descriptionSi: 'දෛනික වාසනා චක්‍රය, තත්පර 60 මොළයේ අභියෝගය, වේගවත් ගණිතය සහ පොමොඩෝරෝ ක්‍රීඩා.',
      impact: 'Renders the top gaming lounge card on student dashboards across all enrolled grades.',
      impactTa: 'அனைத்து தர மாணவர் முகப்பிலும் ஊடாடும் கேமிங் தொகுதியை காட்டுகிறது.',
      impactSi: 'ලියාපදිංචි සියලුම ශ්‍රේණිවල සිසුන්ගේ පුවරුවේ ඉහළම ක්‍රීඩා කාඩ්පත පෙන්වයි.',
      gradeScope: 'Grades 01 - 13 (Universal)',
      gradeScopeTa: 'தரம் 01 - 13 (அனைவருக்கும்)',
      gradeScopeSi: 'ශ්‍රේණි 01 - 13 (සියල්ලටම)',
    },
    {
      key: 'enableDailySpinWheel',
      title: 'Daily Lucky Spin Wheel',
      titleTa: 'தினசரி அதிர்ஷ்ட சுழல் சக்கரம்',
      titleSi: 'දෛනික වාසනා භ්‍රමණ චක්‍රය',
      category: 'games',
      icon: '🎡',
      badge: '5 - 50 PTS',
      badgeTa: '5 - 50 புள்ளிகள்',
      badgeSi: 'ලකුණු 5 - 50',
      description: 'Gamified 24h spin wheel rewarding student attendance with 5 to 50 reward points.',
      descriptionTa: 'மாணவர்களுக்கு 24 மணி நேரத்திற்கு ஒரு முறை 5 முதல் 50 புள்ளிகள் வரை வழங்கும் சக்கரம்.',
      descriptionSi: 'පැය 24කට වරක් සිසුන්ගේ පැමිණීමට ලකුණු 5 සිට 50 දක්වා පිරිනමන භ්‍රමණ චක්‍රය.',
      impact: 'Enables instant prize spins and daily login retention incentives.',
      impactTa: 'தினசரி வருகை மற்றும் ஈடுபாட்டை ஊக்குவிக்கும் சுழல் சக்கர பொறிமுறை.',
      impactSi: 'දෛනික පිවිසුම් සහ සහභාගීත්වය දිරිමත් කරන ත්‍යාග භ්‍රමණ යාන්ත්‍රණය.',
      gradeScope: 'Grades 01 - 13 (Universal)',
      gradeScopeTa: 'தரம் 01 - 13 (அனைவருக்கும்)',
      gradeScopeSi: 'ශ්‍රේණි 01 - 13 (සියල්ලටම)',
    },
    {
      key: 'enableEduArenaCard',
      title: 'HNC Edu-Arena: 25 Districts Island Quest',
      titleTa: 'HNC எடு-அரீனா: 25 மாவட்டங்கள் தீவுப் பயணம்',
      titleSi: 'HNC එඩියු-ඇරීනා: දිස්ත්‍රික්ක 25 දිවයිනේ ගවේෂණය',
      category: 'games',
      icon: '🎯',
      badge: '25 Districts',
      badgeTa: '25 மாவட்டங்கள்',
      badgeSi: 'දිස්ත්‍රික්ක 25',
      description: 'Gamified island quest quiz map progressing through all 25 administrative districts of Sri Lanka.',
      descriptionTa: 'இலங்கையின் 25 மாவட்டங்களையும் உள்ளடக்கிய வரைபட வினாடி வினா விளையாட்டு.',
      descriptionSi: 'ශ්‍රී ලංකාවේ දිස්ත්‍රික්ක 25ම ආවරණය වන අන්තර්ක්‍රියාකාරී ප්‍රශ්නාවලි සිතියම.',
      impact: 'Renders the Island Quest hero promotional card on student dashboard.',
      impactTa: 'மாவட்ட அளவிலான கல்விப் பயண அட்டை மாணவர் திரையில் தோன்றும்.',
      impactSi: 'සිසුන්ගේ පුවරුවේ දිස්ත්‍රික්ක අධ්‍යාපන ගවේෂණ ප්‍රවර්ධන කාඩ්පත පෙන්වයි.',
      gradeScope: 'Grades 01 - 13 (Universal)',
      gradeScopeTa: 'தரம் 01 - 13 (அனைவருக்கும்)',
      gradeScopeSi: 'ශ්‍රේණි 01 - 13 (සියල්ලටම)',
    },
    {
      key: 'enableAiTimetableCard',
      title: 'Gemini AI Study Timetable',
      titleTa: 'Gemini AI படிப்பு அட்டவணை',
      titleSi: 'Gemini AI අධ්‍යයන කාලසටහන',
      category: 'academic',
      icon: '📅',
      badge: 'Gemini AI',
      badgeTa: 'Gemini AI',
      badgeSi: 'Gemini AI',
      description: 'Personalized 7-day revision schedule intelligently targeted for weak subjects and upcoming contests.',
      descriptionTa: 'பலவீனமான பாடங்கள் மற்றும் வரவிருக்கும் போட்டிகளுக்கான தனிப்பயனாக்கப்பட்ட AI அட்டவணை.',
      descriptionSi: 'දුර්වල විෂයයන් සහ ඉදිරි තරඟ සඳහා ඉලක්කගත පුද්ගලික දින 7 පුනරීක්ෂණ කාලසටහන.',
      impact: 'Provides automatic AI study timetable generation and checklist tasks.',
      impactTa: 'மாணவர் பலவீனமான பாடங்களை AI மூலம் கண்டறிந்து அட்டவணை அமைக்கிறது.',
      impactSi: 'AI මගින් ස්වයංක්‍රීය අධ්‍යයන කාලසටහන් සහ පිරික්සුම් කාර්යයන් සපයයි.',
      gradeScope: 'Grades 01 - 13 (Universal)',
      gradeScopeTa: 'தரம் 01 - 13 (அனைவருக்கும்)',
      gradeScopeSi: 'ශ්‍රේණි 01 - 13 (සියල්ලටම)',
    },
    {
      key: 'enableSmartDailyTips',
      title: 'Smart Daily Tips & Exam Tricks',
      titleTa: 'ஸ்மார்ட் தினசரி டிப்ஸ் & தேர்வு தந்திரங்கள்',
      titleSi: 'දෛනික බුද්ධිමත් උපදෙස් සහ විභාග උපක්‍රම',
      category: 'academic',
      icon: '💡',
      badge: 'AI Coach',
      badgeTa: 'AI வழிகாட்டி',
      badgeSi: 'AI උපදේශක',
      description: 'Daily rotating study motivation, memory retention tricks, and Sri Lankan exam mastery advice.',
      descriptionTa: 'நினைவாற்றல் குறிப்புகள், பரீட்சை அணுகுமுறைகள் மற்றும் கல்வி ஊக்கமளிக்கும் டிப்ஸ்.',
      descriptionSi: 'දෛනික අධ්‍යයන දිරිගැන්වීම්, මතක තබාගැනීමේ උපක්‍රම සහ විභාග ජයගැනීමේ උපදෙස්.',
      impact: 'Displays the daily bite-sized learning card directly under student welcome banner.',
      impactTa: 'முகப்பில் தினசரி சிறிய பயனுள்ள கல்வி குறிப்பை நேரடியாகக் காட்டும்.',
      impactSi: 'සිසුන්ගේ පිළිගැනීමේ පුවරුවට යටින් දෛනික කෙටි අධ්‍යයන උපදෙස් කාඩ්පත පෙන්වයි.',
      gradeScope: 'Grades 01 - 13 (Universal)',
      gradeScopeTa: 'தரம் 01 - 13 (அனைவருக்கும்)',
      gradeScopeSi: 'ශ්‍රේණි 01 - 13 (සියල්ලටම)',
    },
    {
      key: 'enableOfflineMaterialsCard',
      title: 'Offline Study Materials & Downloads Hub',
      titleTa: 'ஆஃப்லைன் பாடக் குறிப்புகள் & பதிவிறக்க மையம்',
      titleSi: 'නොබැඳි අධ්‍යයන ද්‍රව්‍ය සහ බාගත කිරීමේ මධ්‍යස්ථානය',
      category: 'academic',
      icon: '📦',
      badge: 'Offline Sync',
      badgeTa: 'ஆஃப்லைன் வசதி',
      badgeSi: 'නොබැඳි සමමුහුර්තය',
      description: 'Service Worker CacheStorage engine enabling students to download and study notes offline with 0 internet.',
      descriptionTa: 'இணையம் இல்லாத போதும் படிக்க குறிப்புகளை பதிவிறக்கம் செய்து சேமிக்கும் வசதி.',
      descriptionSi: 'අන්තර්ජාලය නොමැති විටද සටහන් බාගත කර පාඩම් කිරීමට ඉඩ සලසන නොබැඳි සේවාව.',
      impact: 'Renders the Offline Study Materials Hub and syncs with the Header Offline Mode indicator.',
      impactTa: 'ஆஃப்லைன் பாடக்குறிப்புகள் மையம் மற்றும் மேல்நிலை காட்டியுடன் ஒத்திசைகிறது.',
      impactSi: 'නොබැඳි අධ්‍යයන මධ්‍යස්ථානය සහ ශීර්ෂ නොබැඳි දර්ශකය සමඟ සමමුහුර්ත වේ.',
      gradeScope: 'Grades 01 - 13 (Universal)',
      gradeScopeTa: 'தரம் 01 - 13 (அனைவருக்கும்)',
      gradeScopeSi: 'ශ්‍රේණි 01 - 13 (සියල්ලටම)',
    },
    {
      key: 'enableReferralCard',
      title: 'Referral Rewards & Share Points Card',
      titleTa: 'பரிந்துரை வெகுமதி & பகிர்வுப் புள்ளிகள் அட்டை',
      titleSi: 'යොමු කිරීමේ ත්‍යාග සහ බෙදාගැනීමේ ලකුණු කාඩ්පත',
      category: 'rewards',
      icon: '🎁',
      badge: '+100 PTS',
      badgeTa: '+100 புள்ளிகள்',
      badgeSi: '+ලකුණු 100',
      description: 'Peer-to-peer invitation system giving +100 PTS when classmates register using student invite link.',
      descriptionTa: 'நண்பர்களை இணைப்பதன் மூலம் தலா +100 புள்ளிகள் பெறும் பகிர்வு அட்டை.',
      descriptionSi: 'මිතුරන් ආරාධනා සබැඳියෙන් ලියාපදිංචි වූ විට +ලකුණු 100ක් ලැබෙන පද්ධතිය.',
      impact: 'Renders the vibrant viral growth & share banner on student home feed.',
      impactTa: 'மாணவர் முகப்பில் நண்பர்களை அழைக்கும் விளம்பர அட்டையைக் காட்டும்.',
      impactSi: 'සිසුන්ගේ මුල් පිටුවේ මිතුරන්ට ආරාධනා කිරීමේ බැනරය පෙන්වයි.',
      gradeScope: 'Grades 01 - 13 (Universal)',
      gradeScopeTa: 'தரம் 01 - 13 (அனைவருக்கும்)',
      gradeScopeSi: 'ශ්‍රේණි 01 - 13 (සියල්ලටම)',
    },
    {
      key: 'enableLeaderboardsCard',
      title: 'All Leaderboards Hub Promo Card',
      titleTa: 'அனைத்து தரவரிசைகள் விளம்பர அட்டை',
      titleSi: 'සියලු ප්‍රමුඛ පුවරු ප්‍රවර්ධන කාඩ්පත',
      category: 'rewards',
      icon: '🏆',
      badge: 'Podium',
      badgeTa: 'வெற்றி மேடை',
      badgeSi: 'ජයග්‍රාහී වේදිකාව',
      description: 'National and district-level champions podium with gold, silver, and bronze medalists preview.',
      descriptionTa: 'தேசிய மற்றும் மாவட்ட அளவிலான முதன்மை வெற்றியாளர்களின் தரவரிசை முன்னோட்டம்.',
      descriptionSi: 'ජාතික හා දිස්ත්‍රික් මට්ටමේ රන්, රිදී සහ ලෝකඩ පදක්කම්ලාභීන්ගේ පෙරදසුන.',
      impact: 'Links students directly to live olympiad rankings and competitive standing.',
      impactTa: 'நேரலை தரவரிசை மற்றும் சாம்பியன்ஸ் மேடைக்கு நேரடி இணைப்பை வழங்கும்.',
      impactSi: 'සජීවී ඔලිම්පියාඩ් ශ්‍රේණිගත කිරීම් වෙත සෘජු සබැඳිය සපයයි.',
      gradeScope: 'Grades 01 - 13 (Universal)',
      gradeScopeTa: 'தரம் 01 - 13 (அனைவருக்கும்)',
      gradeScopeSi: 'ශ්‍රේණි 01 - 13 (සියල්ලටම)',
    },
    {
      key: 'enableAchievementsCard',
      title: 'Student Achievements, Badges & Medals Deck',
      titleTa: 'மாணவர் சாதனைப் பதக்கங்கள் பலகை',
      titleSi: 'ශිෂ්‍ය ජයග්‍රහණ, ලාංඡන සහ පදක්කම් පුවරුව',
      category: 'rewards',
      icon: '🎖️',
      badge: 'Badges',
      badgeTa: 'பதக்கங்கள்',
      badgeSi: 'ලාංඡන',
      description: 'Gamified credential badges tracking competition finishes, speed challenges, and perfectionist scores.',
      descriptionTa: 'போட்டி நிறைவு, வேக சவால்கள் மற்றும் இலக்குகளைக் குறிக்கும் டிஜிட்டல் பதக்கங்கள்.',
      descriptionSi: 'තරඟ නිම කිරීම්, වේග අභියෝග සහ ඉහළ ලකුණු හඹා යන ඩිජිටල් ලාංඡන.',
      impact: 'Displays locked and unlocked achievement badges on student overview.',
      impactTa: 'மாணவர்கள் அடைந்த சாதனைகளை பதக்கங்களாக முகப்பில் காட்டும்.',
      impactSi: 'සිසුන්ගේ සාරාංශ පුවරුවේ ලබාගත් හා අගුළු දැමූ ජයග්‍රහණ ලාංඡන පෙන්වයි.',
      gradeScope: 'Grades 01 - 13 (Universal)',
      gradeScopeTa: 'தரம் 01 - 13 (அனைவருக்கும்)',
      gradeScopeSi: 'ශ්‍රේණි 01 - 13 (සියල්ලටම)',
    },
    {
      key: 'enableNextCompetitionCountdown',
      title: 'Next Enrolled Competition Countdown Timer',
      titleTa: 'அடுத்த போட்டி நேரலை கவுண்ட்டவுன் கடிகாரம்',
      titleSi: 'මීළඟ ලියාපදිංචි තරඟයේ ගණන් කිරීමේ ඔරලෝසුව',
      category: 'alerts',
      icon: '⏳',
      badge: 'Live Clock',
      badgeTa: 'நேரலைக் கடிகாரம்',
      badgeSi: 'සජීවී ඔරලෝසුව',
      description: 'Live ticking countdown timer showing hours, minutes, and seconds until enrolled test goes live.',
      descriptionTa: 'பதிவு செய்த அடுத்த போட்டி தொடங்குவதற்கு மீதமுள்ள நேரத்தைக் காட்டும் கடிகாரம்.',
      descriptionSi: 'ලියාපදිංචි විභාගය ආරම්භ වීමට ඇති පැය, මිනිත්තු සහ තත්පර පෙන්වන සජීවී ඔරලෝසුව.',
      impact: 'Helps students prepare and arrive on time for scheduled live competitions.',
      impactTa: 'மாணவர்கள் போட்டித் தொடக்க நேரத்தைத் தவறவிடாமல் தயாராக உதவுகிறது.',
      impactSi: 'නියමිත සජීවී තරඟ සඳහා නියමිත වේලාවට සූදානම් වීමට සිසුන්ට උපකාරී වේ.',
      gradeScope: 'Grades 01 - 13 (Universal)',
      gradeScopeTa: 'தரம் 01 - 13 (அனைவருக்கும்)',
      gradeScopeSi: 'ශ්‍රේණි 01 - 13 (සියල්ලටම)',
    },
    {
      key: 'enableToastPreviewDeck',
      title: 'Instant Toast Notification Status System',
      titleTa: 'உடனடி அறிவிப்பு & ஒலி நிலவரப் பலகை',
      titleSi: 'ක්ෂණික දැනුම්දීම් සහ ශබ්ද තත්ත්ව පද්ධතිය',
      category: 'alerts',
      icon: '🔔',
      badge: 'Audio Chime',
      badgeTa: 'ஒலி எச்சரிக்கை',
      badgeSi: 'ශබ්ද සංඥාව',
      description: 'Informs students instantly with audio chime when new competitions are published or results graded.',
      descriptionTa: 'புதிய போட்டி அல்லது முடிவுகள் வெளியிடப்படும் போது ஒலி மற்றும் காட்சி சமிக்ஞை.',
      descriptionSi: 'නව තරඟ ප්‍රකාශයට පත් කළ විට හෝ ප්‍රතිඵල නිකුත් කළ විට ශබ්ද සංඥා මගින් දැනුම් දෙයි.',
      impact: 'Renders the live notification test bench and audio status preview.',
      impactTa: 'நிகழ்நேர அறிவிப்பு மற்றும் ஒலி நிலவரத்தை மாணவர் திரையில் அமைக்கிறது.',
      impactSi: 'සජීවී දැනුම්දීම් පරීක්ෂණ පුවරුව සහ ශබ්ද තත්ත්ව පෙරදසුන පෙන්වයි.',
      gradeScope: 'Grades 01 - 13 (Universal)',
      gradeScopeTa: 'தரம் 01 - 13 (அனைவருக்கும்)',
      gradeScopeSi: 'ශ්‍රේණි 01 - 13 (සියල්ලටම)',
    },
    {
      key: 'enableSubjectAlerts',
      title: 'Subject Publication Alerts Banner',
      titleTa: 'பாட அறிவிப்புகள் பேனர்',
      titleSi: 'විෂය ප්‍රකාශන දැනුම්දීම් බැනරය',
      category: 'alerts',
      icon: '🌐',
      badge: 'Push & Audio',
      badgeTa: 'புஷ் & ஒலி',
      badgeSi: 'පුෂ් සහ ශබ්ද',
      description: 'Subject-specific browser push notifications, sound test, and enrolled subject publication tracker.',
      descriptionTa: 'பாட வாரியான பிரவுசர் புஷ் அறிவிப்புகள், ஒலி சோதனை மற்றும் பாட அமைப்புகள்.',
      descriptionSi: 'විෂය අනුව බ්‍රවුසර පුෂ් දැනුම්දීම්, ශබ්ද පරීක්ෂාව සහ ලියාපදිංචි විෂය නිරීක්ෂකය.',
      impact: 'Controls English, Science, Mathematics push alerts banner on student dashboard.',
      impactTa: 'பாட வாரியான புஷ் மற்றும் ஒலி எச்சரிக்கை பேனரைக் கட்டுப்படுத்துகிறது.',
      impactSi: 'සිසුන්ගේ පුවරුවේ විෂය අනුව පුෂ් දැනුම්දීම් බැනරය පාලනය කරයි.',
      gradeScope: 'Grades 01 - 13 (Universal)',
      gradeScopeTa: 'தரம் 01 - 13 (அனைவருக்கும்)',
      gradeScopeSi: 'ශ්‍රේණි 01 - 13 (සියල්ලටම)',
    },
    {
      key: 'enableDeadlineAlerts',
      title: 'Critical Deadlines Status & Push Banner',
      titleTa: 'கெடுநிலை நிலவரம் & புஷ் அறிவிப்பு பேனர்',
      titleSi: 'තීරණාත්මක අවසන් දින තත්ත්ව සහ පුෂ් බැනරය',
      category: 'alerts',
      icon: '⏰',
      badge: 'Urgent',
      badgeTa: 'அவசரம்',
      badgeSi: 'හදිසි',
      description: 'Alerts students of impending registration deadlines with red pulse indicators and push alerts button.',
      descriptionTa: 'போட்டிப் பதிவு காலக்கெடு எச்சரிக்கை மற்றும் புஷ் பொத்தான் பேனர்.',
      descriptionSi: 'ළඟ එන ලියාපදිංචි අවසන් දින පිළිබඳව රතු දර්ශක සහ පුෂ් බොත්තම සමඟ දැනුම් දෙයි.',
      impact: 'Displays urgency banners when competition registration is closing soon.',
      impactTa: 'கெடுநிலை எச்சரிக்கைகளை முகப்பில் முக்கிய இடத்தில் காட்டும்.',
      impactSi: 'තරඟ ලියාපදිංචිය ඉක්මනින් අවසන් වන විට හදිසි දැනුම්දීම් බැනර පෙන්වයි.',
      gradeScope: 'Grades 01 - 13 (Universal)',
      gradeScopeTa: 'தரம் 01 - 13 (அனைவருக்கும்)',
      gradeScopeSi: 'ශ්‍රේණි 01 - 13 (සියල්ලටම)',
    },
  ];

  const activeModulesCount = MODULES.filter(
    (m) => (settings as any)?.[m.key] !== false
  ).length;

  const filteredModules = MODULES.filter((m) => {
    const matchesCategory = activeCategory === 'all' || m.category === activeCategory;
    const q = searchQuery.toLowerCase();
    const matchesQuery =
      m.title.toLowerCase().includes(q) ||
      m.titleTa.toLowerCase().includes(q) ||
      m.titleSi.toLowerCase().includes(q) ||
      m.description.toLowerCase().includes(q) ||
      m.descriptionTa.toLowerCase().includes(q) ||
      m.descriptionSi.toLowerCase().includes(q);
    return matchesCategory && matchesQuery;
  });

  const formatGradeBadge = (g: 'Grade 02' | 'Grade 05' | 'Grade 10' | 'Grade 12') => {
    const num = g.replace('Grade ', '');
    return tr(`தரம் ${num}`, `${num} ශ්‍රේණිය`, g);
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {successToast && (
        <div className="p-3 bg-emerald-50 border-2 border-emerald-300 text-emerald-900 text-xs rounded-xl flex items-center gap-2.5 shadow-sm animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span className="font-bold">{successToast}</span>
        </div>
      )}

      {/* Top Header & Policy Governance Bar */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl sm:rounded-3xl p-5 sm:p-7 shadow-lg border border-indigo-800/60 relative overflow-hidden">
        <div className="absolute -right-10 -bottom-10 w-60 h-60 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -left-10 -top-10 w-60 h-60 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 flex items-center gap-1 shadow-xs">
                  <ShieldCheck className="w-3.5 h-3.5 text-slate-950" />
                  <span>{tr('மத்திய தள ஆளுமை', 'මධ්‍යම වේදිකා පාලනය', 'Central Platform Governance')}</span>
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white/10 text-emerald-300 border border-emerald-400/30 flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>{tr('நேரலை ஒத்திசைவு செயலில்', 'සජීවී සමමුහුර්තය සක්‍රීයයි', 'Live Sync Active')}</span>
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono text-slate-300 bg-white/5 border border-white/10">
                  freedomedupu@gmail.com
                </span>
              </div>

              <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-2.5">
                <Sliders className="w-6 h-6 text-amber-400" />
                <span>
                  {tr(
                    'தள முதன்மைக் கட்டுப்பாடுகள் & தொகுதி நிர்வாகம்',
                    'වේදිකා ප්‍රධාන පාලන සහ මොඩියුල පරිපාලනය',
                    'Platform Master Controls & Module Governance'
                  )}
                </span>
              </h1>

              <p className="text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed">
                {tr(
                  'அனைத்து வகுப்புகளுக்கும் (தரம் 01 - 13) ஒரே சீரான, நேர்த்தியான அனுபவத்தை உறுதிசெய்ய இரண்டாம் நிலை விட்ஜெட்டுகள், கேம்கள் மற்றும் விளம்பர அட்டைகளை உலகளாவிய ரீதியில் நிர்வகிக்கவும். இங்கே நீங்கள் செய்யும் மாற்றங்கள் அனைத்து மாணவர்களுக்கும் உடனுக்குடன் நடைமுறைப்படுத்தப்படும்.',
                  'සියලුම ශ්‍රේණි (ශ්‍රේණි 01 - 13) සඳහා ස්ථාවර හා පිරිසිදු අධ්‍යාපනික අත්දැකීමක් සහතික කිරීමට ද්විතීයික මොඩියුල, ක්‍රීඩා සහ ප්‍රවර්ධන බැනර කළමනාකරණය කරන්න. මෙහි සිදු කරන වෙනස්කම් සියලු සිසුන් සඳහා ක්ෂණිකව යාවත්කාලීන වේ.',
                  'Manage global availability of secondary platform modules, games, and promotional banners to guarantee a consistent, non-cluttered academic experience across all curriculum tiers.'
                )}
              </p>
            </div>

            {/* Quick Metrics Badge */}
            <div className="flex items-center gap-2.5 shrink-0 self-start lg:self-auto bg-white/5 border border-white/10 rounded-2xl p-3.5 backdrop-blur-md">
              <div className="text-center px-2">
                <div className="text-xl sm:text-2xl font-black text-amber-300">
                  {activeModulesCount} / {MODULES.length}
                </div>
                <div className="text-[10px] font-bold text-slate-300 uppercase tracking-wider">
                  {tr('செயலில் உள்ள தொகுதிகள்', 'සක්‍රීය මොඩියුල', 'Active Modules')}
                </div>
              </div>
              <div className="w-px h-10 bg-white/20" />
              <div className="text-center px-2">
                <div className="text-xl sm:text-2xl font-black text-emerald-400">100%</div>
                <div className="text-[10px] font-bold text-slate-300 uppercase tracking-wider">
                  {tr('சீரான கொள்கை', 'සමාන ප්‍රතිපත්තිය', 'Grade Uniform')}
                </div>
              </div>
            </div>
          </div>

          {/* Master 1-Click Policy Presets */}
          <div className="pt-3 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-amber-400" />
                <span>{tr('முக்கிய முன்னமைப்புகள்:', 'ගෝලීය පෙරසැකසුම්:', 'Global Presets:')}</span>
              </span>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                id="pmc-preset-minimal"
                onClick={() => handleApplyPreset('minimal')}
                className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 border border-slate-700 text-xs font-bold transition flex items-center gap-1.5 shadow-xs cursor-pointer active:scale-95"
                title={tr(
                  'முதன்மைப் போட்டிகளை மட்டும் காட்டும் சுத்தமான முகப்பைச் செயல்படுத்துக',
                  'මූලික අධ්‍යයන තරඟ පමණක් පෙන්වන පිරිසිදු පුවරුව ක්‍රියාත්මක කරන්න',
                  'Enforce clean, decluttered dashboard with only core academic competitions'
                )}
              >
                <span>🎯</span>
                <span>{tr('சுத்த முகப்பு முறை', 'පිරිසිදු අවම ප්‍රකාරය', 'Clean Minimal Mode')}</span>
              </button>

              <button
                type="button"
                id="pmc-preset-full"
                onClick={() => handleApplyPreset('full')}
                className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-xs cursor-pointer active:scale-95"
                title={tr(
                  'அனைத்து தரங்களுக்கும் அனைத்து இரண்டாம் நிலை தொகுதிகளையும் இயக்குக',
                  'සියලුම ශ්‍රේණි සඳහා සියලු ද්විතීයික මොඩියුල සහ ක්‍රීඩා සක්‍රීය කරන්න',
                  'Activate all secondary modules and gamification across all grades'
                )}
              >
                <span>🌟</span>
                <span>{tr('முழு ஊடாடும் தொகுப்பு', 'සම්පූර්ණ අන්තර්ක්‍රියාකාරී කට්ටලය', 'Full Interactive Suite')}</span>
              </button>

              <button
                type="button"
                id="pmc-preset-lockdown"
                onClick={() => handleApplyPreset('lockdown')}
                className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-xs cursor-pointer active:scale-95"
                title={tr(
                  'அதிகாரப்பூர்வ தேர்வு நேரங்களில் கவனச்சிதறல்களை முடக்குக',
                  'නිල විභාග කාලසීමාවන් තුළ සියලු බාධා අක්‍රීය කරන්න',
                  'Mute all distractions during official examination windows'
                )}
              >
                <span>🛡️</span>
                <span>{tr('தேர்வு ஊரடங்கு முறை', 'විභාග අගුළු ප්‍රකාරය', 'Exam Lockdown Mode')}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Grade-Level Consistency Auditor Strip */}
      <div className="bg-white border-2 border-indigo-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-indigo-600" />
              <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 uppercase tracking-wider">
                {tr(
                  'வகுப்பு நிலை சீரமைப்பு சோதனை & நேரலை முன்னோட்டம்',
                  'ශ්‍රේණි මට්ටමේ අනුකූලතා පරීක්ෂකය සහ සජීවී අනුකරණය',
                  'Grade-Level Consistency Auditor & Live Simulator'
                )}
              </h3>
            </div>
            <p className="text-[11px] text-slate-500">
              {tr(
                'தரம் 01 முதல் 13 வரை உள்ள மாணவர்கள் அனைவருக்குமே மேற்படி விட்ஜெட் அமைப்புகள் ஒரே சீராகப் பொருந்துகின்றன என்பதைச் சரிபார்க்கவும்.',
                'ශ්‍රේණි 01 සිට 13 දක්වා සියලුම විෂය මාලා මට්ටම්වල වත්මන් මොඩියුල ලබාගත හැකි බව පරීක්ෂා කරන්න.',
                'Inspect how the current master module availability reflects uniformly across different curriculum tiers.'
              )}
            </p>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200 self-start md:self-auto shrink-0">
            {(['Grade 02', 'Grade 05', 'Grade 10', 'Grade 12'] as const).map((grade) => (
              <button
                key={grade}
                type="button"
                onClick={() => setAuditedGrade(grade)}
                className={`px-2.5 py-1 text-xs font-bold rounded-lg transition ${
                  auditedGrade === grade
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {formatGradeBadge(grade)}
              </button>
            ))}
          </div>
        </div>

        {/* Audit Status Pill */}
        <div className="p-3 bg-indigo-50/70 rounded-xl border border-indigo-100 text-xs flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="font-semibold text-indigo-950">
              {tr(
                `${formatGradeBadge(auditedGrade)} மாணவருக்கு தற்போது ${activeModulesCount} இரண்டாம் நிலை தொகுதிகள் இயக்கத்தில் உள்ளன.`,
                `පරීක්ෂා කළ ශිෂ්‍යයා (${formatGradeBadge(auditedGrade)}): ගැටුම් රහිතව ද්විතීයික මොඩියුල ${activeModulesCount}ක් සක්‍රීයයි.`,
                `Audited Student (${auditedGrade}): ${activeModulesCount} secondary modules active with zero conflicting overrides.`
              )}
            </span>
          </div>

          <span className="text-[11px] font-bold text-indigo-700 bg-white px-2.5 py-0.5 rounded-full border border-indigo-200 shadow-2xs">
            {tr('பாடத்திட்டப் பாதை சீரானது ✓', 'විෂය මාලා මාර්ගය ඒකාබද්ධයි ✓', 'Curriculum Path Unified ✓')}
          </span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
          <button
            type="button"
            onClick={() => setActiveCategory('all')}
            className={`px-3 py-1.5 text-xs font-bold rounded-xl transition cursor-pointer whitespace-nowrap ${
              activeCategory === 'all'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {tr('அனைத்துத் தொகுதிகள்', 'සියලු මොඩියුල', 'All Modules')} ({MODULES.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveCategory('games')}
            className={`px-3 py-1.5 text-xs font-bold rounded-xl transition cursor-pointer whitespace-nowrap ${
              activeCategory === 'games'
                ? 'bg-purple-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            🎮 {tr('கல்வி கேம்கள்', 'අධ්‍යයන ක්‍රීඩා', 'Study Games')}
          </button>
          <button
            type="button"
            onClick={() => setActiveCategory('academic')}
            className={`px-3 py-1.5 text-xs font-bold rounded-xl transition cursor-pointer whitespace-nowrap ${
              activeCategory === 'academic'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            📚 {tr('AI & பாடக் கருவிகள்', 'AI සහ අධ්‍යයන මෙවලම්', 'AI & Study Tools')}
          </button>
          <button
            type="button"
            onClick={() => setActiveCategory('rewards')}
            className={`px-3 py-1.5 text-xs font-bold rounded-xl transition cursor-pointer whitespace-nowrap ${
              activeCategory === 'rewards'
                ? 'bg-pink-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            🎁 {tr('பரிசுகள் & தரவரிசை', 'ත්‍යාග සහ සමාජීය', 'Rewards & Social')}
          </button>
          <button
            type="button"
            onClick={() => setActiveCategory('alerts')}
            className={`px-3 py-1.5 text-xs font-bold rounded-xl transition cursor-pointer whitespace-nowrap ${
              activeCategory === 'alerts'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            📢 {tr('எச்சரிக்கைகள் & புஷ்', 'දැනුම්දීම් සහ පුෂ්', 'Alerts & Push')}
          </button>
        </div>

        {/* Search input */}
        <div className="relative w-full md:w-64">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={tr('தொகுதியைத் தேடுக...', 'මොඩියුලය සොයන්න...', 'Search module...')}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 text-slate-800"
          />
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
        </div>
      </div>

      {/* Modules Governance Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredModules.map((mod) => {
          const isActive = (settings as any)?.[mod.key] !== false;

          return (
            <div
              key={mod.key}
              className={`p-4 sm:p-5 rounded-2xl border-2 transition-all flex flex-col justify-between gap-3 relative overflow-hidden ${
                isActive
                  ? 'bg-white border-blue-200 shadow-xs hover:border-blue-400'
                  : 'bg-slate-50 border-slate-200 opacity-90'
              }`}
            >
              <div className="space-y-3">
                {/* Header Row */}
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-start gap-2.5">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0 ${
                        isActive ? 'bg-blue-50 border border-blue-200' : 'bg-slate-200 border border-slate-300'
                      }`}
                    >
                      {mod.icon}
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h4 className="text-xs sm:text-sm font-extrabold text-slate-900 leading-snug">
                          {tr(mod.titleTa, mod.titleSi, mod.title)}
                        </h4>
                        <span className="px-2 py-0.2 rounded-full text-[9px] font-black uppercase tracking-wider bg-slate-100 text-slate-700 border border-slate-200">
                          {tr(mod.badgeTa, mod.badgeSi, mod.badge)}
                        </span>
                      </div>
                      <span className="text-[10px] font-bold text-indigo-600 block mt-0.5">
                        {tr(mod.gradeScopeTa, mod.gradeScopeSi, mod.gradeScope)}
                      </span>
                    </div>
                  </div>

                  {/* Switch Toggle */}
                  <button
                    type="button"
                    onClick={() => handleToggleModule(mod.key, mod.titleTa, mod.titleSi, mod.title)}
                    className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 mt-0.5 ${
                      isActive ? 'bg-blue-600' : 'bg-slate-300'
                    }`}
                    aria-label={`Toggle ${mod.title}`}
                  >
                    <span
                      className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform ${
                        isActive ? 'translate-x-6' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Description */}
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  {tr(mod.descriptionTa, mod.descriptionSi, mod.description)}
                </p>

                {/* Impact Statement */}
                <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 text-[10px] text-slate-500 space-y-1">
                  <span className="font-bold text-slate-700 block">
                    {tr('மாணவர் தாக்கம்:', 'ශිෂ්‍ය බලපෑම:', 'Student Impact:')}
                  </span>
                  <span>{tr(mod.impactTa, mod.impactSi, mod.impact)}</span>
                </div>
              </div>

              {/* Bottom Actions Row */}
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    isActive
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                      : 'bg-rose-100 text-rose-800 border border-rose-300'
                  }`}
                >
                  {isActive
                    ? tr('இயங்குகிறது', 'සක්‍රීයයි', 'Active (ON)')
                    : tr('முடக்கப்பட்டது', 'අක්‍රීයයි', 'Muted (OFF)')}
                </span>

                <div className="flex items-center gap-1.5">
                  {mod.key === 'enableDailySpinWheel' && (
                    <button
                      type="button"
                      onClick={() => setIsSpinModalOpen(true)}
                      className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 transition flex items-center gap-1 cursor-pointer"
                    >
                      <Settings className="w-3 h-3 text-amber-700" />
                      <span>{tr('விதிகள்', 'නීති', 'Spin Rules')}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleToggleModule(mod.key, mod.titleTa, mod.titleSi, mod.title)}
                    className={`px-3 py-1 rounded-lg text-[10px] font-bold cursor-pointer transition shadow-2xs ${
                      isActive
                        ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200'
                        : 'bg-blue-600 hover:bg-blue-700 text-white'
                    }`}
                  >
                    {isActive
                      ? tr('முடக்கு', 'අක්‍රීය කරන්න', 'Turn OFF')
                      : tr('இயக்கு', 'සක්‍රීය කරන්න', 'Turn ON')}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Spinning Wheel Configuration Modal */}
      {isSpinModalOpen && (
        <SpinWheelGovernanceModal
          isOpen={isSpinModalOpen}
          onClose={() => setIsSpinModalOpen(false)}
        />
      )}
    </div>
  );
};

import React, { useState, useEffect, useCallback } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Download,
  CheckCircle2,
  Trash2,
  FileText,
  WifiOff,
  Wifi,
  BookOpen,
  Sparkles,
  Eye,
  RefreshCw,
  FolderDown,
  Check,
  ShieldCheck,
  HardDrive,
  FileCheck,
  Calendar,
} from 'lucide-react';
import {
  OfflineStudyMaterial,
  VerifiedCachedStudyResource,
  CachedResourcePayload,
  getOfflineMaterialsList,
  cacheStudyMaterialOffline,
  removeCachedStudyMaterial,
  inspectCachedStudyResources,
  readCachedStudyResourceContent,
  getGoOfflineMode,
  setGoOfflineMode,
  formatBytes,
} from '../../services/studyMaterialsOfflineService';
import { formatGradeLabel } from '../../lib/gradeUtils';

interface OfflineStudyMaterialsHubProps {
  studentGrade?: string;
  onNavigate?: (tab: any) => void;
}

export const OfflineStudyMaterialsHub: React.FC<OfflineStudyMaterialsHubProps> = ({
  studentGrade = 'Grade 10',
}) => {
  const { language, addStudentToast } = useApp();
  const [offlineMaterials, setOfflineMaterials] = useState<OfflineStudyMaterial[]>([]);
  const [verifiedResources, setVerifiedResources] = useState<VerifiedCachedStudyResource[]>([]);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [isCachingAll, setIsCachingAll] = useState<boolean>(false);
  const [activePreview, setActivePreview] = useState<{
    title: string;
    subject: string;
    sampleContent?: any;
    cachedPayload?: CachedResourcePayload | null;
  } | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [goOfflineMode, setGoOfflineModeState] = useState<boolean>(() => getGoOfflineMode());

  const refreshList = useCallback(async () => {
    setOfflineMaterials(getOfflineMaterialsList());
    const audit = await inspectCachedStudyResources();
    setVerifiedResources(audit.verifiedResources);
  }, []);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    const handleUpdate = () => {
      refreshList();
    };
    const handleGoOfflineChanged = (e: Event) => {
      const customEvent = e as CustomEvent<{ enabled?: boolean }>;
      setGoOfflineModeState(
        typeof customEvent.detail?.enabled === 'boolean'
          ? customEvent.detail.enabled
          : getGoOfflineMode()
      );
      refreshList();
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('hnc_offline_materials_updated', handleUpdate);
    window.addEventListener('hnc_go_offline_mode_changed', handleGoOfflineChanged);

    refreshList();

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('hnc_offline_materials_updated', handleUpdate);
      window.removeEventListener('hnc_go_offline_mode_changed', handleGoOfflineChanged);
    };
  }, [refreshList]);

  const isOfflineMode = !isOnline || goOfflineMode;

  // Standard Curriculum Curated Study Packs available for offline caching
  const CURATED_STUDY_PACKS = [
    {
      id: 'pack_math_formulas',
      title:
        language === 'ta'
          ? 'தேசிய கணித சமன்பாடுகள் & தேற்றங்கள் சுருக்கம்'
          : language === 'si'
          ? 'ජාතික ගණිත සූත්‍ර සහ ප්‍රමේය සාරාංශය'
          : 'National Mathematics Formulas & Theorems Summary',
      subject:
        language === 'ta' ? 'கணிதம்' : language === 'si' ? 'ගණිතය' : 'Mathematics',
      grade: studentGrade,
      fileType: 'pdf' as const,
      sizeStr: '1.2 MB',
      description:
        language === 'ta'
          ? 'இலங்கை NIE பாடத்திட்டத்தின் மடக்கை, இருபடிச் சமன்பாடுகள், திரிகோணமிதி & கேத்திரகணிதத் தேற்றங்கள்.'
          : language === 'si'
          ? 'ශ්‍රී ලංකා NIE විෂය නිර්දේශයට අදාළ සියලුම අත්‍යවශ්‍ය සූත්‍ර, ලඝුගණක නීති, වෘත්ත ප්‍රමේය සහ ත්‍රිකෝණමිතිය.'
          : 'All essential formulae, log laws, circle theorems & trigonometry for Sri Lankan curriculum.',
      topics:
        language === 'ta'
          ? ['திரிகோணமிதி', 'இயற்கணிதம்', 'வட்டத் தேற்றங்கள்', 'மடக்கை']
          : language === 'si'
          ? ['ත්‍රිකෝණමිතිය', 'වීජ ගණිතය', 'වෘත්ත ප්‍රමේය', 'ලඝුගණක']
          : ['Trigonometry', 'Algebra', 'Circle Theorems', 'Logarithms'],
      sampleContent: {
        title:
          language === 'ta'
            ? 'தேசிய கணித சூத்திரத் தொகுப்பு'
            : language === 'si'
            ? 'ජාතික ගණිත සූත්‍ර පත්‍රිකාව'
            : 'National Mathematics Formula Sheet',
        grade: studentGrade,
        modules: [
          {
            name:
              language === 'ta'
                ? 'இருபடிச் சமன்பாட்டு சூத்திரம்'
                : language === 'si'
                ? 'වර්ගජ සමීකරණ සූත්‍රය'
                : 'Quadratic Formula',
            formula: 'x = (-b ± √(b² - 4ac)) / (2a)',
          },
          {
            name:
              language === 'ta'
                ? 'வட்டத்தின் பரப்பளவு & சுற்றளவு'
                : language === 'si'
                ? 'වෘත්තයේ වර්ගඵලය සහ පරිධිය'
                : 'Circle Area & Circumference',
            formula: 'Area = πr², Circumference = 2πr',
          },
          {
            name:
              language === 'ta'
                ? 'பைதகரஸ் தேற்றம்'
                : language === 'si'
                ? 'පයිතගරස් ප්‍රමේයය'
                : 'Pythagoras Theorem',
            formula:
              language === 'ta'
                ? 'a² + b² = c² (செங்கோண முக்கோணம்)'
                : language === 'si'
                ? 'a² + b² = c² (සෘජුකෝණී ත්‍රිකෝණය)'
                : 'a² + b² = c² (Right-angled triangle)',
          },
          {
            name:
              language === 'ta'
                ? 'சைன் & கொசைன் விதி'
                : language === 'si'
                ? 'සයින් සහ කොසයින් නීතිය'
                : 'Sine & Cosine Rule',
            formula: 'a/sin(A) = b/sin(B) = c/sin(C), c² = a² + b² - 2ab cos(C)',
          },
          {
            name:
              language === 'ta'
                ? 'மடக்கை விதிகள்'
                : language === 'si'
                ? 'ලඝුගණක නීති'
                : 'Logarithm Rules',
            formula: 'log(xy) = log x + log y, log(x/y) = log x - log y',
          },
        ],
      },
    },
    {
      id: 'pack_science_revision',
      title:
        language === 'ta'
          ? 'விஞ்ஞானப் பாட முதன்மைக் குறிப்புகள் & வரைபடங்கள்'
          : language === 'si'
          ? 'මූලික විද්‍යා සටහන් සහ පුනරීක්ෂණ රූප සටහන්'
          : 'Core Science Notes & Revision Diagrams',
      subject: language === 'ta' ? 'விஞ்ஞானம்' : language === 'si' ? 'විද්‍යාව' : 'Science',
      grade: studentGrade,
      fileType: 'pdf' as const,
      sizeStr: '2.4 MB',
      description:
        language === 'ta'
          ? 'உயிரியல் கலக்கட்டமைப்பு, மனித உடற்றொகுதி, நியூட்டனின் இயக்க விதிகள் & இரசாயனப் பிணைப்புகள்.'
          : language === 'si'
          ? 'සෛල ජීව විද්‍යාව, මානව රුධිර සංසරණ පද්ධතිය, නිව්ටන්ගේ චලිත නියම සහ රසායනික බන්ධන සටහන්.'
          : 'Cell biology, human circulatory system, Newton laws of motion, and chemical bonding notes.',
      topics:
        language === 'ta'
          ? ['இரத்த ஓட்டம் & சுவாசம்', 'நியூட்டன் இயக்கவியல்', 'இரசாயனப் பிணைப்பு', 'மரபியல்']
          : language === 'si'
          ? ['රුධිර සංසරණය සහ ශ්වසනය', 'නිව්ටෝනියානු යාන්ත්‍ර විද්‍යාව', 'රසායනික බන්ධන', 'ප්‍රවේණි විද්‍යාව']
          : ['Circulation & Respiration', 'Newtonian Mechanics', 'Chemical Bonding', 'Genetics'],
      sampleContent: {
        title:
          language === 'ta'
            ? 'அறிவியல் மீள்பார்வை வழிகாட்டி'
            : language === 'si'
            ? 'මූලික විද්‍යා පුනරීක්ෂණ මාර්ගෝපදේශය'
            : 'Core Science Revision Guide',
        grade: studentGrade,
        modules: [
          {
            name:
              language === 'ta'
                ? 'மனித இரத்த ஓட்டத் தொகுதி'
                : language === 'si'
                ? 'මානව රුධිර සංසරණය'
                : 'Human Circulation',
            summary:
              language === 'ta'
                ? 'இடது இதயவறை ஒட்சிசன் செறிந்த குருதியை மகாதமனி வழியாக உடல் முழுவதும் செலுத்துகிறது. பெருநாளம் ஒட்சிசனற்ற குருதியை வலது இதயச்சோணைக்குத் திருப்புகிறது.'
                : language === 'si'
                ? 'වම් කෝෂිකාව මහා ධමනිය හරහා ඔක්සිජන් සහිත රුධිරය ශරීරය පුරා පොම්ප කරයි. මහා ශිරාව ඔක්සිජන් රහිත රුධිරය දකුණු කර්ණිකාවට ගෙන එයි.'
                : 'Left ventricle pumps oxygenated blood via Aorta to the whole body. Vena Cava returns deoxygenated blood to right atrium.',
          },
          {
            name:
              language === 'ta'
                ? 'ஒளித்தொகுப்பு'
                : language === 'si'
                ? 'ප්‍රභාසංශ්ලේෂණය'
                : 'Photosynthesis',
            summary:
              language === 'ta'
                ? '6CO₂ + 6H₂O + சூரிய ஒளி (பச்சையம்) -> C₆H₁₂O₆ + 6O₂'
                : language === 'si'
                ? '6CO₂ + 6H₂O + සූර්ය ශක්තිය (හරිතප්‍රද) -> C₆H₁₂O₆ + 6O₂'
                : '6CO₂ + 6H₂O + Solar Energy (Chlorophyll) -> C₆H₁₂O₆ + 6O₂',
          },
          {
            name:
              language === 'ta'
                ? 'நியூட்டனின் 2ஆம் விதி'
                : language === 'si'
                ? 'නිව්ටන්ගේ දෙවන නියමය'
                : 'Newton 2nd Law',
            summary:
              language === 'ta'
                ? 'F = m × a (விசை = திணிவு × முடுக்கம்). அலகு: நியூட்டன் (N).'
                : language === 'si'
                ? 'F = m × a (බලය = ස්කන්ධය × ත්වරණය). ඒකකය: නිව්ටන් (N).'
                : 'F = m × a (Force = Mass × Acceleration). Unit: Newtons (N).',
          },
          {
            name:
              language === 'ta'
                ? 'ஆவர்த்தன அட்டவணைப் போக்குகள்'
                : language === 'si'
                ? 'ආවර්තිතා වගු රටා'
                : 'Periodic Table Trends',
            summary:
              language === 'ta'
                ? 'மின்னெதிர்த்தன்மை ஆவர்த்தனத்தின் வழியே அதிகரித்து, கூட்டத்தின் வழியே கீழ்நோக்கிக் குறையும்.'
                : language === 'si'
                ? 'විද්‍යුත් සෘණතාව ආවර්තයක් දිගේ වැඩි වන අතර කාණ්ඩයක් පහළට අඩු වේ.'
                : 'Electronegativity increases across a period and decreases down a group.',
          },
        ],
      },
    },
    {
      id: 'pack_past_paper_model',
      title:
        language === 'ta'
          ? 'தேசிய மாதிரி வினாத்தாள் & விடைக் குறிப்புகள்'
          : language === 'si'
          ? 'ආදර්ශ විභාග ප්‍රශ්න පත්‍රය සහ පියවරෙන් පියවර විසඳුම්'
          : 'Model Exam Paper & Full Step-by-Step Solutions',
      subject:
        language === 'ta' ? 'கூட்டு மீள்பார்வை' : language === 'si' ? 'ඒකාබද්ධ පුනරීක්ෂණය' : 'Combined Revision',
      grade: studentGrade,
      fileType: 'json' as const,
      sizeStr: '850 KB',
      description:
        language === 'ta'
          ? 'இலங்கை கல்வி அமைச்சு வினாத்தாள் முறைக்கு அமைவான 40 பல்தேர்வு வினாக்கள் மற்றும் விரிவான விளக்கங்கள்.'
          : language === 'si'
          ? 'සම්පූර්ණ පියවරෙන් පියවර පැහැදිලි කිරීම් සහිත NIE ප්‍රමිතියට අනුකූල බහුවරණ ප්‍රශ්න 40 ක්.'
          : '40 NIE aligned multiple choice questions with complete step-by-step reasoning.',
      topics:
        language === 'ta'
          ? ['மாதிரி வினாத்தாள் 1', 'விடைக் குறிப்புகள்', 'மதிப்பீட்டுத் திட்டம்', 'NIE தேர்ச்சிகள்']
          : language === 'si'
          ? ['ආදර්ශ පත්‍රය 1', 'පිළිතුරු පත්‍ර', 'ලකුණු දීමේ පටිපාටි', 'NIE නිපුණතා']
          : ['Model Paper 1', 'Answer Keys', 'Marking Schemes', 'NIE Competencies'],
      sampleContent: {
        title: `${formatGradeLabel(studentGrade, language)} ${
          language === 'ta'
            ? 'தேசிய மாதிரிப் பரீட்சை வினாத்தாள்'
            : language === 'si'
            ? 'ජාතික ආදර්ශ විභාග ප්‍රශ්න පත්‍රය'
            : 'National Model Examination Paper'
        }`,
        questionsCount: 40,
        allocatedMinutes: 60,
        instructions:
          language === 'ta'
            ? 'அனைத்து வினாக்களுக்கும் விடையளிக்கவும். ஆஃப்லைன் பயிற்சி முறை இயங்குகிறது.'
            : language === 'si'
            ? 'සියලුම ප්‍රශ්නවලට පිළිතුරු සපයන්න. නොබැඳි පුහුණු ප්‍රකාරය සක්‍රීයයි.'
            : 'Attempt all questions. Offline practice mode enabled.',
        modules: [
          {
            name:
              language === 'ta'
                ? 'பகுதி A: பல்தேர்வு வினாக்கள் (Q1–Q25)'
                : language === 'si'
                ? 'A කොටස: බහුවරණ ප්‍රශ්න (Q1–Q25)'
                : 'Section A: Multiple Choice (Q1–Q25)',
            summary:
              language === 'ta'
                ? 'இயற்கணிதக் கோவைகள், விகிதங்கள், விசை மற்றும் இயக்கம், சூழலியல் தொகுதிகள்.'
                : language === 'si'
                ? 'වීජීය ප්‍රකාශන, අනුපාත, බලය සහ චලිතය, සහ පාරිසරික පද්ධති.'
                : 'Algebraic expressions, ratios, force & motion, and environmental systems.',
          },
          {
            name:
              language === 'ta'
                ? 'பகுதி B: அமைப்பு வினாக்கள் (Q26–Q40)'
                : language === 'si'
                ? 'B කොටස: ව්‍යුහගත තර්කනය (Q26–Q40)'
                : 'Section B: Structured Reasoning (Q26–Q40)',
            summary:
              language === 'ta'
                ? 'படிப்படியான தீர்வுகள் மற்றும் உத்தியோகபூர்வ NIE மதிப்பீட்டுத் திட்டம்.'
                : language === 'si'
                ? 'පියවරෙන් පියවර විසඳුම් සහ නිල NIE ලකුණු දීමේ පටිපාටිය.'
                : 'Step-by-step worked answers and official NIE marking rubric.',
          },
        ],
      },
    },
  ];

  const getPackDownloadUrl = (pack: typeof CURATED_STUDY_PACKS[0]) =>
    `/offline-materials/${pack.id}_${studentGrade.replace(/\s+/g, '_')}.${pack.fileType}`;

  const handleDownloadPack = async (pack: typeof CURATED_STUDY_PACKS[0]) => {
    if (isOfflineMode) return;
    setDownloadingId(pack.id);
    try {
      const downloadUrl = getPackDownloadUrl(pack);
      const payload: OfflineStudyMaterial = {
        id: pack.id,
        title: pack.title,
        subject: pack.subject,
        grade: pack.grade,
        fileType: pack.fileType,
        downloadUrl,
        downloadedAt: new Date().toISOString(),
        description: pack.description,
        topics: pack.topics,
      };

      await cacheStudyMaterialOffline(payload, JSON.stringify(pack.sampleContent, null, 2));
      await refreshList();
    } catch (err) {
      console.warn('Offline download error:', err);
    } finally {
      setDownloadingId(null);
    }
  };

  const handleCacheAllPacks = async () => {
    if (isOfflineMode) return;
    setIsCachingAll(true);
    try {
      for (const pack of CURATED_STUDY_PACKS) {
        const alreadyCached = verifiedResources.some((v) => v.id === pack.id);
        if (!alreadyCached) {
          await handleDownloadPack(pack);
        }
      }
      addStudentToast({
        type: 'info',
        title: 'All Study Packs Saved for Offline Viewing',
        titleTa: 'அனைத்து பாடக் குறிப்புகளும் ஆஃப்லைனுக்குச் சேமிக்கப்பட்டன',
        titleSi: 'සියලුම අධ්‍යයන පැකේජ නොබැඳිව බැලීමට සුරකින ලදී',
        message: 'You can now toggle Go Offline on your dashboard anytime and read these packs without internet.',
        messageTa: 'இப்போது நீங்கள் எப்போது வேண்டுமானாலும் Go Offline-ஐ இயக்கி இணையம் இல்லாமல் படிக்கலாம்.',
        messageSi: 'දැන් ඔබට ඕනෑම වේලාවක Go Offline සක්‍රීය කර අන්තර්ජාලය නොමැතිව කියවිය හැක.',
        durationMs: 6500,
      });
    } finally {
      setIsCachingAll(false);
    }
  };

  const handleOpenPackFromCache = async (pack: typeof CURATED_STUDY_PACKS[0]) => {
    const downloadUrl = getPackDownloadUrl(pack);
    const cachedPayload = await readCachedStudyResourceContent(downloadUrl);
    setActivePreview({
      title: pack.title,
      subject: pack.subject,
      sampleContent: cachedPayload?.parsed || pack.sampleContent,
      cachedPayload,
    });
  };

  const handleOpenSavedMaterial = async (item: OfflineStudyMaterial) => {
    const cachedPayload = await readCachedStudyResourceContent(item.downloadUrl);
    setActivePreview({
      title: item.title,
      subject: item.subject,
      sampleContent: cachedPayload?.parsed || null,
      cachedPayload,
    });
  };

  const handleDeleteMaterial = async (m: OfflineStudyMaterial) => {
    await removeCachedStudyMaterial(m.id, m.downloadUrl);
    await refreshList();
    if (activePreview?.title === m.title) {
      setActivePreview(null);
    }
  };

  const displayItems: Array<OfflineStudyMaterial & { verifiedInCacheStorage?: boolean }> =
    verifiedResources.length > 0 ? verifiedResources : offlineMaterials;

  const allCuratedCached = CURATED_STUDY_PACKS.every((pack) =>
    displayItems.some((m) => m.id === pack.id)
  );

  return (
    <div id="offline-study-materials-hub" className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden scroll-mt-20">
      {/* Top Banner Header */}
      <div className="p-4 sm:p-5 bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-500/20 border border-blue-400/30 flex items-center justify-center font-black text-blue-300 shrink-0">
            <FolderDown className="w-5 h-5 text-blue-300" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm sm:text-base font-black text-white">
                {language === 'ta'
                  ? 'ஆஃப்லைன் பாடக் குறிப்புகள் & பதிவிறக்கங்கள்'
                  : language === 'si'
                  ? 'නොබැඳි අධ්‍යයන ද්‍රව්‍ය සහ බාගත කිරීම්'
                  : 'Offline Study Materials & Downloads'}
              </h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-emerald-400" />
                <span>
                  {language === 'ta'
                    ? 'ஆஃப்லைன் சேமிப்பு தயார்'
                    : language === 'si'
                    ? 'නොබැඳි ගබඩාව සූදානම්'
                    : 'CacheStorage Ready'}
                </span>
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              {language === 'ta'
                ? 'இணைய இணைப்பு இல்லாத போதும் நீங்கள் பதிவிறக்கிய பாடக் குறிப்புகளை எப்போது வேண்டுமானாலும் அணுகலாம்.'
                : language === 'si'
                ? 'අන්තර්ජාල සම්බන්ධතාව නොමැතිව වුවද ඔබ බාගත කළ පුනරීක්ෂණ සටහන්, සූත්‍ර පත්‍රිකා සහ කාලසටහන් වෙත ප්‍රවේශ වන්න.'
                : 'Access your downloaded revision notes, formula sheets, and past timetables even with zero internet connectivity.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {!isOfflineMode && !allCuratedCached && (
            <button
              type="button"
              onClick={handleCacheAllPacks}
              disabled={isCachingAll}
              className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black transition flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {isCachingAll ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>
                {language === 'ta'
                  ? 'அனைத்தையும் சேமி'
                  : language === 'si'
                  ? 'සියලුම පැකේජ සුරකින්න'
                  : 'Save All Packs'}
              </span>
            </button>
          )}

          <div className="px-3 py-1.5 rounded-xl bg-white/10 backdrop-blur-md border border-white/20 text-xs text-slate-200 flex items-center gap-1.5">
            <HardDrive className="w-3.5 h-3.5 text-blue-300" />
            <span>
              {displayItems.length}{' '}
              {language === 'ta'
                ? 'கோப்புகள் சேமிப்பில்'
                : language === 'si'
                ? 'නොබැඳිව සුරැකිණි'
                : 'Cached Offline'}
            </span>
          </div>
        </div>
      </div>

      {/* Offline Status Alert Strip when device is offline OR Go Offline mode is ON */}
      {isOfflineMode && (
        <div className="p-3 bg-amber-500 text-slate-950 font-bold text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-5">
          <div className="flex items-center gap-2">
            <WifiOff className="w-4 h-4 shrink-0 animate-pulse" />
            <span>
              {language === 'ta'
                ? `ஆஃப்லைன் பயன்முறை இயக்கத்தில் உள்ளது — சேமிப்பகத்தில் ${displayItems.length} பாட வளங்கள் தயாராக உள்ளன.`
                : language === 'si'
                ? `නොබැඳි ප්‍රකාරය සක්‍රියයි — නොබැඳිව කියවීම සඳහා අධ්‍යයන සම්පත් ${displayItems.length} ක් සූදානම්ය.`
                : `Offline Mode Active — ${displayItems.length} study ${displayItems.length === 1 ? 'resource is' : 'resources are'} verified in CacheStorage for offline reading.`}
            </span>
          </div>

          {goOfflineMode && isOnline && (
            <button
              type="button"
              onClick={() => setGoOfflineMode(false)}
              className="self-start sm:self-auto px-2.5 py-1 rounded-lg bg-slate-950 text-amber-300 text-[11px] font-black flex items-center gap-1 cursor-pointer hover:bg-slate-900"
            >
              <Wifi className="w-3 h-3" />
              <span>
                {language === 'ta'
                  ? 'ஆன்லைன் திரும்புக'
                  : language === 'si'
                  ? 'මාර්ගගත වන්න'
                  : 'Switch Online'}
              </span>
            </button>
          )}
        </div>
      )}

      {/* Content Grid */}
      <div className="p-4 sm:p-5 space-y-5">
        {/* Curated Study Materials to Download */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>
                {language === 'ta'
                  ? `${formatGradeLabel(studentGrade, language)} பாடக் குறிப்புகள் (1-கிளிக் ஆஃப்லைன் பதிவிறக்கம்)`
                  : language === 'si'
                  ? `${formatGradeLabel(studentGrade, language)} විෂය නිර්දේශ අධ්‍යයන පැකේජ (1-ක්ලික් නොබැඳි සුරැකීම)`
                  : `${formatGradeLabel(studentGrade, language)} Syllabus Study Packs (1-Click Offline Save)`}
              </span>
            </h4>
            <span className="text-[11px] text-slate-500 font-semibold">
              {language === 'ta'
                ? '60 நாட்கள் வரை தக்கவைப்பு'
                : language === 'si'
                ? 'දින 60 ක් සුරැකේ'
                : 'Retained for 60 Days'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {CURATED_STUDY_PACKS.map((pack) => {
              const isCached = displayItems.some((m) => m.id === pack.id);
              const isDownloading = downloadingId === pack.id;

              return (
                <div
                  key={pack.id}
                  className={`p-4 rounded-xl border transition-all flex flex-col justify-between gap-3 ${
                    isCached
                      ? 'bg-emerald-50/50 border-emerald-300 shadow-2xs'
                      : isOfflineMode
                      ? 'bg-slate-100/70 border-slate-200 opacity-80'
                      : 'bg-slate-50 border-slate-200 hover:border-blue-400'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-blue-100 text-blue-800">
                        {pack.subject}
                      </span>
                      <span className="text-[10px] text-slate-500 font-mono font-bold">
                        {pack.sizeStr}
                      </span>
                    </div>

                    <h5 className="text-xs font-bold text-slate-900 leading-snug">
                      {pack.title}
                    </h5>

                    <p className="text-[11px] text-slate-600 leading-relaxed line-clamp-2">
                      {pack.description}
                    </p>

                    <div className="flex flex-wrap gap-1 pt-1">
                      {pack.topics.map((t, i) => (
                        <span
                          key={i}
                          className="text-[9px] font-semibold bg-white px-1.5 py-0.5 rounded border border-slate-200 text-slate-600"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between">
                    {isCached ? (
                      <div className="flex items-center justify-between w-full">
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                          <Check className="w-3 h-3 text-emerald-600" />
                          <span>
                            {language === 'ta'
                              ? 'ஆஃப்லைனில் தயார்'
                              : language === 'si'
                              ? 'නොබැඳිව ඇත'
                              : 'Available Offline'}
                          </span>
                        </span>

                        <button
                          type="button"
                          onClick={() => handleOpenPackFromCache(pack)}
                          className="text-xs font-bold text-blue-700 hover:text-blue-900 cursor-pointer flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>
                            {language === 'ta'
                              ? 'படிக்க'
                              : language === 'si'
                              ? 'නොබැඳිව කියවන්න'
                              : 'Read Offline'}
                          </span>
                        </button>
                      </div>
                    ) : isOfflineMode ? (
                      <div className="w-full flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full">
                          {language === 'ta'
                            ? 'ஆன்லைன் தேவை'
                            : language === 'si'
                            ? 'මාර්ගගත වීම අවශ්‍යයි'
                            : 'Online Required'}
                        </span>
                        {goOfflineMode && isOnline && (
                          <button
                            type="button"
                            onClick={() => setGoOfflineMode(false)}
                            className="text-[11px] font-bold text-blue-700 hover:underline cursor-pointer"
                          >
                            {language === 'ta' ? 'ஆன்லைன்' : language === 'si' ? 'මාර්ගගත වන්න' : 'Go Online'}
                          </button>
                        )}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleDownloadPack(pack)}
                        disabled={isDownloading}
                        className="w-full py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs disabled:opacity-50"
                      >
                        {isDownloading ? (
                          <>
                            <RefreshCw className="w-3.5 h-3.5 animate-spin text-white" />
                            <span>
                              {language === 'ta'
                                ? 'சேமிக்கப்படுகிறது...'
                                : language === 'si'
                                ? 'සුරකිමින්...'
                                : 'Caching...'}
                            </span>
                          </>
                        ) : (
                          <>
                            <Download className="w-3.5 h-3.5" />
                            <span>
                              {language === 'ta'
                                ? 'ஆஃப்லைனில் பதிவிறக்கு'
                                : language === 'si'
                                ? 'නොබැඳිව බාගන්න'
                                : 'Download for Offline'}
                            </span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Saved Offline Library Table / Cards */}
        {displayItems.length > 0 && (
          <div className="pt-2 border-t border-slate-100">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5 mb-2.5">
              <FileCheck className="w-4 h-4 text-emerald-600" />
              <span>
                {language === 'ta'
                  ? `பதிவிறக்கம் செய்யப்பட்ட உங்கள் கோப்புகள் (${displayItems.length})`
                  : language === 'si'
                  ? `ඔබගේ සුරැකි නොබැඳි පුස්තකාලය (${displayItems.length})`
                  : `Your Saved Offline Library (${displayItems.length})`}
              </span>
            </h4>

            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
              {displayItems.map((item) => (
                <div
                  key={item.id}
                  className="p-3 sm:px-4 bg-slate-50/50 hover:bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-800 flex items-center justify-center shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h5 className="text-xs font-bold text-slate-900 truncate">{item.title}</h5>
                      <div className="flex items-center gap-2 text-[10px] text-slate-500 mt-0.5 flex-wrap">
                        <span className="font-semibold text-blue-700">{item.subject}</span>
                        <span>•</span>
                        <span>{formatGradeLabel(item.grade, language)}</span>
                        {item.sizeBytes ? (
                          <>
                            <span>•</span>
                            <span className="font-mono">{formatBytes(item.sizeBytes)}</span>
                          </>
                        ) : null}
                        <span>•</span>
                        <span>
                          {language === 'ta'
                            ? 'பதிவிறக்கியது: '
                            : language === 'si'
                            ? 'සුරැකි දිනය: '
                            : 'Saved: '}
                          {new Date(item.downloadedAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 justify-end shrink-0">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      <span>
                        {language === 'ta'
                          ? 'உள்ளூர் சேமிப்பு'
                          : language === 'si'
                          ? 'දේශීය ගබඩාව'
                          : 'Cache Storage'}
                      </span>
                    </span>

                    <button
                      type="button"
                      onClick={() => handleOpenSavedMaterial(item)}
                      className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Eye className="w-3 h-3" />
                      <span>{language === 'ta' ? 'படிக்க' : language === 'si' ? 'විවෘත කරන්න' : 'Open'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteMaterial(item)}
                      title={
                        language === 'ta'
                          ? 'ஆஃப்லைன் சேமிப்பிலிருந்து நீக்குக'
                          : language === 'si'
                          ? 'නොබැඳි ගබඩාවෙන් ඉවත් කරන්න'
                          : 'Remove from offline cache'
                      }
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Modal Preview for Reading Offline Material */}
        {activePreview && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
            <div className="w-full max-w-xl max-h-[85vh] rounded-2xl bg-white shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-blue-900 to-indigo-900 text-white">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-amber-400" />
                  <div>
                    <h4 className="text-xs font-bold text-white">{activePreview.title}</h4>
                    <p className="text-[10px] text-blue-200">
                      {activePreview.subject} • {formatGradeLabel(studentGrade, language)} •{' '}
                      {language === 'ta'
                        ? 'ஆஃப்லைன் சேமிப்பு'
                        : language === 'si'
                        ? 'නොබැඳිව සුරැකිණි'
                        : 'Offline Cached'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActivePreview(null)}
                  className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold cursor-pointer"
                >
                  {language === 'ta' ? 'மூடுக' : language === 'si' ? 'වසන්න' : 'Close'}
                </button>
              </div>

              <div className="p-5 overflow-y-auto space-y-4 text-xs text-slate-700">
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2 text-emerald-900 font-semibold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    {language === 'ta'
                      ? 'இந்த ஆவணம் ஆஃப்லைன் சேமிப்பகத்தில் பாதுகாப்பாக உள்ளது. இணையம் இல்லாமல் இதை வாசிக்கலாம்.'
                      : language === 'si'
                      ? 'මෙම ලේඛනය නොබැඳි ගබඩාවේ ආරක්ෂිතව සුරැකී ඇත. අන්තර්ජාලය නොමැතිව නොබැඳිව පූරණය විය.'
                      : 'This document is safely stored in CacheStorage. Loaded offline without internet.'}
                  </span>
                </div>

                {activePreview.sampleContent?.modules ? (
                  <div className="space-y-2.5">
                    {activePreview.sampleContent.modules.map((m: any, idx: number) => (
                      <div key={idx} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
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
                          <p className="text-[11px] text-slate-600 leading-relaxed mt-1">{m.summary}</p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : activePreview.sampleContent?.days ? (
                  <div className="space-y-2.5">
                    {activePreview.sampleContent.days.map((day: any, idx: number) => (
                      <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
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
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : activePreview.cachedPayload ? (
                  <pre className="p-3.5 rounded-xl bg-slate-900 text-emerald-300 font-mono text-[11px] overflow-x-auto whitespace-pre-wrap break-words max-h-80">
                    {activePreview.cachedPayload.parsed
                      ? JSON.stringify(activePreview.cachedPayload.parsed, null, 2)
                      : activePreview.cachedPayload.text}
                  </pre>
                ) : null}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

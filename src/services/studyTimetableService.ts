/**
 * Personalized AI Study Timetable Service (Gemini API Integration)
 *
 * Tailored specifically for Sri Lankan students preparing for:
 * - Upcoming competitions and exams (Olympiads, School Term Tests, Scholarship, O/L, A/L, Public Service)
 * - Systematic reinforcement of weak subjects detected from past competition results
 */

export interface StudyTimeSlot {
  id: string;
  timeRange: string;
  subject: string;
  topic: string;
  sessionType: 'Weak Area Booster' | 'Upcoming Contest Prep' | 'Concept Mastery' | 'Mock Test Drill' | 'Quick Review' | string;
  activity: string;
  tips: string;
  intensity: 'High' | 'Medium' | 'Light';
  completed?: boolean;
}

export interface StudyDay {
  dayName: string;
  theme: string;
  dailyTargetSummary: string;
  timeSlots: StudyTimeSlot[];
}

export interface WeakAreaItem {
  subject: string;
  scoreNote: string;
  focusTopics: string[];
  recommendedDailyMinutes: number;
}

export interface UpcomingContestStrategy {
  contestTitle: string;
  daysRemaining: number;
  priority: 'High' | 'Medium' | 'Critical';
  strategy: string;
}

export interface StudyTimetable {
  id: string;
  studentId: string;
  generatedAt: string;
  timetableTitle: string;
  curriculumStage: string;
  targetWeek: string;
  overview: string;
  weakAreasIdentified: WeakAreaItem[];
  upcomingContestStrategies: UpcomingContestStrategy[];
  days: StudyDay[];
  aiCounselorTips: string[];
  isAiGenerated: boolean;
  language?: 'ta' | 'en' | 'si';
}

export interface StudyTimetableInput {
  studentId: string;
  studentName: string;
  grade: string;
  curriculumPath: string;
  medium?: 'Tamil' | 'English' | 'Sinhala';
  language?: 'ta' | 'en' | 'si';
  dailyHours: number;
  preferredTime: string;
  upcomingCompetitions: Array<{
    id: string;
    title: string;
    category?: string;
    startDate?: string;
    daysLeft?: number;
    format?: string;
  }>;
  pastResults: Array<{
    competitionTitle?: string;
    category?: string;
    score: number;
    totalMarks: number;
    percentage: number;
    submittedAt?: string;
  }>;
  weakSubjects: string[];
  strongSubjects: string[];
}

/**
 * Analyzes past results to identify weak subjects (< 70% average or lowest scoring)
 */
export function identifyWeakSubjectsFromResults(
  results: Array<{
    category?: string;
    competitionId?: string;
    competitionTitle?: string;
    score: number;
    maxScore?: number;
    totalMarks?: number;
    percentage?: number;
  }>,
  allCompetitions?: Array<{ id: string; category?: string; title?: string }>
): { weakSubjects: string[]; strongSubjects: string[]; subjectStats: Record<string, { avgPercentage: number; count: number }> } {
  const stats: Record<string, { totalPct: number; count: number }> = {};

  results.forEach((r) => {
    let rawCat = (r.category || '').trim();
    if (!rawCat && allCompetitions && r.competitionId) {
      const match = allCompetitions.find((c) => c.id === r.competitionId);
      if (match?.category) rawCat = match.category;
    }
    if (!rawCat && r.competitionTitle) {
      const titleLow = r.competitionTitle.toLowerCase();
      if (titleLow.includes('math') || titleLow.includes('கணித')) rawCat = 'Mathematics';
      else if (titleLow.includes('sci') || titleLow.includes('விஞ்ஞான')) rawCat = 'Science';
      else if (titleLow.includes('eng') || titleLow.includes('ஆங்கில')) rawCat = 'English';
      else if (titleLow.includes('iq') || titleLow.includes('logic') || titleLow.includes('நுண்ணறிவு')) rawCat = 'IQ & Logic';
      else if (titleLow.includes('env') || titleLow.includes('era') || titleLow.includes('சுற்றாடல்')) rawCat = 'Environmental Studies';
      else if (titleLow.includes('ict') || titleLow.includes('tech') || titleLow.includes('தொழில்நுட்ப')) rawCat = 'ICT';
      else if (titleLow.includes('tamil') || titleLow.includes('தமிழ்')) rawCat = 'Language (Tamil)';
    }
    if (!rawCat) rawCat = 'General';

    // Normalize category name
    let cat = rawCat;
    const low = rawCat.toLowerCase();
    if (low.includes('math') || low.includes('கணித')) cat = 'Mathematics';
    else if (low.includes('sci') || low.includes('விஞ்ஞான')) cat = 'Science';
    else if (low.includes('eng') || low.includes('ஆங்கில')) cat = 'English';
    else if (low.includes('env') || low.includes('era') || low.includes('சுற்றாடல்')) cat = 'Environmental Studies';
    else if (low.includes('iq') || low.includes('logic') || low.includes('நுண்ணறிவு')) cat = 'IQ & Logic';
    else if (low.includes('ict') || low.includes('tech') || low.includes('தொழில்நுட்ப')) cat = 'ICT';
    else if (low.includes('tamil') || low.includes('lang') || low.includes('தமிழ்')) cat = 'Language (Tamil)';

    const total = r.totalMarks || r.maxScore || 100;
    const pct = r.percentage !== undefined ? r.percentage : total > 0 ? (r.score / total) * 100 : 0;
    if (!stats[cat]) {
      stats[cat] = { totalPct: 0, count: 0 };
    }
    stats[cat].totalPct += pct;
    stats[cat].count += 1;
  });

  const subjectStats: Record<string, { avgPercentage: number; count: number }> = {};
  const weakSubjects: string[] = [];
  const strongSubjects: string[] = [];

  Object.entries(stats).forEach(([cat, data]) => {
    const avg = Math.round(data.totalPct / data.count);
    subjectStats[cat] = { avgPercentage: avg, count: data.count };
    if (avg < 70) {
      weakSubjects.push(cat);
    } else {
      strongSubjects.push(cat);
    }
  });

  // If no results or all results are strong, provide sensible curriculum defaults based on typical tough areas
  if (weakSubjects.length === 0) {
    if (results.length === 0) {
      weakSubjects.push('Mathematics', 'Science');
      strongSubjects.push('General Knowledge');
    } else {
      // Find the lowest subject even if above 70%
      const sorted = Object.entries(subjectStats).sort((a, b) => a[1].avgPercentage - b[1].avgPercentage);
      if (sorted.length > 0) {
        weakSubjects.push(sorted[0][0]);
      }
    }
  }

  return { weakSubjects, strongSubjects, subjectStats };
}

/**
 * Calls Gemini server endpoint /api/generate-study-timetable with resilient offline fallback
 */
export async function generateStudyTimetable(input: StudyTimetableInput): Promise<StudyTimetable> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 20000);

    const res = await fetch('/api/generate-study-timetable', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(input),
      signal: controller.signal,
    }).catch(() => null);

    clearTimeout(timeoutId);

    if (res && res.ok && res.headers.get('content-type')?.includes('application/json')) {
      const data = await res.json().catch(() => null);
      if (data?.success && data?.timetable && Array.isArray(data.timetable.days)) {
        const fullTimetable: StudyTimetable = {
          ...data.timetable,
          id: `tt_${Date.now()}`,
          studentId: input.studentId,
          generatedAt: new Date().toISOString(),
          isAiGenerated: true,
          language: input.language || 'en',
        };
        saveTimetableLocally(input.studentId, fullTimetable);
        return fullTimetable;
      }
    }
  } catch (err) {
    console.warn('Could not connect to Gemini study timetable endpoint, switching to curated fallback:', err);
  }

  // Curated Sri Lankan Curriculum Fallback Generator (Instant 0ms, zero lag)
  const fallback = buildCuratedSriLankanTimetable(input);
  saveTimetableLocally(input.studentId, fallback);
  return fallback;
}

export function localizeTimetableSubject(subject: string, language: 'ta' | 'en' | 'si' = 'en'): string {
  const low = (subject || '').toLowerCase();
  const tr = (en: string, ta: string, si: string) =>
    language === 'ta' ? ta : language === 'si' ? si : en;
  if (low.includes('math') || low.includes('கணித') || low.includes('ගණිත')) return tr('Mathematics', 'கணிதம்', 'ගණිතය');
  if (low.includes('sci') || low.includes('விஞ்ஞான') || low.includes('විද්‍යා')) return tr('Science', 'விஞ்ஞானம்', 'විද්‍යාව');
  if (low.includes('eng') || low.includes('ஆங்கில') || low.includes('ඉංග්‍රීසි')) return tr('English', 'ஆங்கிலம்', 'ඉංග්‍රීසි');
  if (low.includes('iq') || low.includes('logic') || low.includes('நுண்ணறிவு') || low.includes('බුද්ධි')) return tr('IQ & Logic', 'நுண்ணறிவு & தர்க்கம்', 'බුද්ධි පරීක්ෂණය');
  if (low.includes('env') || low.includes('era') || low.includes('சுற்றாடல்') || low.includes('පරිසර')) return tr('Environmental Studies', 'சுற்றாடல் கல்வி', 'පරිසර අධ්‍යයනය');
  if (low.includes('ict') || low.includes('tech') || low.includes('தொழில்நுட்ப') || low.includes('තාක්ෂණ')) return tr('ICT & Technology', 'தகவல் தொழில்நுட்பம் (ICT)', 'තොරතුරු තාක්ෂණය (ICT)');
  if (low.includes('tamil') || low.includes('தமிழ்')) return tr('Tamil Language', 'தமிழ் மொழி', 'දෙමළ භාෂාව');
  if (low.includes('sinhala') || low.includes('සිංහල')) return tr('Sinhala Language', 'சிங்கள மொழி', 'සිංහල භාෂාව');
  if (low.includes('general') || low.includes('பொது') || low.includes('සාමාන්‍ය')) return tr('General Knowledge', 'பொது அறிவு', 'සාමාන්‍ය දැනීම');
  if (low.includes('all subject')) return tr('All Subjects', 'அனைத்துப் பாடங்களும்', 'සියලුම විෂයයන්');
  return subject;
}

/**
 * Curated Sri Lankan Timetable Generator (Built-in educational intelligence)
 */
function buildCuratedSriLankanTimetable(input: StudyTimetableInput): StudyTimetable {
  const lang: 'ta' | 'en' | 'si' = input.language || 'en';
  const tr = (en: string, ta: string, si: string) =>
    lang === 'ta' ? ta : lang === 'si' ? si : en;

  const primaryWeakRaw = input.weakSubjects[0] || 'Mathematics';
  const secondaryWeakRaw = input.weakSubjects[1] || 'Science';
  const primaryWeak = localizeTimetableSubject(primaryWeakRaw, lang);
  const secondaryWeak = localizeTimetableSubject(secondaryWeakRaw, lang);
  const urgentContest = input.upcomingCompetitions[0];
  const urgentContestSubj = urgentContest
    ? localizeTimetableSubject(urgentContest.category || urgentContest.title, lang)
    : secondaryWeak;

  const daysData: StudyDay[] = [
    {
      dayName: tr('Monday', 'திங்கட்கிழமை', 'සඳුදා'),
      theme: tr(
        `${primaryWeak} Core Foundation & Drills`,
        `${primaryWeak} பாடத்திற்கான அடித்தளப் பயிற்சிகள்`,
        `${primaryWeak} මූලික පදනම සහ අභ්‍යාස`
      ),
      dailyTargetSummary: tr(
        `Targeted 60-minute reinforcement on ${primaryWeak}`,
        `பலவீனமான பாடமான ${primaryWeak} இற்கு 60 நிமிட விசேட மீளாய்வு`,
        `${primaryWeak} විෂය සඳහා මිනිත්තු 60 ක විශේෂ පුනරීක්ෂණය`
      ),
      timeSlots: [
        {
          id: 'slot_1_1',
          timeRange: '05:00 PM - 06:00 PM',
          subject: primaryWeak,
          topic: tr(
            'Core Definitions & Formula Mastery',
            'அடிப்படைக் கோட்பாடுகள் மற்றும் சூத்திரங்கள்',
            'මූලික අර්ථ දැක්වීම් සහ සූත්‍ර ප්‍රගුණ කිරීම'
          ),
          sessionType: 'Weak Area Booster',
          activity: tr(
            'Read e-Thaksalawa unit notes and solve 10 textbook problems',
            'e-Thaksalawa பாடப்புத்தக அலகு குறிப்புகளை வாசித்து 10 மாதிரி வினாக்களைத் தீர்த்தல்',
            'e-Thaksalawa ඒකක සටහන් කියවා පෙළපොත් ගැටළු 10 ක් විසඳන්න'
          ),
          tips: tr(
            'Write formulas on summary cards',
            'சிக்கலான பகுதிகளை ஒரு தனி குறிப்பேட்டில் குறித்து வைக்கவும்',
            'වැදගත් සූත්‍ර සාරාංශ කාඩ්පත්වල ලියා තබාගන්න'
          ),
          intensity: 'High',
        },
        {
          id: 'slot_1_2',
          timeRange: '06:15 PM - 07:00 PM',
          subject: urgentContestSubj,
          topic: tr(
            'Upcoming Contest Readiness',
            'எதிர்வரும் போட்டிப் பரீட்சைக்கான மாதிரிப் பயிற்சி',
            'ඉදිරි තරඟ සඳහා සූදානම් වීම'
          ),
          sessionType: 'Upcoming Contest Prep',
          activity: tr(
            `Rapid 15-minute question drills for ${urgentContest?.title || 'upcoming contest'} on HNC Platform`,
            `${urgentContest?.title || 'போட்டி'} வினாத்தாள் பாணியிலான 15 நிமிட வேகப் பயிற்சி`,
            `${urgentContest?.title || 'ඉදිරි තරඟය'} සඳහා මිනිත්තු 15 ක වේගවත් ප්‍රශ්න අභ්‍යාස`
          ),
          tips: tr(
            'Time each question for speed practice',
            'நேரத்தை அவதானித்து வேகத்தை அதிகரியுங்கள்',
            'වේගය වැඩි කර ගැනීමට එක් එක් ප්‍රශ්නයට ගතවන කාලය මැන බලන්න'
          ),
          intensity: 'Medium',
        },
      ],
    },
    {
      dayName: tr('Tuesday', 'செவ்வாய்க்கிழமை', 'අඟහරුවාදා'),
      theme: tr(
        `${secondaryWeak} High-Yield Units`,
        `${secondaryWeak} பாடத்தின் முக்கிய அலகுகள்`,
        `${secondaryWeak} වැදගත් පාඩම් ඒකක`
      ),
      dailyTargetSummary: tr(
        'Science & Practical Reasoning',
        'விஞ்ஞானக் கருத்துக்கள் & செய்முறைப் பயிற்சிகள்',
        'විද්‍යාත්මක සංකල්ප සහ ප්‍රායෝගික තර්කනය'
      ),
      timeSlots: [
        {
          id: 'slot_2_1',
          timeRange: '05:00 PM - 05:50 PM',
          subject: secondaryWeak,
          topic: tr(
            'NIE National Syllabus Focus Questions',
            'தேசிய பாடத்திட்ட முக்கிய வினாக்கள்',
            'ජාතික විෂය නිර්දේශ ප්‍රධාන ප්‍රශ්න'
          ),
          sessionType: 'Weak Area Booster',
          activity: tr(
            'Redo previously missed questions with step-by-step reasoning',
            'முந்தைய பரீட்சை வினாக்களில் தவறவிட்ட விடயங்களை மீண்டும் செய்து பார்த்தல்',
            'පෙර වැරදුණු ප්‍රශ්න පියවරෙන් පියවර නැවත විසඳා බලන්න'
          ),
          tips: tr(
            'Use diagrams for active recall',
            'படம் வரைந்து பாகங்களை நினைவில் நிறுத்துங்கள்',
            'මතකය ශක්තිමත් කිරීමට රූප සටහන් භාවිතා කරන්න'
          ),
          intensity: 'High',
        },
        {
          id: 'slot_2_2',
          timeRange: '06:00 PM - 06:45 PM',
          subject: primaryWeak,
          topic: tr(
            'Speed Calculations & Gaming Arena',
            'வேகக் கணக்கீடுகள் மற்றும் கற்றல் விளையாட்டு அரங்கம்',
            'වේගවත් ගණනය කිරීම් සහ ක්‍රීඩා පිටිය'
          ),
          sessionType: 'Mock Test Drill',
          activity: tr(
            'Play 5 rounds in HNC Speed Math Rush',
            'HNC பயிற்சி விளையாட்டு மையத்தில் வேகக் கணித சவாலில் 5 சுற்றுகள் முடித்தல்',
            'HNC අධ්‍යයන ක්‍රීඩා මධ්‍යස්ථානයේ වේගවත් ගණිත වට 5 ක් ක්‍රීඩා කරන්න'
          ),
          tips: tr(
            'Build mental calculation reflex',
            'மனக்கணக்குத் திறனை மெருகேற்றுங்கள்',
            'මනෝමය ගණනය කිරීමේ වේගය දියුණු කරගන්න'
          ),
          intensity: 'Medium',
        },
      ],
    },
    {
      dayName: tr('Wednesday', 'புதன்கிழமை', 'බදාදා'),
      theme: tr(
        'Olympiad & Past Paper Mock',
        'போட்டிப் பரீட்சை மாதிரி வினாத்தாள் ஆய்வு',
        'ඔලිම්පියාඩ් සහ පසුගිය විභාග ආදර්ශ පත්‍ර'
      ),
      dailyTargetSummary: tr(
        'Timed mock session under exam conditions',
        'காலவரையறை கொண்ட மாதிரித் தேர்வு',
        'විභාග කාලසීමාවට අනුව ආදර්ශ පරීක්ෂණ සැසිය'
      ),
      timeSlots: [
        {
          id: 'slot_3_1',
          timeRange: '05:00 PM - 06:15 PM',
          subject: urgentContest?.category ? localizeTimetableSubject(urgentContest.category, lang) : primaryWeak,
          topic: tr(
            'Full Mock Exam Simulation',
            'முழுமையான நேரடி மாதிரிப் பரீட்சை',
            'සම්පූර්ණ කාලසීමා ආදර්ශ විභාගය'
          ),
          sessionType: 'Mock Test Drill',
          activity: tr(
            'Attempt 25 questions in 30 minutes with self-scoring',
            '25 வினாக்களை 30 நிமிடத்திற்குள் செய்து சுய மதிப்பீடு செய்தல்',
            'මිනිත්තු 30 කින් ප්‍රශ්න 25 කට පිළිතුරු සපයා ස්වයං ඇගයීමක් කරන්න'
          ),
          tips: tr(
            'Flag difficult questions to review at the end',
            'சந்தேகமான வினாக்களைக் குறித்து வைத்து இறுதியில் பார்க்கவும்',
            'අපහසු ප්‍රශ්න සලකුණු කර අවසානයේ නැවත පරීක්ෂා කරන්න'
          ),
          intensity: 'High',
        },
        {
          id: 'slot_3_2',
          timeRange: '06:30 PM - 07:15 PM',
          subject: tr('General Knowledge & Logic', 'பொது அறிவு & தர்க்கம்', 'සාමාන්‍ය දැනීම සහ තර්කනය'),
          topic: tr(
            'General Knowledge & Logical IQ',
            'பொது அறிவு மற்றும் தர்க்க சிந்தனை',
            'සාමාන්‍ය දැනීම සහ තාර්කික බුද්ධිය'
          ),
          sessionType: 'Concept Mastery',
          activity: tr(
            'Review Sri Lanka geography, national parks & recent landmarks',
            'இலங்கை வரலாறு, பூகோளம் மற்றும் சமகால நிகழ்வுகள் வாசிப்பு',
            'ශ්‍රී ලංකාවේ භූගෝලය, ජාතික වනෝද්‍යාන සහ වර්තමාන සිදුවීම් පුනරීක්ෂණය කරන්න'
          ),
          tips: tr(
            'Link facts to Sri Lankan districts',
            'வரைபடங்களை உற்றுநோக்கி நினைவில் வைக்கவும்',
            'තොරතුරු ශ්‍රී ලංකාවේ දිස්ත්‍රික්ක සමඟ සම්බන්ධ කර මතක තබාගන්න'
          ),
          intensity: 'Light',
        },
      ],
    },
    {
      dayName: tr('Thursday', 'வியாழக்கிழமை', 'බ්‍රහස්පතින්දා'),
      theme: tr(
        `${primaryWeak} Hard Problem Solving`,
        `${primaryWeak} பாடத்தின் கடினமான அலகுகள்`,
        `${primaryWeak} සංකීර්ණ ගැටළු විසඳීම`
      ),
      dailyTargetSummary: tr(
        'Error analysis & formula recovery',
        'தவறுகளைத் திருத்தும் சிறப்பு அமர்வு',
        'වැරදි විශ්ලේෂණය සහ සූත්‍ර නැවත තහවුරු කිරීම'
      ),
      timeSlots: [
        {
          id: 'slot_4_1',
          timeRange: '05:00 PM - 06:00 PM',
          subject: primaryWeak,
          topic: tr(
            'Step-by-step Detailed Solutions',
            'படிமுறை தீர்வு மற்றும் விரிவான விடைகள்',
            'පියවරෙන් පියවර සවිස්තරාත්මක විසඳුම්'
          ),
          sessionType: 'Weak Area Booster',
          activity: tr(
            'Compare answers with official Department of Examinations marking scheme',
            'இலங்கை பரீட்சைத் திணைக்கள புள்ளி வழங்கும் திட்டத்துடன் ஒப்பிடுதல்',
            'විභාග දෙපාර්තමේන්තුවේ නිල ලකුණු දීමේ පටිපාටිය සමඟ පිළිතුරු සසඳන්න'
          ),
          tips: tr(
            'Every correct step earns partial marks',
            'ஒவ்வொரு படிக்கும் புள்ளி உண்டு என்பதை மறவாதீர்கள்',
            'සෑම නිවැරදි පියවරකටම අර්ධ ලකුණු හිමිවන බව මතක තබාගන්න'
          ),
          intensity: 'High',
        },
        {
          id: 'slot_4_2',
          timeRange: '06:15 PM - 07:00 PM',
          subject: secondaryWeak,
          topic: tr(
            'Rapid Concept Flashcards',
            'குறுகிய மீளாய்வு வினாடி வினா',
            'වේගවත් සංකල්ප පුනරීක්ෂණ කාඩ්පත්'
          ),
          sessionType: 'Quick Review',
          activity: tr(
            'Test active recall on 20 key terms without looking at notes',
            '20 சுருக்கமான வினாக்களுக்குப் புத்தகத்தைப் பார்க்காமல் விடையளித்தல்',
            'සටහන් නොබලා ප්‍රධාන පද 20 ක් මතකයෙන් පරීක්ෂා කරන්න'
          ),
          tips: tr(
            'Spaced repetition solidifies long-term memory',
            'ஞாபக மறதியைத் தவிர்க்க இடைவெளி மீளாய்வு அவசியம்',
            'කාලාන්තර පුනරීක්ෂණය දිගුකාලීන මතකය ශක්තිමත් කරයි'
          ),
          intensity: 'Light',
        },
      ],
    },
    {
      dayName: tr('Friday', 'வெள்ளிக்கிழமை', 'සිකුරාදා'),
      theme: tr(
        'Language & Applied Environmental Logic',
        'மொழித்திறன் மற்றும் சுற்றாடல் ஆய்வுகள்',
        'භාෂා හැකියාව සහ ප්‍රායෝගික පරිසර තර්කනය'
      ),
      dailyTargetSummary: tr(
        'Speed reading & comprehension agility',
        'வாசிப்புத் திறன் & விரைவு விடை நுட்பங்கள்',
        'වේගවත් කියවීම සහ අවබෝධතා හැකියාව'
      ),
      timeSlots: [
        {
          id: 'slot_5_1',
          timeRange: '05:00 PM - 05:45 PM',
          subject: tr('Language / English', 'மொழி / ஆங்கிலம்', 'භාෂාව / ඉංග්‍රීසි'),
          topic: tr(
            'Grammar Precision & Comprehension Skills',
            'வாக்கிய அமைப்பு மற்றும் இலக்கணப் பயன்பாடு',
            'ව්‍යාකරණ නිරවද්‍යතාව සහ අවබෝධතා කුසලතා'
          ),
          sessionType: 'Concept Mastery',
          activity: tr(
            'Read passages and answer MCQs within target deadline',
            'பந்தியினை வாசித்து விடையளிக்கும் வினாக்களை 15 நிமிடத்தில் முடித்தல்',
            'ඡේද කියවා නියමිත කාලය තුළ බහුවරණ ප්‍රශ්නවලට පිළිතුරු සපයන්න'
          ),
          tips: tr(
            'Underline keywords in question stems',
            'முக்கிய சொற்களை அடிக்கோடிடுங்கள்',
            'ප්‍රශ්නවල ප්‍රධාන මූල පද යටින් ඉරි අඳින්න'
          ),
          intensity: 'Medium',
        },
        {
          id: 'slot_5_2',
          timeRange: '06:00 PM - 07:00 PM',
          subject: urgentContestSubj,
          topic: tr(
            'Contest Simulation & Pressure Handling',
            'வார இறுதிப் பரீட்சைக்கான முழு தயாரிப்பு',
            'තරඟ අනුකරණය සහ කාල කළමනාකරණය'
          ),
          sessionType: 'Upcoming Contest Prep',
          activity: tr(
            'Level up in HNC Edu-Arena Quest to build competitive confidence',
            'HNC கற்றல் அரங்கப் போட்டியில் புதிய மாவட்டங்களை விளையாடி XP திரட்டுதல்',
            'තරඟකාරී විශ්වාසය ගොඩනගා ගැනීමට HNC අධ්‍යාපන ක්‍රීඩා පිටියේ වට සම්පූර්ණ කරන්න'
          ),
          tips: tr(
            'Practice deep breathing before timed tests',
            'பதட்டமின்றி அமைதியாக யோசிக்கப் பழகுங்கள்',
            'කාලසීමා පරීක්ෂණවලට පෙර සන්සුන්ව සිතීමට පුහුණු වන්න'
          ),
          intensity: 'Medium',
        },
      ],
    },
    {
      dayName: tr('Saturday', 'சனிக்கிழமை', 'සෙනසුරාදා'),
      theme: tr(
        'Intensive Mock Marathon Day',
        'தீவிர மாதிரிப் பரீட்சை நாள்',
        'තීව්‍ර ආදර්ශ විභාග පුහුණු දිනය'
      ),
      dailyTargetSummary: tr(
        'Real exam timed endurance drill',
        'முழு வினாத்தாள் நேரடிப் பயிற்சி',
        'සැබෑ විභාග කාලසීමා පුහුණුව'
      ),
      timeSlots: [
        {
          id: 'slot_6_1',
          timeRange: '09:30 AM - 11:00 AM',
          subject: primaryWeak,
          topic: tr(
            'Comprehensive Unit Exam',
            'முழுமையான அலகுத் தேர்வு',
            'පූර්ණ ඒකක විභාග අභ්‍යාසය'
          ),
          sessionType: 'Mock Test Drill',
          activity: tr(
            'Simulate full exam conditions with no distractions or devices',
            'உண்மையான பரீட்சை சூழலில் 40 நிமிடங்களுக்கு அமைதியாக அமர்ந்து பரீட்சை எழுதுதல்',
            'කිසිදු බාධාවකින් තොරව සැබෑ විභාග පරිසරයක් තුළ මිනිත්තු 40 ක් විභාගයට පිළිතුරු ලියන්න'
          ),
          tips: tr(
            'Spend first 2 minutes scanning paper',
            'தேர்வு தொடங்கும் முன் வினாக்களை ஒருமுறை வாசித்து திட்டமிடுங்கள்',
            'පළමු මිනිත්තු 2 ප්‍රශ්න පත්‍රය කියවා සැලසුම් කිරීමට යොදවන්න'
          ),
          intensity: 'High',
        },
        {
          id: 'slot_6_2',
          timeRange: '04:00 PM - 05:00 PM',
          subject: secondaryWeak,
          topic: tr(
            'Post-Test Diagnostic & Weakness Patching',
            'தவறு ஆய்வு மற்றும் திருத்தப் பயிற்சி',
            'පරීක්ෂණ පසු විශ්ලේෂණය සහ දුර්වලතා නිවැරදි කිරීම'
          ),
          sessionType: 'Weak Area Booster',
          activity: tr(
            'Deep dive into every error made and write corrective notes',
            'காலையில் எழுதிய வினாத்தாளில் விட்ட பிழைகளைப் பாடப்புத்தகத்தை வைத்துத் திருத்துதல்',
            'වැරදුණු සෑම ගැටළුවක්ම ගැඹුරින් පරීක්ෂා කර නිවැරදි සටහන් ලියාගන්න'
          ),
          tips: tr(
            'Errors are highest value learning opportunities',
            'பிழைகளே சிறந்த ஆசான்',
            'වැරදීම් යනු ඉගෙනීමේ හොඳම අවස්ථාවන්ය'
          ),
          intensity: 'Medium',
        },
      ],
    },
    {
      dayName: tr('Sunday', 'ஞாயிற்றுக்கிழமை', 'ඉරිදා'),
      theme: tr(
        'Weekly Review & Mental Rejuvenation',
        'வாராந்திர மீளாய்வு மற்றும் அடுத்த வாரத் திட்டம்',
        'සතිපතා පුනරීක්ෂණය සහ මානසික විවේකය'
      ),
      dailyTargetSummary: tr(
        'Light consolidation & strategy setting',
        'இலகுவான மீளாய்வு மற்றும் மன அமைதி',
        'සැහැල්ලු පුනරීක්ෂණය සහ ඉදිරි සැලසුම්'
      ),
      timeSlots: [
        {
          id: 'slot_7_1',
          timeRange: '10:00 AM - 11:00 AM',
          subject: tr('All Subjects', 'அனைத்துப் பாடங்களும்', 'සියලුම විෂයයන්'),
          topic: tr(
            'Weekly Summary Flash Review',
            'வாராந்திர சுருக்கக் குறிப்புகள் வாசிப்பு',
            'සතිපතා සාරාංශ සටහන් පුනරීක්ෂණය'
          ),
          sessionType: 'Quick Review',
          activity: tr(
            'Speed scan all notes written during the week',
            'இந்த வாரம் படித்து முடித்த அனைத்து சுருக்கக் குறிப்புகளையும் 45 நிமிடங்களில் மீள்வாசித்தல்',
            'මෙම සතිය තුළ ලියූ සියලුම සාරාංශ සටහන් ඉක්මනින් පුනරීක්ෂණය කරන්න'
          ),
          tips: tr(
            'Consistency beats last-minute cramming',
            'நம்பிக்கையுடன் இருங்கள்; நிலையான முயற்சியே வெற்றியைத் தரும்',
            'අවසන් මොහොතේ පාඩම් කිරීමට වඩා දිනපතා නොකඩවා පුහුණු වීම සාර්ථක වේ'
          ),
          intensity: 'Light',
        },
        {
          id: 'slot_7_2',
          timeRange: '05:00 PM - 05:45 PM',
          subject: tr('Exam Strategy & Schedule', 'பரீட்சை உத்தி & அட்டவணை', 'විභාග උපායමාර්ග සහ කාලසටහන'),
          topic: tr(
            'Next Week Competition Strategy',
            'அடுத்த வார இலக்குகள் நிர்ணயம்',
            'ඊළඟ සතියේ තරඟ සැලැස්ම'
          ),
          sessionType: 'Concept Mastery',
          activity: tr(
            'Check upcoming contest dates on HNC dashboard and set target scores',
            'எதிர்வரும் HNC போட்டிகளின் திகதிகளைச் சரிபார்த்து தயாரிப்பை உறுதிசெய்தல்',
            'HNC පුවරුවේ ඉදිරි තරඟ දින පරීක්ෂා කර ඉලක්ක ලකුණු සකසන්න'
          ),
          tips: tr(
            'Prioritize 8 hours of sleep for peak performance',
            'போதுமான தூக்கமும் ஓய்வும் மூளையின் ஆற்றலை அதிகரிக்கும்',
            'හොඳ කාර්ය සාධනයක් සඳහා පැය 8 ක සුව නින්දක් ලබාගන්න'
          ),
          intensity: 'Light',
        },
      ],
    },
  ];

  const localizedWeakNames = input.weakSubjects.map((s) => localizeTimetableSubject(s, lang));

  return {
    id: `tt_curated_${Date.now()}`,
    studentId: input.studentId,
    generatedAt: new Date().toISOString(),
    timetableTitle: tr(
      `${input.studentName}'s Personalized AI Study Timetable`,
      `${input.studentName} அவர்களின் தனிப்பயனாக்கப்பட்ட AI படிப்பு அட்டவணை`,
      `${input.studentName} ගේ පුද්ගලීකරණය කළ AI අධ්‍යයන කාලසටහන`
    ),
    curriculumStage: input.curriculumPath,
    targetWeek: tr(
      '7-Day Strategic Study Blueprint (Mon - Sun)',
      '7-நாள் தொடர் கல்வி வழிகாட்டல் (திங்கள் - ஞாயிறு)',
      'දින 7 ක උපායමාර්ගික අධ්‍යයන සැලැස්ම (සඳුදා - ඉරිදා)'
    ),
    overview: tr(
      `Optimized timetable focusing on identified weak subjects (${localizedWeakNames.join(', ')}) and aligning with upcoming competition schedules.`,
      `கடந்த பரீட்சை முடிவுகளில் பலவீனமாக இனங்காணப்பட்ட பாடங்களான ${localizedWeakNames.join(', ')} இற்கு அதிக முக்கியத்துவம் அளித்து, எதிர்வரும் போட்டிகளுக்கான பிரத்தியேக அட்டவணை உருவாக்கப்பட்டுள்ளது.`,
      `දුර්වල විෂයයන් ලෙස හඳුනාගත් (${localizedWeakNames.join(', ')}) කෙරෙහි වැඩි අවධානයක් යොමු කරමින් ඉදිරි තරඟ කාලසටහන් සමඟ ගැලපෙන පරිදි මෙම කාලසටහන සකසා ඇත.`
    ),
    weakAreasIdentified: input.weakSubjects.map((subj) => {
      const locSubj = localizeTimetableSubject(subj, lang);
      return {
        subject: locSubj,
        scoreNote: tr(
          'Identified from past results as needing targeted reinforcement',
          'கடந்த தேர்வுகளில் கூடுதல் பயிற்சி தேவைப்படும் பாடமாகக் கண்டறியப்பட்டுள்ளது',
          'පසුගිය ප්‍රතිඵල අනුව වැඩි අභ්‍යාස අවශ්‍ය විෂයයක් ලෙස හඳුනාගෙන ඇත'
        ),
        focusTopics: [
          tr(`${locSubj} Core Competencies`, `${locSubj} அடிப்படைக் கோட்பாடுகள்`, `${locSubj} මූලික සංකල්ප`),
          tr('Past National Paper Questions', 'தேசிய வினாத்தாள் மாதிரி வினாக்கள்', 'ජාතික පසුගිය විභාග ප්‍රශ්න'),
          tr('Speed & Accuracy Drills', 'வேகக் கணக்கீட்டு நுட்பங்கள்', 'වේගවත් සහ නිවැරදි පුහුණු අභ්‍යාස'),
        ],
        recommendedDailyMinutes: 50,
      };
    }),
    upcomingContestStrategies: input.upcomingCompetitions.slice(0, 3).map((comp) => ({
      contestTitle: comp.title,
      daysRemaining: comp.daysLeft || 7,
      priority: (comp.daysLeft || 7) <= 5 ? 'Critical' : 'High',
      strategy: tr(
        `With ${comp.daysLeft || 7} days remaining, prioritize timed exam simulations and active recall.`,
        `போட்டிக்கு இன்னும் ${comp.daysLeft || 7} நாட்களே உள்ளதால் தினசரி மாதிரி வினாக்களில் ஈடுபடவும்.`,
        `තරඟයට තව දින ${comp.daysLeft || 7} ක් පමණක් ඇති බැවින් කාලසීමා සහිත ආදර්ශ ප්‍රශ්න අභ්‍යාසවලට ප්‍රමුඛත්වය දෙන්න.`
      ),
    })),
    days: daysData,
    aiCounselorTips:
      lang === 'ta'
        ? [
            'பலவீனமான பாடங்களை நாள் தொடங்கும் போதே, மனம் புத்துணர்ச்சியுடன் இருக்கும் நேரத்தில் படியுங்கள்.',
            'ஒவ்வொரு 25 நிமிட படிப்பிற்குப் பின்னரும் 5 நிமிட இடைவெளி எடுத்துக் கொள்ளுங்கள்.',
            'போட்டித் தேர்வுக்கு 24 மணித்தியாலத்திற்கு முன்னதாக புதிய பாடங்களைப் படிக்காமல், ஏற்கனவே படித்தவற்றை மட்டுமே மீளாய்வு செய்யுங்கள்.',
            'பயிற்சி விளையாட்டு மையத்தில் ஓய்வு நேரங்களில் விளையாடி, தர்க்க சிந்தனையையும் XP புள்ளிகளையும் வெல்லுங்கள்.',
          ]
        : lang === 'si'
        ? [
            'මනස ප්‍රබෝධමත්ව ඇති දවසේ මුල් කාලයේදී දුර්වල විෂයයන් අධ්‍යයනය කරන්න.',
            'සෑම මිනිත්තු 25 ක අධ්‍යයනයකටම පසු මිනිත්තු 5 ක කෙටි විවේකයක් ලබා ගන්න.',
            'තරඟයට පැය 48 කට පෙර අලුත් පාඩම් ඉගෙනීම නවත්වා කාලසීමා පුහුණු ප්‍රශ්නවලට පිළිතුරු සපයන්න.',
            'සති අන්තයේ එකවර පාඩම් කිරීමට වඩා දිනපතා මිනිත්තු 45 ක් පුහුණුවීමෙන් මතකය 3 ගුණයකින් වර්ධනය වේ.',
          ]
        : [
            'Tackle your most challenging subjects early in your study block when cognitive focus is peak.',
            'Apply the 25/5 Pomodoro method to maintain high concentration without burnout.',
            '48 hours before any contest, shift from learning new theory to timed practice questions.',
            'Consistent daily 45-minute drills yield 3x better retention than weekend cramming.',
          ],
    isAiGenerated: false,
    language: lang,
  };
}

/**
 * Local storage persistence utilities
 */
export function getSavedTimetable(studentId: string): StudyTimetable | null {
  try {
    const raw = localStorage.getItem(`hnc_study_timetable_${studentId}`);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (err) {
    console.error('Failed to load saved timetable:', err);
  }
  return null;
}

export function saveTimetableLocally(studentId: string, timetable: StudyTimetable): void {
  try {
    localStorage.setItem(`hnc_study_timetable_${studentId}`, JSON.stringify(timetable));
  } catch (err) {
    console.error('Failed to save timetable locally:', err);
  }
}

export function getCompletedSlots(studentId: string): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(`hnc_timetable_completed_${studentId}`);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch {}
  return {};
}

export function toggleSlotCompleted(studentId: string, slotId: string): Record<string, boolean> {
  const current = getCompletedSlots(studentId);
  const updated = {
    ...current,
    [slotId]: !current[slotId],
  };
  try {
    localStorage.setItem(`hnc_timetable_completed_${studentId}`, JSON.stringify(updated));
  } catch {}
  return updated;
}

export function exportTimetableAsText(timetable: StudyTimetable): string {
  let text = `=================================================\n`;
  text += `${timetable.timetableTitle.toUpperCase()}\n`;
  text += `Curriculum Path: ${timetable.curriculumStage}\n`;
  text += `Target Week: ${timetable.targetWeek}\n`;
  text += `Generated At: ${new Date(timetable.generatedAt).toLocaleDateString()}\n`;
  text += `=================================================\n\n`;

  text += `STRATEGIC OVERVIEW:\n${timetable.overview}\n\n`;

  text += `WEAK SUBJECTS TARGETED:\n`;
  timetable.weakAreasIdentified.forEach((w) => {
    text += `- ${w.subject}: ${w.scoreNote}\n`;
    text += `  Focus Topics: ${w.focusTopics.join(', ')}\n`;
  });
  text += `\n`;

  if (timetable.upcomingContestStrategies.length > 0) {
    text += `UPCOMING CONTEST READINESS:\n`;
    timetable.upcomingContestStrategies.forEach((c) => {
      text += `- ${c.contestTitle} (${c.daysRemaining} days left) [${c.priority} Priority]: ${c.strategy}\n`;
    });
    text += `\n`;
  }

  text += `WEEKLY TIMETABLE SCHEDULE:\n`;
  timetable.days.forEach((day) => {
    text += `\n--- ${day.dayName.toUpperCase()} ---\n`;
    text += `Theme: ${day.theme}\n`;
    text += `Target: ${day.dailyTargetSummary}\n`;
    day.timeSlots.forEach((slot) => {
      text += `  [${slot.timeRange}] ${slot.subject}: ${slot.topic} (${slot.sessionType})\n`;
      text += `    Action: ${slot.activity}\n`;
      text += `    Tips: ${slot.tips}\n`;
    });
  });

  text += `\n=================================================\n`;
  text += `AI COUNSELOR STUDY TIPS:\n`;
  timetable.aiCounselorTips.forEach((tip, idx) => {
    text += `${idx + 1}. ${tip}\n`;
  });
  text += `=================================================\n`;
  return text;
}

export type PortalRole = 'super_admin' | 'admin' | 'student';

// -------------------------------------------------------------
// Real Firestore Database Foundation Schemas (Phase 2)
// -------------------------------------------------------------

export interface DbUser {
  uid: string;
  fullName: string;
  email: string;
  authEmail?: string;
  phone?: string;
  role: PortalRole;
  status: 'active' | 'inactive';
  createdAt: string;
  passwordHash?: string;
  customPasswordConfigured?: boolean;
  passwordUpdatedAt?: string;
  initialPassword?: string;
  grade?: string;
  school?: string;
  studentId?: string;
  username?: string;
  district?: string;
  address?: string;
  dateOfBirth?: string;
  department?: string;
  staffId?: string;
  adminType?: 'general' | 'subject_admin' | string;
  assignedSubject?: string;
  assignedSubjects?: string[];
  assignedGrades?: string[];
  avatarUrl?: string;
  referralCode?: string;
  referredBy?: string;
  referralPoints?: number;
  totalReferrals?: number;
  sharesCount?: number;
  redeemedPerks?: string[];
  guardianName?: string;
  bio?: string;
  lastSpinDate?: string;
  curriculumPathId?: 'primary_early' | 'primary_late' | 'junior' | 'senior' | 'advanced' | 'career_competitive';
  curriculumPathTitle?: string;
  enrolledSubjects?: string[];
  whatsappOptIn?: boolean;
  whatsappFrequency?: 'instant' | 'daily_summary' | 'weekly_digest';
}

export interface DbStudent {
  uid: string;
  studentId: string;
  username?: string;
  fullName: string;
  email: string;
  authEmail?: string;
  phone?: string;
  grade: string;
  school: string;
  district?: string;
  address?: string;
  dateOfBirth?: string;
  status: 'active' | 'inactive';
  createdAt: string;
  avatarUrl?: string;
  referralCode?: string;
  referredBy?: string;
  referralPoints?: number;
  totalReferrals?: number;
  sharesCount?: number;
  redeemedPerks?: string[];
  lastSpinDate?: string;
  enrolledSubjects?: string[];
  whatsappOptIn?: boolean;
  whatsappFrequency?: 'instant' | 'daily_summary' | 'weekly_digest';
}

export interface DbAdmin {
  uid: string;
  fullName: string;
  email: string;
  username?: string;
  initialPassword?: string;
  phone?: string;
  department?: string;
  staffId?: string;
  adminType?: 'general' | 'subject_admin' | string;
  assignedSubject?: string;
  assignedSubjects?: string[];
  assignedGrades?: string[];
  status: 'active' | 'inactive';
  createdAt: string;
}

export type CompetitionType = 'Quiz' | 'Exam' | 'Competition' | 'Island Quest' | 'Edu Arena' | 'District Quiz' | string;
export type SupportedLanguage = 'English' | 'Tamil' | 'Sinhala';

export type QuestionType =
  | 'multiple_choice'
  | 'true_false'
  | 'short_answer'
  | 'picture_question';

export interface QuestionItem {
  id: string;
  type: QuestionType;
  questionText: string;
  imageUrl?: string;
  options?: string[]; // Multiple choice / Picture choice options
  correctAnswer: string;
  marks: number;
  order: number;
  explanation?: string;
  // Sri Lankan Curriculum & Examination Alignment Metadata
  gradeOrExam?: string;
  subject?: string;
  medium?: 'Tamil' | 'Sinhala' | 'English' | string;
  unitTopic?: string;
  curriculumVersion?: string;
  curriculumSource?: 'e_thaksalawa' | 'nie' | 'gazette' | 'past_paper' | 'teacher_guide' | 'custom_upload';
  sourceUrl?: string;
  referenceSource?: string;
  referencePage?: string;
  difficulty?: 'Easy' | 'Medium' | 'Hard';
  verificationStatus?: 'verified' | 'admin_review_required' | 'approved';
  examCategory?: 'school_syllabus' | 'competitive_exam' | 'public_service';
  learningOutcome?: string;
  gazetteRef?: string;
}

export interface CompetitionPrizeDetails {
  firstPrize?: string;
  secondPrize?: string;
  thirdPrize?: string;
  participationCertificate?: string;
}

export interface CompetitionParticipant {
  studentId: string;
  studentName: string;
  email: string;
  school: string;
  grade: string;
  registeredAt: string;
}

export type StudyGamingMode = 'kahoot' | 'quizizz' | 'trivia_crack' | 'brain_out' | 'standard';

export interface DbCompetition {
  competitionId: string;
  title: string;
  description: string;
  competitionType: 'Quiz' | 'Exam' | string;
  category: string;
  subject?: string;
  grade: string;
  language: 'English' | 'Tamil' | 'Sinhala' | string;
  duration?: number; // In minutes (0 when hasTimeLimit is false)
  hasTimeLimit?: boolean; // false = untimed / no time limit; defaults to true
  scheduleMode?: 'scheduled' | 'open'; // 'open' = anytime without date/time locks; defaults to 'scheduled'
  entryType?: 'Free' | 'Paid';
  entryFee?: number; // LKR when paid
  prizesEnabled?: boolean;
  prizeDetails?: CompetitionPrizeDetails;
  registrationStart?: string;
  registrationEnd?: string;
  competitionStart?: string;
  competitionEnd?: string;
  competitionStartTime?: string;
  competitionEndTime?: string;
  status: CompetitionStatus;
  questions?: QuestionItem[];
  questionsCount?: number;
  totalMarks?: number;
  participants?: CompetitionParticipant[];
  enrolledCount?: number;
  createdAt: string;
  // Companion metadata
  code?: string;
  registrationDeadline?: string;
  startDate?: string;
  endDate?: string;
  maxParticipants?: number;
  leadAdminId?: string;
  leadAdminName?: string;
  eligibility?: string;
  prizePool?: string;
  evaluationMode?: 'Automated' | 'Manual Panel' | 'Hybrid';
  roundsCount?: number;
  requireCameraVerification?: boolean;
  requireVideoVerification?: boolean;
  membershipRequired?: boolean;
  district?: string;
  districtId?: string;
  province?: string;
  scope?: 'all_island' | 'district' | 'province';
  gamingMode?: StudyGamingMode;
  // Sri Lankan Curriculum & Examination Alignment Metadata
  examCategory?: 'school_syllabus' | 'competitive_exam' | 'public_service';
  curriculumVersion?: string;
  curriculumSource?: 'e_thaksalawa' | 'nie' | 'gazette' | 'custom_upload';
  term?: string;
  unitTopic?: string;
  learningOutcome?: string;
  gazetteNumber?: string;
  gazetteDate?: string;
  referenceDocumentName?: string;
  referenceTextSnippet?: string;
  // Super Admin Approval & AI Generation Metadata
  approvalStatus?: 'pending_approval' | 'approved' | 'rejected';
  approvalComment?: string;
  approvedBy?: string;
  approvedByName?: string;
  approvedAt?: string;
  isAiGenerated?: boolean;
  aiMode?: 'quiz' | 'exam' | 'competition' | 'island_quest' | 'edu_arena' | 'district_quiz' | 'sri_lankan_public_exam';
}

export interface DbResult {
  resultId: string;
  competitionId: string;
  studentId: string;
  score: number;
  totalMarks: number;
  percentage: number;
  rank: number;
  submittedAt: string;
  prizeStatus?: string;
  // Companion metadata
  competitionTitle?: string;
  studentName?: string;
  studentInstitution?: string;
  award?: string;
  publishStatus?: 'draft' | 'under_review' | 'published';
  certificateId?: string;
}

export interface DbPayment {
  paymentId: string;
  studentId: string;
  competitionId: string;
  amount: number; // in LKR
  status: 'completed' | 'pending' | 'failed' | 'rejected';
  createdAt: string;
  // Companion metadata
  studentName?: string;
  competitionTitle?: string;
  currency?: string;
  paymentMethod?: string;
  transactionReference?: string;
  slipUrl?: string;
  slipName?: string;
  bankName?: string;
  branchName?: string;
  walletNumber?: string;
  paymentNote?: string;
}

export interface BankAccountDetails {
  id: string;
  bankName: string;
  accountName: string;
  accountNumber: string;
  branch: string;
  swiftCode?: string;
  isPrimary?: boolean;
}

export interface PaymentGatewayConfig {
  enableCardPayments: boolean;
  enableBankTransfer: boolean;
  enableLankaQR: boolean;
  enableMobileWallets: boolean;
  bankAccounts: BankAccountDetails[];
  lankaQrMerchantName: string;
  lankaQrMerchantId: string;
  lankaQrAccountNo: string;
  lankaQrBank: string;
  mobileWalletNumbers: {
    dialogGenie?: string;
    ezCash?: string;
    mcash?: string;
  };
}

export interface DbVerificationPhoto {
  verificationId: string;
  studentId: string;
  competitionId: string;
  photoUrl: string; // Base64 data URL
  videoUrl?: string; // Short video clip Base64 or Blob URL
  verificationType?: 'photo' | 'video' | 'both';
  createdAt: string;
  // Companion metadata
  studentName?: string;
  competitionTitle?: string;
}

export interface ProctorWarning {
  id: string;
  message: string;
  sentAt: string;
  sentBy: string;
}

export interface DbLiveProctorSession {
  sessionId: string; // usually attemptId or `${competitionId}_${studentId}`
  attemptId: string;
  competitionId: string;
  competitionTitle: string;
  studentId: string;
  studentName: string;
  studentInstitution?: string;
  studentGrade?: string;
  studentAvatarUrl?: string;
  startedAt: string;
  lastPingAt: string;
  status: 'active' | 'completed' | 'timeout' | 'flagged';
  cameraActive: boolean;
  latestFrameUrl?: string;
  framesCount: number;
  tabSwitchesCount: number;
  warningsSent: ProctorWarning[];
  questionsAnswered: number;
  totalQuestions: number;
  timeRemainingSeconds: number;
  isFlagged?: boolean;
  flagReason?: string;
}

export interface DbAttempt {
  attemptId: string;
  competitionId: string;
  studentId: string;
  answers: Record<string, string>;
  startedAt: string;
  submittedAt?: string;
  status: 'in-progress' | 'submitted' | 'completed' | 'timeout';
  score: number;
  totalMarks: number;
  competitionTitle?: string;
  studentName?: string;
  duration?: number; // In minutes
  hasTimeLimit?: boolean;
}

export interface BaseUser {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  role: PortalRole;
  createdAt: string;
  status: 'active' | 'inactive' | 'suspended';
}

export interface AdminUser extends BaseUser {
  role: 'admin';
  department: string;
  staffId: string;
  username?: string;
  initialPassword?: string;
  assignedCompetitionsCount: number;
  phone?: string;
  adminType?: 'general' | 'subject_admin';
  assignedSubject?: string;
  assignedSubjects?: string[];
  assignedGrades?: string[];
}

export interface StudentUser extends BaseUser {
  role: 'student';
  studentId: string;
  fullName?: string;
  username?: string;
  institution: string;
  school?: string;
  gradeLevel: string;
  grade?: string;
  district?: string;
  address?: string;
  dateOfBirth?: string;
  competitionsEnrolled: number;
  awardsCount: number;
  phone?: string;
  guardianName?: string;
  bio?: string;
  referralCode?: string;
  referredBy?: string;
  referralPoints?: number;
  totalReferrals?: number;
  sharesCount?: number;
  redeemedPerks?: string[];
  initialPassword?: string;
  lastSpinDate?: string;
  curriculumPathId?: 'primary_early' | 'primary_late' | 'junior' | 'senior' | 'advanced' | 'career_competitive';
  curriculumPathTitle?: string;
  enrolledSubjects?: string[];
  whatsappOptIn?: boolean;
  whatsappFrequency?: 'instant' | 'daily_summary' | 'weekly_digest';
}

export interface ReferralPerk {
  id: string;
  title: string;
  titleTa: string;
  titleSi: string;
  pointsCost: number;
  description: string;
  descriptionTa: string;
  descriptionSi: string;
  icon: string;
  category: 'entry_waiver' | 'certificate' | 'badge' | 'perk';
}

export type AnnouncementCategory =
  | 'points_referral'
  | 'competition'
  | 'award'
  | 'general'
  | 'urgent';

export interface DbAnnouncement {
  id: string;
  title: string;
  titleTa?: string;
  titleSi?: string;
  content: string;
  contentTa?: string;
  contentSi?: string;
  category: AnnouncementCategory;
  targetAudience: 'all' | 'students' | 'admins';
  targetGrade?: string;
  pointsReward?: number;
  badgeText?: string;
  badgeTextTa?: string;
  actionUrl?: string; // 'referral' | 'competitions' | 'results' | etc.
  actionLabel?: string;
  actionLabelTa?: string;
  isPinned?: boolean;
  publishedAt: string;
  publishedBy: string;
  authorName: string;
  expiresAt?: string;
}

export interface SuperAdminUser extends BaseUser {
  role: 'super_admin';
  title: string;
  systemPermissions: string[];
}

export type CompetitionCategory = 
  | 'Mathematics'
  | 'Science'
  | 'English'
  | 'Tamil'
  | 'General Knowledge'
  | 'IQ & Logic'
  | 'Informatics & AI' 
  | 'Science & STEM' 
  | 'Creative Writing' 
  | 'Business & Debate' 
  | 'Engineering & Robotics'
  | string;

export type CompetitionStatus = 
  | 'Draft' 
  | 'Published' 
  | 'Registration Open' 
  | 'Ongoing' 
  | 'Completed' 
  | 'Closed'
  | 'Pending Approval'
  | 'Rejected'
  | 'draft' 
  | 'upcoming' 
  | 'ongoing' 
  | 'evaluation' 
  | 'completed';

export interface Competition {
  id: string;
  title: string;
  code?: string;
  category: CompetitionCategory;
  description: string;
  competitionType?: 'Quiz' | 'Exam' | 'Competition' | 'Island Quest' | 'Edu Arena' | 'District Quiz' | string;
  grade?: string;
  language?: 'English' | 'Tamil' | 'Sinhala' | string;
  duration?: number; // In minutes (0 when hasTimeLimit is false)
  hasTimeLimit?: boolean; // false = untimed / no time limit; defaults to true
  scheduleMode?: 'scheduled' | 'open'; // 'open' = available anytime without start/end locks
  entryType?: 'Free' | 'Paid';
  entryFee?: number; // In LKR when paid
  prizesEnabled?: boolean;
  prizeDetails?: CompetitionPrizeDetails;
  registrationStart?: string;
  registrationEnd?: string;
  competitionStart?: string;
  competitionEnd?: string;
  competitionStartTime?: string;
  competitionEndTime?: string;
  status: CompetitionStatus;
  questions?: QuestionItem[];
  questionsCount?: number;
  totalMarks?: number;
  participants?: CompetitionParticipant[];
  registrationDeadline?: string;
  startDate?: string;
  endDate?: string;
  maxParticipants?: number;
  enrolledCount: number;
  leadAdminId?: string;
  leadAdminName?: string;
  eligibility?: string;
  prizePool?: string;
  evaluationMode?: 'Automated' | 'Manual Panel' | 'Hybrid';
  requireCameraVerification?: boolean;
  requireVideoVerification?: boolean;
  membershipRequired?: boolean;
  roundsCount?: number;
  createdAt?: string;
  district?: string;
  districtId?: string;
  province?: string;
  scope?: 'all_island' | 'district' | 'province';
  gamingMode?: StudyGamingMode;
  // Sri Lankan Curriculum & Examination Alignment Metadata
  examCategory?: 'school_syllabus' | 'competitive_exam' | 'public_service';
  curriculumVersion?: string;
  curriculumSource?: 'e_thaksalawa' | 'nie' | 'gazette' | 'custom_upload';
  term?: string;
  unitTopic?: string;
  learningOutcome?: string;
  gazetteNumber?: string;
  gazetteDate?: string;
  referenceDocumentName?: string;
  referenceTextSnippet?: string;
  // Super Admin Approval & AI Generation Metadata
  approvalStatus?: 'pending_approval' | 'approved' | 'rejected';
  approvalComment?: string;
  approvedBy?: string;
  approvedByName?: string;
  approvedAt?: string;
  isAiGenerated?: boolean;
  aiMode?: 'quiz' | 'exam' | 'competition' | 'island_quest' | 'edu_arena' | 'district_quiz' | 'sri_lankan_public_exam';
}

export interface CompetitionResult {
  id: string;
  competitionId: string;
  competitionTitle: string;
  studentId: string;
  studentName: string;
  studentInstitution: string;
  score: number;
  maxScore: number;
  totalMarks?: number;
  percentage?: number;
  accuracy?: number;
  timeTakenSeconds?: number;
  rank: number;
  percentile: number;
  award: 'Grand Champion' | 'Gold Medal' | 'Silver Medal' | 'Bronze Medal' | 'Honorary Mention' | 'Participation' | string;
  prizeStatus?: string;
  publishStatus: 'draft' | 'under_review' | 'published';
  publishedAt?: string;
  submittedAt?: string;
  feedback?: string;
  certificateId: string;
}

export interface SystemAuditLog {
  id: string;
  actorName: string;
  actorRole: string;
  action: string;
  target: string;
  timestamp: string;
  ipAddress: string;
}

export interface MembershipSettings {
  enabled: boolean;
  monthlyFeeLkr: number;
  durationDays: number;
  accessRulesNote?: string;
}

export interface PlatformSettings {
  academicYear: string;
  platformName: string;
  publicAppUrl?: string;
  supportEmail: string;
  supportPhone?: string;
  whatsappPhone?: string;
  whatsappChannelUrl?: string;
  facebookPageUrl?: string;
  allowStudentRegistration: boolean;
  competitionApprovalWorkflow: 'strict' | 'relaxed';
  maintenanceMode: boolean;
  maxUploadSizeMb: number;
  paymentSettings?: PaymentGatewayConfig;
  membershipSettings?: MembershipSettings;
  enableDailySpinWheel?: boolean; // Super Admin On/Off control for Daily Spin & Win wheel
  enableSubjectAlerts?: boolean; // Super Admin On/Off control for Subject Publication Alerts Banner
  enableDeadlineAlerts?: boolean; // Super Admin On/Off control for Student Deadlines & Push Alerts Banner
  enableStudyGamesCard?: boolean; // Super Admin On/Off control for Daily Study Games & Focus Lounge
  enableAiTimetableCard?: boolean; // Super Admin On/Off control for Gemini AI Study Timetable widget
  enableSmartDailyTips?: boolean; // Super Admin On/Off control for Smart Daily Tips & Exam Tricks card
  enableOfflineMaterialsCard?: boolean; // Super Admin On/Off control for Offline Study Materials & Downloads
  enableReferralCard?: boolean; // Super Admin On/Off control for Referral & Share Points card
  enableEduArenaCard?: boolean; // Super Admin On/Off control for HNC Edu-Arena Island Quest hero card
  enableLeaderboardsCard?: boolean; // Super Admin On/Off control for All Leaderboards Hub promo card
  enableAchievementsCard?: boolean; // Super Admin On/Off control for Student Achievements & Badges
  enableNextCompetitionCountdown?: boolean; // Super Admin On/Off control for Next Enrolled Competition Countdown
  enableToastPreviewDeck?: boolean; // Super Admin On/Off control for Live Toast notification status deck
}

export type MembershipStatus = 'inactive' | 'pending' | 'active' | 'expiring_soon' | 'expired';

export interface MembershipHistoryItem {
  id: string;
  startDate: string;
  expiryDate: string;
  amount: number;
  paymentReference?: string;
  approvedAt: string;
}

export interface DbMembership {
  id: string;
  studentId: string;
  studentName?: string;
  studentEmail?: string;
  status: MembershipStatus;
  planName?: string;
  monthlyFee: number;
  startDate?: string;
  expiryDate?: string;
  paymentStatus: 'pending' | 'active' | 'expired' | 'unpaid' | 'rejected';
  paymentReference?: string;
  createdAt: string;
  updatedAt: string;
  history?: MembershipHistoryItem[];
}

export interface DbMembershipPayment {
  id: string;
  studentId: string;
  studentName?: string;
  studentEmail?: string;
  amount: number;
  paymentReference: string;
  paymentMethod?: string;
  slipUrl?: string;
  slipName?: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
  membershipPeriodDays?: number;
  notes?: string;
}

export interface AdMenuItem {
  name: string;
  price: string;
  description?: string;
}

export interface DbAdvertisement {
  id: string;
  brandName: string;
  title: string;
  tagline?: string;
  description: string;
  badgeText?: string;
  category?: string;
  mediaType?: 'image' | 'video';
  imageUrl?: string;
  galleryImages?: string[];
  videoUrl?: string;
  promoCode?: string;
  discountPercentage?: number;
  actionButtonText?: string;
  actionUrl?: string;
  menuItems?: AdMenuItem[];
  targetAudience: 'all' | 'students' | 'admins';
  status: 'active' | 'inactive';
  priority?: number;
  startDate?: string;
  endDate?: string;
  createdAt: string;
  updatedAt?: string;
  createdBy?: {
    uid: string;
    name: string;
    role: string;
  };
  clicksCount?: number;
}

export type FeedbackCategory =
  | 'competition'
  | 'island_quest'
  | 'platform'
  | 'questions'
  | 'suggestion';

export interface DbStudentFeedback {
  id: string;
  studentId: string;
  studentName: string;
  studentEmail?: string;
  studentSchool?: string;
  studentGrade?: string;
  district?: string;
  category: FeedbackCategory;
  rating: number; // 1 to 5
  subject: string;
  message: string;
  status: 'pending' | 'reviewed' | 'resolved';
  adminResponse?: string;
  adminRepliedBy?: string;
  createdAt: string;
  repliedAt?: string;
}

export interface SubjectNotificationAlert {
  id: string;
  competitionId: string;
  competitionTitle: string;
  competitionType: 'Quiz' | 'Exam' | 'Competition' | string;
  subject: string;
  grade: string;
  publishedAt: string;
  read: boolean;
  entryType?: 'Free' | 'Paid';
  entryFee?: number;
  duration?: number;
  hasTimeLimit?: boolean;
  scheduleMode?: 'scheduled' | 'open';
  code?: string;
}

export interface PushNotificationPreferenceSettings {
  enabled: boolean;
  soundEnabled: boolean;
  permission: NotificationPermission | 'unsupported';
  enrolledSubjectsOnly: boolean;
  lastNotifiedCompIds: string[];
}

export type StudentToastType = 'competition' | 'result' | 'info';

export interface StudentToastNotification {
  id: string;
  type: StudentToastType;
  title: string;
  titleTa?: string;
  titleSi?: string;
  message: string;
  messageTa?: string;
  messageSi?: string;
  timestamp: number;
  durationMs?: number;
  meta?: {
    competitionId?: string;
    competitionTitle?: string;
    grade?: string;
    subject?: string;
    entryType?: 'Free' | 'Paid' | string;
    entryFee?: number;
    score?: number;
    totalMarks?: number;
    percentage?: number;
    rank?: number;
    award?: string;
    linkTab?: string;
    scrollToId?: string;
    cachedResources?: Array<{
      id: string;
      title: string;
      subject: string;
      fileType: string;
      sizeLabel?: string;
    }>;
  };
  actionLabel?: string;
  actionLabelTa?: string;
  actionLabelSi?: string;
}


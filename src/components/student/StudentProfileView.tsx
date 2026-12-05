import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from '../../lib/firebase';
import {
  User,
  School,
  Mail,
  Phone,
  Trophy,
  CheckCircle2,
  Medal,
  Award,
  Gift,
  Coins,
  Copy,
  Check,
  Shield,
  Clock,
  Sparkles,
  Lock,
  ShieldCheck,
  MapPin,
  Calendar,
  GraduationCap,
  Camera,
  Upload,
  X,
  Trash2,
  Image as ImageIcon,
  MessageCircle,
  Share2,
  ExternalLink,
  Pencil,
  Save,
  Bell,
  Volume2,
  VolumeX,
  BookOpen,
  Settings,
  Globe,
} from 'lucide-react';
import { StudentMembershipModal } from './StudentMembershipModal';
import { StudentAchievements } from './StudentAchievements';
import { EnrolledSubjectsModal } from './EnrolledSubjectsModal';
import { WhatsappSmsAlertModal } from './WhatsappSmsAlertModal';
import {
  getStoredWhatsappSmsSettings,
  saveWhatsappSmsSettings,
  formatDisplayPhoneNumber,
  dispatchWhatsappBusinessGateway,
  formatResultsPublishedMessage,
  NotificationFrequency,
  NOTIFICATION_FREQUENCY_OPTIONS,
  WhatsappSmsSettings,
} from '../../utils/whatsappSmsNotificationService';
import { SavePulseIndicator, SaveStatus } from '../common/SavePulseIndicator';
import { SRI_LANKA_25_DISTRICTS } from '../../data/sriLankaDistricts';
import { detectStudentCurriculumPath, AVAILABLE_GRADES, formatGradeLabel } from '../../lib/gradeUtils';
import {
  getStoredSubjectPushSettings,
  saveSubjectPushSettings,
  requestSubjectPushPermission,
  sendSubjectPublicationBrowserPush,
  playSubjectPublicationChime,
  SRI_LANKAN_ACADEMIC_SUBJECTS,
} from '../../utils/subjectNotificationUtils';
import { buildBrandedShareUrl } from '../../utils/shareLinks';

export const StudentProfileView: React.FC = () => {
  const {
    currentStudent,
    updateStudentProfile,
    studentEnrolledSubjects,
    competitions,
    setStudentNav,
    language,
    currentMembership,
    membershipSettings,
    settings,
  } = useApp();
  const [showMembershipModal, setShowMembershipModal] = useState(false);
  const [showAvatarModal, setShowAvatarModal] = useState(false);
  const [showSubjectsModal, setShowSubjectsModal] = useState(false);
  const [showWhatsappModal, setShowWhatsappModal] = useState(false);
  const [whatsappSettings, setWhatsappSettings] = useState(getStoredWhatsappSmsSettings);
  const [waToast, setWaToast] = useState<string | null>(null);
  const [testWhatsappUrl, setTestWhatsappUrl] = useState<string | null>(null);
  const [isSendingWaTest, setIsSendingWaTest] = useState(false);

  // Sync whatsappSettings with student's whatsappOptIn & frequency if present in profile
  React.useEffect(() => {
    let needsUpdate = false;
    const partial: Partial<WhatsappSmsSettings> = {};
    if (
      currentStudent.whatsappOptIn !== undefined &&
      currentStudent.whatsappOptIn !== whatsappSettings.enableWhatsappAlerts
    ) {
      partial.enableWhatsappAlerts = currentStudent.whatsappOptIn;
      needsUpdate = true;
    }
    if (
      currentStudent.whatsappFrequency &&
      currentStudent.whatsappFrequency !== whatsappSettings.notificationFrequency
    ) {
      partial.notificationFrequency = currentStudent.whatsappFrequency;
      needsUpdate = true;
    }
    if (needsUpdate) {
      const updated = saveWhatsappSmsSettings(partial);
      setWhatsappSettings(updated);
    }
  }, [currentStudent.whatsappOptIn, currentStudent.whatsappFrequency]);

  const handleUpdateFrequency = async (freq: NotificationFrequency) => {
    const updated = saveWhatsappSmsSettings({ notificationFrequency: freq });
    setWhatsappSettings(updated);
    try {
      if (updateStudentProfile) {
        await updateStudentProfile({ whatsappFrequency: freq });
      }
    } catch (e) {
      console.warn('Frequency profile sync note:', e);
    }

    const matched = NOTIFICATION_FREQUENCY_OPTIONS.find((o) => o.id === freq);
    const label = matched
      ? (language === 'ta' ? matched.labelTa : language === 'si' ? matched.labelSi : matched.labelEn)
      : freq;

    setWaToast(
      language === 'ta'
        ? `✅ அறிவிப்பு இடைவெளி மாற்றப்பட்டது: ${label}`
        : language === 'si'
        ? `✅ දැනුම්දීම් සංඛ්‍යාතය යාවත්කාලීන විය: ${label}`
        : `✅ Notification frequency updated to: ${label}`
    );
    setTimeout(() => setWaToast(null), 3500);
  };

  const handleToggleWhatsappOptIn = async (enabled: boolean) => {
    const updated = saveWhatsappSmsSettings({ enableWhatsappAlerts: enabled });
    setWhatsappSettings(updated);
    try {
      if (updateStudentProfile) {
        await updateStudentProfile({ whatsappOptIn: enabled });
      }
    } catch (e) {
      console.warn('Opt-in profile sync note:', e);
    }
    setWaToast(
      enabled
        ? (language === 'ta'
            ? '✅ WhatsApp அறிவிப்புகளுக்கு அனுமதி வழங்கப்பட்டது'
            : language === 'si'
            ? '✅ WhatsApp දැනුම්දීම් සක්‍රීය කරන ලදී'
            : '✅ Opted-in for WhatsApp automated updates!')
        : (language === 'ta'
            ? '⏸️ WhatsApp அறிவிப்புகள் இடைநிறுத்தப்பட்டன'
            : language === 'si'
            ? '⏸️ WhatsApp දැනුම්දීම් අක්‍රීය කරන ලදී'
            : '⏸️ Opted-out from WhatsApp updates')
    );
    setTimeout(() => setWaToast(null), 3500);
  };

  const handleToggleWhatsappOption = (
    key: 'notifyResultsPublished' | 'notifyAnnouncements' | 'notify15MinBeforeExam',
    value: boolean
  ) => {
    const updated = saveWhatsappSmsSettings({ [key]: value });
    setWhatsappSettings(updated);
    setWaToast(
      language === 'ta'
        ? '✅ விருப்பத்தேர்வு சேமிக்கப்பட்டது'
        : language === 'si'
        ? '✅ සැකසුම සුරැකිණි'
        : '✅ Preference saved successfully'
    );
    setTimeout(() => setWaToast(null), 2500);
  };

  const handleSendTestWhatsappNotification = async () => {
    const targetPhone = currentStudent.phone || whatsappSettings.whatsappNumber;
    if (!targetPhone) {
      setWaToast(
        language === 'ta'
          ? '⚠️ முதலில் உங்கள் WhatsApp தொலைபேசி இலக்கத்தை உள்ளிடுக'
          : language === 'si'
          ? '⚠️ කරුණාකර පළමුව ඔබගේ WhatsApp අංකය ඇතුළත් කරන්න'
          : '⚠️ Please register your WhatsApp phone number first'
      );
      setTimeout(() => setWaToast(null), 3500);
      setShowWhatsappModal(true);
      return;
    }
    setIsSendingWaTest(true);
    try {
      const msg = formatResultsPublishedMessage(
        competitions[0]?.title || 'National Science & Mathematics Challenge 2026',
        currentStudent.name || 'Student Candidate',
        92,
        100,
        1,
        'Gold Medal of Excellence',
        language
      );
      const res = await dispatchWhatsappBusinessGateway(targetPhone, msg, {
        studentId: currentStudent.studentId || currentStudent.id,
        studentName: currentStudent.name || 'Student Candidate',
        triggerType: 'manual_test',
        competitionId: competitions[0]?.id || 'comp-test',
        competitionTitle: competitions[0]?.title || 'National Challenge',
      });
      if (res.success && res.whatsappUrl) {
        setTestWhatsappUrl(res.whatsappUrl);
        try {
          window.open(res.whatsappUrl, '_blank', 'noopener,noreferrer');
        } catch {
          // Ignore popup blocker exception
        }
      }
      setWaToast(
        language === 'ta'
          ? '📲 சோதனை அறிவிப்பு தயார்! கீழே உள்ள பட்டனை கிளிக் செய்து WhatsApp திறக்கலாம்.'
          : language === 'si'
          ? '📲 පරීක්ෂණ දැනුම්දීම සූදානම්! WhatsApp විවෘත කිරීමට පහත ක්ලික් කරන්න.'
          : '📲 Test notification ready! Click the button below to open WhatsApp Web.'
      );
    } catch {
      setWaToast(
        language === 'ta'
          ? 'சோதனை அறிவிப்பை அனுப்ப முடியவில்லை'
          : language === 'si'
          ? 'පරීක්ෂණ දැනුම්දීම යැවීමට නොහැකි විය'
          : 'Failed to dispatch test notification'
      );
    } finally {
      setIsSendingWaTest(false);
      setTimeout(() => {
        setWaToast(null);
      }, 12000);
    }
  };
  const [copiedCode, setCopiedCode] = useState(false);
  const [avatarToast, setAvatarToast] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [localAvatar, setLocalAvatar] = useState<string>(() => currentStudent.avatarUrl || '');
  const [pushSettings, setPushSettings] = useState(getStoredSubjectPushSettings);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  // Real-time save status for student profile changes
  const [profileSaveStatus, setProfileSaveStatus] = useState<SaveStatus>('saved');
  const [profileLastSavedAt, setProfileLastSavedAt] = useState<Date | null>(() => new Date());

  // Personal contact details edit state
  const [isEditingPersonal, setIsEditingPersonal] = useState(false);
  const [personalForm, setPersonalForm] = useState({
    phone: currentStudent.phone || '',
    district: currentStudent.district || '',
    address: currentStudent.address || '',
    bio: currentStudent.bio || '',
  });

  React.useEffect(() => {
    setPersonalForm({
      phone: currentStudent.phone || '',
      district: currentStudent.district || '',
      address: currentStudent.address || '',
      bio: currentStudent.bio || '',
    });
  }, [currentStudent.phone, currentStudent.district, currentStudent.address, currentStudent.bio]);

  React.useEffect(() => {
    if (currentStudent.avatarUrl) {
      setLocalAvatar(currentStudent.avatarUrl);
    }
  }, [currentStudent.avatarUrl]);

  // Grade edit & curriculum path adaptation state
  const [isEditingGrade, setIsEditingGrade] = useState(false);
  const [selectedNewGrade, setSelectedNewGrade] = useState(currentStudent.gradeLevel || 'Grade 11 (O/L)');
  const [isSavingGrade, setIsSavingGrade] = useState(false);
  const [gradeSaveToast, setGradeSaveToast] = useState<string | null>(null);

  React.useEffect(() => {
    if (currentStudent.gradeLevel) {
      setSelectedNewGrade(currentStudent.gradeLevel);
    }
  }, [currentStudent.gradeLevel]);

  const handleSaveGrade = async () => {
    if (!selectedNewGrade || selectedNewGrade.trim() === (currentStudent.gradeLevel || '').trim()) {
      setIsEditingGrade(false);
      return;
    }
    setIsSavingGrade(true);
    setProfileSaveStatus('saving');
    try {
      await updateStudentProfile({ gradeLevel: selectedNewGrade.trim() });
      setProfileLastSavedAt(new Date());
      setProfileSaveStatus('saved');
      setIsEditingGrade(false);
      const newPath = detectStudentCurriculumPath(selectedNewGrade);
      setGradeSaveToast(
        language === 'ta'
          ? `வகுப்பு ${selectedNewGrade} ஆக வெற்றிகரமாக புதுப்பிக்கப்பட்டது! "${newPath.titleTa}" பாடத்திட்டப் பாதை செயல்படுத்தப்பட்டுள்ளது.`
          : language === 'si'
          ? `ශ්‍රේණිය ${selectedNewGrade} ලෙස සාර්ථකව යාවත්කාලීන විය! "${newPath.titleSi}" විෂයමාලා මාර්ගය සක්‍රීය කර ඇත.`
          : `Grade updated to ${selectedNewGrade}! "${newPath.titleEn}" path activated.`
      );
      setTimeout(() => setGradeSaveToast(null), 5000);
    } catch (err) {
      console.error('Failed to update student grade:', err);
      setProfileSaveStatus('idle');
    } finally {
      setIsSavingGrade(false);
    }
  };

  const activeAvatar = localAvatar || currentStudent.avatarUrl || '';

  const presetAvatars = ['👦', '👧', '👨‍🎓', '👩‍🎓', '🎓', '🚀', '🔬', '🏆', '🌟', '📚', '🤖', '🎨', '🧠', '🎖️', '🥇', '👑'];

  /**
   * Resizes and compresses any image (including large smartphone photos) to a clean 256x256 square JPEG (~15-25KB)
   * Resilient fallback guarantees it never fails or rejects on valid image files.
   */
  const compressImageToAvatar = (file: File): Promise<string> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onerror = () => {
        resolve('');
      };
      reader.onload = (evt) => {
        const rawResult = (evt.target?.result as string) || '';
        if (!rawResult) {
          resolve('');
          return;
        }

        const img = new Image();
        img.onerror = () => {
          // If canvas decoder fails on mobile format, return raw result directly
          resolve(rawResult);
        };
        img.onload = () => {
          try {
            const canvas = document.createElement('canvas');
            const targetDimension = 256;
            canvas.width = targetDimension;
            canvas.height = targetDimension;

            const ctx = canvas.getContext('2d');
            if (!ctx) {
              resolve(rawResult);
              return;
            }

            // Center crop square to preserve facial aspect ratio
            const minSide = Math.min(img.width, img.height);
            const startX = (img.width - minSide) / 2;
            const startY = (img.height - minSide) / 2;

            ctx.drawImage(img, startX, startY, minSide, minSide, 0, 0, targetDimension, targetDimension);
            const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.82);
            resolve(compressedDataUrl || rawResult);
          } catch {
            resolve(rawResult);
          }
        };
        img.src = rawResult;
      };
      reader.readAsDataURL(file);
    });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);

    try {
      // Step 1: Immediately compress file on client to crisp 256x256 square (~15-25 KB)
      const compressedDataUrl = await compressImageToAvatar(file);

      if (!compressedDataUrl) {
        alert(
          language === 'ta'
            ? 'படத்தை வாசிப்பதில் பிழை ஏற்பட்டது.'
            : language === 'si'
            ? 'ඡායාරූප ගොනුව කියවීමට අසමත් විය.'
            : 'Failed to read image file.'
        );
        return;
      }

      // Step 2: Immediate optimistic UI update
      setLocalAvatar(compressedDataUrl);
      setProfileSaveStatus('saving');

      // Step 3: Update student profile in context, localStorage and Firestore immediately
      await updateStudentProfile({ avatarUrl: compressedDataUrl });
      setProfileLastSavedAt(new Date());
      setProfileSaveStatus('saved');

      setShowAvatarModal(false);
      setAvatarToast(
        language === 'ta'
          ? 'சுயவிவரப் படம் வெற்றிகரமாக மாற்றப்பட்டது!'
          : language === 'si'
          ? 'පැතිකඩ ඡායාරූපය සාර්ථකව යාවත්කාලීන විය!'
          : 'Profile picture updated successfully!'
      );
      setTimeout(() => setAvatarToast(null), 3500);

      // Step 4: Background sync to Firebase Storage if available (non-blocking)
      if (storage) {
        try {
          const fileName = `avatars/${currentStudent.id || currentStudent.studentId || 'std'}_${Date.now()}.jpg`;
          const storageRef = ref(storage, fileName);
          const res = await fetch(compressedDataUrl);
          const blob = await res.blob();
          const snapshot = await uploadBytes(storageRef, blob);
          const cloudUrl = await getDownloadURL(snapshot.ref);
          if (cloudUrl) {
            setLocalAvatar(cloudUrl);
            await updateStudentProfile({ avatarUrl: cloudUrl });
            setProfileLastSavedAt(new Date());
            setProfileSaveStatus('saved');
          }
        } catch (storageError) {
          console.warn('Firebase Storage background sync note (local URL active):', storageError);
        }
      }
    } catch (err) {
      console.error('Error uploading profile picture:', err);
      alert(
        language === 'ta'
          ? 'படம் மாற்றுவதில் பிழை ஏற்பட்டது. தயவுசெய்து மீண்டும் முயற்சிக்கவும்.'
          : language === 'si'
          ? 'ඡායාරූපය යාවත්කාලීන කිරීමට අසමත් විය. කරුණාකර නැවත උත්සාහ කරන්න.'
          : 'Failed to update image. Please try again.'
      );
    } finally {
      setIsUploading(false);
      if (e.target) e.target.value = '';
    }
  };

  const handleSelectPreset = async (emoji: string) => {
    setLocalAvatar(emoji);
    setProfileSaveStatus('saving');
    await updateStudentProfile({ avatarUrl: emoji });
    setProfileLastSavedAt(new Date());
    setProfileSaveStatus('saved');
    setShowAvatarModal(false);
    setAvatarToast(
      language === 'ta'
        ? 'சுயவிவர சின்னம் வெற்றிகரமாக மாற்றப்பட்டது!'
        : language === 'si'
        ? 'පැතිකඩ නිරූපකය සාර්ථකව වෙනස් විය!'
        : 'Profile avatar updated successfully!'
    );
    setTimeout(() => setAvatarToast(null), 3000);
  };

  const handleRemoveAvatar = async () => {
    setLocalAvatar('');
    setProfileSaveStatus('saving');
    await updateStudentProfile({ avatarUrl: '' });
    setProfileLastSavedAt(new Date());
    setProfileSaveStatus('saved');
    setShowAvatarModal(false);
    setAvatarToast(
      language === 'ta'
        ? 'சுயவிவரப் படம் அகற்றப்பட்டது.'
        : language === 'si'
        ? 'පැතිකඩ ඡායාරූපය ඉවත් කරන ලදී.'
        : 'Profile picture removed.'
    );
    setTimeout(() => setAvatarToast(null), 3000);
  };

  const handleSavePersonalInfo = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setProfileSaveStatus('saving');
    try {
      await updateStudentProfile({
        phone: personalForm.phone.trim(),
        district: personalForm.district.trim(),
        address: personalForm.address.trim(),
        bio: personalForm.bio.trim(),
      });
      setProfileLastSavedAt(new Date());
      setProfileSaveStatus('saved');
      setIsEditingPersonal(false);
      setAvatarToast(
        language === 'ta'
          ? 'தொடர்பு விபரங்கள் வெற்றிகரமாக சேமிக்கப்பட்டன!'
          : language === 'si'
          ? 'තොරතුරු සාර්ථකව සුරැකිණි!'
          : 'Personal details saved successfully!'
      );
      setTimeout(() => setAvatarToast(null), 3000);
    } catch (err) {
      console.error('Save personal info error:', err);
      setProfileLastSavedAt(new Date());
      setProfileSaveStatus('saved');
    }
  };

  const referralCode =
    currentStudent.referralCode ||
    `HNC-${(currentStudent.studentId || currentStudent.username || 'STUDENT').toUpperCase().replace(/[^A-Z0-9]/g, '')}`;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <User className="w-5 h-5 text-blue-700" />
          <span>
            {language === 'ta'
              ? 'மாணவர் சுயவிவரம்'
              : language === 'si'
              ? 'ශිෂ්‍ය අපේක්ෂක පැතිකඩ'
              : 'Student Candidate Profile'}
          </span>
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          {language === 'ta'
            ? 'அங்கீகரிக்கப்பட்ட கல்வித் தகைமைகள், பாடசாலைப் பதிவு மற்றும் பாதுகாப்பு விபரங்கள்.'
            : language === 'si'
            ? 'තහවුරු කළ අධ්‍යයන සහතික, පාසල් ලියාපදිංචිය සහ ආරක්ෂිත වාර්තා.'
            : 'Verified academic credentials, school registration, and institutional security records.'}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Profile Summary Badge */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-2xs space-y-5 text-center flex flex-col items-center">
          {/* Avatar with Camera Change Button */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFileUpload}
          />
          <div className="relative group cursor-pointer" onClick={() => setShowAvatarModal(true)}>
            <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-blue-700 via-indigo-600 to-blue-500 text-white font-extrabold text-3xl flex items-center justify-center shadow-md overflow-hidden border-4 border-white ring-2 ring-blue-200/80">
              {activeAvatar && (activeAvatar.startsWith('data:') || activeAvatar.startsWith('http')) ? (
                <img src={activeAvatar} alt={currentStudent.name} className="w-full h-full object-cover" />
              ) : activeAvatar ? (
                <span className="text-4xl">{activeAvatar}</span>
              ) : (
                <span>{(String(currentStudent?.name || '').trim() || 'S').charAt(0).toUpperCase()}</span>
              )}
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                fileInputRef.current?.click();
              }}
              title={language === 'ta' ? 'சாதனத்திலிருந்து படம் சேர்க்க' : language === 'si' ? 'ඡායාරූපයක් එක් කරන්න' : 'Choose Photo from Device'}
              className="absolute bottom-0 right-0 p-2 bg-blue-700 hover:bg-blue-800 text-white rounded-full shadow-md border-2 border-white transition transform hover:scale-110"
            >
              <Camera className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-full text-xs font-bold flex items-center gap-1.5 transition"
            >
              <Upload className="w-3.5 h-3.5 text-blue-600" />
              <span>
                {language === 'ta'
                  ? 'படம் பதிவேற்று'
                  : language === 'si'
                  ? 'ඡායාරූපය උඩුගත කරන්න'
                  : 'Upload Photo'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setShowAvatarModal(true)}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-full text-xs font-semibold flex items-center gap-1 transition"
            >
              <span>{language === 'ta' ? 'சின்னங்கள்' : language === 'si' ? 'නිරූපක' : 'Avatars'}</span>
            </button>
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">{currentStudent.name}</h2>
            <p className="text-xs text-blue-700 font-semibold mt-0.5">{currentStudent.institution}</p>
            <p className="text-xs text-slate-500 mt-0.5">{formatGradeLabel(currentStudent.gradeLevel, language)}</p>
          </div>

          <div className="w-full pt-4 border-t border-slate-100 text-left space-y-2.5 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-400">
                {language === 'ta' ? 'அடையாள எண்:' : language === 'si' ? 'අපේක්ෂක හැඳුනුම්පත:' : 'Candidate ID:'}
              </span>
              <span className="font-mono font-bold text-slate-800">{currentStudent.studentId}</span>
            </div>
            {currentStudent.username && (
              <div className="flex justify-between">
                <span className="text-slate-400">
                  {language === 'ta' ? 'பயனர் பெயர்:' : language === 'si' ? 'පරිශීලක නාමය:' : 'Username:'}
                </span>
                <span className="font-mono font-bold text-blue-700">@{currentStudent.username}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-slate-400">
                {language === 'ta' ? 'பதிவுசெய்த போட்டிகள்:' : language === 'si' ? 'ලියාපදිංචි වූ තරඟ:' : 'Contests Enrolled:'}
              </span>
              <span className="font-bold text-slate-800">{currentStudent.competitionsEnrolled}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">
                {language === 'ta' ? 'வென்ற கெளரவங்கள்:' : language === 'si' ? 'දිනාගත් සම්මාන:' : 'Podium Honors:'}
              </span>
              <span className="font-bold text-amber-700">{currentStudent.awardsCount}</span>
            </div>
          </div>

          {/* Referral & Rewards Card */}
          <div className="w-full pt-4 border-t border-slate-100 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Gift className="w-4 h-4 text-amber-500" />
                <span>
                  {language === 'ta'
                    ? 'பரிந்துரை & புள்ளிகள்'
                    : language === 'si'
                    ? 'යොමු කිරීම් සහ ලකුණු'
                    : 'Referral & Points'}
                </span>
              </span>
              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-extrabold">
                {currentStudent.referralPoints ?? 0} {language === 'ta' ? 'புள்ளிகள்' : language === 'si' ? 'ලකුණු' : 'PTS'}
              </span>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 flex items-center justify-between">
              <div className="text-left">
                <div className="text-[10px] text-slate-400 font-semibold uppercase">
                  {language === 'ta' ? 'குறியீடு' : language === 'si' ? 'කේතය' : 'Code'}
                </div>
                <div className="text-xs font-mono font-bold text-slate-800">{referralCode}</div>
              </div>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(referralCode);
                  setCopiedCode(true);
                  setTimeout(() => setCopiedCode(false), 2000);
                }}
                className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-200 rounded text-[11px] font-semibold text-slate-700 flex items-center gap-1 transition"
              >
                {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>
                  {copiedCode
                    ? (language === 'ta' ? 'நகலெடுக்கப்பட்டது' : language === 'si' ? 'පිටපත් විය' : 'Copied')
                    : (language === 'ta' ? 'நகலெடு' : language === 'si' ? 'පිටපත් කරන්න' : 'Copy')}
                </span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setStudentNav('Referral & Points')}
              className="w-full py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition"
            >
              <Coins className="w-3.5 h-3.5 text-amber-300" />
              <span>
                {language === 'ta'
                  ? 'வெகுமதிகள் தளம்'
                  : language === 'si'
                  ? 'ත්‍යාග මධ්‍යස්ථානය'
                  : 'Open Rewards Hub'}
              </span>
            </button>
          </div>

          {/* Monthly Membership Section */}
          <div className="w-full pt-4 border-t border-slate-100 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-indigo-600" />
                <span>
                  {language === 'ta'
                    ? 'மாதாந்த அங்கத்துவம்'
                    : language === 'si'
                    ? 'මාසික සාමාජිකත්වය'
                    : 'Monthly Membership'}
                </span>
              </span>
              {(!currentMembership || currentMembership.status === 'inactive') && (
                <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold">
                  {language === 'ta' ? 'செயலற்றது' : language === 'si' ? 'අක්‍රීයයි' : 'Inactive'}
                </span>
              )}
              {currentMembership?.status === 'active' && (
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                  {language === 'ta' ? 'அங்கத்துவம் செயலில்' : language === 'si' ? 'සාමාජිකත්වය සක්‍රීයයි' : 'Membership Active'}
                </span>
              )}
              {currentMembership?.status === 'expiring_soon' && (
                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                  {language === 'ta' ? 'விரைவில் காலாவதியாகும்' : language === 'si' ? 'ඉක්මනින් කල් ඉකුත් වේ' : 'Expiring Soon'}
                </span>
              )}
              {currentMembership?.status === 'expired' && (
                <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] font-bold">
                  {language === 'ta' ? 'காலாவதியானது' : language === 'si' ? 'කල් ඉකුත් විය' : 'Membership Expired'}
                </span>
              )}
              {currentMembership?.status === 'pending' && (
                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                  {language === 'ta' ? 'சரிபார்ப்பில்' : language === 'si' ? 'ගෙවීම පොරොත්තුවෙන්' : 'Payment Pending'}
                </span>
              )}
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs space-y-2 text-left">
              <div className="flex justify-between">
                <span className="text-slate-400">
                  {language === 'ta' ? 'மாதாந்த கட்டணம்:' : language === 'si' ? 'මාසික ගාස්තුව:' : 'Monthly Fee:'}
                </span>
                <span className="font-bold text-slate-900">
                  {(membershipSettings.monthlyFeeLkr || 1500).toLocaleString()} LKR
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">
                  {language === 'ta' ? 'தொடங்கிய திகதி:' : language === 'si' ? 'ආරම්භ කළ දිනය:' : 'Started On:'}
                </span>
                <span className="font-semibold text-slate-700">
                  {currentMembership?.startDate ? new Date(currentMembership.startDate).toLocaleDateString() : '—'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">
                  {language === 'ta' ? 'செல்லுபடியாகும் வரை:' : language === 'si' ? 'සක්‍රීය කාලය:' : 'Active Until:'}
                </span>
                <span className="font-bold text-indigo-900">
                  {currentMembership?.expiryDate ? new Date(currentMembership.expiryDate).toLocaleDateString() : '—'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">
                  {language === 'ta' ? 'கட்டண நிலை:' : language === 'si' ? 'ගෙවීම් තත්ත්වය:' : 'Payment Status:'}
                </span>
                <span className="font-semibold text-slate-700 capitalize">
                  {(() => {
                    const st = (currentMembership?.paymentStatus || 'unpaid') as string;
                    if (language === 'ta') {
                      return st === 'paid' || st === 'verified' || st === 'active' ? 'செலுத்தப்பட்டது' : st === 'pending' ? 'பரிசீலனையில்' : 'செலுத்தப்படவில்லை';
                    }
                    if (language === 'si') {
                      return st === 'paid' || st === 'verified' || st === 'active' ? 'ගෙවන ලදී' : st === 'pending' ? 'පොරොත්තුවෙන්' : 'නොගෙවූ';
                    }
                    return st;
                  })()}
                </span>
              </div>
              {currentMembership?.expiryDate && currentMembership.status === 'active' && (
                <div className="pt-1 text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>
                    {language === 'ta'
                      ? `செல்லுபடியாகும் காலம்: ${new Date(currentMembership.expiryDate).toLocaleDateString()}`
                      : language === 'si'
                      ? `වලංගු කාලය: ${new Date(currentMembership.expiryDate).toLocaleDateString()}`
                      : `Valid Until: ${new Date(currentMembership.expiryDate).toLocaleDateString()}`}
                  </span>
                </div>
              )}
            </div>

            {/* Action buttons */}
            {(!currentMembership || currentMembership.status === 'inactive') && (
              <button
                type="button"
                id="btn-activate-membership"
                onClick={() => setShowMembershipModal(true)}
                className="w-full py-2 bg-indigo-700 hover:bg-indigo-800 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>
                  {language === 'ta'
                    ? 'அங்கத்துவத்தை இயக்கவும்'
                    : language === 'si'
                    ? 'සාමාජිකත්වය සක්‍රීය කරන්න'
                    : 'Activate Membership'}
                </span>
              </button>
            )}

            {currentMembership?.status === 'expired' && (
              <button
                type="button"
                id="btn-renew-membership"
                onClick={() => setShowMembershipModal(true)}
                className="w-full py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition"
              >
                <Clock className="w-3.5 h-3.5" />
                <span>
                  {language === 'ta'
                    ? 'அங்கத்துவத்தைப் புதுப்பிக்கவும்'
                    : language === 'si'
                    ? 'සාමාජිකත්වය අලුත් කරන්න'
                    : 'Renew Membership'}
                </span>
              </button>
            )}

            {currentMembership?.status === 'expiring_soon' && (
              <button
                type="button"
                onClick={() => setShowMembershipModal(true)}
                className="w-full py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition"
              >
                <Clock className="w-3.5 h-3.5" />
                <span>
                  {language === 'ta'
                    ? 'முன்கூட்டியே புதுப்பிக்கவும்'
                    : language === 'si'
                    ? 'සාමාජිකත්වය අලුත් කරන්න'
                    : 'Renew Membership'}
                </span>
              </button>
            )}

            {currentMembership?.status === 'pending' && (
              <div className="p-2 bg-amber-50 border border-amber-200 rounded-lg text-[11px] text-amber-800 font-semibold text-center">
                {language === 'ta'
                  ? 'கட்டணம் சமர்ப்பிக்கப்பட்டது — Super Admin பரிசீலனையில் உள்ளது'
                  : language === 'si'
                  ? 'ගෙවීම ඉදිරිපත් කරන ලදී — Super Admin සමාලෝචනය සිදුවෙමින් පවතී'
                  : 'Payment Submitted — Super Admin Review in Progress'}
              </div>
            )}
          </div>
        </div>

        {/* Right: Protected Academic Dossier (Read-Only & Secure) */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6 shadow-2xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>
                  {language === 'ta'
                    ? 'அங்கீகரிக்கப்பட்ட கல்விப் பதிவு விபரங்கள்'
                    : language === 'si'
                    ? 'තහවුරු කළ අපේක්ෂක අධ්‍යයන ලියාපදිංචි විස්තර'
                    : 'Verified Academic Registration Record'}
                </span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {language === 'ta'
                  ? 'பாதுகாக்கப்பட்ட உத்தியோகபூர்வ கல்வித் தரவுகள் (பரிசீலனைக்கு மட்டும்)'
                  : language === 'si'
                  ? 'සුරක්ෂිත නිල අධ්‍යයන දත්ත (කියවීමට පමණි)'
                  : 'Official student academic profile (protected & immutable)'}
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
              {/* Subtle Real-time Save Pulse Indicator */}
              <SavePulseIndicator
                status={profileSaveStatus}
                lastSavedAt={profileLastSavedAt}
                language={language}
                variant="pill"
                size="xs"
                customLabel={
                  language === 'ta'
                    ? 'சுயவிவரம் சேமிக்கப்பட்டது'
                    : language === 'si'
                    ? 'පැතිකඩ සුරැකිණි'
                    : 'Profile saved'
                }
                customSavingLabel={
                  language === 'ta'
                    ? 'சேமிக்கப்படுகிறது...'
                    : language === 'si'
                    ? 'සුරැකෙමින්...'
                    : 'Saving profile...'
                }
              />

              <button
                type="button"
                onClick={() => setIsEditingPersonal(!isEditingPersonal)}
                className="px-2.5 py-1 rounded-full bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-[11px] font-bold flex items-center gap-1 transition"
              >
                <Pencil className="w-3 h-3 text-blue-600" />
                <span>
                  {isEditingPersonal
                    ? (language === 'ta' ? 'படிவத்தை மூடு' : language === 'si' ? 'පෝරමය වසන්න' : 'Close Form')
                    : (language === 'ta' ? 'தொடர்பு விபரம் திருத்து' : language === 'si' ? 'තොරතුරු සංස්කරණය කරන්න' : 'Edit Contact & Bio')}
                </span>
              </button>

              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-semibold">
                <Lock className="w-3.5 h-3.5 text-slate-500" />
                <span>
                  {language === 'ta'
                    ? 'அடிப்படை பதிவு பூட்டப்பட்டது'
                    : language === 'si'
                    ? 'මූලික වාර්තාව අගුළු දමා ඇත'
                    : 'Core Record Locked'}
                </span>
              </div>
            </div>
          </div>

          {/* Editable Personal Contact & Bio Form */}
          {isEditingPersonal && (
            <form
              onSubmit={handleSavePersonalInfo}
              className="p-4 sm:p-5 rounded-2xl border border-blue-300 bg-gradient-to-br from-blue-50/90 to-indigo-50/70 space-y-4 animate-in fade-in duration-300"
            >
              <div className="flex items-center justify-between border-b border-blue-200/80 pb-3">
                <div className="flex items-center gap-2">
                  <Pencil className="w-4 h-4 text-blue-700" />
                  <h3 className="text-xs sm:text-sm font-bold text-slate-900">
                    {language === 'ta'
                      ? 'தனிப்பட்ட தொடர்பு விபரங்களைத் திருத்தவும்'
                      : language === 'si'
                      ? 'පුද්ගලික සම්බන්ධතා සහ විස්තර සංස්කරණය කරන්න'
                      : 'Edit Personal Contact & Bio'}
                  </h3>
                </div>
                <SavePulseIndicator
                  status={profileSaveStatus}
                  lastSavedAt={profileLastSavedAt}
                  language={language}
                  variant="pill"
                  size="xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-700 block">
                    {language === 'ta' ? 'தொடர்பு தொலைபேசி எண்' : language === 'si' ? 'දුරකථන අංකය' : 'Contact Phone'}
                  </label>
                  <input
                    type="tel"
                    value={personalForm.phone}
                    onChange={(e) => setPersonalForm({ ...personalForm, phone: e.target.value })}
                    placeholder="+94 7X XXX XXXX"
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 font-medium focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-700 block">
                    {language === 'ta' ? 'மாவட்டம்' : language === 'si' ? 'දිස්ත්‍රික්කය' : 'District'}
                  </label>
                  <select
                    value={personalForm.district}
                    onChange={(e) => setPersonalForm({ ...personalForm, district: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 font-medium focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  >
                    <option value="">
                      {language === 'ta'
                        ? '— மாவட்டம் தேர்வு செய்க —'
                        : language === 'si'
                        ? '— දිස්ත්‍රික්කය තෝරන්න —'
                        : '— Select District —'}
                    </option>
                    {SRI_LANKA_25_DISTRICTS.map((d) => (
                      <option key={d.id} value={d.nameEn}>
                        {language === 'ta' ? d.nameTa : language === 'si' ? (d.nameSi || d.nameEn) : d.nameEn}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2 space-y-1">
                  <label className="text-[11px] font-bold text-slate-700 block">
                    {language === 'ta' ? 'வசிப்பிட முகவரி' : language === 'si' ? 'පදිංචි ලිපිනය' : 'Residential Address'}
                  </label>
                  <input
                    type="text"
                    value={personalForm.address}
                    onChange={(e) => setPersonalForm({ ...personalForm, address: e.target.value })}
                    placeholder={
                      language === 'ta'
                        ? 'இல. 12, பிரதான வீதி, நகரம்'
                        : language === 'si'
                        ? 'අංක 12, ප්‍රධාන වීදිය, නගරය'
                        : 'No. 12, Main Street, Town'
                    }
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 font-medium focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>

                <div className="sm:col-span-2 space-y-1">
                  <label className="text-[11px] font-bold text-slate-700 block">
                    {language === 'ta'
                      ? 'சுயகுறிப்பு & கல்விசார் ஆர்வங்கள்'
                      : language === 'si'
                      ? 'අධ්‍යයන විස්තරය සහ උනන්දුව'
                      : 'Academic Bio & Interests'}
                  </label>
                  <textarea
                    rows={2}
                    value={personalForm.bio}
                    onChange={(e) => setPersonalForm({ ...personalForm, bio: e.target.value })}
                    placeholder={
                      language === 'ta'
                        ? 'உங்கள் ஒலிம்பியாட் இலக்குகள் அல்லது விருப்பமான விஞ்ஞானம்/கணித தலைப்புகளைப் பகிருங்கள்...'
                        : language === 'si'
                        ? 'ඔබගේ ඔලිම්පියාඩ් ඉලක්ක හෝ ප්‍රියතම විද්‍යා/ගණිත මාතෘකා සඳහන් කරන්න...'
                        : 'Tell us about your Olympiad goals or favorite science/math topics...'
                    }
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 font-medium focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <SavePulseIndicator
                  status={profileSaveStatus}
                  lastSavedAt={profileLastSavedAt}
                  language={language}
                  size="xs"
                />

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsEditingPersonal(false)}
                    className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-xl text-xs font-semibold transition"
                  >
                    {language === 'ta' ? 'ரத்துசெய்' : language === 'si' ? 'අවලංගු කරන්න' : 'Cancel'}
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 bg-blue-700 hover:bg-blue-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>
                      {language === 'ta'
                        ? 'சேமித்து ஒத்திசைக்கவும்'
                        : language === 'si'
                        ? 'විස්තර සුරකින්න'
                        : 'Save Details'}
                    </span>
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Security & Integrity Banner */}
          <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 flex items-start gap-3 text-xs text-blue-900">
            <ShieldCheck className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <span className="font-bold block">
                {language === 'ta'
                  ? 'பாதுகாப்பு & நம்பகத்தன்மை அறிவிப்பு'
                  : language === 'si'
                  ? 'ආරක්ෂක සහ සත්‍යාපන දැනුම්දීම'
                  : 'Security & Academic Record Lock Notice'}
              </span>
              <p className="text-blue-800 leading-relaxed text-[11px]">
                {language === 'ta'
                  ? 'தேர்வு முடிவுகள், மதிப்பீட்டுச் சான்றிதழ்கள் மற்றும் உத்தியோகபூர்வ தரவரிசைகளின் நம்பகத்தன்மையைப் பாதுகாக்க மாணவர் சுயவிவர மாற்றங்கள் பூட்டப்பட்டுள்ளன. பெயர், வகுப்பு அல்லது பாடசாலையில் திருத்தங்கள் செய்ய கல்வி நிர்வாகத்தை அணுகவும்.'
                  : language === 'si'
                  ? 'තරඟ ප්‍රතිඵල, ඊ-සහතික සහ නිල ශ්‍රේණිගත කිරීම්වල නිරවද්‍යතාවය සහතික කිරීම සඳහා පැතිකඩ තොරතුරු සංස්කරණය අක්‍රිය කර ඇත. කිසියම් නිවැරදි කිරීමක් අවශ්‍ය නම් පරිපාලක අමතන්න.'
                  : 'Candidate profile editing is securely disabled to preserve the authentic integrity of competition rankings, Olympiad scorecards, and verifiable certificates. To request formal corrections to your academic record, contact the Academic Registrar.'}
              </p>
            </div>
          </div>

          {/* Read-Only Academic Details Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/60 space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                {language === 'ta' ? 'முழுப் பெயர்' : language === 'si' ? 'සම්පූර්ණ නම' : 'Full Name'}
              </span>
              <p className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-blue-600" />
                <span>{currentStudent.name}</span>
              </p>
            </div>

            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/60 space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                {language === 'ta' ? 'மாணவர் அடையாள எண்' : language === 'si' ? 'අපේක්ෂක හැඳුනුම්පත' : 'Student Candidate ID'}
              </span>
              <p className="font-mono font-bold text-blue-700 text-sm">{currentStudent.studentId}</p>
            </div>

            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/60 space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                {language === 'ta' ? 'பாடசாலை / கல்வி நிலையம்' : language === 'si' ? 'පාසල / ආයතනය' : 'School / Academy'}
              </span>
              <p className="font-semibold text-slate-800 flex items-center gap-1.5">
                <School className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                <span>{currentStudent.institution}</span>
              </p>
            </div>

            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/60 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  {language === 'ta' ? 'வகுப்பு / தரம்' : language === 'si' ? 'ශ්‍රේණිය' : 'Grade Level'}
                </span>
                <button
                  type="button"
                  onClick={() => setIsEditingGrade(!isEditingGrade)}
                  className="text-[10px] font-extrabold text-blue-600 hover:text-blue-800 underline flex items-center gap-0.5 cursor-pointer"
                >
                  <Pencil className="w-2.5 h-2.5" />
                  <span>
                    {isEditingGrade
                      ? (language === 'ta' ? 'மூடு' : language === 'si' ? 'වසන්න' : 'Close')
                      : (language === 'ta' ? 'மாற்று' : language === 'si' ? 'වෙනස් කරන්න' : 'Change')}
                  </span>
                </button>
              </div>
              <p className="font-bold text-indigo-900 flex items-center gap-1.5">
                <GraduationCap className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                <span>{formatGradeLabel(currentStudent.gradeLevel, language)}</span>
              </p>
            </div>

            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/60 space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                {language === 'ta' ? 'மின்னஞ்சல் முகவரி' : language === 'si' ? 'විද්‍යුත් තැපෑල' : 'Email Address'}
              </span>
              <p className="font-medium text-slate-800 flex items-center gap-1.5 truncate">
                <Mail className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                <span className="truncate">{currentStudent.email}</span>
              </p>
            </div>

            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/60 space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                {language === 'ta' ? 'தொடர்பு எண்' : language === 'si' ? 'දුරකථන අංකය' : 'Contact Phone'}
              </span>
              <p className="font-medium text-slate-800 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                <span>{currentStudent.phone || '—'}</span>
              </p>
            </div>

            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/60 space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                {language === 'ta' ? 'பெற்றோர் / பாதுகாவலர்' : language === 'si' ? 'භාරකරුගේ නම' : 'Guardian / Parent Name'}
              </span>
              <p className="font-semibold text-slate-800">
                {currentStudent.guardianName ||
                  (language === 'ta' ? 'பெற்றோர் / பாதுகாவலர்' : language === 'si' ? 'දෙමාපිය / භාරකරු' : 'Parent / Guardian')}
              </p>
            </div>

            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/60 space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                {language === 'ta' ? 'பிறந்த திகதி' : language === 'si' ? 'උපන් දිනය' : 'Date of Birth'}
              </span>
              <p className="font-semibold text-slate-800 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                <span>{currentStudent.dateOfBirth || '—'}</span>
              </p>
            </div>

            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/60 space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                {language === 'ta' ? 'மாவட்டம்' : language === 'si' ? 'දිස්ත්‍රික්කය' : 'District'}
              </span>
              <p className="font-semibold text-slate-800">
                {(() => {
                  const raw = currentStudent.district;
                  if (!raw) return '—';
                  const match = SRI_LANKA_25_DISTRICTS.find(
                    (d) =>
                      d.nameEn.toLowerCase() === raw.toLowerCase() ||
                      d.nameTa === raw ||
                      d.nameSi === raw ||
                      d.id === raw.toLowerCase()
                  );
                  if (!match) return raw;
                  return language === 'ta' ? match.nameTa : language === 'si' ? (match.nameSi || match.nameEn) : match.nameEn;
                })()}
              </p>
            </div>

            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/60 space-y-1 sm:col-span-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                {language === 'ta' ? 'முகவரி' : language === 'si' ? 'ලිපිනය' : 'Residential Address'}
              </span>
              <p className="font-medium text-slate-800 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>{currentStudent.address || '—'}</span>
              </p>
            </div>

            {currentStudent.bio && (
              <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/60 space-y-1 sm:col-span-2">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  {language === 'ta' ? 'சுயகுறிப்பு & கல்விசார் ஆர்வங்கள்' : language === 'si' ? 'විස්තරය' : 'Academic Bio & Interests'}
                </span>
                <p className="text-slate-700 italic">"{currentStudent.bio}"</p>
              </div>
            )}
          </div>

          {/* Grade Change Feedback Toast */}
          {gradeSaveToast && (
            <div className="p-3 bg-emerald-50 border border-emerald-300 rounded-xl text-xs text-emerald-900 font-bold flex items-center gap-2 animate-in fade-in shadow-xs">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{gradeSaveToast}</span>
            </div>
          )}

          {/* Grade Edit & Curriculum Path Re-mapping Modal/Panel */}
          {isEditingGrade && (
            <div className="p-4 sm:p-5 rounded-2xl border-2 border-indigo-400 bg-gradient-to-br from-indigo-50/90 via-blue-50/70 to-slate-50 space-y-3.5 shadow-sm animate-in fade-in">
              <div className="flex items-center justify-between border-b border-indigo-200 pb-2.5">
                <div className="flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-indigo-700" />
                  <h3 className="text-xs sm:text-sm font-bold text-slate-900">
                    {language === 'ta'
                      ? 'கல்வி வகுப்பு / தரம் புதுப்பித்தல்'
                      : language === 'si'
                      ? 'අධ්‍යයන ශ්‍රේණිය යාවත්කාලීන කරන්න'
                      : 'Update Academic Grade Level'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsEditingGrade(false)}
                  className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-1.5 text-xs">
                <label className="font-bold text-slate-700 block text-[11px]">
                  {language === 'ta'
                    ? 'புதிய வகுப்பைத் தேர்ந்தெடுக்கவும்:'
                    : language === 'si'
                    ? 'නව ශ්‍රේණිය තෝරන්න:'
                    : 'Select New Grade:'}
                </label>
                <select
                  value={selectedNewGrade}
                  onChange={(e) => setSelectedNewGrade(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 font-medium text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                >
                  {AVAILABLE_GRADES.filter(
                    (g) =>
                      !g.toLowerCase().includes('open') &&
                      !g.toLowerCase().includes('all grades') &&
                      !g.toLowerCase().includes('அனைத்து')
                  ).map((g) => (
                    <option key={g} value={g}>
                      {formatGradeLabel(g, language)}
                    </option>
                  ))}
                </select>
              </div>

              {/* Live Preview of Newly Mapped Curriculum Path */}
              {(() => {
                const previewPath = detectStudentCurriculumPath(selectedNewGrade);
                return (
                  <div className="p-3 rounded-xl border border-indigo-200 bg-white/80 space-y-1.5 text-[11px]">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="font-bold text-indigo-900 flex items-center gap-1.5">
                        <span>{previewPath.icon}</span>
                        <span>
                          {language === 'ta'
                            ? previewPath.titleTa
                            : language === 'si'
                            ? previewPath.titleSi
                            : previewPath.titleEn}
                        </span>
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-indigo-600 text-white shadow-2xs">
                        {language === 'ta'
                          ? previewPath.stageBadgeTa
                          : language === 'si'
                          ? previewPath.stageBadgeSi
                          : previewPath.stageBadgeEn}
                      </span>
                    </div>
                    <p className="text-slate-600 leading-snug">
                      {language === 'ta'
                        ? previewPath.descriptionTa
                        : language === 'si'
                        ? previewPath.descriptionSi
                        : previewPath.descriptionEn}
                    </p>
                    <div className="pt-1 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-500 flex-wrap gap-1">
                      <span className="font-semibold text-indigo-700">
                        🎯{' '}
                        {language === 'ta'
                          ? `${previewPath.mcqOptionCount} MCQ தெரிவுகள்`
                          : language === 'si'
                          ? `විකල්ප ${previewPath.mcqOptionCount} ක MCQ ප්‍රමිතිය`
                          : `${previewPath.mcqOptionCount}-Option MCQ Standard`}
                      </span>
                      <span className="text-emerald-700 font-bold">
                        🔒{' '}
                        {language === 'ta'
                          ? 'பொருத்தமற்ற பிற தரங்கள் தானாக மறைக்கப்படும்'
                          : language === 'si'
                          ? 'අදාළ නොවන ශ්‍රේණි ස්වයංක්‍රීයව සැඟවේ'
                          : 'Irrelevant grade tiers automatically hidden'}
                      </span>
                    </div>
                  </div>
                );
              })()}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsEditingGrade(false)}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition"
                >
                  {language === 'ta' ? 'ரத்து செய்' : language === 'si' ? 'අවලංගු කරන්න' : 'Cancel'}
                </button>
                <button
                  type="button"
                  disabled={isSavingGrade || selectedNewGrade === currentStudent.gradeLevel}
                  onClick={handleSaveGrade}
                  className="px-4 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs transition flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  {isSavingGrade ? (
                    <span>{language === 'ta' ? 'சேமிக்கப்படுகிறது...' : language === 'si' ? 'සුරැකෙමින්...' : 'Saving...'}</span>
                  ) : (
                    <>
                      <Save className="w-3.5 h-3.5" />
                      <span>
                        {language === 'ta'
                          ? 'வகுப்பை உறுதிசெய் & சேமி'
                          : language === 'si'
                          ? 'තහවුරු කර සුරකින්න'
                          : 'Confirm & Save Grade'}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* ACTIVE SRI LANKAN SINGLE CURRICULUM PATH SPECIFICATION CARD */}
          {(() => {
            const currentPath = detectStudentCurriculumPath(currentStudent.gradeLevel);
            return (
              <div className="p-4 sm:p-5 rounded-2xl border-2 border-indigo-200 bg-gradient-to-br from-indigo-950 via-slate-900 to-blue-950 text-white space-y-3.5 shadow-md">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-indigo-800/80 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-blue-600 text-white flex items-center justify-center text-xl shadow-md shrink-0 border border-indigo-400/30">
                      {currentPath.icon}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] font-black uppercase tracking-wider bg-amber-400 text-slate-950 px-2 py-0.5 rounded-full shadow-2xs">
                          {language === 'ta'
                            ? 'ஒற்றைப் பாடத்திட்டப் பாதை'
                            : language === 'si'
                            ? 'තනි විෂයමාලා මාර්ගය සක්‍රීයයි'
                            : 'Single Curriculum Path Active'}
                        </span>
                        <span className="text-[11px] font-bold text-indigo-200">
                          {language === 'ta'
                            ? currentPath.stageBadgeTa
                            : language === 'si'
                            ? currentPath.stageBadgeSi
                            : currentPath.stageBadgeEn}
                        </span>
                      </div>
                      <h3 className="text-sm sm:text-base font-extrabold text-white mt-0.5">
                        {language === 'ta'
                          ? currentPath.titleTa
                          : language === 'si'
                          ? currentPath.titleSi
                          : currentPath.titleEn}
                      </h3>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsEditingGrade(true)}
                    className="self-start sm:self-auto px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/20 transition flex items-center gap-1.5 cursor-pointer active:scale-95"
                  >
                    <Pencil className="w-3.5 h-3.5 text-amber-300" />
                    <span>
                      {language === 'ta'
                        ? 'வகுப்பு மாற்றம்'
                        : language === 'si'
                        ? 'ශ්‍රේණිය වෙනස් කරන්න'
                        : 'Change Grade'}
                    </span>
                  </button>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">
                  {language === 'ta'
                    ? currentPath.descriptionTa
                    : language === 'si'
                    ? currentPath.descriptionSi
                    : currentPath.descriptionEn}
                </p>

                {/* Core subjects for this specific single curriculum path */}
                <div className="space-y-1.5 pt-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    {language === 'ta'
                      ? 'முக்கிய பாடப் பிரிவுகள்:'
                      : language === 'si'
                      ? 'ප්‍රධාන විෂය ක්ෂේත්‍ර:'
                      : 'Core Syllabus Subjects:'}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {(language === 'ta'
                      ? currentPath.coreSubjectsTa
                      : language === 'si'
                      ? currentPath.coreSubjectsSi
                      : currentPath.coreSubjectsEn
                    ).map((subj) => (
                      <span
                        key={subj}
                        className="px-2.5 py-1 rounded-lg bg-white/10 border border-white/10 text-slate-200 text-[11px] font-semibold"
                      >
                        {subj}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Rules & Isolation Guarantee */}
                <div className="p-3 rounded-xl bg-white/5 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="text-sm">🎯</span>
                    <span className="text-indigo-200 font-bold">
                      {language === 'ta'
                        ? `${currentPath.mcqOptionCount} MCQ தெரிவுகள்`
                        : language === 'si'
                        ? `විකල්ප ${currentPath.mcqOptionCount} ක MCQ ප්‍රමිතිය`
                        : `${currentPath.mcqOptionCount}-Option MCQ Standard`}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-emerald-400 font-bold text-[11px]">
                    <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>
                      {language === 'ta'
                        ? 'பொருத்தமற்ற பிற தரங்கள் மற்றும் தேர்வுகள் அனைத்தும் தானாக மறைக்கப்பட்டுள்ளன'
                        : language === 'si'
                        ? 'අදාළ නොවන සියලු ශ්‍රේණි සහ තරඟ ස්වයංක්‍රීයව සඟවා ඇත'
                        : 'All irrelevant grade tiers & non-applicable contests automatically hidden'}
                    </span>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* ENROLLED SUBJECTS & REAL-TIME PUSH NOTIFICATION ALERTS CARD */}
          <div className="p-4 sm:p-5 rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50/90 via-purple-50/60 to-slate-50 space-y-4 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-indigo-100 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-purple-600 text-white flex items-center justify-center text-lg shadow-sm shrink-0">
                  🔔
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-extrabold text-slate-900">
                      {language === 'ta'
                        ? 'பதிவு செய்யப்பட்ட பாடங்கள் & புஷ் அறிவிப்புகள்'
                        : language === 'si'
                        ? 'ලියාපදිංචි විෂයයන් සහ දැනුම්දීම්'
                        : 'Enrolled Subjects & Push Notification Alerts'}
                    </h3>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-700">
                      {studentEnrolledSubjects.length}{' '}
                      {language === 'ta' ? 'பாடங்கள்' : language === 'si' ? 'විෂයයන්' : 'Subjects'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {language === 'ta'
                      ? 'உங்கள் பாடங்களில் புதிய போட்டி அல்லது வினாடி வினா வெளியிடப்படும் போது உடனடி உலாவி மற்றும் ஒலி அறிவிப்புகளைப் பெறுங்கள்.'
                      : language === 'si'
                      ? 'ඔබ ලියාපදිංචි වූ විෂයයන් සඳහා නව තරඟයක් හෝ ප්‍රශ්නාවලියක් ප්‍රකාශයට පත් කළ විගස ක්ෂණික දැනුම්දීම් ලබාගන්න.'
                      : 'Receive instant browser & in-app push notifications whenever a new competition or quiz is published in your enrolled subjects.'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowSubjectsModal(true)}
                className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs transition flex items-center gap-1.5 self-start sm:self-auto shrink-0"
              >
                <Settings className="w-3.5 h-3.5" />
                <span>
                  {language === 'ta'
                    ? 'பாடங்களை மாற்றுக'
                    : language === 'si'
                    ? 'විෂයයන් කළමනාකරණය කරන්න'
                    : 'Manage Subjects'}
                </span>
              </button>
            </div>

            {/* Active Enrolled Subjects Chips */}
            <div className="space-y-2">
              <div className="text-[11px] font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-indigo-600" />
                <span>
                  {language === 'ta'
                    ? 'தற்போது கண்காணிக்கப்படும் பாடங்கள்'
                    : language === 'si'
                    ? 'සක්‍රීයව අනුගමනය කරන විෂයයන්'
                    : 'Actively Tracked Subjects'}
                  :
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {studentEnrolledSubjects.map((subjectName) => {
                  const meta = SRI_LANKAN_ACADEMIC_SUBJECTS.find(
                    (s) => s.nameEn.toLowerCase() === subjectName.toLowerCase() || s.nameTa === subjectName || s.nameSi === subjectName
                  );
                  const displaySubject =
                    language === 'ta'
                      ? (meta?.nameTa || subjectName)
                      : language === 'si'
                      ? (meta?.nameSi || subjectName)
                      : (meta?.nameEn || subjectName);
                  return (
                    <div
                      key={subjectName}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold bg-white border border-indigo-200 text-slate-800 shadow-2xs flex items-center gap-2"
                    >
                      <span>{meta?.icon || '📚'}</span>
                      <span>{displaySubject}</span>
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Controls Bar: Browser Push Permission, Sound Chime, and Instant Test Button */}
            <div className="pt-2 border-t border-indigo-100/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-slate-600">
                  {language === 'ta'
                    ? 'அறிவிப்பு நிலை'
                    : language === 'si'
                    ? 'බ්‍රවුසර් දැනුම්දීම් තත්ත්වය'
                    : 'Browser Alert Status'}
                  :
                </span>
                {pushSettings.permission === 'granted' ? (
                  <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    <span>
                      {language === 'ta'
                        ? 'உலாவி புஷ் தயார்'
                        : language === 'si'
                        ? 'ඩෙස්ක්ටොප් දැනුම්දීම් සක්‍රීයයි'
                        : 'Desktop Push Active'}
                    </span>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await requestSubjectPushPermission();
                      setPushSettings(getStoredSubjectPushSettings());
                      if (res.granted) {
                        setAvatarToast(
                          language === 'ta'
                            ? '🔔 உலாவி அறிவிப்பு இயக்கப்பட்டது!'
                            : language === 'si'
                            ? '🔔 බ්‍රවුසර් දැනුම්දීම් සක්‍රීය කරන ලදී!'
                            : '🔔 Push notifications enabled!'
                        );
                        setTimeout(() => setAvatarToast(null), 3000);
                      }
                    }}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-400 hover:bg-amber-300 text-slate-950 transition flex items-center gap-1"
                  >
                    <Bell className="w-3 h-3" />
                    <span>
                      {language === 'ta'
                        ? 'உலாவி புஷ் அனுமதிக்க'
                        : language === 'si'
                        ? 'බ්‍රවුසර් දැනුම්දීම් අනුමත කරන්න'
                        : 'Allow Desktop Push'}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    const nextVal = !pushSettings.soundEnabled;
                    const updated = saveSubjectPushSettings({ soundEnabled: nextVal });
                    setPushSettings(updated);
                    if (nextVal) playSubjectPublicationChime();
                  }}
                  className={`p-1.5 rounded-lg border transition ${
                    pushSettings.soundEnabled
                      ? 'bg-blue-50 border-blue-200 text-blue-700'
                      : 'bg-slate-100 border-slate-200 text-slate-400'
                  }`}
                  title={
                    pushSettings.soundEnabled
                      ? (language === 'ta' ? 'ஒலியை முடக்கு' : language === 'si' ? 'ශබ්දය නිහඬ කරන්න' : 'Mute Chime')
                      : (language === 'ta' ? 'ஒலியை இயக்கு' : language === 'si' ? 'ශබ්දය සක්‍රීය කරන්න' : 'Enable Chime')
                  }
                >
                  {pushSettings.soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  const targetComp = competitions[0] || {
                    id: 'comp-profile-test',
                    title: 'National Mathematics & Science Challenge 2026',
                    competitionType: 'Quiz',
                    category: studentEnrolledSubjects[0] || 'Mathematics',
                  };
                  playSubjectPublicationChime();
                  const sent = sendSubjectPublicationBrowserPush(
                    targetComp as any,
                    studentEnrolledSubjects[0] || 'Mathematics',
                    language
                  );
                  setAvatarToast(
                    sent
                      ? (language === 'ta'
                          ? '🔔 சோதனை அறிவிப்பு உங்கள் திரைக்கு அனுப்பப்பட்டது!'
                          : language === 'si'
                          ? '🔔 පරීක්ෂණ දැනුම්දීම සහ ශබ්දය ඔබගේ තිරයට යවන ලදී!'
                          : '🔔 Test notification & chime sent to your screen!')
                      : (language === 'ta'
                          ? '🔔 ஒலி ஒலித்தது! உலாவி அறிவிப்புக்கு அனுமதி அழுத்தவும்.'
                          : language === 'si'
                          ? '🔔 ශබ්දය වාදනය විය! දැනුම්දීම් සඳහා අවසර දෙන්න.'
                          : '🔔 Audio chime played! Click Allow for desktop push.')
                  );
                  setTimeout(() => setAvatarToast(null), 3500);
                }}
                className="px-3 py-1.5 rounded-xl text-[11px] font-semibold bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 transition flex items-center gap-1.5 self-start sm:self-auto shrink-0"
              >
                <span>🔔</span>
                <span>
                  {language === 'ta'
                    ? 'சோதனை அறிவிப்பு அனுப்புக'
                    : language === 'si'
                    ? 'පරීක්ෂණ දැනුම්දීම යවන්න'
                    : 'Test Push Notification'}
                </span>
              </button>
            </div>
          </div>

          {/* WHATSAPP AUTOMATED UPDATES & NOTIFICATION CARD */}
          <div className="p-4 sm:p-6 rounded-2xl border-2 border-emerald-300 bg-gradient-to-br from-emerald-50/90 via-teal-50/60 to-slate-50 space-y-4 shadow-sm">
            {/* Top Header with Master Opt-In Toggle */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-emerald-200/80 pb-4">
              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-600 via-teal-600 to-emerald-700 text-white flex items-center justify-center text-xl shadow-md shrink-0 ring-4 ring-emerald-100">
                  📲
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base font-black text-emerald-950 tracking-tight">
                      {language === 'ta'
                        ? 'வாட்ஸ்அப் உடனடி அறிவிப்புகள்'
                        : language === 'si'
                        ? 'WhatsApp ස්වයංක්‍රීය දැනුම්දීම්'
                        : 'WhatsApp Updates & Notification Service'}
                    </h3>
                    {whatsappSettings.enableWhatsappAlerts ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-300 shadow-2xs">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                        {language === 'ta' ? 'அனுமதிக்கப்பட்டது' : language === 'si' ? 'සක්‍රීයයි' : 'Opted In (Active)'}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider bg-slate-200 text-slate-700 border border-slate-300 shadow-2xs">
                        <span className="w-2 h-2 rounded-full bg-slate-400" />
                        {language === 'ta' ? 'முடக்கப்பட்டுள்ளது' : language === 'si' ? 'අක්‍රීයයි' : 'Opted Out (Paused)'}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 mt-1 max-w-xl leading-relaxed">
                    {language === 'ta'
                      ? 'உங்கள் தொலைபேசி இலக்கத்திற்கு தேர்வு முடிவுகள், தரவரிசைகள் மற்றும் உத்தியோகபூர்வ அறிவிப்புகளை நேரடியாகப் பெறவும்.'
                      : language === 'si'
                      ? 'ඔබගේ දුරකථන අංකයට විභාග ප්‍රතිඵල, ශ්‍රේණිගත කිරීම් සහ නිල නිවේදන කෙලින්ම ලබාගන්න.'
                      : 'Receive automated notifications to your phone for published exam results, Island rankings, and official announcements.'}
                  </p>
                </div>
              </div>

              {/* Master Opt-in Toggle Switch */}
              <div className="flex items-center gap-3 bg-white/95 backdrop-blur-xs px-3.5 py-2.5 rounded-xl border border-emerald-200 shadow-xs shrink-0 self-start sm:self-auto">
                <div className="text-right">
                  <span className="text-xs font-black text-slate-900 block">
                    {language === 'ta'
                      ? 'வாட்ஸ்அப் அனுமதி'
                      : language === 'si'
                      ? 'WhatsApp කැමැත්ත'
                      : 'Opt-in for WhatsApp Updates'}
                  </span>
                  <span className={`text-[10px] font-extrabold ${whatsappSettings.enableWhatsappAlerts ? 'text-emerald-700' : 'text-slate-500'}`}>
                    {whatsappSettings.enableWhatsappAlerts
                      ? (language === 'ta' ? 'இயக்கத்தில் உள்ளது' : language === 'si' ? 'සක්‍රීයයි' : 'Enabled')
                      : (language === 'ta' ? 'இடைநிறுத்தப்பட்டுள்ளது' : language === 'si' ? 'අක්‍රීයයි' : 'Disabled')}
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={whatsappSettings.enableWhatsappAlerts}
                  onClick={() => handleToggleWhatsappOptIn(!whatsappSettings.enableWhatsappAlerts)}
                  className={`relative inline-flex h-6 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 ${
                    whatsappSettings.enableWhatsappAlerts ? 'bg-emerald-600' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                      whatsappSettings.enableWhatsappAlerts ? 'translate-x-6' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Notification Toast Feedback */}
            {waToast && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 font-bold text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-sm">
                <div className="flex items-center gap-2">
                  <span className="text-base shrink-0">📲</span>
                  <span className="leading-snug">{waToast}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                  {testWhatsappUrl && (
                    <a
                      href={testWhatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-xs transition-colors cursor-pointer"
                    >
                      <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{language === 'ta' ? 'WhatsApp திறக்க' : language === 'si' ? 'WhatsApp විවෘත කරන්න' : 'Open WhatsApp'}</span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setWaToast(null);
                      setTestWhatsappUrl(null);
                    }}
                    className="text-emerald-700 hover:text-emerald-950 text-sm font-black px-1.5 py-1 cursor-pointer rounded hover:bg-emerald-100 transition-colors"
                  >
                    ✕
                  </button>
                </div>
              </div>
            )}

            {/* Preferred Notification Frequency Dropdown Panel */}
            <div
              className={`p-3.5 sm:p-4 rounded-xl border transition-all ${
                !whatsappSettings.enableWhatsappAlerts
                  ? 'bg-slate-100/70 border-slate-200 opacity-60'
                  : 'bg-white/95 border-emerald-300 shadow-2xs'
              }`}
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shrink-0 shadow-xs text-base">
                    ⏱️
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <label htmlFor="whatsapp-frequency-select" className="text-xs font-black text-slate-900 cursor-pointer">
                        {language === 'ta'
                          ? 'அறிவிப்பு இடைவெளி'
                          : language === 'si'
                          ? 'දැනුම්දීම් සංඛ්‍යාතය'
                          : 'Preferred Notification Frequency'}
                      </label>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-300">
                        {whatsappSettings.notificationFrequency === 'daily_summary'
                          ? (language === 'ta' ? '📅 தினசரி மாலை 6:00' : language === 'si' ? '📅 දිනපතා සවස 6:00' : '📅 Daily at 6:00 PM')
                          : whatsappSettings.notificationFrequency === 'weekly_digest'
                          ? (language === 'ta' ? '📰 ஞாயிறு காலை 9:00' : language === 'si' ? '📰 ඉරිදා උදෑසන 9:00' : '📰 Sundays at 9:00 AM')
                          : (language === 'ta' ? '⚡ உடனடி' : language === 'si' ? '⚡ ක්ෂණික' : '⚡ Instant (Real-time)')}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                      {language === 'ta'
                        ? 'அறிவிப்புகள் உடனுக்குடன் வர வேண்டுமா அல்லது தொகுப்பாக வர வேண்டுமா என்பதை தேர்ந்தெடுக்கவும்.'
                        : language === 'si'
                        ? 'දැනුම්දීම් ක්ෂණිකවද නැතහොත් සාරාංශයක් ලෙසද ලබාගන්නේද යන්න තෝරන්න.'
                        : 'Choose how frequently WhatsApp updates are delivered to your mobile phone number.'}
                    </p>
                  </div>
                </div>

                {/* Frequency Dropdown Select */}
                <div className="w-full md:w-72 shrink-0">
                  <div className="relative">
                    <select
                      id="whatsapp-frequency-select"
                      disabled={!whatsappSettings.enableWhatsappAlerts}
                      value={whatsappSettings.notificationFrequency || 'instant'}
                      onChange={(e) => handleUpdateFrequency(e.target.value as NotificationFrequency)}
                      className="w-full appearance-none px-3.5 py-2.5 pr-8 rounded-xl border border-slate-300 bg-white font-extrabold text-slate-900 text-xs shadow-2xs focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 disabled:cursor-not-allowed disabled:bg-slate-100 transition cursor-pointer"
                    >
                      <option value="instant">
                        ⚡ {language === 'ta' ? 'உடனடி — நிகழ்வுகள் நடக்கும்போதே' : language === 'si' ? 'ක්ෂණික — සිදුවීම් වූ වහාම' : 'Instant (Real-time as events occur)'}
                      </option>
                      <option value="daily_summary">
                        📅 {language === 'ta' ? 'தினசரி சுருக்கம் — மாலை 6:00' : language === 'si' ? 'දෛනික සාරාංශය — සවස 6:00' : 'Daily Summary (Batched daily at 6:00 PM)'}
                      </option>
                      <option value="weekly_digest">
                        📰 {language === 'ta' ? 'வாராந்திர தொகுப்பு — ஞாயிறு காலை' : language === 'si' ? 'සතිපතා සාරාංශය — ඉරිදා උදෑසන' : 'Weekly Digest (Roundup every Sunday)'}
                      </option>
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2.5 text-slate-500 text-xs">
                      ▼
                    </div>
                  </div>
                </div>
              </div>

              {/* Informative helper note */}
              <div className="mt-2.5 pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[11px] text-slate-500">
                <span className="flex items-center gap-1.5">
                  <span className="text-emerald-600 font-bold">ℹ️</span>
                  <span>
                    {whatsappSettings.notificationFrequency === 'daily_summary'
                      ? (language === 'ta'
                          ? 'அனைத்து முடிவுகளும் அறிவிப்புகளும் மாலை 6:00 மணிக்கு ஒரே செய்தியாக தொகுத்து அனுப்பப்படும்.'
                          : language === 'si'
                          ? 'සියලුම නිවේදන සහ ප්‍රතිඵල සවස 6:00 ට තනි සාරාංශයක් ලෙස යවනු ලැබේ.'
                          : 'All announcement circulars and result publications will be bundled into a single evening digest.')
                      : whatsappSettings.notificationFrequency === 'weekly_digest'
                      ? (language === 'ta'
                          ? 'வாராந்திர சுருக்கம் மற்றும் எதிர்வரும் பரீட்சை அட்டவணை ஒவ்வொரு ஞாயிற்றுக்கிழமை காலை 9:00 மணிக்கு அனுப்பப்படும்.'
                          : language === 'si'
                          ? 'සතිපතා සාරාංශය සහ ඉදිරි විභාග කාලසටහන සෑම ඉරිදාම උදෑසන 9:00 ට යවනු ලැබේ.'
                          : 'Weekly digest recaps rankings and upcoming competitions every Sunday at 9:00 AM.')
                      : (language === 'ta'
                          ? 'அறிவிப்புகள் மற்றும் தேர்வு முடிவுகள் வெளியான உடனேயே WhatsApp செய்தி அனுப்பப்படும்.'
                          : language === 'si'
                          ? 'නිවේදන සහ විභාග ප්‍රතිඵල ප්‍රකාශයට පත් කළ වහාම WhatsApp පණිවිඩ යවනු ලැබේ.'
                          : 'Notifications are dispatched immediately in real-time as soon as published.')}
                  </span>
                </span>
                <span className="text-[10px] font-semibold text-slate-400 italic">
                  {language === 'ta'
                    ? '15 நிமிட நேரலை பரீட்சை அலர்ட் எப்போதும் உடனடி'
                    : language === 'si'
                    ? 'විනාඩි 15 කට පෙර විභාග ඇඟවීම් සැමවිටම ක්ෂණික වේ'
                    : 'Pre-exam 15m countdowns are always dispatched immediately'}
                </span>
              </div>
            </div>

            {/* Granular Notification Channels (Result alerts & Announcements as requested) */}
            <div className="space-y-2.5 pt-1">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black uppercase tracking-wider text-emerald-900">
                  {language === 'ta'
                    ? 'தானியங்கி அறிவிப்பு விருப்பத்தேர்வுகள்'
                    : language === 'si'
                    ? 'ස්වයංක්‍රීය දැනුම්දීම් නාලිකා'
                    : 'Automated Notification Triggers'}
                </span>
                {!whatsappSettings.enableWhatsappAlerts && (
                  <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                    {language === 'ta'
                      ? 'அனைத்தும் இடைநிறுத்தப்பட்டுள்ளன'
                      : language === 'si'
                      ? 'සියලුම නාලිකා තාවකාලිකව නතර කර ඇත'
                      : 'All channels paused via master switch'}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {/* 1. Exam Results & Score Rankings Toggle */}
                <div
                  className={`p-3 rounded-xl border transition-all ${
                    !whatsappSettings.enableWhatsappAlerts
                      ? 'bg-slate-100/70 border-slate-200 opacity-60'
                      : whatsappSettings.notifyResultsPublished
                      ? 'bg-white border-emerald-300 shadow-2xs'
                      : 'bg-white/60 border-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center text-sm shrink-0 font-bold">
                        🏆
                      </div>
                      <div>
                        <h4 className="text-xs font-black text-slate-900">
                          {language === 'ta'
                            ? 'தேர்வு முடிவுகள் & தரவரிசைகள்'
                            : language === 'si'
                            ? 'විභාග ප්‍රතිඵල සහ ශ්‍රේණිගත කිරීම්'
                            : 'Exam Results & Rankings'}
                        </h4>
                        <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                          {language === 'ta'
                            ? 'மதிப்பெண்கள், அகில இலங்கை/மாவட்ட தரவரிசை மற்றும் டிஜிட்டல் விருது சான்றிதழ் இணைப்பு.'
                            : language === 'si'
                            ? 'ලකුණු, දිවයිනේ ශ්‍රේණිගත කිරීම සහ සහතික පත්‍රය ලබාගන්න.'
                            : 'Instant score card, Island/District rank, and digital merit award upon publication.'}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!whatsappSettings.enableWhatsappAlerts}
                      onClick={() =>
                        handleToggleWhatsappOption('notifyResultsPublished', !whatsappSettings.notifyResultsPublished)
                      }
                      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none disabled:cursor-not-allowed ${
                        whatsappSettings.enableWhatsappAlerts && whatsappSettings.notifyResultsPublished
                          ? 'bg-emerald-600'
                          : 'bg-slate-300'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs ring-0 transition duration-200 ease-in-out ${
                          whatsappSettings.enableWhatsappAlerts && whatsappSettings.notifyResultsPublished
                            ? 'translate-x-4'
                            : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {/* 2. Official Announcements & Contests Toggle */}
                <div
                  className={`p-3 rounded-xl border transition-all ${
                    !whatsappSettings.enableWhatsappAlerts
                      ? 'bg-slate-100/70 border-slate-200 opacity-60'
                      : whatsappSettings.notifyAnnouncements
                      ? 'bg-white border-emerald-300 shadow-2xs'
                      : 'bg-white/60 border-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center text-sm shrink-0 font-bold">
                        📢
                      </div>
                      <div>
                        <h4 className="text-xs font-black text-slate-900">
                          {language === 'ta'
                            ? 'உத்தியோகபூர்வ அறிவிப்புகள் & போட்டிகள்'
                            : language === 'si'
                            ? 'නිල නිවේදන සහ තරඟ'
                            : 'Announcements & Contests'}
                        </h4>
                        <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                          {language === 'ta'
                            ? 'புதிய கல்விப் போட்டிகள், பாடத்திட்ட வழிகாட்டல்கள் மற்றும் சுற்றறிக்கைகள் பற்றிய தகவல்கள்.'
                            : language === 'si'
                            ? 'නව අධ්‍යයන තරඟ සහ විභාග දැනුම්දීම් කෙලින්ම ලබාගන්න.'
                            : 'New academic competitions, schedule changes, and urgent institutional circulars.'}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!whatsappSettings.enableWhatsappAlerts}
                      onClick={() =>
                        handleToggleWhatsappOption('notifyAnnouncements', !whatsappSettings.notifyAnnouncements)
                      }
                      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none disabled:cursor-not-allowed ${
                        whatsappSettings.enableWhatsappAlerts && whatsappSettings.notifyAnnouncements
                          ? 'bg-emerald-600'
                          : 'bg-slate-300'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs ring-0 transition duration-200 ease-in-out ${
                          whatsappSettings.enableWhatsappAlerts && whatsappSettings.notifyAnnouncements
                            ? 'translate-x-4'
                            : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {/* 3. 15-Minute Pre-Exam Alerts Toggle */}
                <div
                  className={`p-3 rounded-xl border transition-all md:col-span-2 ${
                    !whatsappSettings.enableWhatsappAlerts
                      ? 'bg-slate-100/70 border-slate-200 opacity-60'
                      : whatsappSettings.notify15MinBeforeExam
                      ? 'bg-white border-emerald-300 shadow-2xs'
                      : 'bg-white/60 border-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-teal-100 text-teal-700 flex items-center justify-center text-sm shrink-0 font-bold">
                        ⏰
                      </div>
                      <div>
                        <h4 className="text-xs font-black text-slate-900">
                          {language === 'ta'
                            ? 'பரீட்சைக்கு 15 நிமிட முன்கூட்டிய நினைவூட்டல்'
                            : language === 'si'
                            ? 'විනාඩි 15කට පෙර විභාග මතක්කිරීම්'
                            : '15-Min Pre-Exam Countdown Reminder'}
                        </h4>
                        <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                          {language === 'ta'
                            ? 'நீங்கள் பதிவு செய்யும் பரீட்சை தொடங்குவதற்கு 15 நிமிடங்களுக்கு முன் நேரடி வாட்ஸ்அப் செய்தி மற்றும் 1-Click நுழைவு இணைப்பு.'
                            : language === 'si'
                            ? 'ලියාපදිංචි විභාගය ආරම්භ වීමට මිනිත්තු 15කට පෙර සෘජු WhatsApp පණිවිඩයක් ලබාගන්න.'
                            : 'Direct WhatsApp alert with quick-access exam hall link 15 minutes prior to scheduled start time.'}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!whatsappSettings.enableWhatsappAlerts}
                      onClick={() =>
                        handleToggleWhatsappOption('notify15MinBeforeExam', !whatsappSettings.notify15MinBeforeExam)
                      }
                      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none disabled:cursor-not-allowed ${
                        whatsappSettings.enableWhatsappAlerts && whatsappSettings.notify15MinBeforeExam
                          ? 'bg-emerald-600'
                          : 'bg-slate-300'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs ring-0 transition duration-200 ease-in-out ${
                          whatsappSettings.enableWhatsappAlerts && whatsappSettings.notify15MinBeforeExam
                            ? 'translate-x-4'
                            : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Bar: Registered Phone Number & Quick Actions */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs bg-white p-3.5 rounded-xl border border-emerald-200">
              <div className="flex items-center gap-2.5">
                <span className="text-xl">🇱🇰</span>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">
                    {language === 'ta'
                      ? 'பதிவு செய்யப்பட்ட வாட்ஸ்அப் தொலைபேசி இலக்கம்:'
                      : language === 'si'
                      ? 'ලියාපදිංචි කළ WhatsApp ජංගම අංකය:'
                      : 'Registered WhatsApp Mobile Number:'}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-black text-slate-900 text-sm">
                      {formatDisplayPhoneNumber(currentStudent.phone || whatsappSettings.whatsappNumber) || (
                        <span className="text-amber-600 italic font-medium">
                          {language === 'ta'
                            ? 'இலக்கம் பதிவு செய்யப்படவில்லை'
                            : language === 'si'
                            ? 'දුරකථන අංකයක් ලියාපදිංචි කර නැත'
                            : 'No phone number registered'}
                        </span>
                      )}
                    </span>
                    {Boolean(currentStudent.phone || whatsappSettings.whatsappNumber) && (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                        {whatsappSettings.enableWhatsappAlerts
                          ? (language === 'ta' ? 'செயலில் உள்ள இணைப்பு' : language === 'si' ? 'සක්‍රීය සේවාව' : 'Active Gateway')
                          : (language === 'ta' ? 'இடைநிறுத்தப்பட்டது' : language === 'si' ? 'අක්‍රීය කර ඇත' : 'Opted Out')}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  disabled={isSendingWaTest}
                  onClick={handleSendTestWhatsappNotification}
                  className="px-3 py-1.5 rounded-xl bg-emerald-100 hover:bg-emerald-200 text-emerald-950 font-bold text-xs transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <span>⚡</span>
                  <span>
                    {isSendingWaTest
                      ? (language === 'ta' ? 'அனுப்பப்படுகிறது...' : language === 'si' ? 'යවමින්...' : 'Sending...')
                      : (language === 'ta' ? 'சோதனை WhatsApp அலர்ட்' : language === 'si' ? 'පරීක්ෂණ WhatsApp ඇඟවීම' : 'Test WhatsApp Alert')}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowWhatsappModal(true)}
                  className="px-3.5 py-1.5 rounded-xl text-xs font-extrabold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Settings className="w-3.5 h-3.5 text-emerald-200" />
                  <span>
                    {language === 'ta'
                      ? 'அமைப்புகள் / இலக்கம் மாற்றுக'
                      : language === 'si'
                      ? 'සැකසුම් සහ ලොග් බලන්න'
                      : 'Configure & Audit Logs'}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Official Higher Novas College Support & Social Channels Card */}
          <div className="p-4 sm:p-5 rounded-2xl border border-blue-200 bg-gradient-to-r from-blue-50/80 via-indigo-50/60 to-slate-50 text-xs space-y-3">
            <div className="flex items-center justify-between border-b border-blue-100 pb-2.5">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold shadow-xs">
                  HNC
                </div>
                <div>
                  <h4 className="font-extrabold text-slate-900 text-sm">
                    {language === 'ta' ? 'அதிகாரப்பூர்வ தொடர்புகள் & சமூக ஊடகங்கள்' : language === 'si' ? 'නිල සේවාවන් සහ සමාජ මාධ්‍ය' : 'Higher Novas College Official Support'}
                  </h4>
                  <p className="text-[11px] text-slate-500 font-medium">
                    {language === 'ta' ? 'சந்தேகங்கள் மற்றும் உதவிக்கு எம்மை அணுகவும்' : language === 'si' ? 'ඕනෑම විමසීමක් සඳහා අප හා සම්බන්ධ වන්න' : 'Get direct institutional support & stay updated'}
                  </p>
                </div>
              </div>
              <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-100/80 px-2.5 py-0.5 rounded-full border border-emerald-200">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                {language === 'ta' ? 'நேரலை உதவி' : language === 'si' ? 'සක්‍රීය සහාය' : 'Active Support'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              {/* Official College Portal Website */}
              <a
                href={buildBrandedShareUrl({ customPublicUrl: settings?.publicAppUrl })}
                target="_blank"
                rel="noopener noreferrer"
                className="col-span-1 sm:col-span-2 p-3.5 rounded-xl bg-gradient-to-r from-blue-50 via-indigo-50/60 to-sky-50 border border-blue-200 hover:border-blue-400 hover:shadow-md transition-all flex items-center justify-between group cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-transform">
                    <Globe className="w-5 h-5" />
                  </div>
                  <div className="text-left">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-extrabold text-slate-900 text-xs sm:text-sm block group-hover:text-blue-700">
                        {language === 'ta' ? 'கல்லூரி அதிகாரப்பூர்வ இணையதளம்' : language === 'si' ? 'විද්‍යාලයේ නිල වෙබ් අඩවිය' : 'Higher Novas College Official Website'}
                      </span>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-100 text-blue-700 border border-blue-200">
                        {language === 'ta' ? 'தளம்' : language === 'si' ? 'ද්වාරය' : 'portal'}
                      </span>
                    </div>
                    <span className="text-[11px] font-mono text-blue-700 font-semibold block">
                      {buildBrandedShareUrl({ customPublicUrl: settings?.publicAppUrl })}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow-xs transition-colors shrink-0">
                  <span>{language === 'ta' ? 'இணையதளம் திறக்க' : language === 'si' ? 'වෙබ් අඩවිය විවෘත කරන්න' : 'Open Website'}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </div>
              </a>
              <a
                href="https://whatsapp.com/channel/0029VaEAS90Gk1FwJW7arA23"
                target="_blank"
                rel="noopener noreferrer"
                className="p-3 rounded-xl bg-white border border-emerald-200 hover:border-emerald-400 hover:shadow-md transition-all flex items-center justify-between group"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                    <MessageCircle className="w-4 h-4" />
                  </div>
                  <div className="text-left">
                    <span className="font-extrabold text-slate-800 text-xs block group-hover:text-emerald-700">
                      {language === 'ta' ? 'WhatsApp சேனல்' : language === 'si' ? 'WhatsApp නාලිකාව' : 'WhatsApp Channel'}
                    </span>
                    <span className="text-[10px] text-slate-500 font-medium">
                      {language === 'ta' ? 'உத்தியோகபூர்வ சமூக அறிவிப்புகள்' : language === 'si' ? 'නිල ප්‍රජා යාවත්කාලීන කිරීම්' : 'Official Community Updates'}
                    </span>
                  </div>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-600" />
              </a>

              <a
                href="https://www.facebook.com/share/18cWgwEKmy/"
                target="_blank"
                rel="noopener noreferrer"
                className="p-3 rounded-xl bg-white border border-blue-200 hover:border-blue-400 hover:shadow-md transition-all flex items-center justify-between group"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                    <Share2 className="w-4 h-4" />
                  </div>
                  <div className="text-left">
                    <span className="font-extrabold text-slate-800 text-xs block group-hover:text-blue-700">
                      {language === 'ta' ? 'Facebook பக்கம்' : language === 'si' ? 'Facebook පිටුව' : 'Facebook Page'}
                    </span>
                    <span className="text-[10px] text-slate-500 font-medium">
                      {language === 'ta' ? 'உத்தியோகபூர்வ செய்திகள் & அறிவிப்புகள்' : language === 'si' ? 'නිල නිවේදන සහ පුවත්' : 'Official Announcements & News'}
                    </span>
                  </div>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600" />
              </a>

              <a
                href="https://wa.me/94741760710"
                target="_blank"
                rel="noopener noreferrer"
                className="p-3 rounded-xl bg-white border border-slate-200 hover:border-emerald-400 hover:shadow-md transition-all flex items-center justify-between group"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-slate-100 text-emerald-600 flex items-center justify-center shrink-0">
                    <Phone className="w-4 h-4" />
                  </div>
                  <div className="text-left">
                    <span className="font-extrabold text-slate-800 text-xs block group-hover:text-emerald-700">
                      {language === 'ta' ? 'தொலைபேசி & WhatsApp உதவி' : language === 'si' ? 'දුරකථන සහ WhatsApp සහාය' : 'Phone & WhatsApp Support'}
                    </span>
                    <span className="text-[11px] font-mono font-bold text-emerald-800">+94 74 176 0710</span>
                  </div>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-600" />
              </a>

              <a
                href="mailto:highernovascollege01@gmail.com"
                className="p-3 rounded-xl bg-white border border-slate-200 hover:border-blue-400 hover:shadow-md transition-all flex items-center justify-between group"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-slate-100 text-blue-600 flex items-center justify-center shrink-0">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div className="text-left min-w-0">
                    <span className="font-extrabold text-slate-800 text-xs block group-hover:text-blue-700">
                      {language === 'ta' ? 'உத்தியோகபூர்வ உதவி மின்னஞ்சல்' : language === 'si' ? 'නිල උපකාරක විද්‍යුත් තැපෑල' : 'Official Help Email'}
                    </span>
                    <span className="text-[10.5px] font-mono font-bold text-blue-800 truncate block">highernovascollege01@gmail.com</span>
                  </div>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 shrink-0" />
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Student Milestone Achievements & Badges */}
      <StudentAchievements />

      {/* Toast Notification */}
      {avatarToast && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl flex items-center gap-2.5 text-xs font-semibold animate-bounce border border-slate-700">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{avatarToast}</span>
        </div>
      )}

      {/* Student Membership Payment Modal */}
      <StudentMembershipModal
        isOpen={showMembershipModal}
        onClose={() => setShowMembershipModal(false)}
      />

      {/* Profile Picture & Avatar Modal */}
      {showAvatarModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Camera className="w-5 h-5 text-blue-700" />
                <h3 className="text-base font-bold text-slate-900">
                  {language === 'ta'
                    ? 'சுயவிவரப் படம் மாற்றுக'
                    : language === 'si'
                    ? 'පැතිකඩ ඡායාරූපය වෙනස් කරන්න'
                    : 'Update Profile Picture'}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <SavePulseIndicator
                  status={profileSaveStatus}
                  lastSavedAt={profileLastSavedAt}
                  language={language}
                  variant="pill"
                  size="xs"
                />
                <button
                  type="button"
                  onClick={() => setShowAvatarModal(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Current Avatar Preview */}
            <div className="flex flex-col items-center justify-center py-2 space-y-2">
              <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-blue-700 via-indigo-600 to-blue-500 text-white font-extrabold text-2xl flex items-center justify-center shadow-inner overflow-hidden ring-4 ring-blue-100">
                {activeAvatar && (activeAvatar.startsWith('data:') || activeAvatar.startsWith('http')) ? (
                  <img src={activeAvatar} alt="Preview" className="w-full h-full object-cover" />
                ) : activeAvatar ? (
                  <span className="text-3xl">{activeAvatar}</span>
                ) : (
                  <span>{(String(currentStudent?.name || '').trim() || 'S').charAt(0).toUpperCase()}</span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 font-medium">
                {language === 'ta'
                  ? 'உங்கள் சாதனத்திலிருந்து படம் பதிவேற்றலாம் அல்லது சின்னம் தேர்வுசெய்யலாம்.'
                  : language === 'si'
                  ? 'ඔබගේ උපාංගයෙන් ඡායාරූපයක් එක් කරන්න හෝ නිරූපකයක් තෝරන්න.'
                  : 'Upload a photo from device or choose an avatar icon.'}
              </p>
            </div>

            {/* Option 1: Upload Custom Photo */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-800 block">
                {language === 'ta' ? '1. சாதனத்திலிருந்து படம் பதிவேற்றவும்' : language === 'si' ? '1. ඡායාරූපයක් උඩුගත කරන්න' : '1. Upload Photo from Device'}
              </label>
              <label className={`flex items-center justify-center gap-2 p-3 ${isUploading ? 'bg-blue-100 opacity-70 cursor-not-allowed' : 'bg-blue-50/70 hover:bg-blue-100/70 cursor-pointer'} border-2 border-dashed border-blue-300 rounded-xl transition text-blue-800 text-xs font-bold`}>
                {isUploading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-blue-700 border-t-transparent rounded-full animate-spin shrink-0" />
                    <span>
                      {language === 'ta' ? 'பதிவேற்றப்படுகிறது...' : language === 'si' ? 'උඩුගත වෙමින් පවතී...' : 'Uploading Image to Firebase...'}
                    </span>
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4 text-blue-700" />
                    <span>
                      {language === 'ta' ? 'சாதனத்திலிருந்து புகைப்படம் தேர்ந்தெடு' : language === 'si' ? 'ඡායාරූපයක් තෝරන්න' : 'Choose Photo File'}
                    </span>
                  </>
                )}
                <input
                  type="file"
                  accept="image/*"
                  disabled={isUploading}
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>

            {/* Option 2: Choose Avatar Icon */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <label className="text-xs font-bold text-slate-800 block">
                {language === 'ta' ? '2. அல்லது மாணவர் சின்னம் தேர்வுசெய்யவும்' : language === 'si' ? '2. නැතහොත් නිරූපකයක් තෝරන්න' : '2. Or Choose Avatar Icon'}
              </label>
              <div className="grid grid-cols-8 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
                {presetAvatars.map((emoji, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSelectPreset(emoji)}
                    className="w-8 h-8 rounded-lg bg-white hover:bg-blue-100 border border-slate-200 hover:border-blue-400 flex items-center justify-center text-lg transition transform hover:scale-110 shadow-2xs"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>

            {/* Remove photo option if custom avatar set */}
            {activeAvatar && (
              <div className="pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleRemoveAvatar}
                  className="w-full py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>
                    {language === 'ta' ? 'சுயவிவரப் படத்தை அகற்று' : language === 'si' ? 'ඡායාරූපය ඉවත් කරන්න' : 'Remove Profile Picture'}
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Enrolled Subjects & Push Notification Preferences Modal */}
      <EnrolledSubjectsModal
        isOpen={showSubjectsModal}
        onClose={() => setShowSubjectsModal(false)}
      />

      {/* WhatsApp & SMS Notification Alert Modal */}
      <WhatsappSmsAlertModal
        isOpen={showWhatsappModal}
        onClose={() => {
          setShowWhatsappModal(false);
          setWhatsappSettings(getStoredWhatsappSmsSettings());
        }}
      />
    </div>
  );
};

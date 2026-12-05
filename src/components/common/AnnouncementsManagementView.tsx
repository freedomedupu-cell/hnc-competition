import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { DbAnnouncement, AnnouncementCategory } from '../../types';
import { formatGradeLabel } from '../../lib/gradeUtils';
import { Modal } from '../common/Modal';
import {
  Megaphone,
  Plus,
  Pin,
  Trash2,
  Edit3,
  Gift,
  Coins,
  Trophy,
  ExternalLink,
  CheckCircle2,
  Calendar,
  AlertCircle,
  Search,
  MessageSquare,
} from 'lucide-react';
import {
  formatAnnouncementMessage,
  dispatchWhatsappBusinessGateway,
  getStoredWhatsappSmsSettings,
} from '../../utils/whatsappSmsNotificationService';

export const AnnouncementsManagementView: React.FC = () => {
  const {
    announcements,
    createAnnouncement,
    updateAnnouncement,
    deleteAnnouncement,
    currentAuthUser,
    language,
  } = useApp();

  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAnn, setEditingAnn] = useState<DbAnnouncement | null>(null);
  const [annToDelete, setAnnToDelete] = useState<DbAnnouncement | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Form state
  const [formTitle, setFormTitle] = useState('');
  const [formTitleTa, setFormTitleTa] = useState('');
  const [formTitleSi, setFormTitleSi] = useState('');
  const [formContent, setFormContent] = useState('');
  const [formContentTa, setFormContentTa] = useState('');
  const [formContentSi, setFormContentSi] = useState('');
  const [formCategory, setFormCategory] = useState<AnnouncementCategory>('general');
  const [formAudience, setFormAudience] = useState<'all' | 'students' | 'admins'>('all');
  const [formGrade, setFormGrade] = useState('all');
  const [formPoints, setFormPoints] = useState<string>('');
  const [formBadgeText, setFormBadgeText] = useState('');
  const [formActionUrl, setFormActionUrl] = useState('');
  const [formActionLabel, setFormActionLabel] = useState('');
  const [formIsPinned, setFormIsPinned] = useState(false);

  const resetForm = () => {
    setEditingAnn(null);
    setFormTitle('');
    setFormTitleTa('');
    setFormTitleSi('');
    setFormContent('');
    setFormContentTa('');
    setFormContentSi('');
    setFormCategory('general');
    setFormAudience('all');
    setFormGrade('all');
    setFormPoints('');
    setFormBadgeText('');
    setFormActionUrl('');
    setFormActionLabel('');
    setFormIsPinned(false);
  };

  const openCreateModal = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const openEditModal = (ann: DbAnnouncement) => {
    setEditingAnn(ann);
    setFormTitle(ann.title);
    setFormTitleTa(ann.titleTa || '');
    setFormTitleSi(ann.titleSi || '');
    setFormContent(ann.content);
    setFormContentTa(ann.contentTa || '');
    setFormContentSi(ann.contentSi || '');
    setFormCategory(ann.category);
    setFormAudience(ann.targetAudience);
    setFormGrade(ann.targetGrade || 'all');
    setFormPoints(ann.pointsReward ? String(ann.pointsReward) : '');
    setFormBadgeText(ann.badgeText || '');
    setFormActionUrl(ann.actionUrl || '');
    setFormActionLabel(ann.actionLabel || '');
    setFormIsPinned(!!ann.isPinned);
    setIsModalOpen(true);
  };

  const handleSaveAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim() || !formContent.trim()) return;

    setIsSubmitting(true);
    try {
      const payload: Omit<DbAnnouncement, 'id'> = {
        title: formTitle.trim(),
        titleTa: formTitleTa.trim() || undefined,
        titleSi: formTitleSi.trim() || undefined,
        content: formContent.trim(),
        contentTa: formContentTa.trim() || undefined,
        contentSi: formContentSi.trim() || undefined,
        category: formCategory,
        targetAudience: formAudience,
        targetGrade: formGrade === 'all' ? undefined : formGrade,
        pointsReward: formPoints ? parseInt(formPoints, 10) : undefined,
        badgeText: formBadgeText.trim() || undefined,
        actionUrl: formActionUrl.trim() || undefined,
        actionLabel: formActionLabel.trim() || undefined,
        isPinned: formIsPinned,
        publishedAt: editingAnn?.publishedAt || new Date().toISOString(),
        publishedBy: currentAuthUser?.uid || 'admin',
        authorName: currentAuthUser?.fullName || 'HNC Examination Board',
      };

      if (editingAnn) {
        await updateAnnouncement(editingAnn.id, payload);
        setToastMessage(
          language === 'ta'
            ? 'அறிவிப்பு வெற்றிகரமாக புதுப்பிக்கப்பட்டது!'
            : language === 'si'
            ? 'නිවේදනය සාර්ථකව යාවත්කාලීන කරන ලදී!'
            : 'Announcement updated successfully!'
        );
      } else {
        await createAnnouncement(payload);
        
        // Hook into WhatsApp Notification Service to dispatch announcement broadcast
        const wsSettings = getStoredWhatsappSmsSettings();
        if (wsSettings.enableWhatsappAlerts && wsSettings.notifyAnnouncements) {
          const waMsg = formatAnnouncementMessage(
            payload.title,
            payload.content,
            payload.category,
            payload.targetGrade,
            language
          );
          
          await dispatchWhatsappBusinessGateway('0771234567', waMsg, {
            studentName: 'Registered Candidates',
            triggerType: 'manual_test',
          });

          setToastMessage(
            language === 'ta'
              ? 'புதிய அறிவிப்பு வெளியிடப்பட்டது! 📲 WhatsApp பிராட்காஸ்ட் அனுப்பப்பட்டது.'
              : language === 'si'
              ? 'නව නිවේදනය ප්‍රකාශයට පත් කර WhatsApp මඟින් යවන ලදී!'
              : 'New announcement published & dispatched via WhatsApp Broadcast Gateway!'
          );
        } else {
          setToastMessage(
            language === 'ta'
              ? 'புதிய அறிவிப்பு வெளியிடப்பட்டது!'
              : language === 'si'
              ? 'නව නිවේදනය සාර්ථකව ප්‍රකාශයට පත් කරන ලදී!'
              : 'New announcement published successfully!'
          );
        }
      }

      setIsModalOpen(false);
      resetForm();
      setTimeout(() => setToastMessage(null), 3500);
    } catch (err) {
      console.error('Error saving announcement:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTogglePin = async (ann: DbAnnouncement) => {
    try {
      await updateAnnouncement(ann.id, { isPinned: !ann.isPinned });
    } catch (err) {
      console.error('Error pinning announcement:', err);
    }
  };

  const handleDelete = async () => {
    if (!annToDelete) return;
    try {
      await deleteAnnouncement(annToDelete.id);
      setAnnToDelete(null);
      setToastMessage(
        language === 'ta'
          ? 'அறிவிப்பு நீக்கப்பட்டது.'
          : language === 'si'
          ? 'නිවේදනය සාර්ථකව මකා දමන ලදී.'
          : 'Announcement deleted successfully.'
      );
      setTimeout(() => setToastMessage(null), 3500);
    } catch (err) {
      console.error('Error deleting announcement:', err);
      setToastMessage(
        language === 'ta'
          ? 'அறிவிப்பை நீக்க முடியவில்லை. மீண்டும் முயற்சிக்கவும்.'
          : language === 'si'
          ? 'නිවේදනය මැකීමට අසමත් විය. කරුණාකර නැවත උත්සාහ කරන්න.'
          : 'Failed to delete announcement. Please try again.'
      );
      setTimeout(() => setToastMessage(null), 3500);
    }
  };

  const filteredAnnouncements = announcements.filter((a) => {
    const matchesCat = activeCategory === 'all' || a.category === activeCategory;
    const query = searchQuery.toLowerCase().trim();
    if (!query) return matchesCat;

    const matchesSearch =
      a.title.toLowerCase().includes(query) ||
      (a.titleTa && a.titleTa.toLowerCase().includes(query)) ||
      (a.titleSi && a.titleSi.toLowerCase().includes(query)) ||
      a.content.toLowerCase().includes(query) ||
      (a.contentTa && a.contentTa.toLowerCase().includes(query)) ||
      (a.contentSi && a.contentSi.toLowerCase().includes(query));

    return matchesCat && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-blue-700" />
            <span>
              {language === 'ta'
                ? 'உத்தியோகபூர்வ அறிவிப்புகள் மேலாண்மை'
                : language === 'si'
                ? 'නිල නිවේදන කළමනාකරණය'
                : 'Official Announcements & Circulars'}
            </span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {language === 'ta'
              ? 'தேசிய கல்விப் போட்டிகள், தேர்வு சுற்றறிக்கைகள், வழிகாட்டல்கள் மற்றும் அறிவிப்புகளை வெளியிடவும்.'
              : language === 'si'
              ? 'නිල තරඟ නිවේදන, විභාග චක්‍රලේඛ සහ යාවත්කාලීන කිරීම් සාදා කළමනාකරණය කරන්න.'
              : 'Create, broadcast, and manage official competition notices, circulars, and examination updates.'}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {toastMessage && (
            <span className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-300 px-3 py-1.5 rounded-lg flex items-center gap-1.5 shadow-2xs">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{toastMessage}</span>
            </span>
          )}

          <button
            id="btn-create-announcement"
            onClick={openCreateModal}
            className="px-4 py-2 text-xs font-bold text-white bg-blue-700 hover:bg-blue-800 rounded-xl transition-colors flex items-center gap-1.5 shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>
              {language === 'ta'
                ? 'புதிய அறிவிப்பு'
                : language === 'si'
                ? 'නව නිවේදනය'
                : 'New Announcement'}
            </span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3 border border-slate-200 rounded-2xl shadow-2xs">
        {/* Categories Bar */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setActiveCategory('all')}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors ${
              activeCategory === 'all'
                ? 'bg-blue-700 text-white shadow-xs'
                : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            {language === 'ta' ? 'அனைத்தும்' : language === 'si' ? 'සියල්ල' : 'All'} ({announcements.length})
          </button>

          <button
            onClick={() => setActiveCategory('general')}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors ${
              activeCategory === 'general'
                ? 'bg-blue-700 text-white shadow-xs'
                : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            {language === 'ta'
              ? 'பொதுவானவை'
              : language === 'si'
              ? 'සාමාන්‍ය නිවේදන'
              : 'General Notices'}
          </button>

          <button
            onClick={() => setActiveCategory('competition')}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors ${
              activeCategory === 'competition'
                ? 'bg-blue-700 text-white shadow-xs'
                : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            {language === 'ta'
              ? 'போட்டிகள் & தேர்வுகள்'
              : language === 'si'
              ? 'තරඟ සහ විභාග'
              : 'Competitions'}
          </button>

          <button
            onClick={() => setActiveCategory('award')}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center gap-1 ${
              activeCategory === 'award'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>
              {language === 'ta'
                ? 'விருதுகள் & முடிவுகள்'
                : language === 'si'
                ? 'සම්මාන සහ ප්‍රතිඵල'
                : 'Awards & Results'}
            </span>
          </button>

          <button
            onClick={() => setActiveCategory('urgent')}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center gap-1 ${
              activeCategory === 'urgent'
                ? 'bg-rose-700 text-white shadow-xs'
                : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <AlertCircle className="w-3.5 h-3.5" />
            <span>
              {language === 'ta'
                ? 'அவசர அறிவிப்புகள்'
                : language === 'si'
                ? 'හදිසි දැනුම්දීම්'
                : 'Urgent Alerts'}
            </span>
          </button>
        </div>

        {/* Search Input */}
        <div className="relative min-w-[200px] sm:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              language === 'ta'
                ? 'அறிவிப்பைத் தேடுக...'
                : language === 'si'
                ? 'නිවේදන සොයන්න...'
                : 'Search notices...'
            }
            className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-600 focus:bg-white"
          />
        </div>
      </div>

      {/* Announcements List */}
      <div className="space-y-4">
        {filteredAnnouncements.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-400 shadow-2xs">
            <Megaphone className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h4 className="text-sm font-bold text-slate-700">
              {language === 'ta'
                ? 'அறிவிப்புகள் எதுவும் இல்லை'
                : language === 'si'
                ? 'තවමත් නිවේදන කිසිවක් පළ කර නැත'
                : 'No announcements published yet'}
            </h4>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto leading-relaxed">
              {language === 'ta'
                ? 'மாணவர்கள் மற்றும் கல்வி சமூகத்திற்கு அதிகாரப்பூர்வ சுற்றறிக்கைகள் அல்லது வழிகாட்டல்களை வெளியிட "புதிய அறிவிப்பு" பொத்தானை அழுத்தவும்.'
                : language === 'si'
                ? 'නිල චක්‍රලේඛ, විභාග උපදෙස් හෝ යාවත්කාලීන කිරීම් පළ කිරීමට ඉහත "නව නිවේදනය" බොත්තම ක්ලික් කරන්න.'
                : 'Click "New Announcement" above to publish official circulars, examination instructions, or updates.'}
            </p>
          </div>
        ) : (
          filteredAnnouncements.map((ann) => {
            const isPointsAnn = ann.category === 'points_referral' || !!ann.pointsReward;
            const localizedAudience =
              ann.targetAudience === 'students'
                ? language === 'ta'
                  ? 'மாணவர்கள்'
                  : language === 'si'
                  ? 'සිසුන්'
                  : 'Students'
                : ann.targetAudience === 'admins'
                ? language === 'ta'
                  ? 'நிர்வாகிகள்'
                  : language === 'si'
                  ? 'පරිපාලකයින්'
                  : 'Admins'
                : language === 'ta'
                ? 'அனைவரும்'
                : language === 'si'
                ? 'සැමට'
                : 'All';
            return (
              <div
                key={ann.id}
                className={`bg-white border rounded-2xl p-4 sm:p-5 transition-all shadow-2xs relative ${
                  ann.isPinned
                    ? 'border-amber-300 bg-gradient-to-r from-amber-50/30 via-white to-white'
                    : 'border-slate-200'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {ann.isPinned && (
                        <span className="text-[10px] font-bold text-amber-800 bg-amber-100 border border-amber-300 px-2 py-0.5 rounded-full flex items-center gap-1">
                          <Pin className="w-3 h-3 fill-amber-700" />
                          <span>
                            {language === 'ta'
                              ? 'பொருத்தப்பட்டது'
                              : language === 'si'
                              ? 'අමුණා ඇත'
                              : 'Pinned'}
                          </span>
                        </span>
                      )}

                      {isPointsAnn && (
                        <span className="text-[10px] font-black text-amber-800 bg-amber-50 border border-amber-300 px-2 py-0.5 rounded-full flex items-center gap-1">
                          <Coins className="w-3 h-3 text-amber-500 fill-amber-400" />
                          <span>
                            {(language === 'ta' && ann.badgeTextTa) ||
                              ann.badgeText ||
                              (language === 'ta'
                                ? `🎁 +${ann.pointsReward} புள்ளிகள்`
                                : language === 'si'
                                ? `🎁 +${ann.pointsReward} ලකුණු`
                                : `🎁 +${ann.pointsReward} Points`)}
                          </span>
                        </span>
                      )}

                      <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full uppercase">
                        {language === 'ta'
                          ? `இலக்கு: ${localizedAudience}`
                          : language === 'si'
                          ? `ඉලක්කය: ${localizedAudience}`
                          : `Audience: ${localizedAudience}`}
                      </span>

                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        ann.targetGrade
                          ? 'bg-purple-100 text-purple-900 border border-purple-300'
                          : 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                      }`}>
                        {ann.targetGrade
                          ? `🎯 ${formatGradeLabel(ann.targetGrade, language)}`
                          : language === 'ta'
                          ? '🌐 அனைத்து தரங்களும்'
                          : language === 'si'
                          ? '🌐 සියලුම ශ්‍රේණි'
                          : '🌐 All Grades'}
                      </span>

                      <span className="text-[11px] text-slate-400 flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        <span>
                          {ann.publishedAt?.split('T')[0] ||
                            (language === 'ta' ? 'சமீபத்தியது' : language === 'si' ? 'මෑතකදී' : 'Recent')}
                        </span>
                      </span>
                    </div>

                    <h3 className="text-sm sm:text-base font-extrabold text-slate-900 leading-snug">
                      {language === 'ta' && ann.titleTa
                        ? ann.titleTa
                        : language === 'si' && ann.titleSi
                        ? ann.titleSi
                        : ann.title}
                    </h3>

                    <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">
                      {language === 'ta' && ann.contentTa
                        ? ann.contentTa
                        : language === 'si' && ann.contentSi
                        ? ann.contentSi
                        : ann.content}
                    </p>

                    {ann.actionLabel && (
                      <div className="pt-1">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 bg-blue-50 px-3 py-1 rounded-lg border border-blue-200">
                          <span>{language === 'ta' && ann.actionLabelTa ? ann.actionLabelTa : ann.actionLabel}</span>
                          <ExternalLink className="w-3 h-3" />
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-start">
                    <button
                      onClick={() => handleTogglePin(ann)}
                      className={`p-1.5 rounded-lg border transition-colors ${
                        ann.isPinned
                          ? 'text-amber-700 bg-amber-50 border-amber-300'
                          : 'text-slate-400 hover:bg-slate-100 border-slate-200'
                      }`}
                      title={
                        ann.isPinned
                          ? language === 'ta'
                            ? 'பொருத்தத்தை நீக்கு'
                            : language === 'si'
                            ? 'ඇමුණුම ඉවත් කරන්න'
                            : 'Unpin'
                          : language === 'ta'
                          ? 'மேலே பொருத்து'
                          : language === 'si'
                          ? 'ඉහළට අමුණන්න'
                          : 'Pin to top'
                      }
                    >
                      <Pin className={`w-3.5 h-3.5 ${ann.isPinned ? 'fill-amber-600' : ''}`} />
                    </button>

                    <button
                      onClick={() => openEditModal(ann)}
                      className="p-1.5 text-blue-700 hover:bg-blue-50 border border-blue-200 rounded-lg transition-colors"
                      title={language === 'ta' ? 'திருத்து' : language === 'si' ? 'සංස්කරණය කරන්න' : 'Edit'}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>

                    <button
                      onClick={() => setAnnToDelete(ann)}
                      className="p-1.5 text-red-600 hover:bg-red-50 border border-red-200 rounded-lg transition-colors"
                      title={language === 'ta' ? 'நீக்கு' : language === 'si' ? 'මකන්න' : 'Delete'}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* CREATE / EDIT ANNOUNCEMENT MODAL */}
      {isModalOpen && (
        <Modal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          title={
            editingAnn
              ? language === 'ta'
                ? 'அறிவிப்பைத் திருத்தவும்'
                : language === 'si'
                ? 'නිවේදනය සංස්කරණය කරන්න'
                : 'Edit Announcement'
              : language === 'ta'
              ? 'புதிய அதிகாரப்பூர்வ அறிவிப்பு'
              : language === 'si'
              ? 'නිල නිවේදනයක් පළ කරන්න'
              : 'Publish Official Announcement'
          }
          subtitle={
            language === 'ta'
              ? 'தள அறிவிப்புகள், தேர்வு சுற்றறிக்கைகள் அல்லது போட்டித் தகவல்களை வெளியிடவும்'
              : language === 'si'
              ? 'වේදිකා නිවේදන, විභාග චක්‍රලේඛ හෝ තරඟ යාවත්කාලීන කිරීම් පළ කරන්න'
              : 'Publish platform notices, examination circulars, or competition updates'
          }
        >
          <form onSubmit={handleSaveAnnouncement} className="space-y-4 text-xs">
            {/* Category, Audience & Target Grade */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {language === 'ta' ? 'பிரிவு *' : language === 'si' ? 'ප්‍රවර්ගය *' : 'Category *'}
                </label>
                <select
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value as any)}
                  className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-medium"
                >
                  <option value="general">
                    {language === 'ta'
                      ? '📢 பொதுவான கல்வி அறிவிப்பு'
                      : language === 'si'
                      ? '📢 සාමාන්‍ය අධ්‍යයන නිවේදනය'
                      : '📢 General Academic Notice'}
                  </option>
                  <option value="competition">
                    {language === 'ta'
                      ? '📝 போட்டிகள் & ஒலிம்பியாட்கள்'
                      : language === 'si'
                      ? '📝 තරඟ සහ ඔලිම්පියාඩ්'
                      : '📝 Competitions & Olympiads'}
                  </option>
                  <option value="award">
                    {language === 'ta'
                      ? '🏆 விருதுகள், பரிசுகள் & முடிவுகள்'
                      : language === 'si'
                      ? '🏆 සම්මාන, ත්‍යාග සහ ප්‍රතිඵල'
                      : '🏆 Awards, Prizes & Results'}
                  </option>
                  <option value="points_referral">
                    {language === 'ta'
                      ? '🎁 புள்ளிகள் & பரிந்துரை அறிவிப்புகள்'
                      : language === 'si'
                      ? '🎁 ලකුණු සහ යොමු යාවත්කාලීන'
                      : '🎁 Points & Referral Updates'}
                  </option>
                  <option value="urgent">
                    {language === 'ta'
                      ? '🚨 அவசர சுற்றறிக்கை'
                      : language === 'si'
                      ? '🚨 හදිසි චක්‍රලේඛය'
                      : '🚨 Urgent Circular'}
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {language === 'ta' ? 'இலக்கு பார்வையாளர்கள்' : language === 'si' ? 'ඉලක්කගත පිරිස' : 'Target Audience'}
                </label>
                <select
                  value={formAudience}
                  onChange={(e) => setFormAudience(e.target.value as any)}
                  className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-medium"
                >
                  <option value="all">
                    {language === 'ta'
                      ? 'அனைவரும் (மாணவர்கள் & நிர்வாகிகள்)'
                      : language === 'si'
                      ? 'සැමට (සිසුන් සහ පරිපාලකයින්)'
                      : 'Everyone (Students & Admins)'}
                  </option>
                  <option value="students">
                    {language === 'ta'
                      ? 'மாணவர்கள் மட்டும்'
                      : language === 'si'
                      ? 'සිසුන් සඳහා පමණි'
                      : 'Students Only'}
                  </option>
                  <option value="admins">
                    {language === 'ta'
                      ? 'நிர்வாகிகள் மட்டும்'
                      : language === 'si'
                      ? 'පරිපාලකයින් සඳහා පමණි'
                      : 'Admins Only'}
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {language === 'ta' ? 'இலக்கு தரம்' : language === 'si' ? 'ඉලක්කගත ශ්‍රේණිය' : 'Target Grade'}
                </label>
                <select
                  value={formGrade}
                  onChange={(e) => setFormGrade(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-medium"
                >
                  <option value="all">
                    {language === 'ta'
                      ? '🌐 அனைத்து தரங்களும்'
                      : language === 'si'
                      ? '🌐 සියලුම ශ්‍රේණි'
                      : '🌐 All Grades (Open)'}
                  </option>
                  <option value="Grade 1">{language === 'ta' ? 'தரம் 1' : language === 'si' ? '1 ශ්‍රේණිය' : 'Grade 1'}</option>
                  <option value="Grade 2">{language === 'ta' ? 'தரம் 2' : language === 'si' ? '2 ශ්‍රේණිය' : 'Grade 2'}</option>
                  <option value="Grade 3">{language === 'ta' ? 'தரம் 3' : language === 'si' ? '3 ශ්‍රේණිය' : 'Grade 3'}</option>
                  <option value="Grade 4">{language === 'ta' ? 'தரம் 4' : language === 'si' ? '4 ශ්‍රේණිය' : 'Grade 4'}</option>
                  <option value="Grade 5 (Scholarship)">
                    {language === 'ta'
                      ? 'தரம் 5 (புலமைப்பரிசில்)'
                      : language === 'si'
                      ? '5 ශ්‍රේණිය (ශිෂ්‍යත්ව)'
                      : 'Grade 5 (Scholarship)'}
                  </option>
                  <option value="Grade 6">{language === 'ta' ? 'தரம் 6' : language === 'si' ? '6 ශ්‍රේණිය' : 'Grade 6'}</option>
                  <option value="Grade 7">{language === 'ta' ? 'தரம் 7' : language === 'si' ? '7 ශ්‍රේණිය' : 'Grade 7'}</option>
                  <option value="Grade 8">{language === 'ta' ? 'தரம் 8' : language === 'si' ? '8 ශ්‍රේණිය' : 'Grade 8'}</option>
                  <option value="Grade 9">{language === 'ta' ? 'தரம் 9' : language === 'si' ? '9 ශ්‍රේණිය' : 'Grade 9'}</option>
                  <option value="Grade 10">{language === 'ta' ? 'தரம் 10' : language === 'si' ? '10 ශ්‍රේණිය' : 'Grade 10'}</option>
                  <option value="Grade 11 (O/L)">{language === 'ta' ? 'தரம் 11 (O/L)' : language === 'si' ? '11 ශ්‍රේණිය (සා.පෙළ)' : 'Grade 11 (O/L)'}</option>
                  <option value="Grade 12 (A/L)">{language === 'ta' ? 'தரம் 12 (A/L)' : language === 'si' ? '12 ශ්‍රේණිය (උ.පෙළ)' : 'Grade 12 (A/L)'}</option>
                  <option value="Grade 13 (A/L)">{language === 'ta' ? 'தரம் 13 (A/L)' : language === 'si' ? '13 ශ්‍රේණිය (උ.පෙළ)' : 'Grade 13 (A/L)'}</option>
                </select>
              </div>
            </div>

            {/* Title (English, Tamil & Sinhala) */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                {language === 'ta'
                  ? 'தலைப்பு (ஆங்கிலம்) *'
                  : language === 'si'
                  ? 'මාතෘකාව (ඉංග්‍රීසි) *'
                  : 'Title (English) *'}
              </label>
              <input
                type="text"
                required
                placeholder={
                  language === 'ta'
                    ? 'எ.கா: தேசிய கணித ஒலிம்பியாட் 2026 தேர்வு அறிவிப்பு'
                    : language === 'si'
                    ? 'උදා: National Mathematics Olympiad 2026 Examination Notice'
                    : 'e.g. National Mathematics Olympiad 2026 Examination Notice'
                }
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-medium"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                {language === 'ta'
                  ? 'தமிழ் தலைப்பு (விருப்பத்திற்குரியது)'
                  : language === 'si'
                  ? 'දෙමළ මාතෘකාව (විකල්ප)'
                  : 'Title in Tamil (Optional)'}
              </label>
              <input
                type="text"
                placeholder={
                  language === 'ta'
                    ? 'எ.கா: தேசிய கணித ஒலிம்பியாட் 2026 தேர்வு சுற்றறிக்கை'
                    : language === 'si'
                    ? 'දෙමළ මාතෘකාව ඇතුළත් කරන්න...'
                    : 'Enter Tamil announcement title...'
                }
                value={formTitleTa}
                onChange={(e) => setFormTitleTa(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                {language === 'ta'
                  ? 'சிங்களத் தலைப்பு (விருப்பத்திற்குரியது)'
                  : language === 'si'
                  ? 'සිංහල මාතෘකාව (විකල්ප)'
                  : 'Title in Sinhala (Optional)'}
              </label>
              <input
                type="text"
                placeholder={
                  language === 'ta'
                    ? 'சிங்களத் தலைப்பை உள்ளிடவும்...'
                    : language === 'si'
                    ? 'උදා: ජාතික ගණිත ඔලිම්පියාඩ් 2026 විභාග නිවේදනය'
                    : 'Enter Sinhala announcement title...'
                }
                value={formTitleSi}
                onChange={(e) => setFormTitleSi(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
              />
            </div>

            {/* Content (English, Tamil & Sinhala) */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                {language === 'ta'
                  ? 'அறிவிப்பு உள்ளடக்கம் (ஆங்கிலம்) *'
                  : language === 'si'
                  ? 'නිවේදන අන්තර්ගතය (ඉංග්‍රීසි) *'
                  : 'Announcement Content (English) *'}
              </label>
              <textarea
                required
                rows={4}
                placeholder={
                  language === 'ta'
                    ? 'முழுமையான விவரங்கள், தேர்வுத் திகதிகள், தகுதி மற்றும் வழிகாட்டல்களை எழுதவும்...'
                    : language === 'si'
                    ? 'සම්පූර්ණ විස්තර, විභාග දිනයන්, සුදුසුකම් සහ උපදෙස් ලියන්න...'
                    : 'Write full details, examination dates, eligibility, and instructions...'
                }
                value={formContent}
                onChange={(e) => setFormContent(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                {language === 'ta'
                  ? 'தமிழ் விளக்கம் (விருப்பத்திற்குரியது)'
                  : language === 'si'
                  ? 'දෙමළ විස්තරය (විකල්ප)'
                  : 'Content in Tamil (Optional)'}
              </label>
              <textarea
                rows={3}
                placeholder={
                  language === 'ta'
                    ? 'முழுமையான அறிவிப்பு விபரம், தேர்வு வழிகாட்டல்கள் தமிழில்...'
                    : language === 'si'
                    ? 'දෙමළ භාෂාවෙන් නිවේදන විස්තර ඇතුළත් කරන්න...'
                    : 'Write Tamil notice details and examination instructions...'
                }
                value={formContentTa}
                onChange={(e) => setFormContentTa(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                {language === 'ta'
                  ? 'சிங்கள விளக்கம் (விருப்பத்திற்குரியது)'
                  : language === 'si'
                  ? 'සිංහල විස්තරය (විකල්ප)'
                  : 'Content in Sinhala (Optional)'}
              </label>
              <textarea
                rows={3}
                placeholder={
                  language === 'ta'
                    ? 'சிங்களத்தில் அறிவிப்பு விபரங்களை உள்ளிடவும்...'
                    : language === 'si'
                    ? 'සම්පූර්ණ නිවේදන විස්තර සහ විභාග උපදෙස් සිංහලෙන් ලියන්න...'
                    : 'Write Sinhala notice details and examination instructions...'
                }
                value={formContentSi}
                onChange={(e) => setFormContentSi(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
              />
            </div>

            {/* Optional Points & Referral Incentive */}
            {formCategory === 'points_referral' && (
              <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-xl space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 flex items-center gap-1">
                  <Coins className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                  <span>
                    {language === 'ta'
                      ? 'புள்ளிகள் & பரிந்துரை ஊக்க விருப்பங்கள்'
                      : language === 'si'
                      ? 'ලකුණු සහ යොමු දිරිගැන්වීම් විකල්ප'
                      : 'Points & Referral Incentive Options'}
                  </span>
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] text-slate-600 mb-0.5">
                      {language === 'ta'
                        ? 'புள்ளி வெகுமதி (போனஸ் புள்ளிகள்)'
                        : language === 'si'
                        ? 'ලකුණු ත්‍යාගය (බෝනස් ලකුණු)'
                        : 'Points Reward (Bonus PTS)'}
                    </label>
                    <input
                      type="number"
                      placeholder="25"
                      value={formPoints}
                      onChange={(e) => setFormPoints(e.target.value)}
                      className="w-full px-2.5 py-1 text-xs bg-white border border-slate-200 rounded-lg text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-600 mb-0.5">
                      {language === 'ta'
                        ? 'அடையாள உரை'
                        : language === 'si'
                        ? 'ලාංඡන පෙළ'
                        : 'Badge Text'}
                    </label>
                    <input
                      type="text"
                      placeholder={
                        language === 'ta'
                          ? 'எ.கா: 🪙 25 புள்ளிகள்'
                          : language === 'si'
                          ? 'උදා: 🪙 ලකුණු 25'
                          : 'e.g. 🪙 25 PTS'
                      }
                      value={formBadgeText}
                      onChange={(e) => setFormBadgeText(e.target.value)}
                      className="w-full px-2.5 py-1 text-xs bg-white border border-slate-200 rounded-lg text-slate-800"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Action Call to Action */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {language === 'ta' ? 'இலக்குப் பக்கம்' : language === 'si' ? 'ගමනාන්ත පිටුව' : 'Destination Tab'}
                </label>
                <select
                  value={formActionUrl}
                  onChange={(e) => setFormActionUrl(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                >
                  <option value="">
                    {language === 'ta'
                      ? 'எதுவுமில்லை (பொத்தான் இல்லை)'
                      : language === 'si'
                      ? 'කිසිවක් නැත (බොත්තමක් නැත)'
                      : 'None (No Button)'}
                  </option>
                  <option value="competitions">
                    {language === 'ta' ? 'போட்டிகள் அரங்கம்' : language === 'si' ? 'තරඟ පිටිය' : 'Competitions Arena'}
                  </option>
                  <option value="results">
                    {language === 'ta' ? 'எனது முடிவுகள்' : language === 'si' ? 'මගේ ප්‍රතිඵල' : 'My Results'}
                  </option>
                  <option value="referral">
                    {language === 'ta'
                      ? 'பரிந்துரை & புள்ளிகள் மையம்'
                      : language === 'si'
                      ? 'යොමු කිරීම් සහ ලකුණු මධ්‍යස්ථානය'
                      : 'Referral & Points Hub'}
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {language === 'ta'
                    ? 'பொத்தான் உரை (விருப்பத்திற்குரியது)'
                    : language === 'si'
                    ? 'බොත්තම් පෙළ (විකල්ප)'
                    : 'Button Label (Optional)'}
                </label>
                <input
                  type="text"
                  placeholder={
                    language === 'ta'
                      ? 'எ.கா: போட்டிகளைப் பார்'
                      : language === 'si'
                      ? 'උදා: තරඟ බලන්න'
                      : 'e.g. View Competitions'
                  }
                  value={formActionLabel}
                  onChange={(e) => setFormActionLabel(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                />
              </div>
            </div>

            {/* Pin Toggle */}
            <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
              <label htmlFor="pin-announcement" className="text-xs font-semibold text-slate-700 cursor-pointer flex items-center gap-1.5">
                <Pin className="w-3.5 h-3.5 text-amber-600" />
                <span>
                  {language === 'ta'
                    ? 'முக்கிய அறிவிப்பாக மேலே பொருத்துக'
                    : language === 'si'
                    ? 'දැන්වීම් පුවරුවේ ඉහළටම අමුණන්න'
                    : 'Pin announcement to top of notice board'}
                </span>
              </label>
              <input
                id="pin-announcement"
                type="checkbox"
                checked={formIsPinned}
                onChange={(e) => setFormIsPinned(e.target.checked)}
                className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
              />
            </div>

            {/* Submit Buttons */}
            <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
              >
                {language === 'ta' ? 'ரத்து' : language === 'si' ? 'අවලංගු කරන්න' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-4 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-bold disabled:opacity-50"
              >
                {isSubmitting
                  ? language === 'ta'
                    ? 'வெளியிடப்படுகிறது...'
                    : language === 'si'
                    ? 'ප්‍රකාශයට පත් කරමින්...'
                    : 'Publishing...'
                  : editingAnn
                  ? language === 'ta'
                    ? 'புதுப்பிக்கவும்'
                    : language === 'si'
                    ? 'යාවත්කාලීන කරන්න'
                    : 'Update Notice'
                  : language === 'ta'
                  ? 'ஒளிபரப்பு செய்க'
                  : language === 'si'
                  ? 'නිවේදනය ප්‍රකාශ කරන්න'
                  : 'Broadcast Notice'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {annToDelete && (
        <Modal
          isOpen={!!annToDelete}
          onClose={() => setAnnToDelete(null)}
          title={
            language === 'ta'
              ? 'அறிவிப்பை நீக்குதல்'
              : language === 'si'
              ? 'නිවේදනය මකා දැමීම'
              : 'Delete Announcement'
          }
          subtitle={
            language === 'ta'
              ? 'இந்தச் செயலை மீண்டும் மாற்ற முடியாது'
              : language === 'si'
              ? 'මෙම ක්‍රියාව ආපසු හැරවිය නොහැක'
              : 'This action cannot be undone'
          }
        >
          <div className="space-y-4 text-xs">
            <p className="text-slate-600">
              {language === 'ta'
                ? `"${annToDelete.titleTa || annToDelete.title}" என்ற அறிவிப்பை நிரந்தரமாக நீக்க விரும்புகிறீர்களா?`
                : language === 'si'
                ? `"${annToDelete.titleSi || annToDelete.title}" නිවේදනය ස්ථිරවම මකා දැමීමට ඔබට විශ්වාසද?`
                : `Are you sure you want to permanently delete the announcement "${annToDelete.title}"?`}
            </p>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                onClick={() => setAnnToDelete(null)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
              >
                {language === 'ta' ? 'ரத்து' : language === 'si' ? 'අවලංගු කරන්න' : 'Cancel'}
              </button>
              <button
                onClick={handleDelete}
                className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold"
              >
                {language === 'ta'
                  ? 'உறுதியாக நீக்குக'
                  : language === 'si'
                  ? 'ඔව්, මකන්න'
                  : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { Badge } from '../common/Badge';
import { Competition, CompetitionParticipant, DbPayment, DbVerificationPhoto } from '../../types';
import { useApp } from '../../context/AppContext';
import { formatGradeLabel } from '../../lib/gradeUtils';
import {
  Users,
  Search,
  School,
  Download,
  CheckCircle2,
  AlertCircle,
  CreditCard,
  Camera,
  Check,
  X,
  FileText,
  ZoomIn,
  MessageSquare,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import {
  formatExam15MinAlertMessage,
  buildWhatsappChatUrl,
  logWhatsappSmsDispatch,
} from '../../utils/whatsappSmsNotificationService';

interface CompetitionParticipantsModalProps {
  isOpen: boolean;
  onClose: () => void;
  competition: Competition | null;
}

type ModalTab = 'candidates' | 'payments' | 'verifications';

export const CompetitionParticipantsModal: React.FC<CompetitionParticipantsModalProps> = ({
  isOpen,
  onClose,
  competition,
}) => {
  const { payments, verificationPhotos, updatePaymentStatus, removeDuplicateCompetitionParticipants, language } = useApp();
  const [activeTab, setActiveTab] = useState<ModalTab>('candidates');
  const [searchTerm, setSearchTerm] = useState('');
  const [previewPhotoUrl, setPreviewPhotoUrl] = useState<string | null>(null);
  const [isRemovingDuplicates, setIsRemovingDuplicates] = useState(false);
  const [dedupSuccessMessage, setDedupSuccessMessage] = useState<string | null>(null);

  if (!competition) return null;

  const tr = (en: string, ta: string, si: string) =>
    language === 'ta' ? ta : language === 'si' ? si : en;

  const participants: CompetitionParticipant[] = competition.participants || [];
  const compPayments: DbPayment[] = payments.filter((p) => p.competitionId === competition.id);
  const compPhotos: DbVerificationPhoto[] = verificationPhotos.filter(
    (v) => v.competitionId === competition.id
  );

  // Detect duplicate participant entries by studentId or normalized email
  const { duplicateParticipantCount, duplicateParticipantIndices } = React.useMemo(() => {
    const seenIds = new Set<string>();
    const seenEmails = new Set<string>();
    const dupIndices = new Set<number>();

    participants.forEach((p, idx) => {
      const idKey = (p.studentId || '').trim();
      const emailKey = (p.email || '').trim().toLowerCase();
      if ((idKey && seenIds.has(idKey)) || (emailKey && seenEmails.has(emailKey))) {
        dupIndices.add(idx);
      } else {
        if (idKey) seenIds.add(idKey);
        if (emailKey) seenEmails.add(emailKey);
      }
    });

    return {
      duplicateParticipantCount: dupIndices.size,
      duplicateParticipantIndices: dupIndices,
    };
  }, [participants]);

  const handleRemoveDuplicateParticipants = async () => {
    if (duplicateParticipantCount === 0 || isRemovingDuplicates) return;
    setIsRemovingDuplicates(true);
    try {
      const removedCount = await removeDuplicateCompetitionParticipants(competition.id);
      setDedupSuccessMessage(
        removedCount > 0
          ? tr(
              `Removed ${removedCount} duplicate registration${removedCount > 1 ? 's' : ''} from this competition.`,
              `இந்தப் போட்டியிலிருந்து ${removedCount} நகல் பதிவு(கள்) நீக்கப்பட்டன.`,
              `මෙම තරඟයෙන් අනුපිටපත් ලියාපදිංචි කිරීම් ${removedCount} ක් ඉවත් කරන ලදී.`
            )
          : tr(
              'No duplicate entries remained.',
              'நகல் பதிவுகள் எதுவும் மீதமில்லை.',
              'අනුපිටපත් සටහන් කිසිවක් ඉතිරිව නැත.'
            )
      );
      setTimeout(() => setDedupSuccessMessage(null), 4000);
    } finally {
      setIsRemovingDuplicates(false);
    }
  };

  const indexedParticipants = participants.map((p, idx) => ({ participant: p, originalIdx: idx }));

  const filteredParticipants = indexedParticipants.filter(({ participant: p }) => {
    const term = searchTerm.toLowerCase();
    return (
      p.studentName.toLowerCase().includes(term) ||
      (p.email && p.email.toLowerCase().includes(term)) ||
      (p.school && p.school.toLowerCase().includes(term)) ||
      (p.grade && p.grade.toLowerCase().includes(term))
    );
  });

  const filteredPayments = compPayments.filter((p) => {
    const term = searchTerm.toLowerCase();
    return (
      (p.studentName && p.studentName.toLowerCase().includes(term)) ||
      p.studentId.toLowerCase().includes(term) ||
      (p.transactionReference && p.transactionReference.toLowerCase().includes(term)) ||
      (p.paymentMethod && p.paymentMethod.toLowerCase().includes(term))
    );
  });

  const filteredPhotos = compPhotos.filter((v) => {
    const term = searchTerm.toLowerCase();
    return (
      (v.studentName && v.studentName.toLowerCase().includes(term)) ||
      v.studentId.toLowerCase().includes(term)
    );
  });

  const handleExportCsv = () => {
    if (participants.length === 0) return;
    const headers = ['Student ID', 'Full Name', 'Email', 'Institution / School', 'Grade', 'Registered At'];
    const rows = participants.map((p) => [
      p.studentId,
      `"${p.studentName.replace(/"/g, '""')}"`,
      `"${p.email.replace(/"/g, '""')}"`,
      `"${(p.school || '').replace(/"/g, '""')}"`,
      `"${(p.grade || '').replace(/"/g, '""')}"`,
      p.registeredAt,
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `${competition.code || 'COMP'}_participants.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`${tr('Management Desk', 'மேலாண்மை பலகை', 'කළමනාකරණ පුවරුව')}: ${competition.title}`}
      subtitle={tr(
        `Enrolled Candidates & Verification for ${competition.code || competition.id}`,
        `${competition.code || competition.id} - பதிவுசெய்த போட்டியாளர்கள் மற்றும் சரிபார்ப்பு`,
        `${competition.code || competition.id} සඳහා ලියාපදිංචි අපේක්ෂකයින් සහ සත්‍යාපනය`
      )}
      maxWidthClass="max-w-5xl"
    >
      <div className="space-y-5">
        {/* KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3.5 rounded-xl bg-blue-50/60 border border-blue-100 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold text-sm shadow-2xs">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold text-blue-700 uppercase tracking-wide">
                {tr('Total Candidates', 'மொத்த போட்டியாளர்கள்', 'මුළු අපේක්ෂකයින්')}
              </p>
              <p className="text-lg font-bold text-slate-900">{competition.enrolledCount || participants.length}</p>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-100 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold text-sm shadow-2xs">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold text-emerald-700 uppercase tracking-wide">
                {tr('Fee Verifications', 'கட்டண சரிபார்ப்புகள்', 'ගාස්තු සත්‍යාපන')}
              </p>
              <p className="text-lg font-bold text-slate-900">
                {compPayments.length} {tr('Records', 'பதிவுகள்', 'වාර්තා')}
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-purple-50/60 border border-purple-100 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-purple-600 text-white flex items-center justify-center font-bold text-sm shadow-2xs">
                <Camera className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] font-semibold text-purple-700 uppercase tracking-wide">
                  {tr('Camera Photos', 'கெமரா புகைப்படங்கள்', 'කැමරා ඡායාරූප')}
                </p>
                <p className="text-lg font-bold text-slate-900">
                  {compPhotos.length} {tr('Verified', 'சரிபார்க்கப்பட்டது', 'සත්‍යාපිතයි')}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={participants.length === 0}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{tr('Export CSV', 'CSV பதிவிறக்கு', 'CSV බාගන්න')}</span>
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-2 border-b border-slate-200 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('candidates')}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'candidates'
                ? 'border-blue-600 text-blue-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>
              {tr('Enrolled Candidates', 'பதிவுசெய்த மாணவர்கள்', 'ලියාපදිංචි අපේක්ෂකයින්')} ({participants.length})
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('payments')}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'payments'
                ? 'border-blue-600 text-blue-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <CreditCard className="w-4 h-4" />
            <span>
              {tr('Payments & Fees', 'கட்டணங்கள் & பற்றுச்சீட்டு', 'ගෙවීම් සහ ගාස්තු')} ({compPayments.length})
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('verifications')}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'verifications'
                ? 'border-blue-600 text-blue-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Camera className="w-4 h-4" />
            <span>
              {tr('Camera Verifications', 'கெமரா சரிபார்ப்புகள்', 'කැමරා සත්‍යාපන')} ({compPhotos.length})
            </span>
          </button>
        </div>

        {/* Search Bar */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder={
              activeTab === 'candidates'
                ? tr(
                    'Search candidate by name, school, email, or grade...',
                    'பெயர், பாடசாலை, மின்னஞ்சல் அல்லது தரம் மூலம் தேடுக...',
                    'නම, පාසල, විද්‍යුත් තැපෑල හෝ ශ්‍රේණිය අනුව සොයන්න...'
                  )
                : activeTab === 'payments'
                ? tr(
                    'Search payments by student name, transaction ID, or method...',
                    'மாணவர் பெயர், பரிவர்த்தனை எண் அல்லது முறை மூலம் தேடுக...',
                    'ශිෂ්‍ය නම, ගනුදෙනු අංකය හෝ ක්‍රමය අනුව ගෙවීම් සොයන්න...'
                  )
                : tr(
                    'Search verification photos by candidate name or ID...',
                    'மாணவர் பெயர் அல்லது ID மூலம் புகைப்படங்களைத் தேடுக...',
                    'අපේක්ෂක නම හෝ අංකය අනුව සත්‍යාපන ඡායාරූප සොයන්න...'
                  )
            }
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-slate-200 bg-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
          />
        </div>

        {/* 1. CANDIDATES TAB */}
        {activeTab === 'candidates' && (
          <div className="space-y-3">
            {dedupSuccessMessage && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{dedupSuccessMessage}</span>
              </div>
            )}

            {duplicateParticipantCount > 0 && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-amber-900">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <div className="text-xs">
                    <span className="font-bold">
                      {tr(
                        `${duplicateParticipantCount} duplicate registration${duplicateParticipantCount > 1 ? 's' : ''} detected`,
                        `${duplicateParticipantCount} நகல் பதிவு(கள்) கண்டறியப்பட்டன`,
                        `අනුපිටපත් ලියාපදිංචි කිරීම් ${duplicateParticipantCount} ක් හඳුනාගෙන ඇත`
                      )}
                    </span>{' '}
                    <span className="text-amber-700">
                      {tr(
                        'in this competition roster (matching Student ID or Email).',
                        '(ஒரே மாணவர் எண் அல்லது மின்னஞ்சல் அடிப்படையில்).',
                        '(සමාන ශිෂ්‍ය අංකය හෝ විද්‍යුත් තැපෑල අනුව).'
                      )}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleRemoveDuplicateParticipants}
                  disabled={isRemovingDuplicates}
                  className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors shadow-2xs disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>
                    {isRemovingDuplicates
                      ? tr('Removing...', 'நீக்கப்படுகிறது...', 'ඉවත් කරමින්...')
                      : tr(
                          `Remove Duplicates (${duplicateParticipantCount})`,
                          `நகல்களை நீக்குக (${duplicateParticipantCount})`,
                          `අනුපිටපත් ඉවත් කරන්න (${duplicateParticipantCount})`
                        )}
                  </span>
                </button>
              </div>
            )}

            <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-2xs">
              <div className="max-h-96 overflow-y-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200 sticky top-0 z-10">
                    <tr>
                      <th className="px-4 py-3">{tr('Candidate', 'போட்டியாளர்', 'අපේක්ෂකයා')}</th>
                      <th className="px-4 py-3">{tr('Institution / School', 'பள்ளி / நிறுவனம்', 'පාසල / ආයතනය')}</th>
                      <th className="px-4 py-3">{tr('Grade Level', 'தரம்', 'ශ්‍රේණිය')}</th>
                      <th className="px-4 py-3">{tr('Registration Date', 'பதிவுத் திகதி', 'ලියාපදිංචි දිනය')}</th>
                      <th className="px-4 py-3 text-right">{tr('Status', 'நிலை', 'තත්ත්වය')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredParticipants.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-10 text-center text-slate-400">
                          <Users className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                          <p className="font-semibold text-slate-600">
                            {tr(
                              'No participants registered yet',
                              'இதுவரை எந்தப் போட்டியாளரும் பதிவுசெய்யவில்லை',
                              'තවමත් කිසිදු තරඟකරුවෙකු ලියාපදිංචි වී නොමැත'
                            )}
                          </p>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            {tr(
                              'Students register when the competition is Published or Registration Open.',
                              'போட்டி வெளியிடப்படும்போது அல்லது பதிவு திறக்கப்படும்போது மாணவர்கள் பதிவு செய்வார்கள்.',
                              'තරඟය ප්‍රකාශයට පත් කළ විට හෝ ලියාපදිංචිය විවෘත වූ විට සිසුන් ලියාපදිංචි වේ.'
                            )}
                          </p>
                        </td>
                      </tr>
                    ) : (
                      filteredParticipants.map(({ participant: p, originalIdx }) => {
                        const isDupRow = duplicateParticipantIndices.has(originalIdx);
                        const rawGrade = p.grade || competition.grade;
                        const displayGrade = rawGrade
                          ? formatGradeLabel(rawGrade, language)
                          : tr('Enrolled', 'பதிவுசெய்தவர்', 'ලියාපදිංචි');
                        return (
                          <tr
                            key={`${p.studentId || 'row'}-${originalIdx}`}
                            className={`transition-colors ${
                              isDupRow ? 'bg-amber-50/70 hover:bg-amber-50' : 'hover:bg-slate-50/60'
                            }`}
                          >
                            <td className="px-4 py-3 font-medium text-slate-900">
                              <div className="flex items-center gap-2.5">
                                <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-800 font-bold text-[11px] flex items-center justify-center shrink-0">
                                  {(String(p?.studentName || '').trim() || 'S').charAt(0).toUpperCase()}
                                </div>
                                <div>
                                  <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                                    <span>{p.studentName}</span>
                                    {isDupRow && (
                                      <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 border border-rose-200 text-[9px] font-bold uppercase">
                                        {tr('Duplicate', 'நகல்', 'අනුපිටපත')}
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[11px] text-slate-500 font-mono">{p.email}</div>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-slate-700">
                              <div className="flex items-center gap-1.5">
                                <School className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <span>{p.school || tr('Verified Secondary School', 'அங்கீகரிக்கப்பட்ட பாடசாலை', 'සත්‍යාපිත පාසල')}</span>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-slate-700">
                              <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-medium border border-slate-200">
                                {displayGrade}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-slate-500 text-[11px]">
                              {p.registeredAt
                                ? new Date(p.registeredAt).toLocaleDateString()
                                : tr('Active', 'செயலில்', 'ක්‍රියාකාරී')}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="flex items-center justify-end gap-2">
                                <Badge variant="success" className="text-[10px]">
                                  {tr('Enrolled', 'பதிவுசெய்தவர்', 'ලියාපදිංචි')}
                                </Badge>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const phone = (p as any).phone || (p as any).whatsappPhone || '0771234567';
                                    const msg = formatExam15MinAlertMessage(competition, p.studentName, language);
                                    logWhatsappSmsDispatch({
                                      studentId: p.studentId,
                                      studentName: p.studentName,
                                      recipientPhone: phone,
                                      channel: 'whatsapp',
                                      triggerType: '15_min_before_exam',
                                      competitionId: competition.id,
                                      competitionTitle: competition.title,
                                      messageText: msg,
                                      status: 'sent',
                                    });
                                    const waUrl = buildWhatsappChatUrl(phone, msg);
                                    window.open(waUrl, '_blank');
                                  }}
                                  className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-colors shadow-2xs"
                                  title={tr(
                                    'Send WhatsApp Exam Reminder Alert',
                                    'WhatsApp பரீட்சை நினைவூட்டல் அனுப்புக',
                                    'WhatsApp විභාග සිහිකැඳවීම යවන්න'
                                  )}
                                >
                                  <MessageSquare className="w-3 h-3 text-emerald-600" />
                                  <span>📲 {tr('Alert', 'எச்சரிக்கை', 'දැනුම්දීම')}</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* 2. PAYMENTS TAB */}
        {activeTab === 'payments' && (
          <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-2xs">
            <div className="max-h-96 overflow-y-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200 sticky top-0 z-10">
                  <tr>
                    <th className="px-4 py-3">{tr('Candidate', 'போட்டியாளர்', 'අපේක්ෂකයා')}</th>
                    <th className="px-4 py-3">{tr('Amount & Method', 'தொகை & முறை', 'මුදල සහ ක්‍රමය')}</th>
                    <th className="px-4 py-3">{tr('Reference / Slip', 'குறிப்பு / பற்றுச்சீட்டு', 'යොමු අංකය / රිසිට්පත')}</th>
                    <th className="px-4 py-3">{tr('Status', 'நிலை', 'තත්ත්වය')}</th>
                    <th className="px-4 py-3 text-right">{tr('Admin Actions', 'நிர்வாக செயல்கள்', 'පරිපාලක ක්‍රියාමාර්ග')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPayments.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-10 text-center text-slate-400">
                        <CreditCard className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                        <p className="font-semibold text-slate-600">
                          {tr(
                            'No payment records found',
                            'கட்டணப் பதிவுகள் எதுவும் இல்லை',
                            'ගෙවීම් වාර්තා හමු නොවීය'
                          )}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          {competition.entryType === 'Free'
                            ? tr(
                                'This is a Free assessment. No fee submission is required.',
                                'இது ஒரு இலவசப் போட்டி. கட்டணச் சமர்ப்பிப்பு தேவையில்லை.',
                                'මෙය නොමිලේ පැවැත්වෙන ඇගයීමකි. ගාස්තු ගෙවීමක් අවශ්‍ය නොවේ.'
                              )
                            : tr(
                                'Payments made by candidates will appear here for verification.',
                                'போட்டியாளர்கள் செலுத்திய கட்டணங்கள் சரிபார்ப்பதற்காக இங்கே தோன்றும்.',
                                'අපේක්ෂකයින් සිදු කරන ගෙවීම් සත්‍යාපනය සඳහා මෙහි දිස්වේ.'
                              )}
                        </p>
                      </td>
                    </tr>
                  ) : (
                    filteredPayments.map((pay) => (
                      <tr key={pay.paymentId} className="hover:bg-slate-50/60 transition-colors">
                        <td className="px-4 py-3 font-medium text-slate-900">
                          <div className="font-semibold text-slate-900">
                            {pay.studentName || tr('Candidate', 'போட்டியாளர்', 'අපේක්ෂකයා')}
                          </div>
                          <div className="text-[11px] text-slate-500 font-mono">
                            {tr('ID:', 'அடையாள எண்:', 'අංකය:')} {pay.studentId}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          <div className="font-bold text-slate-900">
                            {pay.currency || 'LKR'} {pay.amount.toLocaleString()}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {pay.paymentMethod || tr('IPG Online', 'ஆன்லைன் கட்டணம்', 'මාර්ගගත ගෙවීම')}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          <div className="font-mono text-[11px] text-slate-700">
                            {pay.transactionReference || pay.paymentId}
                          </div>
                          {pay.slipUrl ? (
                            <button
                              type="button"
                              onClick={() => setPreviewPhotoUrl(pay.slipUrl!)}
                              className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:text-blue-800"
                            >
                              <FileText className="w-3 h-3" />
                              <span>{tr('View Bank Slip', 'வங்கிப் பற்றுச்சீட்டைக் காண்க', 'බැංකු රිසිට්පත බලන්න')}</span>
                            </button>
                          ) : (
                            <span className="text-[10px] text-slate-400">
                              {tr('Instant Gateway', 'உடனடி கட்டண வாயில்', 'ක්ෂණික ගෙවීම් ද්වාරය')}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {pay.status === 'completed' ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                              <CheckCircle2 className="w-3 h-3" />
                              {tr('Approved', 'அங்கீகரிக்கப்பட்டது', 'අනුමතයි')}
                            </span>
                          ) : pay.status === 'pending' ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                              <AlertCircle className="w-3 h-3" />
                              {tr('Pending Verification', 'சரிபார்ப்பு நிலுவையில்', 'සත්‍යාපනය පොරොත්තුවේ')}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800">
                              <X className="w-3 h-3" />
                              {tr('Rejected', 'நிராகரிக்கப்பட்டது', 'ප්‍රතික්ෂේපිතයි')}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {pay.status !== 'completed' && (
                              <button
                                type="button"
                                onClick={() => updatePaymentStatus(pay.paymentId, 'completed', 'Approved by Academic Admin')}
                                className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-colors flex items-center gap-1"
                                title={tr('Approve Payment', 'கட்டணத்தை அங்கீகரி', 'ගෙවීම අනුමත කරන්න')}
                              >
                                <Check className="w-3 h-3" />
                                <span>{tr('Approve', 'அங்கீகரி', 'අනුමත කරන්න')}</span>
                              </button>
                            )}
                            {pay.status !== 'rejected' && (
                              <button
                                type="button"
                                onClick={() => updatePaymentStatus(pay.paymentId, 'rejected', 'Declined by Academic Admin')}
                                className="px-2 py-1 text-[11px] font-bold rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 transition-colors flex items-center gap-1"
                                title={tr('Reject Payment', 'கட்டணத்தை நிராகரி', 'ගෙවීම ප්‍රතික්ෂේප කරන්න')}
                              >
                                <X className="w-3 h-3" />
                                <span>{tr('Reject', 'நிராகரி', 'ප්‍රතික්ෂේප කරන්න')}</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 3. CAMERA VERIFICATIONS TAB */}
        {activeTab === 'verifications' && (
          <div>
            {filteredPhotos.length === 0 ? (
              <div className="p-10 border border-slate-200 rounded-xl text-center text-slate-400 bg-white">
                <Camera className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                <p className="font-semibold text-slate-600">
                  {tr(
                    'No verification photos taken yet',
                    'சரிபார்ப்புப் புகைப்படங்கள் எதுவும் எடுக்கப்படவில்லை',
                    'තවමත් සත්‍යාපන ඡායාරූප ගෙන නොමැත'
                  )}
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {tr(
                    'Candidates taking Exam competitions capture real-time webcam snapshots before entry.',
                    'பரீட்சைப் போட்டிகளில் பங்கேற்கும் மாணவர்கள் நுழையும் முன் நேரடி கெமராப் புகைப்படத்தை எடுப்பார்கள்.',
                    'විභාග තරඟ සඳහා පෙනී සිටින අපේක්ෂකයින් ඇතුළු වීමට පෙර සජීවී කැමරා ඡායාරූප ලබා ගනී.'
                  )}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 max-h-96 overflow-y-auto p-1">
                {filteredPhotos.map((v) => (
                  <div
                    key={v.verificationId}
                    className="p-2.5 rounded-xl border border-slate-200 bg-white shadow-2xs space-y-2 group"
                  >
                    <div className="relative aspect-video rounded-lg overflow-hidden bg-slate-100 border border-slate-200">
                      <img
                        src={v.photoUrl}
                        alt={tr(
                          `Verification of ${v.studentName || 'Candidate'}`,
                          `${v.studentName || 'போட்டியாளர்'} சரிபார்ப்பு`,
                          `${v.studentName || 'අපේක්ෂකයා'} සත්‍යාපනය`
                        )}
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setPreviewPhotoUrl(v.photoUrl)}
                        className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white"
                        title={tr('Zoom Photo', 'புகைப்படத்தை பெரிதாக்கு', 'ඡායාරූපය විශාල කරන්න')}
                      >
                        <ZoomIn className="w-5 h-5" />
                      </button>
                    </div>
                    <div className="space-y-0.5">
                      <p className="font-bold text-slate-900 text-xs truncate">
                        {v.studentName || tr('Candidate', 'போட்டியாளர்', 'අපේක්ෂකයා')}
                      </p>
                      <p className="text-[10px] text-slate-500 font-mono truncate">
                        {v.studentId}
                      </p>
                      <p className="text-[10px] text-emerald-700 font-semibold flex items-center gap-1">
                        <CheckCircle2 className="w-2.5 h-2.5" />
                        {new Date(v.createdAt).toLocaleDateString()} {new Date(v.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Modal footer */}
        <div className="flex justify-between items-center text-xs text-slate-500 pt-2 border-t border-slate-100">
          <span>
            {tr(
              'HNC Competition Governance • Real-time Cloud Synchronization',
              'HNC Competition ஆளுகை • நேரடி மேகக் கணினி ஒத்திசைவு',
              'HNC Competition පාලනය • සජීවී වලාකුළු සමමුහුර්තකරණය'
            )}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
          >
            {tr('Close', 'மூடுக', 'වසන්න')}
          </button>
        </div>
      </div>

      {/* Full Photo Zoom Modal */}
      {previewPhotoUrl && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="max-w-2xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl space-y-3 p-4">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-slate-900 text-sm">
                {tr(
                  'Verification Asset Inspection',
                  'சரிபார்ப்பு ஆவண ஆய்வு',
                  'සත්‍යාපන ලේඛන පරීක්ෂාව'
                )}
              </h4>
              <button
                type="button"
                onClick={() => setPreviewPhotoUrl(null)}
                className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-[70vh] overflow-hidden rounded-xl border border-slate-200 bg-slate-900 flex items-center justify-center">
              <img
                src={previewPhotoUrl}
                alt={tr('Enlarged inspection', 'பெரிதாக்கப்பட்ட படம்', 'විශාල කළ පරීක්ෂණය')}
                className="max-h-[68vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
};


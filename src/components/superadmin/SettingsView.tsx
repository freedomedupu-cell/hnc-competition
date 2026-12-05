import React, { useState } from 'react';
import {
  Settings,
  Shield,
  Database,
  Lock,
  Calendar,
  Save,
  CheckCircle2,
  Building2,
  CreditCard,
  QrCode,
  Smartphone,
  Plus,
  Trash2,
  Copy,
  Check,
  Globe,
  Sliders,
  Clock,
  Users,
  Eye,
  XCircle,
  FileText,
  AlertTriangle,
  MessageSquare,
  Gamepad2,
  Layout,
  Award,
  Gift,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { BankAccountDetails, PaymentGatewayConfig, MembershipSettings } from '../../types';
import { simulateSessionTimeoutWarning } from '../../lib/sessionUtils';
import { NotificationsConfigPanel } from '../common/NotificationsConfigPanel';
import { configureSuperAdminPasswordWithGoogle } from '../../services/firebaseService';
import { buildBrandedShareUrl, sanitizePublicOrigin } from '../../utils/shareLinks';

export const SettingsView: React.FC = () => {
  const {
    settings,
    updateSettings,
    memberships,
    membershipPayments,
    membershipSettings,
    updateMembershipSettings,
    reviewMembershipPayment,
    refreshMembershipData,
    language,
  } = useApp();

  const tr = (ta: string, si: string, en: string) =>
    language === 'ta' ? ta : language === 'si' ? si : en;

  const [activeTab, setActiveTab] = useState<'general' | 'payments' | 'membership' | 'notifications' | 'security'>('general');
  const [formData, setFormData] = useState({ ...settings });
  const [memConfig, setMemConfig] = useState<MembershipSettings>({ ...membershipSettings });
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [memSaveSuccess, setMemSaveSuccess] = useState(false);
  const [reviewLoading, setReviewLoading] = useState<string | null>(null);
  const [viewingSlipUrl, setViewingSlipUrl] = useState<string | null>(null);
  const [newOwnerPass, setNewOwnerPass] = useState('');
  const [confirmOwnerPass, setConfirmOwnerPass] = useState('');
  const [ownerPassBusy, setOwnerPassBusy] = useState(false);
  const [ownerPassMsg, setOwnerPassMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  React.useEffect(() => {
    setFormData({ ...settings });
  }, [settings]);

  // New bank modal/inline state
  const [showAddBank, setShowAddBank] = useState(false);
  const [newBank, setNewBank] = useState<Omit<BankAccountDetails, 'id'>>({
    bankName: '',
    accountName: '',
    accountNumber: '',
    branch: '',
    swiftCode: '',
    isPrimary: false,
  });

  const paymentSettings: PaymentGatewayConfig = formData.paymentSettings || {
    enableCardPayments: true,
    enableBankTransfer: true,
    enableLankaQR: true,
    enableMobileWallets: true,
    bankAccounts: [
      {
        id: 'bank-1',
        bankName: 'Commercial Bank of Ceylon',
        accountName: 'HNC Competition Academic Council',
        accountNumber: '1000845920',
        branch: 'Colombo Fort Branch',
        swiftCode: 'CCEYLKX',
        isPrimary: true,
      },
      {
        id: 'bank-2',
        bankName: 'Bank of Ceylon (BOC)',
        accountName: 'HNC Competition Educational Fund',
        accountNumber: '8492019482',
        branch: 'Colombo Central Corporate Branch',
        swiftCode: 'BCEYLKLX',
        isPrimary: false,
      },
      {
        id: 'bank-3',
        bankName: 'Sampath Bank',
        accountName: 'HNC Competition Foundation',
        accountNumber: '019230048123',
        branch: 'Head Office City Branch',
        swiftCode: 'BSAMLKLX',
        isPrimary: false,
      },
    ],
    lankaQrMerchantName: 'HNC Competition National Olympiad',
    lankaQrMerchantId: 'LQR-HNC-9482',
    lankaQrAccountNo: '1000845920',
    lankaQrBank: 'Commercial Bank of Ceylon',
    mobileWalletNumbers: {
      dialogGenie: '077 123 4567',
      ezCash: '#111*9482# (Merchant: HNC Competition)',
      mcash: '071 987 6543 (HNC Competition)',
    },
  };

  const updatePaymentConfig = (updated: Partial<PaymentGatewayConfig>) => {
    setFormData({
      ...formData,
      paymentSettings: {
        ...paymentSettings,
        ...updated,
      },
    });
  };

  const handleAddBankAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBank.bankName || !newBank.accountNumber) return;

    const account: BankAccountDetails = {
      ...newBank,
      id: `bank-${Date.now()}`,
    };

    const updatedAccounts = [...paymentSettings.bankAccounts, account];
    updatePaymentConfig({ bankAccounts: updatedAccounts });

    setNewBank({
      bankName: '',
      accountName: '',
      accountNumber: '',
      branch: '',
      swiftCode: '',
      isPrimary: false,
    });
    setShowAddBank(false);
  };

  const handleDeleteBankAccount = (id: string) => {
    const updatedAccounts = paymentSettings.bankAccounts.filter((b) => b.id !== id);
    updatePaymentConfig({ bankAccounts: updatedAccounts });
  };

  const handleSetPrimaryBank = (id: string) => {
    const updatedAccounts = paymentSettings.bankAccounts.map((b) => ({
      ...b,
      isPrimary: b.id === id,
    }));
    updatePaymentConfig({ bankAccounts: updatedAccounts });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const rawDomain = (formData.publicAppUrl || '').trim();
    const cleanOrigin = rawDomain ? sanitizePublicOrigin(rawDomain) : '';
    const updatedForm = {
      ...formData,
      publicAppUrl: cleanOrigin || '',
    };
    setFormData(updatedForm);
    updateSettings(updatedForm);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Settings className="w-5 h-5 text-blue-700" />
            <span>{tr('கணினி அமைப்புகள் & கட்டண நுழைவாயில்கள்', 'පද්ධති සැකසුම් සහ ගෙවීම් පාලනය', 'System Settings & Payment Gateways Governance')}</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {tr(
              'நிறுவன அளவுருக்கள், வங்கிக் கணக்குகள், இலங்கை கட்டண வழிகள் மற்றும் தரவுத்தளப் பாதுகாப்பு.',
              'ආයතනික පරාමිතීන්, බැංකු ගිණුම්, ශ්‍රී ලංකා ගෙවීම් ක්‍රම සහ ආරක්ෂක පාලනය.',
              'Institutional parameters, bank accounts, Sri Lankan payment channels, and Firestore security.'
            )}
          </p>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl border border-slate-200 text-xs self-start sm:self-auto flex-wrap">
          <button
            type="button"
            id="tab-settings-general"
            onClick={() => setActiveTab('general')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition ${
              activeTab === 'general'
                ? 'bg-white text-blue-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tr('பொது நிர்வாகம்', 'සාමාන්‍ය පාලනය', 'General Governance')}
          </button>
          <button
            type="button"
            id="tab-settings-payments"
            onClick={() => setActiveTab('payments')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition flex items-center gap-1.5 ${
              activeTab === 'payments'
                ? 'bg-white text-blue-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5 text-blue-600" />
            <span>{tr('கட்டண வழிகள் & வங்கி', 'ගෙවීම් ක්‍රම සහ බැංකු', 'Payment Methods & Banking')}</span>
          </button>
          <button
            type="button"
            id="tab-settings-membership"
            onClick={() => setActiveTab('membership')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition flex items-center gap-1.5 ${
              activeTab === 'membership'
                ? 'bg-white text-blue-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Shield className="w-3.5 h-3.5 text-indigo-600" />
            <span>{tr('மாதாந்திர உறுப்பினர்', 'මාසික සාමාජිකත්වය', 'Monthly Membership')}</span>
          </button>
          <button
            type="button"
            id="tab-settings-notifications"
            onClick={() => setActiveTab('notifications')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition flex items-center gap-1.5 ${
              activeTab === 'notifications'
                ? 'bg-white text-blue-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
            <span>{tr('அறிவிப்புகள் & WhatsApp', 'දැනුම්දීම් සහ WhatsApp', 'Notifications & WhatsApp')}</span>
          </button>
          <button
            type="button"
            id="tab-settings-security"
            onClick={() => setActiveTab('security')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition ${
              activeTab === 'security'
                ? 'bg-white text-blue-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tr('பாதுகாப்பு & கட்டமைப்பு', 'ආරක්ෂාව සහ ව්‍යුහය', 'Security & Architecture')}
          </button>
        </div>
      </div>

      {savedSuccess && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-lg flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{tr('தள அமைப்புகள் மற்றும் கட்டண விபரங்கள் Firestore இல் வெற்றிகரமாகச் சேமிக்கப்பட்டன.', 'වේදිකා සැකසුම් සහ ගෙවීම් විස්තර සාර්ථකව සුරැකිණි.', 'Platform configuration and payment settings saved successfully to Firestore.')}</span>
        </div>
      )}

      {/* TAB 1: GENERAL GOVERNANCE */}
      {activeTab === 'general' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6 shadow-2xs space-y-6">
            <form onSubmit={handleSubmit} className="space-y-5">
              <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
                {tr('கல்வித் தள அளவுருக்கள்', 'අධ්‍යයන වේදිකා පරාමිතීන්', 'Academic Platform Parameters')}
              </h2>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">
                  {tr('அதிகாரப்பூர்வ தளத் தலைப்பு', 'නිල වේදිකා නාමය', 'Official Platform Title')}
                </label>
                <input
                  id="setting-platform-name"
                  type="text"
                  value={formData.platformName}
                  onChange={(e) =>
                    setFormData({ ...formData, platformName: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">
                    {tr('தற்போதைய கல்வியாண்டு சுழற்சி', 'වත්මන් අධ්‍යයන වර්ෂය', 'Current Academic Cycle')}
                  </label>
                  <div className="relative">
                    <input
                      id="setting-academic-year"
                      type="text"
                      value={formData.academicYear}
                      onChange={(e) =>
                        setFormData({ ...formData, academicYear: e.target.value })
                      }
                      className="w-full pl-8 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                    <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">
                    {tr('நிறுவன ஆதரவு மின்னஞ்சல்', 'ආයතනික සහාය විද්‍යුත් තැපෑල', 'Institutional Support Email')}
                  </label>
                  <input
                    id="setting-support-email"
                    type="email"
                    value={formData.supportEmail}
                    onChange={(e) =>
                      setFormData({ ...formData, supportEmail: e.target.value })
                    }
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              {/* Branded Public Share Domain (for HNC Competition links) */}
              <div className="p-4 rounded-xl border border-blue-200 bg-blue-50/50 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="setting-public-app-url" className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-blue-700" />
                    <span>{tr('பிராண்டட் பொதுப் பகிர்வு டொமைன் (தனிப்பயன் URL)', 'සන්නාමගත පොදු බෙදාගැනීමේ වසම (URL)', 'Branded Public Share Domain (Custom Domain / Hosting URL)')}</span>
                  </label>
                  <span className="text-[10px] font-mono font-semibold text-blue-800 bg-white px-2 py-0.5 rounded border border-blue-200">
                    hnc-competition.vercel.app
                  </span>
                </div>
                <input
                  id="setting-public-app-url"
                  type="text"
                  placeholder={tr('எ.கா: https://hnc-competition.vercel.app அல்லது https://hnccompetition.lk', 'උදා: https://hnc-competition.vercel.app හෝ https://hnccompetition.lk', 'e.g. https://hnc-competition.vercel.app or https://hnccompetition.lk')}
                  value={formData.publicAppUrl || ''}
                  onChange={(e) =>
                    setFormData({ ...formData, publicAppUrl: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                {formData.publicAppUrl?.trim() && !sanitizePublicOrigin(formData.publicAppUrl) && (
                  <p className="text-[11px] text-rose-600 font-semibold">
                    {tr(
                      'https:// எனத் தொடங்கும் சரியான டொமைனை உள்ளிடவும் (எ.கா: https://hnc-competition.vercel.app).',
                      'කරුණාකර https:// වලින් ආරම්භ වන වලංගු වසමක් ඇතුළත් කරන්න (උදා: https://hnc-competition.vercel.app).',
                      'Please enter a valid domain starting with https:// (for example: https://hnc-competition.vercel.app).'
                    )}
                  </p>
                )}
                <div className="text-[11px] text-slate-600 space-y-1">
                  <p>
                    {tr(
                      'காலியாக விட்டால் https://hnc-competition.vercel.app தானாகப் பயன்படுத்தப்படும். வேறு தனிப்பயன் டொமைனை இணைத்ததும் இங்கே உள்ளிடவும்.',
                      'හිස්ව තැබුවහොත් https://hnc-competition.vercel.app ස්වයංක්‍රීයව භාවිතා වේ. වෙනත් වසමක් සම්බන්ධ කළ පසු මෙහි ඇතුළත් කරන්න.',
                      'Defaults automatically to https://hnc-competition.vercel.app when left blank. Enter a different custom domain here anytime to update all shared links.'
                    )}
                  </p>
                  <div className="px-2.5 py-1.5 bg-white rounded-lg border border-blue-100 font-mono text-[11px] text-blue-900 break-all">
                    {tr('முன்னோட்டம்:', 'පෙරදසුන:', 'Preview:')} {buildBrandedShareUrl({ customPublicUrl: formData.publicAppUrl, register: true })}
                  </div>
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  {tr('ஆளுகை & அணுகல் விதிகள்', 'පාලනය සහ ප්‍රවේශ නීති', 'Governance & Access Rules')}
                </h3>

                <label className="flex items-center justify-between p-3 rounded-lg border border-slate-200 bg-slate-50/50 cursor-pointer hover:bg-slate-50">
                  <div className="space-y-0.5">
                    <span className="text-xs font-semibold text-slate-900 block">
                      {tr('மாணவர் சுய-பதிவை அனுமதி', 'සිසුන්ට ස්වයං ලියාපදිංචියට ඉඩ දෙන්න', 'Allow Student Self-Registration')}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      {tr(
                        'உயர்தரப் பாடசாலை மற்றும் பல்கலைக்கழக மாணவர்கள் பதிவு போர்ட்டல் மூலம் நேரடியாகப் பதிவு செய்ய அனுமதிக்கவும்.',
                        'ලියාපදිංචි ද්වාරය හරහා සිසුන්ට සෘජුවම ලියාපදිංචි වීමට ඉඩ සලසන්න.',
                        'Enable high school & undergraduate students to enroll directly via the registration portal.'
                      )}
                    </span>
                  </div>
                  <input
                    id="setting-allow-reg"
                    type="checkbox"
                    checked={formData.allowStudentRegistration}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        allowStudentRegistration: e.target.checked,
                      })
                    }
                    className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
                  />
                </label>

                <label className="flex items-center justify-between p-3 rounded-lg border border-slate-200 bg-slate-50/50 cursor-pointer hover:bg-slate-50">
                  <div className="space-y-0.5">
                    <span className="text-xs font-semibold text-slate-900 block">
                      {tr('பராமரிப்பு நிலை', 'නඩත්තු මාදිලිය', 'Maintenance Mode')}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      {tr(
                        'தரவுத்தளப் பராமரிப்பின் போது மாணவர் தேர்வுச் சமர்ப்பிப்புகளைத் தற்காலிகமாக நிறுத்தி வைக்கவும்.',
                        'දත්ත සමුදාය යාවත්කාලීන කිරීමේදී සිසු විභාග ඉදිරිපත් කිරීම් තාවකාලිකව අත්හිටුවන්න.',
                        'Temporarily suspend student test submissions during database indexing.'
                      )}
                    </span>
                  </div>
                  <input
                    id="setting-maintenance"
                    type="checkbox"
                    checked={formData.maintenanceMode}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        maintenanceMode: e.target.checked,
                      })
                    }
                    className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
                  />
                </label>

                {/* SUPER ADMIN SPINNING OPTIONS CONTROL */}
                <div className="p-4 rounded-xl border border-amber-300 bg-gradient-to-br from-amber-50/80 via-orange-50/40 to-yellow-50/60 shadow-2xs space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center text-xl shrink-0 shadow-xs border border-amber-500/30">
                        🎡
                      </div>
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold text-slate-900">
                            {tr('தினசரி அதிர்ஷ்ட சுழல் சக்கரம்', 'දෛනික වාසනා රෝදය', 'Daily Lucky Spin Wheel')}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              formData.enableDailySpinWheel !== false
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                : 'bg-slate-200 text-slate-700 border border-slate-300'
                            }`}
                          >
                            {formData.enableDailySpinWheel !== false
                              ? tr('இயங்குகிறது', 'සක්‍රීයයි', 'Active')
                              : tr('முடக்கப்பட்டுள்ளது', 'අක්‍රීයයි', 'Disabled')}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600 leading-relaxed">
                          {tr(
                            'மாணவர்கள் கல்வி கேம் மையம் மற்றும் முகப்புப் பக்கத்தில் தினமும் ஒருமுறை சுழற்றி போனஸ் புள்ளிகளைப் பெறும் சுழல் சக்கரத்தின் முதன்மைக் கட்டுப்பாடு.',
                            'සිසුන්ට දිනපතා වරක් කරකවා ප්‍රසාද ලකුණු ලබාගත හැකි වාසනා රෝදයේ ප්‍රධාන පාලනය.',
                            'Super Admin Master On/Off switch for the student Spin & Win feature across the platform.'
                          )}
                        </p>
                      </div>
                    </div>

                    {/* Master On/Off Switch */}
                    <button
                      type="button"
                      id="toggle-daily-spin-wheel"
                      onClick={() => {
                        const nextState = formData.enableDailySpinWheel === false ? true : false;
                        setFormData({
                          ...formData,
                          enableDailySpinWheel: nextState,
                        });
                        updateSettings({ enableDailySpinWheel: nextState });
                        setSavedSuccess(true);
                        setTimeout(() => setSavedSuccess(false), 2500);
                      }}
                      className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 mt-1 ${
                        formData.enableDailySpinWheel !== false ? 'bg-amber-500' : 'bg-slate-300'
                      }`}
                      aria-label={tr('தினசரி சுழல் சக்கரத்தை மாற்று', 'දෛනික වාසනා රෝදය මාරු කරන්න', 'Toggle Daily Spin Wheel')}
                    >
                      <span
                        className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform ${
                          formData.enableDailySpinWheel !== false ? 'translate-x-6' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="pt-2 border-t border-amber-200/60 flex items-center justify-between text-[11px]">
                    <span className="text-amber-900 font-medium">
                      {formData.enableDailySpinWheel !== false
                        ? tr('✓ மாணவர்கள் தினமும் 1 முறை இலவசமாக சுழற்றி புள்ளிகள் பெறலாம்.', '✓ සිසුන්ට දිනපතා නොමිලේ 1 වරක් කරකවා ලකුණු ලබාගත හැක.', '✓ Students can spin free once daily to earn bonus points.')
                        : tr('⚠️ சுழல் சக்கரம் மாணவர்களுக்கு தற்காலிகமாக மறைக்கப்பட்டு இடைநிறுத்தப்பட்டுள்ளது.', '⚠️ වාසනා රෝදය සිසුන්ගෙන් තාවකාලිකව සඟවා ඇත.', '⚠️ Spin Wheel is temporarily hidden and paused for students.')}
                    </span>
                    <span className="text-[10px] font-mono font-bold text-amber-800 bg-white/70 px-2 py-0.5 rounded border border-amber-200">
                      {tr('முதன்மைக் கட்டுப்பாடு', 'සුපිරි පාලනය', 'Super Admin Override')}
                    </span>
                  </div>
                </div>

                {/* Super Admin Control: Student Subject Publication Alerts Banner */}
                <div className="p-3 sm:p-4 bg-gradient-to-r from-blue-50 to-indigo-50 border-2 border-blue-200/90 rounded-xl space-y-3 shadow-2xs">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-blue-100 border border-blue-300 flex items-center justify-center text-sm shrink-0 font-bold">
                        🌐
                      </div>
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold text-slate-900">
                            {tr('மாணவர் பாட அறிவிப்புகள் பேனர்', 'සිසු විෂය දැනුම්දීම් බැනරය', 'Student Subject Alerts Banner')}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              formData.enableSubjectAlerts !== false
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                : 'bg-slate-200 text-slate-700 border border-slate-300'
                            }`}
                          >
                            {formData.enableSubjectAlerts !== false
                              ? tr('இயங்குகிறது', 'සක්‍රීයයි', 'Active - ON')
                              : tr('முடக்கப்பட்டுள்ளது', 'අක්‍රීයයි', 'Disabled - OFF')}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600 leading-relaxed">
                          {tr(
                            'மாணவர் முகப்பில் தோன்றும் பதிவுசெய்த பாட அறிவிப்புகள் மற்றும் புஷ் வசதி பேனரைக் கட்டுப்படுத்துகிறது.',
                            'ශිෂ්‍ය මුහුණතේ විෂය දැනුම්දීම් සහ තල්ලු දැනුම්දීම් බැනරය පාලනය කරයි.',
                            'Super Admin Master On/Off switch for student enrolled subject publication alerts and push prompts.'
                          )}
                        </p>
                      </div>
                    </div>

                    {/* Master On/Off Switch */}
                    <button
                      type="button"
                      id="toggle-subject-alerts"
                      onClick={() => {
                        const nextState = formData.enableSubjectAlerts === false ? true : false;
                        setFormData({
                          ...formData,
                          enableSubjectAlerts: nextState,
                        });
                        updateSettings({ enableSubjectAlerts: nextState });
                        setSavedSuccess(true);
                        setTimeout(() => setSavedSuccess(false), 2500);
                      }}
                      className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 mt-1 ${
                        formData.enableSubjectAlerts !== false ? 'bg-blue-600' : 'bg-slate-300'
                      }`}
                      aria-label={tr('பாட அறிவிப்புகள் பேனரை மாற்று', 'විෂය දැනුම්දීම් බැනරය මාරු කරන්න', 'Toggle Subject Alerts Banner')}
                    >
                      <span
                        className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform ${
                          formData.enableSubjectAlerts !== false ? 'translate-x-6' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="pt-2 border-t border-blue-200/60 flex items-center justify-between text-[11px]">
                    <span className="text-blue-900 font-medium">
                      {formData.enableSubjectAlerts !== false
                        ? tr('✓ மாணவர்களுக்கு பாட அறிவிப்புகள் மற்றும் புஷ் வசதி இயக்கத்தில் உள்ளது.', '✓ සිසුන් සඳහා විෂය දැනුම්දීම් සහ තල්ලු පහසුකම සක්‍රීයයි.', '✓ Subject alerts and push prompts are active for students.')
                        : tr('⚠️ பாட அறிவிப்புகள் பேனர் மாணவர் திரையிலிருந்து மறைக்கப்பட்டுள்ளது.', '⚠️ විෂය දැනුම්දීම් බැනරය ශිෂ්‍ය තිරයෙන් සඟවා ඇත.', '⚠️ Subject Alerts banner is hidden from student view.')}
                    </span>
                    <span className="text-[10px] font-mono font-bold text-blue-800 bg-white/70 px-2 py-0.5 rounded border border-blue-200">
                      {tr('முதன்மைக் கட்டுப்பாடு', 'සුපිරි පාලනය', 'Super Admin Override')}
                    </span>
                  </div>
                </div>

                {/* Super Admin Control: Student Deadlines Status & Push Banner */}
                <div className="p-3 sm:p-4 bg-gradient-to-r from-amber-50 to-orange-50 border-2 border-amber-200/90 rounded-xl space-y-3 shadow-2xs">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-amber-100 border border-amber-300 flex items-center justify-center text-sm shrink-0 font-bold">
                        ⏰
                      </div>
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold text-slate-900">
                            {tr('கெடுநிலை & புஷ் அறிவிப்புகள்', 'අවසාන දින සහ තල්ලු දැනුම්දීම්', 'Deadlines Status & Push Alerts')}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              formData.enableDeadlineAlerts !== false
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                : 'bg-slate-200 text-slate-700 border border-slate-300'
                            }`}
                          >
                            {formData.enableDeadlineAlerts !== false
                              ? tr('இயங்குகிறது', 'සක්‍රීයයි', 'Active - ON')
                              : tr('முடக்கப்பட்டுள்ளது', 'අක්‍රීයයි', 'Disabled - OFF')}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600 leading-relaxed">
                          {tr(
                            'மாணவர் முகப்பில் தோன்றும் காலக்கெடு எச்சரிக்கைகள் மற்றும் புஷ் அறிவிப்புகள் பேனரைக் கட்டுப்படுத்துகிறது.',
                            'ශිෂ්‍ය මුහුණතේ අවසාන දින අනතුරු ඇඟවීම් සහ තල්ලු දැනුම්දීම් පාලනය කරයි.',
                            'Super Admin Master On/Off switch for student deadline alert warnings and local push notifications.'
                          )}
                        </p>
                      </div>
                    </div>

                    {/* Master On/Off Switch */}
                    <button
                      type="button"
                      id="toggle-deadline-alerts"
                      onClick={() => {
                        const nextState = formData.enableDeadlineAlerts === false ? true : false;
                        setFormData({
                          ...formData,
                          enableDeadlineAlerts: nextState,
                        });
                        updateSettings({ enableDeadlineAlerts: nextState });
                        setSavedSuccess(true);
                        setTimeout(() => setSavedSuccess(false), 2500);
                      }}
                      className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 mt-1 ${
                        formData.enableDeadlineAlerts !== false ? 'bg-amber-500' : 'bg-slate-300'
                      }`}
                      aria-label={tr('கெடுநிலை அறிவிப்புகள் பேனரை மாற்று', 'අවසාන දින දැනුම්දීම් බැනරය මාරු කරන්න', 'Toggle Deadline Alerts Banner')}
                    >
                      <span
                        className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform ${
                          formData.enableDeadlineAlerts !== false ? 'translate-x-6' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="pt-2 border-t border-amber-200/60 flex items-center justify-between text-[11px]">
                    <span className="text-amber-900 font-medium">
                      {formData.enableDeadlineAlerts !== false
                        ? tr('✓ மாணவர்களுக்கு காலக்கெடு எச்சரிக்கை மற்றும் புஷ் பொத்தான் இயக்கத்தில் உள்ளது.', '✓ සිසුන් සඳහා අවසාන දින අනතුරු ඇඟවීම සක්‍රීයයි.', '✓ Deadline alerts and push prompt are enabled for students.')
                        : tr('⚠️ கெடுநிலை பேனர் மாணவர் திரையிலிருந்து மறைக்கப்பட்டுள்ளது.', '⚠️ අවසාන දින බැනරය ශිෂ්‍ය තිරයෙන් සඟවා ඇත.', '⚠️ Deadlines banner is hidden from student view.')}
                    </span>
                    <span className="text-[10px] font-mono font-bold text-amber-800 bg-white/70 px-2 py-0.5 rounded border border-amber-200">
                      {tr('முதன்மைக் கட்டுப்பாடு', 'සුපිරි පාලනය', 'Super Admin Override')}
                    </span>
                  </div>
                </div>

                {/* Student Dashboard Layout & Interactive Games Master Section */}
                <div className="p-4 rounded-xl border-2 border-indigo-200 bg-gradient-to-r from-indigo-50/60 to-purple-50/60 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-indigo-200/60 pb-3">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <Gamepad2 className="w-5 h-5 text-indigo-700" />
                        <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                          {tr('மாணவர் முகப்புப் பலகை & கல்வி விளையாட்டுகள் கட்டுப்பாடு', 'ශිෂ්‍ය මුහුණත සහ අධ්‍යයන ක්‍රීඩා පාලනය', 'Student Dashboard Layout & Games Deck')}
                        </h4>
                      </div>
                      <p className="text-[11px] text-slate-600">
                        {tr(
                          'மாணவர் முகப்பில் பல அட்டைகள் தோன்றுவதைச் சீரமைக்க குறைந்தபட்ச முகப்பு அல்லது முழு முகப்பைத் தேர்வு செய்யவும்.',
                          'ශිෂ්‍ය මුහුණත සරල කිරීමට අවම මාදිලිය හෝ සම්පූර්ණ මාදිලිය තෝරන්න.',
                          'Choose Clean Minimal Mode or Full Mode to organize and declutter cards on the student dashboard.'
                        )}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={async () => {
                          const minimalUpdates = {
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
                          };
                          setFormData({ ...formData, ...minimalUpdates });
                          await updateSettings(minimalUpdates);
                          setSavedSuccess(true);
                          setTimeout(() => setSavedSuccess(false), 2500);
                        }}
                        className="px-2.5 py-1.5 text-[11px] font-bold rounded-lg bg-slate-900 text-amber-300 hover:bg-slate-800 cursor-pointer shadow-xs flex items-center gap-1"
                      >
                        <span>🎯</span>
                        <span>{tr('சுத்த முகப்பு', 'පිරිසිදු මාදිලිය', 'Clean Mode')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const fullUpdates = {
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
                          };
                          setFormData({ ...formData, ...fullUpdates });
                          await updateSettings(fullUpdates);
                          setSavedSuccess(true);
                          setTimeout(() => setSavedSuccess(false), 2500);
                        }}
                        className="px-2.5 py-1.5 text-[11px] font-bold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer shadow-xs flex items-center gap-1"
                      >
                        <span>🌟</span>
                        <span>{tr('முழு முகப்பு', 'සම්පූර්ණ මාදිලිය', 'Full Mode')}</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* 1. Daily Study Games & Focus Lounge */}
                    <div className="p-3 bg-white rounded-lg border border-purple-200 flex items-center justify-between">
                      <div className="space-y-0.5 pr-2">
                        <span className="text-xs font-bold text-slate-900 block">
                          {tr('🎮 தினசரி கல்வி கேம்கள் & கவன மையம் (4-இல்-1)', '🎮 දෛනික අධ්‍යයන ක්‍රීඩා සහ අවධාන කලාපය', '🎮 Daily Study Games & Focus Lounge (4-in-1)')}
                        </span>
                        <span className="text-[10px] text-slate-500 block">
                          {tr('அதிர்ஷ்ட சுழல், 60 விநாடி சவால், விரைவு கணிதம் & கவனக் கடிகாரம்', 'වාසනා රෝදය, තත්පර 60 අභියෝගය, වේග ගණිතය සහ අධ්‍යයන ටයිමරය', 'Lucky spin, 60s brain challenge, speed math rush & Lo-Fi Pomodoro study cam')}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          const next = formData.enableStudyGamesCard === false;
                          setFormData({ ...formData, enableStudyGamesCard: next });
                          await updateSettings({ enableStudyGamesCard: next });
                        }}
                        className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                          formData.enableStudyGamesCard !== false ? 'bg-purple-600' : 'bg-slate-300'
                        }`}
                      >
                        <span className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform ${
                          formData.enableStudyGamesCard !== false ? 'translate-x-5' : 'translate-x-0'
                        }`} />
                      </button>
                    </div>

                    {/* 2. Lucky Spin Wheel */}
                    <div className="p-3 bg-white rounded-lg border border-amber-200 flex items-center justify-between">
                      <div className="space-y-0.5 pr-2">
                        <span className="text-xs font-bold text-slate-900 block">
                          {tr('🎡 தினசரி அதிர்ஷ்ட சுழல் சக்கரம்', '🎡 දෛනික වාසනා රෝදය', '🎡 Daily Lucky Spin Wheel')}
                        </span>
                        <span className="text-[10px] text-slate-500 block">
                          {tr('5-50 புள்ளி பிரிவுகளுடன் 24 மணி சுழற்சி வரம்பு', 'ලකුණු 5-50 අංශ සමඟ පැය 24 සීමාව', '24h Spin limit with 5-50 point sectors')}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          const next = formData.enableDailySpinWheel === false;
                          setFormData({ ...formData, enableDailySpinWheel: next });
                          await updateSettings({ enableDailySpinWheel: next });
                        }}
                        className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                          formData.enableDailySpinWheel !== false ? 'bg-amber-500' : 'bg-slate-300'
                        }`}
                      >
                        <span className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform ${
                          formData.enableDailySpinWheel !== false ? 'translate-x-5' : 'translate-x-0'
                        }`} />
                      </button>
                    </div>

                    {/* 3. Edu-Arena Island Quest */}
                    <div className="p-3 bg-white rounded-lg border border-emerald-200 flex items-center justify-between">
                      <div className="space-y-0.5 pr-2">
                        <span className="text-xs font-bold text-slate-900 block">
                          {tr('🎯 HNC Edu-Arena: தீவுப் பயணம்', '🎯 HNC Edu-Arena: දූපත් තරඟය', '🎯 HNC Edu-Arena: Island Quest')}
                        </span>
                        <span className="text-[10px] text-slate-500 block">
                          {tr('25 மாவட்டங்கள் கேமிஃபைட் வினாடி வினா வரைபடம்', 'දිස්ත්‍රික්ක 25 ක්‍රීඩා ප්‍රශ්නාවලි සිතියම් බැනරය', '25 Districts gamified quiz map banner')}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          const next = formData.enableEduArenaCard === false;
                          setFormData({ ...formData, enableEduArenaCard: next });
                          await updateSettings({ enableEduArenaCard: next });
                        }}
                        className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                          formData.enableEduArenaCard !== false ? 'bg-emerald-600' : 'bg-slate-300'
                        }`}
                      >
                        <span className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform ${
                          formData.enableEduArenaCard !== false ? 'translate-x-5' : 'translate-x-0'
                        }`} />
                      </button>
                    </div>

                    {/* 4. Gemini AI Timetable */}
                    <div className="p-3 bg-white rounded-lg border border-indigo-200 flex items-center justify-between">
                      <div className="space-y-0.5 pr-2">
                        <span className="text-xs font-bold text-slate-900 block">
                          {tr('📅 AI கற்றல் நேர அட்டவணை', '📅 AI අධ්‍යයන කාලසටහන', '📅 Gemini AI Study Timetable')}
                        </span>
                        <span className="text-[10px] text-slate-500 block">
                          {tr('தனிப்பயனாக்கப்பட்ட மீள்பார்வை நேர அட்டவணை பேனர்', 'පුද්ගලික පුනරීක්ෂණ කාලසටහන් බැනරය', 'Personalized revision timetable banner')}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          const next = formData.enableAiTimetableCard === false;
                          setFormData({ ...formData, enableAiTimetableCard: next });
                          await updateSettings({ enableAiTimetableCard: next });
                        }}
                        className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                          formData.enableAiTimetableCard !== false ? 'bg-indigo-600' : 'bg-slate-300'
                        }`}
                      >
                        <span className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform ${
                          formData.enableAiTimetableCard !== false ? 'translate-x-5' : 'translate-x-0'
                        }`} />
                      </button>
                    </div>

                    {/* 5. Smart Daily Tips */}
                    <div className="p-3 bg-white rounded-lg border border-slate-200 flex items-center justify-between">
                      <div className="space-y-0.5 pr-2">
                        <span className="text-xs font-bold text-slate-900 block">
                          {tr('💡 தினசரி அறிவார்ந்த குறிப்புகள் & பரீட்சை யுக்திகள்', '💡 දෛනික ඉගෙනුම් ඉඟි සහ විභාග උපක්‍රම', '💡 Smart Daily Tips & Exam Tricks')}
                        </span>
                        <span className="text-[10px] text-slate-500 block">
                          {tr('தினசரி ஊக்கம் & பரீட்சை யுக்திகள் அட்டை', 'දෛනික අභිප්‍රේරණ සහ විභාග ඉඟි කාඩ්පත', 'Daily motivation & exam tricks card')}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          const next = formData.enableSmartDailyTips === false;
                          setFormData({ ...formData, enableSmartDailyTips: next });
                          await updateSettings({ enableSmartDailyTips: next });
                        }}
                        className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                          formData.enableSmartDailyTips !== false ? 'bg-amber-500' : 'bg-slate-300'
                        }`}
                      >
                        <span className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform ${
                          formData.enableSmartDailyTips !== false ? 'translate-x-5' : 'translate-x-0'
                        }`} />
                      </button>
                    </div>

                    {/* 6. Offline Study Materials */}
                    <div className="p-3 bg-white rounded-lg border border-slate-200 flex items-center justify-between">
                      <div className="space-y-0.5 pr-2">
                        <span className="text-xs font-bold text-slate-900 block">
                          {tr('📦 ஆஃப்லைன் கற்றல் வள மையம்', '📦 නොබැඳි අධ්‍යයන ද්‍රව්‍ය මධ්‍යස්ථානය', '📦 Offline Study Materials Hub')}
                        </span>
                        <span className="text-[10px] text-slate-500 block">
                          {tr('ஆஃப்லைன் சேமிப்பு & பதிவிறக்கப் பலகை', 'නොබැඳි හැඹිලි බාගැනීම් කාඩ්පත', 'Service Worker Cache download deck')}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          const next = formData.enableOfflineMaterialsCard === false;
                          setFormData({ ...formData, enableOfflineMaterialsCard: next });
                          await updateSettings({ enableOfflineMaterialsCard: next });
                        }}
                        className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                          formData.enableOfflineMaterialsCard !== false ? 'bg-blue-600' : 'bg-slate-300'
                        }`}
                      >
                        <span className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform ${
                          formData.enableOfflineMaterialsCard !== false ? 'translate-x-5' : 'translate-x-0'
                        }`} />
                      </button>
                    </div>

                    {/* 7. Referral & Share Points */}
                    <div className="p-3 bg-white rounded-lg border border-slate-200 flex items-center justify-between">
                      <div className="space-y-0.5 pr-2">
                        <span className="text-xs font-bold text-slate-900 block">
                          {tr('🎁 பரிந்துரை & பகிர்வு புள்ளி அட்டை', '🎁 මිතුරන් ආරාධනා සහ ලකුණු කාඩ්පත', '🎁 Referral & Share Points Card')}
                        </span>
                        <span className="text-[10px] text-slate-500 block">
                          {tr('அழைப்பிதழ் இணைப்புகள் & போனஸ் புள்ளிகள் பேனர்', 'ආරාධනා සබැඳි සහ ප්‍රසාද ලකුණු බැනරය', 'Invitation links and bonus points banner')}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          const next = formData.enableReferralCard === false;
                          setFormData({ ...formData, enableReferralCard: next });
                          await updateSettings({ enableReferralCard: next });
                        }}
                        className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                          formData.enableReferralCard !== false ? 'bg-pink-600' : 'bg-slate-300'
                        }`}
                      >
                        <span className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform ${
                          formData.enableReferralCard !== false ? 'translate-x-5' : 'translate-x-0'
                        }`} />
                      </button>
                    </div>

                    {/* 8. Student Achievements Deck */}
                    <div className="p-3 bg-white rounded-lg border border-slate-200 flex items-center justify-between">
                      <div className="space-y-0.5 pr-2">
                        <span className="text-xs font-bold text-slate-900 block">
                          {tr('🎖️ மாணவர் சாதனைகள் & பதக்கங்கள்', '🎖️ ශිෂ්‍ය ජයග්‍රහණ සහ පදක්කම්', '🎖️ Student Achievements & Medals')}
                        </span>
                        <span className="text-[10px] text-slate-500 block">
                          {tr('திறக்கப்பட்ட மற்றும் பூட்டப்பட்ட மைல்கல் சின்னங்கள்', 'අගුළු හරින ලද සහ ඉදිරි සන්ධිස්ථාන ලාංඡන', 'Unlocked and locked milestone badges')}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          const next = formData.enableAchievementsCard === false;
                          setFormData({ ...formData, enableAchievementsCard: next });
                          await updateSettings({ enableAchievementsCard: next });
                        }}
                        className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                          formData.enableAchievementsCard !== false ? 'bg-indigo-600' : 'bg-slate-300'
                        }`}
                      >
                        <span className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform ${
                          formData.enableAchievementsCard !== false ? 'translate-x-5' : 'translate-x-0'
                        }`} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end">
                <button
                  type="submit"
                  id="btn-save-general-settings"
                  className="px-4 py-2 text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white rounded-lg transition-colors shadow-xs flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{tr('பொது அமைப்புகளைச் சேமி', 'සාමාන්‍ය සැකසුම් සුරකින්න', 'Save General Settings')}</span>
                </button>
              </div>
            </form>
          </div>

          <div className="space-y-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-3">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-blue-700" />
                <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  {tr('தள நிலை', 'වේදිකා තත්ත්වය', 'Platform Status')}
                </h2>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {tr(
                  'HNC Competition மத்திய ஆளுகைத் தளம் பல-பங்கு அணுகல் கட்டுப்பாடு மற்றும் தானியங்கி முடிவுக் கணக்கீட்டுடன் செயலில் உள்ளது.',
                  'බහු-භූමිකා ප්‍රවේශ පාලනය සහ ස්වයංක්‍රීය ප්‍රතිඵල ගණනය කිරීම සමඟ HNC Competition මධ්‍යම පාලන වේදිකාව සක්‍රීයව පවතී.',
                  'HNC Competition Central Governance platform active with multi-role access control and automated result computation.'
                )}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PAYMENT METHODS & BANK ACCOUNTS */}
      {activeTab === 'payments' && (
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Active Payment Channels Toggles */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-2xs space-y-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-blue-700" />
                <span>{tr('செயலில் உள்ள கட்டண வழிமுறைகள்', 'සක්‍රීය ගෙවීම් ක්‍රම', 'Enabled Payment Channels')}</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {tr(
                  'போட்டி நுழைவுக் கட்டணம் மற்றும் பரீட்சை பதிவுகளுக்கான மாணவர் கட்டண முறைகளை இயக்கவும் அல்லது முடக்கவும்.',
                  'තරඟ ප්‍රවේශ ගාස්තු සහ විභාග ලියාපදිංචි කිරීම් සඳහා ශිෂ්‍ය ගෙවීම් ක්‍රම ක්‍රියාත්මක හෝ අක්‍රීය කරන්න.',
                  'Turn on or off student payment methods for competition entry fees and examination registrations.'
                )}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              {/* Card Payments */}
              <label className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-50 cursor-pointer">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-blue-100 text-blue-700">
                    <CreditCard className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-slate-900 block">
                      {tr('கிரெடிட் / டெபிட் அட்டைகள்', 'ක්‍රෙඩිට් / ඩෙබිට් කාඩ්පත්', 'Credit / Debit Cards')}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Visa, Mastercard, LankaPay IPG
                    </span>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={paymentSettings.enableCardPayments}
                  onChange={(e) =>
                    updatePaymentConfig({ enableCardPayments: e.target.checked })
                  }
                  className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
                />
              </label>

              {/* Bank Transfer & Slip */}
              <label className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-50 cursor-pointer">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-indigo-100 text-indigo-700">
                    <Building2 className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-slate-900 block">
                      {tr('வங்கிப் பரிமாற்றம் & பற்றுச்சீட்டு பதிவேற்றம்', 'බැංකු හුවමාරු සහ රිසිට්පත් උඩුගත කිරීම', 'Bank Transfer & Slip Upload')}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      {tr('BOC, ComBank, CDM, பண வைப்பு பற்றுச்சீட்டு', 'BOC, ComBank, CDM, මුදල් තැන්පතු රිසිට්පත', 'BOC, ComBank, CDM, Cash deposit receipt')}
                    </span>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={paymentSettings.enableBankTransfer}
                  onChange={(e) =>
                    updatePaymentConfig({ enableBankTransfer: e.target.checked })
                  }
                  className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
                />
              </label>

              {/* LankaQR */}
              <label className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-50 cursor-pointer">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-emerald-100 text-emerald-700">
                    <QrCode className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-slate-900 block">
                      {tr('LankaQR (ஸ்கேன் செய்து செலுத்தவும்)', 'LankaQR (ස්කෑන් කර ගෙවන්න)', 'LankaQR (Scan & Pay)')}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      FriMi, ComBank Q+, BOC SmartPay, iPay
                    </span>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={paymentSettings.enableLankaQR}
                  onChange={(e) =>
                    updatePaymentConfig({ enableLankaQR: e.target.checked })
                  }
                  className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
                />
              </label>

              {/* Mobile Wallets */}
              <label className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-50 cursor-pointer">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-purple-100 text-purple-700">
                    <Smartphone className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-slate-900 block">
                      {tr('மொபைல் டிஜிட்டல் பணப்பைகள்', 'ජංගම ඩිජිටල් පසුම්බි', 'Mobile Digital Wallets')}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Dialog eZ Cash, Mobitel mCash, Genie
                    </span>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={paymentSettings.enableMobileWallets}
                  onChange={(e) =>
                    updatePaymentConfig({ enableMobileWallets: e.target.checked })
                  }
                  className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
                />
              </label>
            </div>
          </div>

          {/* Official Bank Accounts Management */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-indigo-700" />
                  <span>{tr('நிறுவன வங்கி கணக்குகள்', 'ආයතනික බැංකු ගිණුම්', 'Institutional Bank Accounts')}</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {tr(
                    'நுழைவுக் கட்டண வைப்புகள் & பற்றுச்சீட்டு சரிபார்ப்புக்காக மாணவர்களுக்குக் காட்டப்படும் அதிகாரப்பூர்வ வங்கி கணக்குகள்.',
                    'ප්‍රවේශ ගාස්තු තැන්පතු සහ රිසිට්පත් සත්‍යාපනය සඳහා අපේක්ෂකයින්ට පෙන්වන නිල බැංකු ගිණුම්.',
                    'Official bank accounts displayed to candidates for entry fee deposits and slip verification.'
                  )}
                </p>
              </div>

              <button
                type="button"
                id="btn-add-bank-account"
                onClick={() => setShowAddBank(!showAddBank)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg border border-indigo-200 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{tr('வங்கி கணக்கைச் சேர்', 'බැංකු ගිණුමක් එක් කරන්න', 'Add Bank Account')}</span>
              </button>
            </div>

            {/* Add Bank Form */}
            {showAddBank && (
              <div className="p-4 rounded-xl border border-indigo-200 bg-indigo-50/40 space-y-3 animate-in fade-in duration-150">
                <h3 className="text-xs font-bold text-indigo-950">{tr('புதிய அதிகாரப்பூர்வ வங்கி கணக்கைச் சேர்', 'නව නිල බැංකු ගිණුමක් එක් කරන්න', 'Add New Official Bank Account')}</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700">{tr('வங்கியின் பெயர் *', 'බැංකුවේ නම *', 'Bank Name *')}</label>
                    <input
                      type="text"
                      placeholder={tr('எ.கா. Hatton National Bank (HNB)', 'උදා. Hatton National Bank (HNB)', 'e.g. Hatton National Bank (HNB)')}
                      value={newBank.bankName}
                      onChange={(e) => setNewBank({ ...newBank, bankName: e.target.value })}
                      className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700">{tr('கணக்கு வைத்திருப்பவர் பெயர் *', 'ගිණුම් හිමියාගේ නම *', 'Account Holder Name *')}</label>
                    <input
                      type="text"
                      placeholder={tr('எ.கா. HNC Competition Academic Board', 'උදා. HNC Competition Academic Board', 'e.g. HNC Competition Academic Board')}
                      value={newBank.accountName}
                      onChange={(e) => setNewBank({ ...newBank, accountName: e.target.value })}
                      className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700">{tr('கணக்கு எண் *', 'ගිණුම් අංකය *', 'Account Number *')}</label>
                    <input
                      type="text"
                      placeholder={tr('எ.கா. 082010482910', 'උදා. 082010482910', 'e.g. 082010482910')}
                      value={newBank.accountNumber}
                      onChange={(e) => setNewBank({ ...newBank, accountNumber: e.target.value })}
                      className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700">{tr('கிளையின் பெயர் *', 'ශාඛාවේ නම *', 'Branch Name *')}</label>
                    <input
                      type="text"
                      placeholder={tr('எ.கா. Colombo City Branch', 'උදා. Colombo City Branch', 'e.g. Colombo City Branch')}
                      value={newBank.branch}
                      onChange={(e) => setNewBank({ ...newBank, branch: e.target.value })}
                      className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
                      required
                    />
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <label className="font-semibold text-slate-700">{tr('SWIFT / வங்கி குறியீடு (விருப்பத்தேர்வு)', 'SWIFT / බැංකු කේතය (විකල්ප)', 'SWIFT / Bank Code (Optional)')}</label>
                    <input
                      type="text"
                      placeholder={tr('எ.கா. HNBLLKLX', 'උදා. HNBLLKLX', 'e.g. HNBLLKLX')}
                      value={newBank.swiftCode}
                      onChange={(e) => setNewBank({ ...newBank, swiftCode: e.target.value })}
                      className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddBank(false)}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-200/60 rounded-lg"
                  >
                    {tr('ரத்து செய்', 'අවලංගු කරන්න', 'Cancel')}
                  </button>
                  <button
                    type="button"
                    onClick={handleAddBankAccount}
                    className="px-4 py-1.5 text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg shadow-xs"
                  >
                    {tr('வங்கி கணக்கைச் சேர்', 'බැංකු ගිණුම එක් කරන්න', 'Add Bank Account')}
                  </button>
                </div>
              </div>
            )}

            {/* Configured Accounts List */}
            <div className="space-y-2.5">
              {paymentSettings.bankAccounts.map((account) => (
                <div
                  key={account.id}
                  className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 text-sm">{account.bankName}</span>
                      {account.isPrimary ? (
                        <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                          {tr('முதன்மைக் கணக்கு', 'ප්‍රධාන ගිණුම', 'Primary Account')}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleSetPrimaryBank(account.id)}
                          className="text-[10px] text-blue-600 hover:underline font-medium"
                        >
                          {tr('முதன்மையாக்கு', 'ප්‍රධාන ගිණුම කරන්න', 'Make Primary')}
                        </button>
                      )}
                    </div>
                    <p className="text-slate-600">
                      {tr('கணக்குப் பெயர்:', 'ගිණුම් නාමය:', 'A/C Name:')} <strong>{account.accountName}</strong> • {tr('கிளை:', 'ශාඛාව:', 'Branch:')} {account.branch}
                    </p>
                    {account.swiftCode && (
                      <p className="text-[11px] text-slate-500 font-mono">SWIFT: {account.swiftCode}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-3 self-start sm:self-auto">
                    <span className="font-mono font-bold text-slate-900 bg-white px-3 py-1.5 rounded-lg border border-slate-200 text-xs">
                      {account.accountNumber}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteBankAccount(account.id)}
                      className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                      title={tr('கணக்கை நீக்கு', 'ගිණුම ඉවත් කරන්න', 'Remove Account')}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* LankaQR & Mobile Wallets Parameters */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* LankaQR Settings */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-2xs space-y-4">
              <div>
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <QrCode className="w-4 h-4 text-emerald-600" />
                  <span>{tr('LankaQR திட்ட அமைப்பு', 'LankaQR යෝජනා ක්‍රම වින්‍යාසය', 'LankaQR Scheme Configuration')}</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {tr('இலங்கை தேசிய EMVCo QR பரிமாற்ற விவரங்கள்', 'ශ්‍රී ලංකා ජාතික EMVCo QR විස්තර', 'Sri Lankan National EMVCo QR Switch details')}
                </p>
              </div>

              <div className="space-y-3 text-xs">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">{tr('LankaQR பதிவு செய்யப்பட்ட வணிகர் பெயர்', 'LankaQR ලියාපදිංචි වෙළඳ නාමය', 'LankaQR Registered Merchant Name')}</label>
                  <input
                    type="text"
                    value={paymentSettings.lankaQrMerchantName}
                    onChange={(e) => updatePaymentConfig({ lankaQrMerchantName: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">{tr('வணிகர் அடையாளக் குறியீடு (MID)', 'වෙළඳ හැඳුනුම් කේතය (MID)', 'Merchant Identification Code (MID)')}</label>
                  <input
                    type="text"
                    value={paymentSettings.lankaQrMerchantId}
                    onChange={(e) => updatePaymentConfig({ lankaQrMerchantId: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">{tr('தீர்வு வங்கி', 'පියවීම් බැංකුව', 'Settlement Bank')}</label>
                  <input
                    type="text"
                    value={paymentSettings.lankaQrBank}
                    onChange={(e) => updatePaymentConfig({ lankaQrBank: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
              </div>
            </div>

            {/* Mobile Wallets Settings */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-2xs space-y-4">
              <div>
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Smartphone className="w-4 h-4 text-purple-600" />
                  <span>{tr('டிஜிட்டல் பணப்பை வணிகர் குறியீடுகள்', 'ඩිජිටල් පසුම්බි වෙළඳ කේත', 'Digital Wallets Merchant Codes')}</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {tr('eZ Cash, mCash மற்றும் Dialog Genie வணிகர் எண்கள்', 'eZ Cash, mCash සහ Dialog Genie වෙළඳ අංක', 'eZ Cash, mCash, and Dialog Genie merchant numbers')}
                </p>
              </div>

              <div className="space-y-3 text-xs">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">{tr('Dialog eZ Cash வணிகர் குறியீடு / USSD', 'Dialog eZ Cash වෙළඳ කේතය / USSD', 'Dialog eZ Cash Merchant Code / USSD')}</label>
                  <input
                    type="text"
                    value={paymentSettings.mobileWalletNumbers?.ezCash || ''}
                    onChange={(e) =>
                      updatePaymentConfig({
                        mobileWalletNumbers: {
                          ...paymentSettings.mobileWalletNumbers,
                          ezCash: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">{tr('Mobitel mCash வணிகர் மொபைல் எண்', 'Mobitel mCash වෙළඳ ජංගම අංකය', 'Mobitel mCash Merchant Mobile Number')}</label>
                  <input
                    type="text"
                    value={paymentSettings.mobileWalletNumbers?.mcash || ''}
                    onChange={(e) =>
                      updatePaymentConfig({
                        mobileWalletNumbers: {
                          ...paymentSettings.mobileWalletNumbers,
                          mcash: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">{tr('Dialog Genie வணிக எண்', 'Dialog Genie ව්‍යාපාර අංකය', 'Dialog Genie Business Number')}</label>
                  <input
                    type="text"
                    value={paymentSettings.mobileWalletNumbers?.dialogGenie || ''}
                    onChange={(e) =>
                      updatePaymentConfig({
                        mobileWalletNumbers: {
                          ...paymentSettings.mobileWalletNumbers,
                          dialogGenie: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Save Button */}
          <div className="flex justify-end pt-2">
            <button
              type="submit"
              id="btn-save-payment-settings"
              className="px-6 py-2.5 text-xs font-bold bg-blue-700 hover:bg-blue-800 text-white rounded-xl shadow-md transition flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              <span>{tr('அனைத்து கட்டணம் & நுழைவாயில் அமைப்புகளையும் சேமி', 'සියලු ගෙවීම් සහ ද්වාර සැකසුම් සුරකින්න', 'Save All Payment & Gateway Settings')}</span>
            </button>
          </div>
        </form>
      )}

      {/* TAB 3: SECURITY & ARCHITECTURE */}
      {activeTab === 'security' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6 shadow-2xs space-y-4">
            <div className="flex items-center gap-2">
              <Database className="w-5 h-5 text-blue-700" />
              <h2 className="text-sm font-bold text-slate-900">
                {tr('Firestore தரவுத்தளம் & நடைமுறை கட்டமைப்பு', 'Firestore දත්ත ගබඩාව සහ නිෂ්පාදන ගෘහනිර්මාණ ශිල්පය', 'Firestore Database & Production Architecture')}
              </h2>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              {tr(
                'அனைத்து சேகரிப்புகளும் (users, competitions, results, student_attempts, payments, audit_logs) கடுமையான திட்ட சரிபார்ப்புகளுடன் நிகழ்நேர WebSocket வழியாக Google Cloud Firestore உடன் நேரடியாக ஒத்திசைக்கப்படுகின்றன.',
                'සියලුම එකතු කිරීම් (users, competitions, results, student_attempts, payments, audit_logs) දැඩි ව්‍යුහ පරීක්ෂණ සහිතව සජීවී WebSocket හරහා Google Cloud Firestore සමඟ සමමුහුර්ත වේ.',
                'All collections (users, competitions, results, student_attempts, payments, audit_logs) are synced directly with Google Cloud Firestore via real-time WebSocket listeners with strict schema validations.'
              )}
            </p>

            <div className="pt-2 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <span className="font-bold text-slate-900 block">{tr('சேகரிப்பு தனிமைப்படுத்தல்', 'එකතු කිරීම් හුදකලා කිරීම', 'Collections Isolation')}</span>
                <span className="text-[11px] text-slate-500">
                  {tr(
                    'பங்கு அடிப்படையிலான வினவல் வடிகட்டல் மாணவர்கள் மற்றவர்களின் பதில்களையோ சமர்ப்பிப்புகளையோ அணுகுவதைத் தடுக்கிறது.',
                    'භූමිකාව මත පදනම් වූ පෙරීම මඟින් සිසුන්ට අනෙකුත් අපේක්ෂකයින්ගේ පිළිතුරු වෙත ප්‍රවේශ වීම වළක්වයි.',
                    'Role-based query filtering ensures students cannot access other candidates\' submissions or answers.'
                  )}
                </span>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <span className="font-bold text-slate-900 block">{tr('கட்டண நேர்மை', 'ගෙවීම් අඛණ්ඩතාව', 'Payment Integrity')}</span>
                <span className="text-[11px] text-slate-500">
                  {tr(
                    'பரிவர்த்தனை குறிப்புகளும் பற்றுச்சீட்டு படங்களும் மாற்ற முடியாத தணிக்கை பதிவுகளுடன் சேமிக்கப்படுகின்றன.',
                    'ගනුදෙනු යොමු සහ රිසිට්පත් රූප වෙනස් කළ නොහැකි විගණන සටහන් සමඟ ගබඩා කෙරේ.',
                    'Transaction references and slip images are stored with immutable audit log entries.'
                  )}
                </span>
              </div>
            </div>

            {/* Super Admin Login Password Configuration */}
            <div className="pt-4 border-t border-slate-200 space-y-3">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-blue-700" />
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  {tr('சூப்பர் நிர்வாகி உள்நுழைவு கடவுச்சொல் அமைப்பு', 'සුපිරි පරිපාලක පිවිසුම් මුරපද සැකසුම', 'Super Admin Login Password Setup')}
                </h3>
              </div>
              <p className="text-[11px] text-slate-600">
                {tr(
                  'உங்கள் சூப்பர் நிர்வாகி கணக்கிற்கான நேரடி மின்னஞ்சல் & கடவுச்சொல் உள்நுழைவு சான்றை அமைக்கவும் அல்லது புதுப்பிக்கவும். இந்த உலாவியில் சரிபார்க்கப்படாவிட்டால் Google சரிபார்ப்பு தேவை.',
                  'ඔබගේ සුපිරි පරිපාලක ගිණුම සඳහා සෘජු විද්‍යුත් තැපැල් සහ මුරපද පිවිසුම් අක්තපත්‍ර සකසන්න හෝ යාවත්කාලීන කරන්න. මෙම බ්‍රවුසර සැසියේදී සත්‍යාපනය කර නොමැති නම් Google සත්‍යාපනය අවශ්‍ය වේ.',
                  'Set or update the direct Email & Password login credential for your Super Admin account. Requires Google verification if not already verified in this browser session.'
                )}
              </p>
              {ownerPassMsg && (
                <div
                  className={`p-2.5 rounded-lg text-xs font-medium border ${
                    ownerPassMsg.type === 'ok'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border-rose-200 text-rose-800'
                  }`}
                >
                  {ownerPassMsg.text}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="password"
                  value={newOwnerPass}
                  onChange={(e) => setNewOwnerPass(e.target.value)}
                  placeholder={tr('புதிய கடவுச்சொல் (குறைந்தது 6 எழுத்துகள்)', 'නව මුරපදය (අවම අක්ෂර 6)', 'New Password (min 6 chars)')}
                  className="px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <input
                  type="password"
                  value={confirmOwnerPass}
                  onChange={(e) => setConfirmOwnerPass(e.target.value)}
                  placeholder={tr('புதிய கடவுச்சொல்லை உறுதிப்படுத்து', 'නව මුරපදය තහවුරු කරන්න', 'Confirm New Password')}
                  className="px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <button
                type="button"
                disabled={ownerPassBusy}
                onClick={async () => {
                  setOwnerPassMsg(null);
                  if (newOwnerPass.trim().length < 6) {
                    setOwnerPassMsg({ type: 'err', text: tr('கடவுச்சொல் குறைந்தது 6 எழுத்துகளைக் கொண்டிருக்க வேண்டும்.', 'මුරපදය අවම වශයෙන් අක්ෂර 6ක් විය යුතුය.', 'Password must be at least 6 characters.') });
                    return;
                  }
                  if (newOwnerPass !== confirmOwnerPass) {
                    setOwnerPassMsg({ type: 'err', text: tr('கடவுச்சொற்கள் பொருந்தவில்லை.', 'මුරපද නොගැලපේ.', 'Passwords do not match.') });
                    return;
                  }
                  setOwnerPassBusy(true);
                  try {
                    await configureSuperAdminPasswordWithGoogle(newOwnerPass, { skipPopupIfSignedIn: true });
                    setNewOwnerPass('');
                    setConfirmOwnerPass('');
                    setOwnerPassMsg({ type: 'ok', text: tr('சூப்பர் நிர்வாகி கடவுச்சொல் பாதுகாப்பாகப் புதுப்பிக்கப்பட்டது.', 'සුපිරි පරිපාලක මුරපදය ආරක්ෂිතව යාවත්කාලීන කරන ලදී.', 'Super Admin password updated securely.') });
                  } catch (e: any) {
                    setOwnerPassMsg({ type: 'err', text: e?.message || tr('கடவுச்சொல்லைப் புதுப்பிக்க முடியவில்லை.', 'මුරපදය යාවත්කාලීන කිරීමට අසමත් විය.', 'Failed to update password.') });
                  } finally {
                    setOwnerPassBusy(false);
                  }
                }}
                className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold rounded-lg shadow-2xs transition disabled:opacity-50 cursor-pointer"
              >
                {ownerPassBusy
                  ? tr('புதுப்பிக்கப்படுகிறது...', 'යාවත්කාලීන කරමින් පවතී...', 'Updating...')
                  : tr('சூப்பர் நிர்வாகி கடவுச்சொல்லைச் சேமி', 'සුපිරි පරිපාලක මුරපදය සුරකින්න', 'Save Super Admin Password')}
              </button>
            </div>
          </div>

          <div className="space-y-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-3">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-blue-700" />
                <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  {tr('பாதுகாப்பு அளவுருக்கள்', 'ආරක්ෂක පරාමිතීන්', 'Security Parameters')}
                </h2>
              </div>
              <div className="space-y-2 text-xs text-slate-600">
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500">{tr('RBAC அமலாக்கம்:', 'RBAC බලාත්මක කිරීම:', 'RBAC Enforcement:')}</span>
                  <span className="font-semibold text-emerald-700">{tr('செயலில்', 'සක්‍රීයයි', 'Active')}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500">{tr('தணிக்கை பதிவு:', 'විගණන සටහන්:', 'Audit Logging:')}</span>
                  <span className="font-semibold text-blue-700">{tr('முழு நேரடிப் பதிவு', 'සම්පූර්ණ සජීවී සටහන', 'Full Real-Time Log')}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">{tr('செயலற்ற அமர்வு வரம்பு:', 'අක්‍රීය සැසි සීමාව:', 'Idle Session Limit:')}</span>
                  <span className="font-semibold text-amber-700">{tr('15 நிமிடங்கள்', 'මිනිත්තු 15', '15 Minutes')}</span>
                </div>
              </div>
            </div>

            {/* Session Timeout Control Card */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-3">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-600" />
                <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  {tr('செயலற்ற நேர வெளியேற்றப் பாதுகாப்பு', 'අක්‍රීය කාල ඉකුත්වීමේ ආරක්ෂාව', 'Inactivity Timeout Protection')}
                </h2>
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                {tr(
                  'எலி, விசைப்பலகை அல்லது தொடுதல் செயல்பாடு இல்லாதபோது 2 நிமிட எச்சரிக்கையைக் காட்டி முக்கிய மாணவர் பரீட்சை பதிவுகளைப் பாதுகாக்கிறது.',
                  'මූසිකය, යතුරුපුවරුව හෝ ස්පර්ශ ක්‍රියාකාරකම් නොමැති විට මිනිත්තු 2ක ගණන් කිරීමේ අනතුරු ඇඟවීමක් පෙන්වමින් ශිෂ්‍ය විභාග වාර්තා ආරක්ෂා කරයි.',
                  'Protects sensitive student examination records by prompting users with a 2-minute countdown warning when no mouse, keyboard, or touch events occur.'
                )}
              </p>
              <div className="pt-2 border-t border-slate-100">
                <button
                  type="button"
                  id="btn-test-session-warning"
                  onClick={() => simulateSessionTimeoutWarning(60)}
                  className="w-full py-2 px-3 bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 font-bold text-xs rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow-2xs"
                >
                  <Clock className="w-3.5 h-3.5 text-amber-600" />
                  <span>{tr('எச்சரிக்கை சாளர முன்னோட்டம் (60s)', 'අනතුරු ඇඟවීමේ කවුළුව පෙරදසුන් කරන්න (60s)', 'Preview Warning Modal (60s)')}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: MONTHLY MEMBERSHIP GOVERNANCE */}
      {activeTab === 'membership' && (
        <div className="space-y-6">
          {memSaveSuccess && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{tr('உறுப்பினர் கட்டமைப்பு வெற்றிகரமாக சேமிக்கப்பட்டது.', 'සාමාජිකත්ව වින්‍යාසය සාර්ථකව සුරකින ලදී.', 'Membership configuration saved successfully.')}</span>
            </div>
          )}

          {/* Membership Overview Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
              <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">{tr('மொத்த உறுப்பினர்கள்', 'මුළු සාමාජිකයින්', 'Total Members')}</p>
              <p className="text-xl font-bold text-slate-900 mt-1">{memberships.length}</p>
              <p className="text-[10px] text-slate-400 mt-0.5">{tr('பதிவுசெய்யப்பட்ட மாணவர்கள்', 'ලියාපදිංචි සිසුන්', 'Registered students')}</p>
            </div>
            <div className="bg-white p-4 rounded-xl border border-emerald-200 bg-emerald-50/20 shadow-2xs">
              <p className="text-[11px] font-semibold text-emerald-700 uppercase tracking-wider">{tr('செயலில் உள்ள உறுப்பினர்கள்', 'සක්‍රීය සාමාජිකයින්', 'Active Members')}</p>
              <p className="text-xl font-bold text-emerald-800 mt-1">
                {memberships.filter((m) => m.status === 'active' || m.status === 'expiring_soon').length}
              </p>
              <p className="text-[10px] text-emerald-600 mt-0.5">{tr('செல்லுபடியாகும் அணுகல்', 'වලංගු ප්‍රවේශය', 'Valid access')}</p>
            </div>
            <div className="bg-white p-4 rounded-xl border border-amber-200 bg-amber-50/20 shadow-2xs">
              <p className="text-[11px] font-semibold text-amber-700 uppercase tracking-wider">{tr('நிலுவை கட்டணங்கள்', 'අපේක්ෂිත ගෙවීම්', 'Pending Payments')}</p>
              <p className="text-xl font-bold text-amber-800 mt-1">
                {membershipPayments.filter((p) => p.status === 'pending').length}
              </p>
              <p className="text-[10px] text-amber-600 mt-0.5">{tr('ஆய்வு தேவை', 'සමාලෝචනය අවශ්‍යයි', 'Needs review')}</p>
            </div>
            <div className="bg-white p-4 rounded-xl border border-rose-200 bg-rose-50/20 shadow-2xs">
              <p className="text-[11px] font-semibold text-rose-700 uppercase tracking-wider">{tr('காலாவதியான உறுப்பினர்கள்', 'කල් ඉකුත් වූ සාමාජිකයින්', 'Expired Members')}</p>
              <p className="text-xl font-bold text-rose-800 mt-1">
                {memberships.filter((m) => m.status === 'expired').length}
              </p>
              <p className="text-[10px] text-rose-600 mt-0.5">{tr('புதுப்பித்தல் தேவை', 'අලුත් කිරීම අවශ්‍යයි', 'Requires renewal')}</p>
            </div>
            <div className="bg-white p-4 rounded-xl border border-blue-200 bg-blue-50/20 shadow-2xs col-span-2 sm:col-span-1">
              <p className="text-[11px] font-semibold text-blue-700 uppercase tracking-wider">{tr('உறுப்பினர் வருவாய்', 'සාමාජිකත්ව ආදායම', 'Membership Revenue')}</p>
              <p className="text-xl font-bold text-blue-900 mt-1">
                {membershipPayments
                  .filter((p) => p.status === 'approved')
                  .reduce((sum, p) => sum + (p.amount || 0), 0)
                  .toLocaleString()}{' '}
                <span className="text-xs font-normal text-slate-500">LKR</span>
              </p>
              <p className="text-[10px] text-blue-600 mt-0.5">{tr('அங்கீகரிக்கப்பட்ட சந்தாக்கள்', 'අනුමත දායකත්වයන්', 'Approved subscriptions')}</p>
            </div>
          </div>

          {/* Membership Configuration Form */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Shield className="w-4 h-4 text-indigo-600" />
                  <span>{tr('மாதாந்திர உறுப்பினர் அமைப்பு', 'මාසික සාමාජිකත්ව පද්ධති වින්‍යාසය', 'Monthly Membership System Configuration')}</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {tr(
                    'மாணவர் சந்தாக்களுக்கான நிலையான கட்டணம், நாட்கள் எண்ணிக்கை மற்றும் அணுகல் விதிகளை அமைக்கவும்.',
                    'ශිෂ්‍ය දායකත්වයන් සඳහා සම්මත මිල ගණන්, දින ගණන සහ ගෝලීය ප්‍රවේශ බලාත්මක කිරීම සකසන්න.',
                    'Set standard pricing, duration in days, and global access enforcement for student subscriptions.'
                  )}
                </p>
              </div>
              <label className="flex items-center gap-2 cursor-pointer bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200">
                <input
                  type="checkbox"
                  checked={memConfig.enabled}
                  onChange={(e) => setMemConfig({ ...memConfig, enabled: e.target.checked })}
                  className="rounded text-indigo-600 focus:ring-indigo-500 h-4 w-4"
                />
                <span className="text-xs font-bold text-slate-800">
                  {memConfig.enabled ? tr('உறுப்பினர் இயக்கத்தில்', 'සාමාජිකත්වය සක්‍රීයයි', 'Membership Enabled') : tr('உறுப்பினர் முடக்கப்பட்டது', 'සාමාජිකත්වය අක්‍රීයයි', 'Membership Disabled')}
                </span>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="space-y-1">
                <label className="font-semibold text-slate-700">{tr('மாதாந்திர உறுப்பினர் கட்டணம் (LKR)', 'මාසික සාමාජික ගාස්තුව (LKR)', 'Monthly Membership Fee (LKR)')}</label>
                <div className="relative">
                  <span className="absolute left-3 top-2 text-slate-400 font-bold">LKR</span>
                  <input
                    type="number"
                    min={0}
                    step={50}
                    value={memConfig.monthlyFeeLkr}
                    onChange={(e) => setMemConfig({ ...memConfig, monthlyFeeLkr: Number(e.target.value) })}
                    className="w-full pl-12 pr-3 py-2 border border-slate-200 rounded-lg text-slate-900 font-bold focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <p className="text-[10px] text-slate-400">{tr('அனைத்து மாணவர்களுக்கும் இயல்புநிலை மாதாந்திர கட்டணம்.', 'සියලුම සිසුන් සඳහා පෙරනිමි පුනරාවර්තන මාසික ගාස්තුව.', 'Default recurring monthly fee for all students.')}</p>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">{tr('உறுப்பினர் கால அளவு (நாட்கள்)', 'සාමාජිකත්ව කාලසීමාව (දින)', 'Membership Duration (Days)')}</label>
                <input
                  type="number"
                  min={1}
                  max={365}
                  value={memConfig.durationDays}
                  onChange={(e) => setMemConfig({ ...memConfig, durationDays: Number(e.target.value) })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-900 font-bold focus:ring-2 focus:ring-indigo-500"
                />
                <p className="text-[10px] text-slate-400">{tr('இயல்புநிலை செல்லுபடியாகும் காலம் (இயல்புநிலை: 30 நாட்கள்).', 'පෙරනිමි වලංගු කාලසීමාව (පෙරනිමිය: දින 30).', 'Default validity duration (default: 30 days).')}</p>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">{tr('உறுப்பினர் அணுகல் விதி குறிப்பு', 'සාමාජිකත්ව ප්‍රවේශ නීති සටහන', 'Membership Access Rules Note')}</label>
                <input
                  type="text"
                  value={memConfig.accessRulesNote || ''}
                  onChange={(e) => setMemConfig({ ...memConfig, accessRulesNote: e.target.value })}
                  placeholder={tr('எ.கா. பிரீமியம் போட்டிகளுக்கு செயலில் உள்ள மாதாந்திர உறுப்பினர் தேவை.', 'උදා. වාරික තරඟ සඳහා සක්‍රීය මාසික සාමාජිකත්වය අවශ්‍ය වේ.', 'e.g. Active monthly membership is required for premium competitions.')}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-900 focus:ring-2 focus:ring-indigo-500"
                />
                <p className="text-[10px] text-slate-400">{tr('போட்டிக்கு உறுப்பினர் தேவைப்படும்போது காட்டப்படும் அறிவிப்பு.', 'තරඟයට සාමාජිකත්වය අවශ්‍ය වූ විට පෙන්වන දැන්වීම.', 'Notice displayed when competition requires membership.')}</p>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                id="btn-save-membership-settings"
                onClick={async () => {
                  await updateMembershipSettings(memConfig);
                  setMemSaveSuccess(true);
                  setTimeout(() => setMemSaveSuccess(false), 3000);
                }}
                className="px-4 py-2 bg-indigo-700 hover:bg-indigo-800 text-white font-bold text-xs rounded-lg transition-colors flex items-center gap-1.5 shadow-xs"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{tr('உறுப்பினர் அமைப்புகளைச் சேமி', 'සාමාජිකත්ව සැකසුම් සුරකින්න', 'Save Membership Settings')}</span>
              </button>
            </div>
          </div>

          {/* Membership Payment Records & Approvals */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-blue-700" />
                  <span>{tr('மாணவர் உறுப்பினர் கட்டண பதிவுகள் & சரிபார்ப்பு', 'ශිෂ්‍ය සාමාජිකත්ව ගෙවීම් වාර්තා සහ සත්‍යාපනය', 'Student Membership Payment Records & Verification')}</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {tr(
                    'மாணவர் கட்டணப் பற்றுச்சீட்டுகளை ஆய்வு செய்து சந்தாக்களை அங்கீகரிக்கவும் அல்லது தவறான வங்கிப் பரிமாற்றங்களை நிராகரிக்கவும்.',
                    'ශිෂ්‍ය ගෙවීම් රිසිට්පත් සමාලෝචනය කර දායකත්වයන් අනුමත කරන්න හෝ වලංගු නොවන බැංකු හුවමාරු ප්‍රතික්ෂේප කරන්න.',
                    'Review student payment slips, approve subscriptions, or reject invalid bank transfers.'
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => refreshMembershipData()}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1"
              >
                <span>{tr('பதிவுகளைப் புதுப்பி', 'වාර්තා නැවුම් කරන්න', 'Refresh Records')}</span>
              </button>
            </div>

            {membershipPayments.length === 0 ? (
              <div className="text-center py-10 bg-slate-50 rounded-xl border border-dashed border-slate-200 text-slate-500 text-xs">
                {tr('இதுவரை உறுப்பினர் சந்தா கட்டணங்கள் எதுவும் சமர்ப்பிக்கப்படவில்லை.', 'තවමත් සාමාජිකත්ව දායකත්ව ගෙවීම් ඉදිරිපත් කර නොමැත.', 'No membership subscription payments submitted yet.')}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase text-[10px]">
                    <tr>
                      <th className="py-2.5 px-3">{tr('மாணவர்', 'ශිෂ්‍යයා', 'Student')}</th>
                      <th className="py-2.5 px-3">{tr('குறிப்பு எண்', 'යොමු අංකය', 'Reference')}</th>
                      <th className="py-2.5 px-3">{tr('தொகை', 'මුදල', 'Amount')}</th>
                      <th className="py-2.5 px-3">{tr('சமர்ப்பிக்கப்பட்டது', 'ඉදිරිපත් කළේ', 'Submitted At')}</th>
                      <th className="py-2.5 px-3">{tr('பற்றுச்சீட்டு', 'රිසිට්පත', 'Receipt / Slip')}</th>
                      <th className="py-2.5 px-3">{tr('நிலை', 'තත්ත්වය', 'Status')}</th>
                      <th className="py-2.5 px-3 text-right">{tr('செயல்கள்', 'ක්‍රියා', 'Actions')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {membershipPayments.map((p) => {
                      const isPending = p.status === 'pending';
                      return (
                        <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-2.5 px-3">
                            <p className="font-bold text-slate-900">{p.studentName || tr('மாணவர்', 'ශිෂ්‍යයා', 'Student')}</p>
                            <p className="text-[10px] text-slate-400 font-mono">{p.studentId}</p>
                          </td>
                          <td className="py-2.5 px-3 font-mono text-[11px] text-slate-700">
                            {p.paymentReference}
                          </td>
                          <td className="py-2.5 px-3 font-bold text-slate-900">
                            {p.amount.toLocaleString()} LKR
                          </td>
                          <td className="py-2.5 px-3 text-slate-500 text-[11px]">
                            {new Date(p.createdAt).toLocaleDateString()}
                          </td>
                          <td className="py-2.5 px-3">
                            {p.slipUrl ? (
                              <button
                                type="button"
                                onClick={() => setViewingSlipUrl(p.slipUrl || null)}
                                className="px-2 py-1 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded font-semibold text-[11px] flex items-center gap-1"
                              >
                                <Eye className="w-3 h-3" />
                                <span>{tr('பற்றுச்சீட்டைப் பார்', 'රිසිට්පත බලන්න', 'View Slip')}</span>
                              </button>
                            ) : (
                              <span className="text-slate-400 text-[11px]">{tr('ஆன்லைன் குறிப்பு', 'මාර්ගගත යොමුව', 'Online Ref')}</span>
                            )}
                          </td>
                          <td className="py-2.5 px-3">
                            {p.status === 'approved' && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                                {tr('அங்கீகரிக்கப்பட்டது', 'අනුමතයි', 'Approved')}
                              </span>
                            )}
                            {p.status === 'pending' && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                                {tr('ஆய்வில் உள்ளது', 'සමාලෝචනය බලාපොරොත්තුවෙන්', 'Pending Review')}
                              </span>
                            )}
                            {p.status === 'rejected' && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800">
                                {tr('நிராகரிக்கப்பட்டது', 'ප්‍රතික්ෂේපිතයි', 'Rejected')}
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            {isPending ? (
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  disabled={reviewLoading === p.id}
                                  onClick={async () => {
                                    setReviewLoading(p.id);
                                    try {
                                      await reviewMembershipPayment(p.id, 'approved');
                                    } finally {
                                      setReviewLoading(null);
                                    }
                                  }}
                                  className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-bold text-[11px] transition shadow-2xs disabled:opacity-50"
                                >
                                  {tr('அங்கீகரி', 'අනුමත කරන්න', 'Approve')}
                                </button>
                                <button
                                  type="button"
                                  disabled={reviewLoading === p.id}
                                  onClick={async () => {
                                    setReviewLoading(p.id);
                                    try {
                                      await reviewMembershipPayment(p.id, 'rejected');
                                    } finally {
                                      setReviewLoading(null);
                                    }
                                  }}
                                  className="px-2.5 py-1 bg-rose-100 hover:bg-rose-200 text-rose-800 rounded font-bold text-[11px] transition disabled:opacity-50"
                                >
                                  {tr('நிராகரி', 'ප්‍රතික්ෂේප කරන්න', 'Reject')}
                                </button>
                              </div>
                            ) : (
                              <span className="text-[10px] text-slate-400">
                                {tr('மதிப்பாய்வு:', 'සමාලෝචනය:', 'Reviewed by')} {p.reviewedBy || tr('நிர்வாகி', 'පරිපාලක', 'Admin')}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: NOTIFICATIONS & WHATSAPP GATEWAY */}
      {activeTab === 'notifications' && <NotificationsConfigPanel />}

      {/* Slip Preview Modal */}
      {viewingSlipUrl && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-4 space-y-3 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-sm font-bold text-slate-900">{tr('மாணவர் கட்டணப் பற்றுச்சீட்டு', 'ශිෂ්‍ය ගෙවීම් රිසිට්පත', 'Student Payment Receipt Slip')}</h3>
              <button
                type="button"
                onClick={() => setViewingSlipUrl(null)}
                className="text-slate-400 hover:text-slate-700 p-1"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>
            <div className="max-h-[70vh] overflow-auto rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-center p-2">
              <img src={viewingSlipUrl} alt={tr('வங்கிப் பரிமாற்றப் பற்றுச்சீட்டு', 'බැංකු හුවමාරු රිසිට්පත', 'Bank Transfer Receipt')} className="max-w-full h-auto rounded" />
            </div>
            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setViewingSlipUrl(null)}
                className="px-4 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 font-semibold text-xs rounded-lg"
              >
                {tr('மூடு', 'වසන්න', 'Close')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

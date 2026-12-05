import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { StudentUser } from '../../types';
import { Badge } from '../common/Badge';
import { Modal } from '../common/Modal';
import {
  Users,
  Search,
  School,
  Trophy,
  Mail,
  Phone,
  Eye,
  EyeOff,
  Copy,
  Check,
  FileCheck,
  Coins,
  Gift,
  Share2,
  Shield,
  Clock,
  Key,
  Pencil,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { EditStudentModal } from '../superadmin/EditStudentModal';
import { formatGradeLabel } from '../../lib/gradeUtils';

export const StudentInfoView: React.FC = () => {
  const {
    students,
    competitions,
    currentAdmin,
    currentAuthUser,
    language,
    memberships,
    updateStudentByAdmin,
  } = useApp();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStudent, setSelectedStudent] = useState<StudentUser | null>(null);
  const [studentToEdit, setStudentToEdit] = useState<StudentUser | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleSaveStudentEdit = async (studentUid: string, updatedData: any) => {
    await updateStudentByAdmin(studentUid, updatedData);
    if (selectedStudent && (selectedStudent.id === studentUid || selectedStudent.studentId === studentUid)) {
      setSelectedStudent((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          name: updatedData.fullName || prev.name,
          fullName: updatedData.fullName || prev.fullName,
          studentId: updatedData.studentId || prev.studentId,
          username: updatedData.username || prev.username,
          institution: updatedData.school || prev.institution,
          school: updatedData.school || prev.school,
          gradeLevel: updatedData.grade || prev.gradeLevel,
          grade: updatedData.grade || prev.grade,
          district: updatedData.district || prev.district,
          address: updatedData.address || prev.address,
          dateOfBirth: updatedData.dateOfBirth || prev.dateOfBirth,
          guardianName: updatedData.guardianName || prev.guardianName,
          phone: updatedData.phone || prev.phone,
          status: updatedData.status || prev.status,
          referralPoints:
            updatedData.referralPoints !== undefined
              ? updatedData.referralPoints
              : prev.referralPoints,
          referralCode: updatedData.referralCode || prev.referralCode,
        };
      });
    }
  };

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  // Pagination states for high-performance candidate rendering
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, pageSize]);

  const totalPoints = useMemo(() => {
    return students.reduce(
      (acc, s) => acc + (s.referralPoints !== undefined ? s.referralPoints : 25),
      0
    );
  }, [students]);

  const filteredStudents = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    if (!term) return students;

    return students.filter((std) => {
      return (
        String(std.name || '').toLowerCase().includes(term) ||
        String(std.studentId || '').toLowerCase().includes(term) ||
        String(std.institution || '').toLowerCase().includes(term) ||
        String(std.referralCode || '').toLowerCase().includes(term)
      );
    });
  }, [students, searchTerm]);

  const totalPages = Math.max(1, Math.ceil(filteredStudents.length / pageSize));
  const paginatedStudents = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredStudents.slice(start, start + pageSize);
  }, [filteredStudents, currentPage, pageSize]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-5 h-5 text-blue-700" />
            <span>
              {language === 'ta'
                ? 'மாணவர் தகவல்கள் & புள்ளிகள் பட்டியல்'
                : language === 'si'
                ? 'සිසු තොරතුරු සහ ලකුණු ලැයිස්තුව'
                : 'Student Information & Candidate Roster'}
            </span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {language === 'ta'
              ? 'மாணவர் கல்வி விபரங்கள், மொத்த வெகுமதி புள்ளிகள் மற்றும் போட்டிப் பதிவுகள்.'
              : language === 'si'
              ? 'අධ්‍යයන වාර්තා, මුළු ත්‍යාග ලකුණු සහ පාසල් තොරතුරු.'
              : 'Academic records, total student reward points, and institutional affiliations.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-blue-50 text-blue-800 border border-blue-200">
            {language === 'ta'
              ? 'மொத்த மாணவர்கள்: '
              : language === 'si'
              ? 'අපේක්ෂකයින්: '
              : 'Candidates: '}
            <span className="font-bold">{students.length}</span>
          </div>

          <div className="text-xs font-bold px-3 py-1.5 rounded-lg bg-amber-50 text-amber-900 border border-amber-300 flex items-center gap-1.5 shadow-2xs">
            <Coins className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
            <span>
              {totalPoints.toLocaleString()}{' '}
              {language === 'ta' ? 'புள்ளிகள்' : language === 'si' ? 'ලකුණු' : 'pts'}
            </span>
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            id="search-admin-students"
            type="text"
            placeholder={
              language === 'ta'
                ? 'மாணவர் பெயர், ஐடி, பாடசாலை...'
                : language === 'si'
                ? 'සිසුවාගේ නම, අංකය, පාසල සොයන්න...'
                : 'Search by candidate name, ID, school, code...'
            }
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <span className="text-xs text-slate-500">
          {language === 'ta' ? 'காண்பிக்கப்படும் மாணவர்கள்: ' : language === 'si' ? 'පෙන්වන සිසුන්: ' : 'Showing '}
          <span className="font-bold text-slate-800">{filteredStudents.length}</span>
          {language === 'en' ? ' students' : ''}
        </span>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3.5">
                  {language === 'ta'
                    ? 'மாணவர் பெயர் & ஐடி'
                    : language === 'si'
                    ? 'අපේක්ෂක නම සහ අංකය'
                    : 'Candidate Name & ID'}
                </th>
                <th className="px-5 py-3.5">
                  {language === 'ta'
                    ? 'பாடசாலை / நிறுவனம்'
                    : language === 'si'
                    ? 'පාසල / ආයතනය'
                    : 'School / Institution'}
                </th>
                <th className="px-5 py-3.5">
                  {language === 'ta' ? 'வகுப்பு' : language === 'si' ? 'ශ්‍රේණිය' : 'Grade'}
                </th>
                <th className="px-5 py-3.5 text-center">
                  <div className="flex items-center justify-center gap-1">
                    <Coins className="w-3.5 h-3.5 text-amber-500" />
                    <span>
                      {language === 'ta'
                        ? 'புள்ளிகள்'
                        : language === 'si'
                        ? 'මුළු ලකුණු'
                        : 'Total Points'}
                    </span>
                  </div>
                </th>
                <th className="px-5 py-3.5 text-center">
                  {language === 'ta'
                    ? 'இணைந்த போட்டிகள்'
                    : language === 'si'
                    ? 'සම්බන්ධ වූ තරඟ'
                    : 'Enrolled Contests'}
                </th>
                <th className="px-5 py-3.5 text-center">
                  {language === 'ta'
                    ? 'விருதுகள்'
                    : language === 'si'
                    ? 'සම්මාන'
                    : 'Olympiad Awards'}
                </th>
                <th className="px-5 py-3.5 text-center">
                  {language === 'ta'
                    ? 'உறுப்பினர் நிலை'
                    : language === 'si'
                    ? 'සාමාජික තත්ත්වය'
                    : 'Membership Status'}
                </th>
                <th className="px-5 py-3.5 text-right">
                  {language === 'ta' ? 'செயல்' : language === 'si' ? 'ක්‍රියාව' : 'Action'}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-slate-400 text-xs">
                    <Users className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                    <p className="font-semibold text-slate-600">
                      {language === 'ta'
                        ? 'பதிவு செய்யப்பட்ட மாணவர்கள் எவருமில்லை'
                        : language === 'si'
                        ? 'සිසුන් කිසිවෙකු හමු නොවීය'
                        : 'No students found'}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {language === 'ta'
                        ? 'மாணவர்கள் கணக்கு தொடங்கி பதிவு செய்யும்போது அவர்களின் விபரங்கள் இங்கே தோன்றும்.'
                        : language === 'si'
                        ? 'සිසුන් ලියාපදිංචි වූ පසු ඔවුන්ගේ තොරතුරු මෙහි දිස්වනු ඇත.'
                        : 'Registered students will appear in this roster once they sign up or enroll.'}
                    </p>
                  </td>
                </tr>
              ) : (
                paginatedStudents.map((std) => {
                const pts = std.referralPoints !== undefined ? std.referralPoints : 25;

                return (
                  <tr key={std.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-blue-50 border border-blue-200 text-blue-800 font-bold text-xs flex items-center justify-center shrink-0">
                          {(String(std.name || '').trim() || 'S').charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-bold text-slate-900">
                            {std.name ||
                              (language === 'ta'
                                ? 'பெயரிடப்படாத மாணவர்'
                                : language === 'si'
                                ? 'නම නොදැක්වූ සිසුවා'
                                : 'Unnamed Student')}
                          </p>
                          <p className="text-[11px] font-mono text-slate-500">
                            {std.studentId} {std.username ? `(@${std.username})` : ''}
                          </p>
                          {std.referralCode && (
                            <span className="text-[9px] font-mono text-amber-700 bg-amber-50 px-1 rounded border border-amber-200 inline-block mt-0.5">
                              Ref: {std.referralCode}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-1.5 text-slate-700">
                        <School className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate max-w-[200px]">{std.institution}</span>
                      </div>
                    </td>

                    <td className="px-5 py-3.5 text-slate-700 font-medium">
                      {formatGradeLabel(std.gradeLevel, language)}
                    </td>

                    <td className="px-5 py-3.5 text-center">
                      <div className="inline-flex flex-col items-center">
                        <span className="inline-flex items-center gap-1 font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-lg text-xs">
                          <Coins className="w-3 h-3 text-amber-500 fill-amber-400" />
                          <span>
                            {pts} {language === 'ta' ? 'பு' : language === 'si' ? 'ල' : 'pts'}
                          </span>
                        </span>
                        <span className="text-[10px] text-slate-400 mt-0.5">
                          {std.totalReferrals || 0}{' '}
                          {language === 'ta'
                            ? 'பரிந்துரை'
                            : language === 'si'
                            ? 'යොමු කිරීම්'
                            : 'refs'}
                        </span>
                      </div>
                    </td>

                    <td className="px-5 py-3.5 text-center">
                      <span className="inline-block px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                        {std.competitionsEnrolled}
                      </span>
                    </td>

                    <td className="px-5 py-3.5 text-center">
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                        <Trophy className="w-3 h-3 text-amber-600" />
                        {std.awardsCount}
                      </span>
                    </td>

                    <td className="px-5 py-3.5 text-center">
                      {(() => {
                        const mem = memberships.find((m) => m.studentId === std.id);
                        if (!mem || mem.status === 'inactive') {
                          return (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">
                              {language === 'ta'
                                ? 'செயலற்றது'
                                : language === 'si'
                                ? 'අක්‍රියයි'
                                : 'Inactive'}
                            </span>
                          );
                        }
                        if (mem.status === 'active') {
                          return (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                              {language === 'ta'
                                ? 'செயலில்'
                                : language === 'si'
                                ? 'සක්‍රියයි'
                                : 'Active'}
                            </span>
                          );
                        }
                        if (mem.status === 'expiring_soon') {
                          return (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                              {language === 'ta'
                                ? 'விரைவில் காலாவதி'
                                : language === 'si'
                                ? 'ඉක්මනින් අවසන් වේ'
                                : 'Expiring Soon'}
                            </span>
                          );
                        }
                        if (mem.status === 'expired') {
                          return (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800">
                              {language === 'ta'
                                ? 'காலாவதியானது'
                                : language === 'si'
                                ? 'කල් ඉකුත් වී ඇත'
                                : 'Expired'}
                            </span>
                          );
                        }
                        return (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                            {language === 'ta'
                              ? 'நிலுவையில்'
                              : language === 'si'
                              ? 'පොරොත්තු'
                              : 'Pending'}
                          </span>
                        );
                      })()}
                    </td>

                    <td className="px-5 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          id={`btn-admin-edit-std-${std.id}`}
                          onClick={() => setStudentToEdit(std)}
                          className="px-2 py-1 text-xs font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 rounded-lg transition-colors border border-amber-300 flex items-center gap-1"
                          title={
                            language === 'ta'
                              ? 'மாணவர் விபரங்களைத் திருத்து'
                              : language === 'si'
                              ? 'සිසු විස්තර සංස්කරණය කරන්න'
                              : 'Edit Student Details'
                          }
                        >
                          <Pencil className="w-3.5 h-3.5 text-amber-700" />
                          <span>
                            {language === 'ta'
                              ? 'திருத்து'
                              : language === 'si'
                              ? 'සංස්කරණය'
                              : 'Edit'}
                          </span>
                        </button>
                        <button
                          id={`btn-admin-view-std-${std.id}`}
                          onClick={() => setSelectedStudent(std)}
                          className="px-2.5 py-1 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors border border-blue-200"
                        >
                          {language === 'ta' ? 'விபரம்' : language === 'si' ? 'විස්තර' : 'Dossier'}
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

        {/* High-Performance Pagination & Range Controls */}
        <div className="bg-slate-50 border-t border-slate-200 px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
          <div className="flex items-center gap-2 flex-wrap">
            <span>
              {language === 'ta'
                ? 'காண்பிக்கப்படுகிறது: '
                : language === 'si'
                ? 'පෙන්වන්නේ: '
                : 'Showing: '}
              <span className="font-bold text-slate-900">
                {filteredStudents.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}
              </span>
              {' - '}
              <span className="font-bold text-slate-900">
                {Math.min(currentPage * pageSize, filteredStudents.length)}
              </span>
              {' / '}
              <span className="font-bold text-slate-900">{filteredStudents.length}</span>
              {language === 'ta'
                ? ' மாணவர்கள்'
                : language === 'si'
                ? ' අපේක්ෂකයින්'
                : ' candidates'}
            </span>

            {filteredStudents.length > 10 && (
              <div className="flex items-center gap-1.5 sm:ml-3 sm:pl-3 sm:border-l sm:border-slate-200">
                <span className="text-[11px] text-slate-500">
                  {language === 'ta'
                    ? 'பக்கத்திற்கு:'
                    : language === 'si'
                    ? 'පිටුවකට:'
                    : 'Per page:'}
                </span>
                <select
                  aria-label={
                    language === 'ta'
                      ? 'பக்கத்திற்கு மாணவர்கள்'
                      : language === 'si'
                      ? 'පිටුවකට අපේක්ෂකයින්'
                      : 'Candidates per page'
                  }
                  value={pageSize}
                  onChange={(e) => setPageSize(Number(e.target.value))}
                  className="bg-white border border-slate-200 rounded px-1.5 py-0.5 text-xs text-slate-800 font-medium focus:ring-1 focus:ring-blue-600 focus:outline-none cursor-pointer"
                >
                  <option value={10}>10</option>
                  <option value={15}>15</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                </select>
              </div>
            )}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none transition flex items-center gap-1 font-semibold text-slate-700 cursor-pointer shadow-2xs"
                title={
                  language === 'ta'
                    ? 'முந்தைய பக்கம்'
                    : language === 'si'
                    ? 'පෙර පිටුව'
                    : 'Previous Page'
                }
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">
                  {language === 'ta' ? 'முந்தைய' : language === 'si' ? 'පෙර' : 'Prev'}
                </span>
              </button>

              <div className="flex items-center gap-1 px-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter((p) => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1)
                  .map((p, idx, arr) => {
                    const prevVal = arr[idx - 1];
                    const showEllipsis = prevVal && p - prevVal > 1;
                    return (
                      <React.Fragment key={p}>
                        {showEllipsis && <span className="px-1 text-slate-400">...</span>}
                        <button
                          type="button"
                          onClick={() => setCurrentPage(p)}
                          className={`w-7 h-7 rounded-lg text-xs font-bold transition cursor-pointer ${
                            currentPage === p
                              ? 'bg-blue-600 text-white shadow-2xs'
                              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {p}
                        </button>
                      </React.Fragment>
                    );
                  })}
              </div>

              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none transition flex items-center gap-1 font-semibold text-slate-700 cursor-pointer shadow-2xs"
                title={
                  language === 'ta'
                    ? 'அடுத்த பக்கம்'
                    : language === 'si'
                    ? 'ඊළඟ පිටුව'
                    : 'Next Page'
                }
              >
                <span className="hidden sm:inline">
                  {language === 'ta' ? 'அடுத்த' : language === 'si' ? 'ඊළඟ' : 'Next'}
                </span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Details Modal */}
      {selectedStudent && (
        <Modal
          isOpen={!!selectedStudent}
          onClose={() => setSelectedStudent(null)}
          title={
            language === 'ta'
              ? `மாணவர் ஆவணப் பதிவு: ${selectedStudent.name}`
              : language === 'si'
              ? `අපේක්ෂක වාර්තාව: ${selectedStudent.name}`
              : `Candidate Roster Record: ${selectedStudent.name}`
          }
          subtitle={
            language === 'ta'
              ? `மாணவர் ஐடி: ${selectedStudent.studentId}`
              : language === 'si'
              ? `ශිෂ්‍ය හැඳුනුම්පත: ${selectedStudent.studentId}`
              : `Student ID: ${selectedStudent.studentId}`
          }
        >
          <div className="space-y-4 text-xs">
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <div className="flex justify-between">
                <span className="font-bold text-slate-900 text-sm">{selectedStudent.name}</span>
                <Badge variant="emerald" dot>
                  {language === 'ta'
                    ? 'சரிபார்க்கப்பட்ட போட்டியாளர்'
                    : language === 'si'
                    ? 'තහවුරු කළ තරඟකරු'
                    : 'Verified Competitor'}
                </Badge>
              </div>
              <p className="text-slate-600">
                {language === 'ta'
                  ? 'பாடசாலை'
                  : language === 'si'
                  ? 'පාසල'
                  : 'School'}
                : <strong className="text-slate-800">{selectedStudent.institution}</strong> ({formatGradeLabel(selectedStudent.gradeLevel, language)})
              </p>
              <p className="text-slate-500 italic">
                &quot;
                {selectedStudent.bio ||
                  (language === 'ta'
                    ? 'HNC கல்விப் போட்டிகளில் பங்கேற்கும் மாணவர்.'
                    : language === 'si'
                    ? 'HNC අධ්‍යයන තරඟ සඳහා සහභාගී වන අපේක්ෂකයා.'
                    : 'Candidate participating in HNC academic competitions.')}
                &quot;
              </p>
            </div>

            {/* Points and Referral details */}
            <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center font-bold">
                  <Coins className="w-5 h-5 fill-amber-200" />
                </div>
                <div>
                  <span className="text-[10px] font-bold text-amber-800 uppercase block">
                    {language === 'ta'
                      ? 'மொத்த வெகுமதி புள்ளிகள்'
                      : language === 'si'
                      ? 'මුළු ත්‍යාග ලකුණු'
                      : 'Total Reward Points'}
                  </span>
                  <span className="text-lg font-black text-amber-900">
                    {selectedStudent.referralPoints !== undefined ? selectedStudent.referralPoints : 25}{' '}
                    {language === 'ta' ? 'புள்ளிகள்' : language === 'si' ? 'ලකුණු' : 'Points'}
                  </span>
                </div>
              </div>

              <div className="text-right">
                <span className="text-[10px] font-bold text-slate-500 block">
                  {language === 'ta'
                    ? 'பரிந்துரைக் குறியீடு'
                    : language === 'si'
                    ? 'යොමු කේතය'
                    : 'Referral Code'}
                </span>
                <span className="font-mono font-bold text-xs text-slate-800">
                  {selectedStudent.referralCode || `HNC-${selectedStudent.studentId}`}
                </span>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  👥 {selectedStudent.totalReferrals || 0}{' '}
                  {language === 'ta'
                    ? 'நண்பர்கள் இணைந்தனர்'
                    : language === 'si'
                    ? 'මිතුරන් එක් විය'
                    : 'friends joined'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 border border-slate-200 rounded-lg space-y-1 bg-white">
                <span className="text-[10px] text-slate-400 uppercase font-bold block">
                  {language === 'ta' ? 'மின்னஞ்சல்' : language === 'si' ? 'විද්‍යුත් තැපෑල' : 'Email'}
                </span>
                <p className="text-slate-800 font-medium">{selectedStudent.email}</p>
              </div>
              <div className="p-3 border border-slate-200 rounded-lg space-y-1 bg-white">
                <span className="text-[10px] text-slate-400 uppercase font-bold block">
                  {language === 'ta'
                    ? 'பெற்றோர் / பாதுகாவலர்'
                    : language === 'si'
                    ? 'භාරකරු සම්බන්ධතාවය'
                    : 'Guardian Contact'}
                </span>
                <p className="text-slate-800 font-medium">
                  {selectedStudent.guardianName ||
                    (language === 'ta'
                      ? 'பெற்றோர் / பாதுகாவலர்'
                      : language === 'si'
                      ? 'දෙමාපිය / භාරකරු'
                      : 'Parent / Guardian')}
                </p>
              </div>
            </div>

            {/* Membership Details Card */}
            {(() => {
              const mem = memberships.find((m) => m.studentId === selectedStudent.id);
              const memStatusLabel =
                mem?.status === 'active'
                  ? language === 'ta'
                    ? 'செயலில்'
                    : language === 'si'
                    ? 'සක්‍රියයි'
                    : 'Active'
                  : mem?.status === 'expiring_soon'
                  ? language === 'ta'
                    ? 'விரைவில் காலாவதி'
                    : language === 'si'
                    ? 'ඉක්මනින් අවසන් වේ'
                    : 'Expiring Soon'
                  : mem?.status === 'expired'
                  ? language === 'ta'
                    ? 'காலாவதியானது'
                    : language === 'si'
                    ? 'කල් ඉකුත් වී ඇත'
                    : 'Expired'
                  : mem?.status === 'pending'
                  ? language === 'ta'
                    ? 'நிலுவையில்'
                    : language === 'si'
                    ? 'පොරොත්තු'
                    : 'Pending'
                  : language === 'ta'
                  ? 'செயலற்றது'
                  : language === 'si'
                  ? 'අක්‍රියයි'
                  : 'Inactive';
              return (
                <div className="p-3.5 bg-indigo-50/70 border border-indigo-200 rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-indigo-950 flex items-center gap-1.5 text-xs">
                      <Shield className="w-4 h-4 text-indigo-600" />
                      <span>
                        {language === 'ta'
                          ? 'மாதாந்திர உறுப்பினர் சந்தா'
                          : language === 'si'
                          ? 'මාසික සාමාජික දායකත්වය'
                          : 'Monthly Membership Subscription'}
                      </span>
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-white border border-indigo-200 text-indigo-900">
                      {memStatusLabel}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-700 pt-1 border-t border-indigo-100">
                    <div>
                      <span className="text-slate-400 block text-[10px]">
                        {language === 'ta'
                          ? 'செல்லுபடியாகும் தேதி'
                          : language === 'si'
                          ? 'වලංගු දිනය'
                          : 'Valid Until'}
                      </span>
                      <span className="font-bold text-slate-900">
                        {mem?.expiryDate
                          ? new Date(mem.expiryDate).toLocaleDateString()
                          : language === 'ta'
                          ? 'இல்லை'
                          : language === 'si'
                          ? 'නැත'
                          : 'N/A'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">
                        {language === 'ta'
                          ? 'கட்டணக் குறிப்பு'
                          : language === 'si'
                          ? 'ගෙවීම් යොමුව'
                          : 'Payment Reference'}
                      </span>
                      <span className="font-mono text-slate-900 font-semibold">
                        {mem?.paymentReference ||
                          (language === 'ta'
                            ? 'ஏதுமில்லை'
                            : language === 'si'
                            ? 'කිසිවක් නැත'
                            : 'None')}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })()}

            <div className="pt-2 flex items-center justify-between gap-2">
              <button
                onClick={() => setStudentToEdit(selectedStudent)}
                className="px-3 py-2 text-xs font-bold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-300 rounded-lg transition-colors flex items-center gap-1.5"
              >
                <Pencil className="w-3.5 h-3.5 text-amber-700" />
                <span>
                  {language === 'ta'
                    ? 'விபரங்களைத் திருத்து'
                    : language === 'si'
                    ? 'විස්තර සංස්කරණය කරන්න'
                    : 'Edit Details'}
                </span>
              </button>
              <button
                onClick={() => setSelectedStudent(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold text-xs"
              >
                {language === 'ta' ? 'மூடு' : language === 'si' ? 'වසන්න' : 'Close'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Edit Student Modal */}
      {studentToEdit && (
        <EditStudentModal
          isOpen={!!studentToEdit}
          onClose={() => setStudentToEdit(null)}
          student={studentToEdit}
          onSave={handleSaveStudentEdit}
          language={language}
        />
      )}
    </div>
  );
};


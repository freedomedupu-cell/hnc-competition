import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { CompetitionResult } from '../../types';
import { Badge } from '../common/Badge';
import { Modal } from '../common/Modal';
import {
  FileCheck,
  Search,
  CheckCircle2,
  Clock,
  Award,
  Edit3,
  Save,
  MessageSquare,
} from 'lucide-react';
import {
  formatResultsPublishedMessage,
  dispatchWhatsappBusinessGateway,
} from '../../utils/whatsappSmsNotificationService';

export const AdminResultsView: React.FC = () => {
  const { results, updateResultEvaluation, language } = useApp();
  const [selectedResult, setSelectedResult] = useState<CompetitionResult | null>(null);
  const [filterStatus, setFilterStatus] = useState<'all' | 'under_review' | 'published'>('all');
  const [evalForm, setEvalForm] = useState({
    score: 0,
    feedback: '',
    award: 'Silver Medal' as any,
  });
  const [saveToast, setSaveToast] = useState(false);

  const displayedResults = results.filter((r) => {
    if (filterStatus === 'all') return true;
    return r.publishStatus === filterStatus;
  });

  const handleOpenEvaluation = (result: CompetitionResult) => {
    setSelectedResult(result);
    setEvalForm({
      score: result.score,
      feedback: result.feedback || '',
      award: result.award,
    });
  };

  const handleSaveEvaluation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedResult) {
      const updatedScore = Number(evalForm.score);
      const totalMarks = selectedResult.totalMarks || selectedResult.maxScore || 100;
      const percentage = Math.round((updatedScore / totalMarks) * 100);
      try {
        await updateResultEvaluation(selectedResult.id, {
          score: updatedScore,
          feedback: evalForm.feedback,
          award: evalForm.award,
          percentage,
          publishStatus: 'published',
        });

        // Hook into WhatsApp Notification Service to dispatch result notification
        const waMsg = formatResultsPublishedMessage(
          selectedResult.competitionTitle,
          selectedResult.studentName,
          updatedScore,
          totalMarks,
          selectedResult.rank || 1,
          evalForm.award,
          language
        );

        await dispatchWhatsappBusinessGateway('0771234567', waMsg, {
          studentId: selectedResult.studentId,
          studentName: selectedResult.studentName,
          triggerType: 'results_published',
          competitionId: selectedResult.competitionId,
          competitionTitle: selectedResult.competitionTitle,
        });
      } catch (err) {
        console.warn('Evaluation update note:', err);
      }
      setSaveToast(true);
      setTimeout(() => setSaveToast(false), 2500);
      setSelectedResult(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <FileCheck className="w-5 h-5 text-blue-700" />
            <span>
              {language === 'ta'
                ? 'மதிப்பெண் & மதிப்பீட்டுப் பணிமனை'
                : language === 'si'
                ? 'ලකුණු සහ ඇගයීම් වැඩපොළ'
                : 'Results Scoring & Evaluation Workbench'}
            </span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {language === 'ta'
              ? 'மாணவர் சமர்ப்பிப்புகளை மதிப்பீடு செய்து மதிப்பெண்கள் மற்றும் பதக்கங்களை நிர்ணயிக்கவும்.'
              : language === 'si'
              ? 'ශිෂ්‍ය ඉදිරිපත් කිරීම් ඇගයීමට ලක් කර, තරඟ ලකුණු සහ පදක්කම් නියම කරන්න.'
              : 'Evaluate candidate submissions, assign competitive scores, and draft medal designations.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            id="filter-admin-results"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as any)}
            className="text-xs bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600 shadow-2xs font-medium"
          >
            <option value="all">
              {language === 'ta'
                ? `அனைத்து சமர்ப்பிப்புகள் (${results.length})`
                : language === 'si'
                ? `සියලුම ඉදිරිපත් කිරීම් (${results.length})`
                : `All Submissions (${results.length})`}
            </option>
            <option value="under_review">
              {language === 'ta'
                ? 'மதிப்பாய்வு தேவைப்படுபவை'
                : language === 'si'
                ? 'ඇගයීම් සමාලෝචනය අවශ්‍යයි'
                : 'Needs Evaluation Review'}
            </option>
            <option value="published">
              {language === 'ta'
                ? 'உத்தியோகபூர்வமாக வெளியிடப்பட்டவை'
                : language === 'si'
                ? 'නිල වශයෙන් ප්‍රකාශිත'
                : 'Official Published'}
            </option>
          </select>
        </div>
      </div>

      {saveToast && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-lg flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>
            {language === 'ta'
              ? 'மதிப்பீட்டு அளவுகோலும் மதிப்பெண்ணும் வெற்றிகரமாக புதுப்பிக்கப்பட்டன.'
              : language === 'si'
              ? 'ඇගයීම් නිර්ණායකය සහ ශ්‍රේණිය සාර්ථකව යාවත්කාලීන කරන ලදී.'
              : 'Evaluation rubric and grade updated successfully.'}
          </span>
        </div>
      )}

      {/* Evaluation Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3.5">
                  {language === 'ta' ? 'மாணவர் & பாடசாலை' : language === 'si' ? 'ශිෂ්‍යයා සහ පාසල' : 'Candidate & School'}
                </th>
                <th className="px-5 py-3.5">
                  {language === 'ta' ? 'போட்டிப் பிரிவு' : language === 'si' ? 'තරඟ අංශය' : 'Competition Track'}
                </th>
                <th className="px-5 py-3.5 text-center">
                  {language === 'ta' ? 'மதிப்பெண்' : language === 'si' ? 'ලකුණු' : 'Score Metric'}
                </th>
                <th className="px-5 py-3.5 text-center">
                  {language === 'ta' ? 'விருது வகை' : language === 'si' ? 'සම්මාන කාණ්ඩය' : 'Award Category'}
                </th>
                <th className="px-5 py-3.5">
                  {language === 'ta' ? 'நிலை' : language === 'si' ? 'තත්ත්වය' : 'Status'}
                </th>
                <th className="px-5 py-3.5 text-right">
                  {language === 'ta' ? 'செயல்' : language === 'si' ? 'ක්‍රියාව' : 'Action'}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {displayedResults.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="px-5 py-3.5">
                    <div>
                      <p className="font-bold text-slate-900">{item.studentName}</p>
                      <p className="text-[11px] text-slate-400">{item.studentInstitution}</p>
                    </div>
                  </td>

                  <td className="px-5 py-3.5">
                    <span className="font-medium text-slate-800 block truncate max-w-[200px]">
                      {item.competitionTitle}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {language === 'ta' ? 'குறியீடு:' : language === 'si' ? 'යොමුව:' : 'Ref:'} {item.certificateId}
                    </span>
                  </td>

                  <td className="px-5 py-3.5 text-center">
                    <span className="font-bold text-slate-900 text-sm">
                      {item.score}
                    </span>
                    <span className="text-slate-400 text-[11px]">/{item.maxScore}</span>
                  </td>

                  <td className="px-5 py-3.5 text-center">
                    <span className="inline-block font-semibold text-slate-800 text-xs">
                      {item.award}
                    </span>
                  </td>

                  <td className="px-5 py-3.5">
                    <Badge
                      variant={item.publishStatus === 'published' ? 'emerald' : 'amber'}
                      dot
                    >
                      {item.publishStatus === 'published'
                        ? language === 'ta'
                          ? 'உறுதி செய்யப்பட்டது'
                          : language === 'si'
                          ? 'අනුමත කරන ලදී'
                          : 'Ratified'
                        : language === 'ta'
                        ? 'மதிப்பாய்வில்'
                        : language === 'si'
                        ? 'සමාලෝචනයේ'
                        : 'Under Review'}
                    </Badge>
                  </td>

                  <td className="px-5 py-3.5 text-right">
                    <button
                      id={`btn-evaluate-${item.id}`}
                      onClick={() => handleOpenEvaluation(item)}
                      className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-50 text-blue-800 hover:bg-blue-100 border border-blue-200 transition-colors flex items-center gap-1 ml-auto"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>
                        {language === 'ta'
                          ? 'மதிப்பீடு செய்க'
                          : language === 'si'
                          ? 'ලකුණු දෙන්න'
                          : 'Grade Rubric'}
                      </span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Grade Rubric Modal */}
      {selectedResult && (
        <Modal
          isOpen={!!selectedResult}
          onClose={() => setSelectedResult(null)}
          title={
            language === 'ta'
              ? `கல்வி நடுவர் மதிப்பீடு: ${selectedResult.studentName}`
              : language === 'si'
              ? `අධ්‍යයන විනිශ්චය ඇගයීම: ${selectedResult.studentName}`
              : `Academic Jury Evaluation: ${selectedResult.studentName}`
          }
          subtitle={`${selectedResult.competitionTitle} • ${selectedResult.studentInstitution}`}
        >
          <form onSubmit={handleSaveEvaluation} className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="font-semibold text-slate-700 block">
                  {language === 'ta'
                    ? 'வழங்கப்பட்ட மதிப்பெண் (அதிகபட்சம் 100) *'
                    : language === 'si'
                    ? 'ලබා දුන් ලකුණු (උපරිම 100) *'
                    : 'Assigned Score (Max 100) *'}
                </label>
                <input
                  id="input-rubric-score"
                  type="number"
                  step="0.5"
                  min="0"
                  max="100"
                  value={evalForm.score}
                  onChange={(e) =>
                    setEvalForm({ ...evalForm, score: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-bold focus:outline-none focus:ring-2 focus:ring-blue-600"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700 block">
                  {language === 'ta'
                    ? 'பரிந்துரைக்கப்பட்ட விருது / பதக்கம் *'
                    : language === 'si'
                    ? 'නියමිත සම්මානය / පදක්කම *'
                    : 'Designated Award / Medal *'}
                </label>
                <select
                  id="input-rubric-award"
                  value={evalForm.award}
                  onChange={(e) =>
                    setEvalForm({ ...evalForm, award: e.target.value as any })
                  }
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="Grand Champion">
                    {language === 'ta' ? 'பெருவெற்றியாளர்' : language === 'si' ? 'මහා ශූරයා' : 'Grand Champion'}
                  </option>
                  <option value="Gold Medal">
                    {language === 'ta' ? 'தங்கப் பதக்கம்' : language === 'si' ? 'රන් පදක්කම' : 'Gold Medal'}
                  </option>
                  <option value="Silver Medal">
                    {language === 'ta' ? 'வெள்ளிப் பதக்கம்' : language === 'si' ? 'රිදී පදක්කම' : 'Silver Medal'}
                  </option>
                  <option value="Bronze Medal">
                    {language === 'ta' ? 'வெண்கலப் பதக்கம்' : language === 'si' ? 'ලෝකඩ පදක්කම' : 'Bronze Medal'}
                  </option>
                  <option value="Honorary Mention">
                    {language === 'ta' ? 'கௌரவ குறிப்பு' : language === 'si' ? 'ගෞරවනීය සඳහන' : 'Honorary Mention'}
                  </option>
                  <option value="Participation">
                    {language === 'ta' ? 'பங்குபற்றுதல்' : language === 'si' ? 'සහභාගීත්වය' : 'Participation'}
                  </option>
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700 block">
                {language === 'ta'
                  ? 'நடுவர் கருத்து & மதிப்பீட்டுக் குறிப்பு'
                  : language === 'si'
                  ? 'විනිශ්චය මණ්ඩල ප්‍රතිපෝෂණය සහ ඇගයීම'
                  : 'Jury Feedback & Methodological Evaluation'}
              </label>
              <textarea
                id="input-rubric-feedback"
                rows={3}
                placeholder={
                  language === 'ta'
                    ? 'மாணவரின் அணுகுமுறை, தீர்வுத் திறன் அல்லது விடைத் தரம் குறித்த அதிகாரப்பூர்வ கருத்தை வழங்கவும்...'
                    : language === 'si'
                    ? 'අපේක්ෂකයාගේ ප්‍රවේශය හෝ පිළිතුරු ගුණාත්මකභාවය පිළිබඳ නිල ප්‍රතිපෝෂණ ලබා දෙන්න...'
                    : 'Provide official feedback on candidate approach, algorithmic complexity, or essay rhetoric...'
                }
                value={evalForm.feedback}
                onChange={(e) =>
                  setEvalForm({ ...evalForm, feedback: e.target.value })
                }
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setSelectedResult(null)}
                className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
              >
                {language === 'ta' ? 'ரத்து' : language === 'si' ? 'අවලංගු කරන්න' : 'Cancel'}
              </button>
              <button
                type="submit"
                id="btn-save-rubric"
                className="px-4 py-2 text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white rounded-lg transition-colors shadow-xs flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                <span>
                  {language === 'ta'
                    ? 'மதிப்பீட்டைச் சேமி'
                    : language === 'si'
                    ? 'ඇගයීම සුරකින්න'
                    : 'Save Evaluation'}
                </span>
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

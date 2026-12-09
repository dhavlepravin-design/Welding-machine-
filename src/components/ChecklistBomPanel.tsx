import React, { useState } from 'react';
import { CheckSquare, Download, RotateCcw, Square } from 'lucide-react';
import { BOM_ITEMS, FABRICATION_CHECKLIST } from '../data/buildData';
import { Language } from '../types/gantry';

interface ChecklistBomPanelProps {
  lang: Language;
  checkedIds: string[];
  onToggleCheck: (id: string) => void;
  onResetChecks: () => void;
}

export const ChecklistBomPanel: React.FC<ChecklistBomPanelProps> = ({
  lang,
  checkedIds,
  onToggleCheck,
  onResetChecks,
}) => {
  const [phaseFilter, setPhaseFilter] = useState<string>('all');

  const filteredChecklist =
    phaseFilter === 'all'
      ? FABRICATION_CHECKLIST
      : FABRICATION_CHECKLIST.filter((item) => item.phase === phaseFilter);

  const completedCount = checkedIds.length;
  const totalCount = FABRICATION_CHECKLIST.length;

  const handleExportBomCsv = () => {
    const header = ['Subsystem', 'Component', 'Specification', 'Quantity', 'Notes'];
    const rows = BOM_ITEMS.map((item) => [
      item.subsystem,
      lang === 'hi' ? item.nameHi : item.nameEn,
      item.spec,
      item.qty,
      lang === 'hi' ? item.notesHi : item.notesEn,
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'gantry-2x-bom.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-[1360px] mx-auto px-6 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <div className="text-xs font-medium text-amber-700 mb-1">
            {lang === 'hi'
              ? 'सेक्शन 9 · आगे की तैयारी और आवश्यक सामग्री सूची'
              : 'Section 9 · Pre-Build Verification Checklist & Bill of Materials'}
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight">
            {lang === 'hi'
              ? 'वर्कशॉप चेकलिस्ट और पार्ट्स लिस्ट (BOM)'
              : 'Fabrication Checklist & Bill of Materials'}
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={onResetChecks}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{lang === 'hi' ? 'चेकलिस्ट रीसेट' : 'Reset Checks'}</span>
          </button>
          <button
            onClick={handleExportBomCsv}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{lang === 'hi' ? 'BOM CSV डाउनलोड' : 'Download BOM CSV'}</span>
          </button>
        </div>
      </div>

      {/* Section 1: Interactive Pre-Weld Fabrication Checklist */}
      <div className="pt-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div className="flex items-baseline gap-3">
            <h2 className="text-lg font-bold text-slate-900">
              {lang === 'hi' ? 'आगे की तैयारी (चेकलिस्ट)' : 'Pre-Weld Commissioning Checklist'}
            </h2>
            <span className="text-xs font-mono font-semibold text-slate-600 tabular-nums">
              {completedCount} / {totalCount} {lang === 'hi' ? 'पूर्ण' : 'verified'}
            </span>
          </div>

          <div className="flex items-center gap-1 bg-slate-200/70 p-1 rounded-lg">
            {(
              [
                ['all', 'All', 'सभी'],
                ['mechanical', 'Mechanical', 'मैकेनिकल'],
                ['calibration', 'Calibration', 'कैलिब्रेशन'],
                ['electrical', 'Electrical', 'इलेक्ट्रिकल'],
                ['safety', 'Safety & Test', 'सुरक्षा व टेस्ट'],
              ] as const
            ).map(([val, en, hi]) => (
              <button
                key={val}
                onClick={() => setPhaseFilter(val)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  phaseFilter === val
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {lang === 'hi' ? hi : en}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
          {filteredChecklist.map((item) => {
            const checked = checkedIds.includes(item.id);
            return (
              <button
                key={item.id}
                onClick={() => onToggleCheck(item.id)}
                className="w-full text-left px-5 py-4 flex items-start gap-3.5 hover:bg-slate-50/70 transition-colors cursor-pointer"
              >
                {checked ? (
                  <CheckSquare className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <Square className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-0.5">
                    <span className="capitalize font-medium">{item.phase}</span>
                    <span aria-hidden="true">·</span>
                    <span>{checked ? (lang === 'hi' ? 'सत्यापित' : 'Verified') : (lang === 'hi' ? 'बाक़ी' : 'Pending')}</span>
                  </div>
                  <div
                    className={`text-sm font-semibold ${
                      checked ? 'text-slate-500 line-through' : 'text-slate-900'
                    }`}
                  >
                    {lang === 'hi' ? item.titleHi : item.titleEn}
                  </div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {lang === 'hi' ? item.detailHi : item.detailEn}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Section 2: Bill of Materials Table */}
      <div className="pt-8">
        <h2 className="text-lg font-bold text-slate-900 mb-4">
          {lang === 'hi' ? 'हार्डवेयर एवं इलेक्ट्रॉनिक्स सूची (BOM)' : 'Hardware & Electronics Bill of Materials'}
        </h2>

        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-semibold">
                <th className="py-3 px-4 whitespace-nowrap">
                  {lang === 'hi' ? 'सिस्टम' : 'Subsystem'}
                </th>
                <th className="py-3 px-4 whitespace-nowrap">
                  {lang === 'hi' ? 'पार्ट का नाम' : 'Component'}
                </th>
                <th className="py-3 px-4 whitespace-nowrap">
                  {lang === 'hi' ? 'स्पेसिफ़िकेशन' : 'Specification'}
                </th>
                <th className="py-3 px-4 whitespace-nowrap text-right">
                  {lang === 'hi' ? 'मात्रा' : 'Qty'}
                </th>
                <th className="py-3 px-4 whitespace-nowrap">
                  {lang === 'hi' ? 'इंजीनियरिंग नोट' : 'Engineering Note'}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {BOM_ITEMS.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-mono text-slate-600 whitespace-nowrap">
                    {item.subsystem}
                  </td>
                  <td className="py-3 px-4 font-semibold text-slate-900">
                    {lang === 'hi' ? item.nameHi : item.nameEn}
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-700">{item.spec}</td>
                  <td className="py-3 px-4 font-mono text-right text-slate-900 whitespace-nowrap tabular-nums">
                    {item.qty}
                  </td>
                  <td className="py-3 px-4 text-slate-600">
                    {lang === 'hi' ? item.notesHi : item.notesEn}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

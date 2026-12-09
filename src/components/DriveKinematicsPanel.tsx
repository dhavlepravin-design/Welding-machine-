import React, { useMemo, useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { GantryConfig, Language, YDriveType } from '../types/gantry';
import {
  calculateKinematics,
  generateArduinoSketch,
  generateGrblGcode,
} from '../utils/engineeringMath';

interface DriveKinematicsPanelProps {
  config: GantryConfig;
  lang: Language;
  onUpdateConfig: (patch: Partial<GantryConfig>) => void;
}

export const DriveKinematicsPanel: React.FC<DriveKinematicsPanelProps> = ({
  config,
  lang,
  onUpdateConfig,
}) => {
  const [testAngleDeg, setTestAngleDeg] = useState<number>(45);
  const [codeTab, setCodeTab] = useState<'arduino' | 'grbl'>('arduino');
  const [copied, setCopied] = useState(false);

  const kin = useMemo(() => calculateKinematics(config), [config]);

  const rad = (testAngleDeg * Math.PI) / 180;
  const vx = kin.weldSpeedMmPerSec * Math.cos(rad);
  const vy = kin.weldSpeedMmPerSec * Math.sin(rad);
  const xHz = vx * kin.xStepsPerMm;
  const yHz = vy * kin.yStepsPerMm;

  const generatedCode = useMemo(
    () =>
      codeTab === 'arduino'
        ? generateArduinoSketch(config, kin)
        : generateGrblGcode(config, kin),
    [codeTab, config, kin]
  );

  const handleCopy = async () => {
    await navigator.clipboard.writeText(generatedCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadCode = () => {
    const blob = new Blob([generatedCode], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = codeTab === 'arduino' ? 'gantry_co2_welder.ino' : 'french_door_weld.nc';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-[1360px] mx-auto px-6 py-8">
      <div className="pb-6 border-b border-slate-200">
        <div className="text-xs font-medium text-amber-700 mb-1">
          {lang === 'hi'
            ? 'सेक्शन 4, 5 और 6 · स्टेपर कैलिब्रेशन और तिरछी वेल्ड गणित'
            : 'Sections 4, 5 & 6 · Stepper Calibration & 45° Diagonal Weld Kinematics'}
        </div>
        <h1 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight">
          {lang === 'hi'
            ? 'X-Y ड्राइव, स्टेप्स प्रति mm और Arduino / GRBL कोड'
            : 'Drive Kinematics, Steps/mm & Arduino / GRBL Export'}
        </h1>
      </div>

      {/* Top Row: X-Axis Config, Y-Axis Config, Independent Steps/mm Output */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-6">
        {/* X-Axis Drive */}
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h2 className="text-base font-bold text-slate-900 mb-1">
            {lang === 'hi' ? 'X एक्सिस (लंबी, 8 फ़ीट)' : 'X-Axis Drive (8 ft Long Axis)'}
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            NEMA 23 + Planetary Gearbox + TB6600 + Helical Rack
          </p>

          <div className="space-y-3 text-sm">
            <label className="block">
              <span className="text-xs font-medium text-slate-600">
                {lang === 'hi' ? 'प्लैनेटरी गियरबॉक्स अनुपात' : 'Planetary Gearbox Ratio'}
              </span>
              <div className="mt-1 grid grid-cols-2 gap-2">
                {([5, 10] as const).map((ratio) => (
                  <button
                    key={ratio}
                    onClick={() => onUpdateConfig({ xGearRatio: ratio })}
                    className={`py-2 text-xs font-mono font-semibold rounded-md border cursor-pointer ${
                      config.xGearRatio === ratio
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {ratio}:1
                  </button>
                ))}
              </div>
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs font-medium text-slate-600">
                  {lang === 'hi' ? 'हेलिकल रैक मॉड्यूल' : 'Helical Rack Module'}
                </span>
                <select
                  value={config.xRackModule}
                  onChange={(e) =>
                    onUpdateConfig({ xRackModule: Number(e.target.value) as 1.25 | 1.5 | 2.0 })
                  }
                  className="mt-1 w-full px-2.5 py-1.5 font-mono text-sm border border-slate-300 rounded-md bg-white"
                >
                  <option value={1.25}>Mod 1.25</option>
                  <option value={1.5}>Mod 1.5</option>
                  <option value={2.0}>Mod 2.0</option>
                </select>
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-600">
                  {lang === 'hi' ? 'पिनियन दाँते (Z)' : 'Pinion Teeth (Z)'}
                </span>
                <input
                  type="number"
                  min={14}
                  max={36}
                  value={config.xPinionTeeth}
                  onChange={(e) =>
                    onUpdateConfig({ xPinionTeeth: Math.max(12, Number(e.target.value) || 20) })
                  }
                  className="mt-1 w-full px-2.5 py-1.5 font-mono text-sm border border-slate-300 rounded-md"
                />
              </label>
            </div>

            <label className="block">
              <span className="text-xs font-medium text-slate-600">
                TB6600 {lang === 'hi' ? 'माइक्रोस्टेपिंग' : 'Microstepping'}
              </span>
              <select
                value={config.xMicrostep}
                onChange={(e) =>
                  onUpdateConfig({ xMicrostep: Number(e.target.value) as 8 | 16 | 32 })
                }
                className="mt-1 w-full px-2.5 py-1.5 font-mono text-sm border border-slate-300 rounded-md bg-white"
              >
                <option value={8}>1/8 (1,600 pulse/rev)</option>
                <option value={16}>1/16 (3,200 pulse/rev)</option>
                <option value={32}>1/32 (6,400 pulse/rev)</option>
              </select>
            </label>

            <div className="pt-3 border-t border-slate-100 flex items-baseline justify-between">
              <span className="text-xs font-medium text-slate-600">X Steps / mm ($100)</span>
              <span className="text-xl font-mono font-bold text-amber-700 tabular-nums">
                {kin.xStepsPerMm.toFixed(3)}
              </span>
            </div>
            <div className="flex justify-between text-xs text-slate-500 font-mono tabular-nums">
              <span>Resolution: {kin.xResolutionUm.toFixed(1)} µm/step</span>
              <span>π·m·z: {kin.xPitchCircumferenceMm.toFixed(1)} mm</span>
            </div>
          </div>
        </div>

        {/* Y-Axis Drive */}
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h2 className="text-base font-bold text-slate-900 mb-1">
            {lang === 'hi' ? 'Y एक्सिस (छोटी, 2.5 फ़ीट)' : 'Y-Axis Drive (2.5 ft Short Axis)'}
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            NEMA 17 / 16 + TB6600 + Lightweight Torch Carriage
          </p>

          <div className="space-y-3 text-sm">
            <label className="block">
              <span className="text-xs font-medium text-slate-600">
                {lang === 'hi' ? 'ट्रांसमिशन प्रकार' : 'Y Transmission Type'}
              </span>
              <div className="mt-1 grid grid-cols-2 gap-2">
                {(
                  [
                    ['timing_belt', 'Timing Belt', 'टाइमिंग बेल्ट'],
                    ['rack_pinion', 'Small Rack', 'छोटा रैक'],
                  ] as const
                ).map(([val, en, hi]) => (
                  <button
                    key={val}
                    onClick={() => onUpdateConfig({ yDriveType: val as YDriveType })}
                    className={`py-2 text-xs font-semibold rounded-md border cursor-pointer ${
                      config.yDriveType === val
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {lang === 'hi' ? hi : en}
                  </button>
                ))}
              </div>
            </label>

            {config.yDriveType === 'timing_belt' ? (
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs font-medium text-slate-600">
                    {lang === 'hi' ? 'बेल्ट पिच' : 'Belt Pitch'}
                  </span>
                  <select
                    value={config.yBeltPitchMm}
                    onChange={(e) =>
                      onUpdateConfig({ yBeltPitchMm: Number(e.target.value) as 2 | 3 | 5 })
                    }
                    className="mt-1 w-full px-2.5 py-1.5 font-mono text-sm border border-slate-300 rounded-md bg-white"
                  >
                    <option value={2}>GT2 (2 mm)</option>
                    <option value={3}>HTD 3M (3 mm)</option>
                    <option value={5}>HTD 5M (5 mm)</option>
                  </select>
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-slate-600">
                    {lang === 'hi' ? 'पुली दाँते' : 'Pulley Teeth'}
                  </span>
                  <input
                    type="number"
                    min={16}
                    max={40}
                    value={config.yPulleyTeeth}
                    onChange={(e) =>
                      onUpdateConfig({ yPulleyTeeth: Math.max(12, Number(e.target.value) || 20) })
                    }
                    className="mt-1 w-full px-2.5 py-1.5 font-mono text-sm border border-slate-300 rounded-md"
                  />
                </label>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs font-medium text-slate-600">Rack Module</span>
                  <select
                    value={config.yRackModule}
                    onChange={(e) =>
                      onUpdateConfig({ yRackModule: Number(e.target.value) as 1.0 | 1.25 })
                    }
                    className="mt-1 w-full px-2.5 py-1.5 font-mono text-sm border border-slate-300 rounded-md bg-white"
                  >
                    <option value={1.0}>Mod 1.0</option>
                    <option value={1.25}>Mod 1.25</option>
                  </select>
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-slate-600">Pinion Teeth</span>
                  <input
                    type="number"
                    min={14}
                    max={30}
                    value={config.yPinionTeeth}
                    onChange={(e) =>
                      onUpdateConfig({ yPinionTeeth: Math.max(12, Number(e.target.value) || 20) })
                    }
                    className="mt-1 w-full px-2.5 py-1.5 font-mono text-sm border border-slate-300 rounded-md"
                  />
                </label>
              </div>
            )}

            <label className="block">
              <span className="text-xs font-medium text-slate-600">
                TB6600 {lang === 'hi' ? 'माइक्रोस्टेपिंग' : 'Microstepping'}
              </span>
              <select
                value={config.yMicrostep}
                onChange={(e) =>
                  onUpdateConfig({ yMicrostep: Number(e.target.value) as 8 | 16 | 32 })
                }
                className="mt-1 w-full px-2.5 py-1.5 font-mono text-sm border border-slate-300 rounded-md bg-white"
              >
                <option value={8}>1/8 (1,600 pulse/rev)</option>
                <option value={16}>1/16 (3,200 pulse/rev)</option>
                <option value={32}>1/32 (6,400 pulse/rev)</option>
              </select>
            </label>

            <div className="pt-3 border-t border-slate-100 flex items-baseline justify-between">
              <span className="text-xs font-medium text-slate-600">Y Steps / mm ($101)</span>
              <span className="text-xl font-mono font-bold text-teal-700 tabular-nums">
                {kin.yStepsPerMm.toFixed(3)}
              </span>
            </div>
            <div className="flex justify-between text-xs text-slate-500 font-mono tabular-nums">
              <span>Resolution: {kin.yResolutionUm.toFixed(1)} µm/step</span>
              <span>Travel/rev: {kin.yTravelPerRevMm.toFixed(1)} mm</span>
            </div>
          </div>
        </div>

        {/* Diagonal 45-Deg Constant Speed Vector Math */}
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h2 className="text-base font-bold text-slate-900 mb-1">
            {lang === 'hi' ? 'तिरछी (45°) वेल्ड स्पीड संतुलन' : 'Constant-Speed Vector Math'}
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            {lang === 'hi'
              ? 'हर कोण पर टॉर्च की असल गति एक जैसी रखने के लिए X/Y अनुपात'
              : 'Decomposes X & Y feedrates so bead thickness stays uniform at any angle'}
          </p>

          <div className="space-y-3 text-sm">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-medium text-slate-600">
                  {lang === 'hi' ? 'वेल्डिंग स्पीड (mm/min)' : 'Target Weld Speed (mm/min)'}
                </span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {config.weldSpeedMmPerMin} mm/min ({kin.weldSpeedMmPerSec.toFixed(1)} mm/s)
                </span>
              </div>
              <input
                type="range"
                min={200}
                max={1200}
                step={20}
                value={config.weldSpeedMmPerMin}
                onChange={(e) => onUpdateConfig({ weldSpeedMmPerMin: Number(e.target.value) })}
                className="w-full"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-medium text-slate-600">
                  {lang === 'hi' ? 'जॉइंट कोण θ' : 'Joint Angle θ'}
                </span>
                <span className="font-mono font-bold text-amber-700 tabular-nums">
                  {testAngleDeg}° {testAngleDeg === 45 ? '(X = Y Speed)' : ''}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={90}
                step={1}
                value={testAngleDeg}
                onChange={(e) => setTestAngleDeg(Number(e.target.value))}
                className="w-full"
              />
            </div>

            {/* Compact Vector Breakdown Table */}
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-2 text-xs font-mono tabular-nums">
              <div className="flex justify-between">
                <span className="text-slate-600">Vx = V·cos({testAngleDeg}°)</span>
                <span className="font-semibold text-slate-900">
                  {vx.toFixed(2)} mm/s ({xHz.toFixed(0)} Hz)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Vy = V·sin({testAngleDeg}°)</span>
                <span className="font-semibold text-slate-900">
                  {vy.toFixed(2)} mm/s ({yHz.toFixed(0)} Hz)
                </span>
              </div>
              <div className="pt-1.5 border-t border-slate-200 flex justify-between">
                <span className="text-slate-700 font-semibold">Resultant |V|</span>
                <span className="font-bold text-emerald-700">
                  {Math.hypot(vx, vy).toFixed(2)} mm/s (Constant)
                </span>
              </div>
              <div className="flex justify-between text-[11px] text-slate-500">
                <span>Arduino GRBL 30 kHz check</span>
                <span className={kin.arduinoGrblHeadroomOk ? 'text-emerald-700 font-semibold' : 'text-red-600 font-semibold'}>
                  {kin.arduinoGrblHeadroomOk ? 'PASS' : 'REDUCE MICROSTEP'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom: Live Generated Arduino AccelStepper & GRBL Firmware Output */}
      <div className="mt-6 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCodeTab('arduino')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                codeTab === 'arduino'
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-700 border border-slate-300'
              }`}
            >
              Arduino AccelStepper (.ino)
            </button>
            <button
              onClick={() => setCodeTab('grbl')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                codeTab === 'grbl'
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-700 border border-slate-300'
              }`}
            >
              GRBL Config & French Door G-Code (.nc)
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-100 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
            <button
              onClick={handleDownloadCode}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-amber-600 rounded-md hover:bg-amber-500 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{lang === 'hi' ? 'फ़ाइल डाउनलोड करें' : 'Download File'}</span>
            </button>
          </div>
        </div>

        <pre className="p-5 text-xs font-mono text-slate-800 bg-[#fbfcfe] overflow-x-auto max-h-[380px] leading-relaxed">
          {generatedCode}
        </pre>
      </div>
    </div>
  );
};

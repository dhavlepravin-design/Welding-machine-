import React, { useMemo, useRef } from 'react';
import { AlertTriangle, CheckCircle2, Download, Printer } from 'lucide-react';
import { BeamProfileKey, GantryConfig, Language } from '../types/gantry';
import { BEAM_SPECS, calculateDeflection } from '../utils/engineeringMath';

interface BlueprintSheetProps {
  config: GantryConfig;
  lang: Language;
  onUpdateConfig: (patch: Partial<GantryConfig>) => void;
}

export const BlueprintSheet: React.FC<BlueprintSheetProps> = ({
  config,
  lang,
  onUpdateConfig,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const deflection = useMemo(() => calculateDeflection(config), [config]);

  const handleDownloadSvg = () => {
    if (!svgRef.current) return;
    const serializer = new XMLSerializer();
    const source = serializer.serializeToString(svgRef.current);
    const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gantry-2x-blueprint-${config.xTravelMm}x${config.yTravelMm}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Scale millimeter dims into crisp 920x620 engineering drawing sheet
  const scale = 0.24; // 1 mm = 0.24 SVG px -> 2800 mm = 672 px
  const originX = 135;
  const topViewOriginY = 105;

  const doorWpx = config.doorLengthMm * scale;
  const doorHpx = config.doorWidthMm * scale;
  const xTravPx = config.xTravelMm * scale;
  const yTravPx = config.yTravelMm * scale;
  const centerPx = config.centerMemberWidthMm * scale;
  const blockSpanPx = config.xBlockSpanMm * scale;

  const frameX = originX - (xTravPx - doorWpx) / 2 - 22;
  const frameY = topViewOriginY - (yTravPx - doorHpx) / 2 - 26;
  const frameW = xTravPx + 44;
  const frameH = yTravPx + 52;

  // Place gantry carriage visually near 35% of X travel for clarity
  const carriageX = originX + doorWpx * 0.34;
  const torchY = topViewOriginY + doorHpx * 0.38;

  // Side view coords
  const sideOriginY = 475;
  const sideFrameTop = sideOriginY;
  const sideFrameBot = sideOriginY + 78;

  return (
    <div className="max-w-[1360px] mx-auto px-6 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <div className="text-xs font-medium text-amber-700 mb-1">
            {lang === 'hi'
              ? 'सेक्शन 2, 3, 4 और 8 · ऑर्थोग्राफ़िक गैंट्री लेआउट'
              : 'Sections 2, 3, 4 & 8 · Orthographic Gantry Layout'}
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight">
            {lang === 'hi'
              ? '2D मैकेनिकल ब्लूप्रिंट और बीम झुकाव विश्लेषण'
              : '2D Mechanical Blueprint & Beam Deflection'}
          </h1>
        </div>

        <div className="flex items-center gap-3 no-print">
          <button
            onClick={() => window.print()}
            className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{lang === 'hi' ? 'प्रिंट शीट' : 'Print Sheet'}</span>
          </button>
          <button
            onClick={handleDownloadSvg}
            className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{lang === 'hi' ? 'SVG डाउनलोड करें' : 'Export SVG'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-6">
        {/* Left: Dimensioned CAD Drawing Sheet */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-4 overflow-x-auto">
          <svg
            ref={svgRef}
            viewBox="0 0 940 620"
            className="w-full h-auto min-w-[680px] bg-[#fbfcfe] border border-slate-200 rounded-lg"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <pattern id="cadGrid" width="24" height="24" patternUnits="userSpaceOnUse">
                <path
                  d="M 24 0 L 0 0 0 24"
                  fill="none"
                  stroke="#e2e8f0"
                  strokeWidth="0.7"
                />
              </pattern>
              <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#334155" />
              </marker>
            </defs>

            <rect width="940" height="620" fill="url(#cadGrid)" />

            {/* Sheet Title Block */}
            <g transform="translate(650, 540)">
              <rect width="275" height="66" fill="#ffffff" stroke="#0f172a" strokeWidth="1.2" />
              <line x1="0" y1="22" x2="275" y2="22" stroke="#cbd5e1" strokeWidth="1" />
              <line x1="0" y1="44" x2="275" y2="44" stroke="#cbd5e1" strokeWidth="1" />
              <text x="10" y="15" fontSize="10" fontWeight="700" fill="#0f172a" fontFamily="Outfit, sans-serif">
                2-AXIS CO2 WELDING GANTRY — FRENCH DOOR
              </text>
              <text x="10" y="36" fontSize="9.5" fill="#334155" fontFamily="IBM Plex Mono, monospace">
                DOOR: {config.doorLengthMm}×{config.doorWidthMm}mm · CTR: {config.centerMemberWidthMm}mm
              </text>
              <text x="10" y="58" fontSize="9.5" fill="#d97706" fontFamily="IBM Plex Mono, monospace">
                TRAVEL X: {config.xTravelMm}mm · Y: {config.yTravelMm}mm · NO Z-AXIS
              </text>
            </g>

            {/* SECTION A: TOP PLAN VIEW */}
            <text x="24" y="28" fontSize="12" fontWeight="700" fill="#0f172a" fontFamily="Outfit, sans-serif">
              {lang === 'hi'
                ? '1. टॉप प्लान व्यू (ऊपर से देखने पर)'
                : '1. TOP PLAN VIEW (OVERHEAD LAYOUT)'}
            </text>

            {/* Outer Square Pipe Frame */}
            <rect
              x={frameX}
              y={frameY}
              width={frameW}
              height={frameH}
              fill="none"
              stroke="#1e293b"
              strokeWidth="4"
            />

            {/* Single-Side X Linear Guide + Helical Rack (Top edge in plan view) */}
            <rect
              x={frameX + 8}
              y={frameY - 8}
              width={frameW - 16}
              height={8}
              fill="#cbd5e1"
              stroke="#0f172a"
              strokeWidth="1"
            />
            <rect
              x={frameX + 8}
              y={frameY - 15}
              width={frameW - 16}
              height={6}
              fill="#f59e0b"
              stroke="#92400e"
              strokeWidth="0.8"
            />
            <text
              x={frameX + frameW / 2}
              y={frameY - 22}
              textAnchor="middle"
              fontSize="10"
              fontWeight="600"
              fill="#b45309"
              fontFamily="IBM Plex Mono, monospace"
            >
              [SINGLE-SIDE DRIVE: HELICAL RACK + LINEAR GUIDE RAIL]
            </text>

            {/* X Limit & Home Switches */}
            <rect x={frameX + 12} y={frameY + 3} width="12" height="7" fill="#dc2626" />
            <rect x={frameX + frameW - 24} y={frameY + 3} width="12" height="7" fill="#dc2626" />
            <text x={frameX + 12} y={frameY + 20} fontSize="8.5" fill="#dc2626" fontFamily="IBM Plex Mono, monospace">
              X-HOME/LIM
            </text>
            <text x={frameX + frameW - 55} y={frameY + 20} fontSize="8.5" fill="#dc2626" fontFamily="IBM Plex Mono, monospace">
              X-LIM+
            </text>

            {/* Opposite-Side Aux Support Rail (Bottom edge in plan view) */}
            {config.useAuxSupportRail && (
              <>
                <rect
                  x={frameX + 8}
                  y={frameY + frameH}
                  width={frameW - 16}
                  height={6}
                  fill="#94a3b8"
                  stroke="#334155"
                  strokeWidth="0.8"
                />
                <text
                  x={frameX + frameW / 2}
                  y={frameY + frameH + 17}
                  textAnchor="middle"
                  fontSize="9.5"
                  fill="#0f766e"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  AUXILIARY SUPPORT RAIL + V-ROLLER (ANTI-SAG)
                </text>
              </>
            )}

            {/* French Door Workpiece */}
            <rect
              x={originX}
              y={topViewOriginY}
              width={doorWpx}
              height={doorHpx}
              fill="#e2e8f0"
              fillOpacity="0.45"
              stroke="#334155"
              strokeWidth="1.6"
            />
            {/* Inner recessed bays & 150 mm Center Member */}
            <rect
              x={originX + 16}
              y={topViewOriginY + 16}
              width={(doorWpx - centerPx) / 2 - 16}
              height={doorHpx - 32}
              fill="#ffffff"
              stroke="#64748b"
              strokeWidth="1"
            />
            <rect
              x={originX + (doorWpx + centerPx) / 2}
              y={topViewOriginY + 16}
              width={(doorWpx - centerPx) / 2 - 16}
              height={doorHpx - 32}
              fill="#ffffff"
              stroke="#64748b"
              strokeWidth="1"
            />
            <rect
              x={originX + (doorWpx - centerPx) / 2}
              y={topViewOriginY + 16}
              width={centerPx}
              height={doorHpx - 32}
              fill="#cbd5e1"
              stroke="#334155"
              strokeWidth="1.1"
            />
            <text
              x={originX + doorWpx / 2}
              y={topViewOriginY + doorHpx / 2 + 3}
              textAnchor="middle"
              fontSize="9.5"
              fontWeight="600"
              fill="#0f172a"
              fontFamily="IBM Plex Mono, monospace"
            >
              CENTER {config.centerMemberWidthMm}mm
            </text>

            {/* Inner Frame Fold / Rebate Perimeter */}
            <rect
              x={originX + 11}
              y={topViewOriginY + 11}
              width={doorWpx - 22}
              height={doorHpx - 22}
              fill="none"
              stroke="#94a3b8"
              strokeWidth="0.9"
              strokeDasharray="3 3"
            />

            {/* 45-deg Corner Joint Lines */}
            <line x1={originX} y1={topViewOriginY} x2={originX + 16} y2={topViewOriginY + 16} stroke="#dc2626" strokeWidth="1.8" />
            <line x1={originX + doorWpx} y1={topViewOriginY} x2={originX + doorWpx - 16} y2={topViewOriginY + 16} stroke="#dc2626" strokeWidth="1.8" />
            <line x1={originX} y1={topViewOriginY + doorHpx} x2={originX + 16} y2={topViewOriginY + doorHpx - 16} stroke="#dc2626" strokeWidth="1.8" />
            <line x1={originX + doorWpx} y1={topViewOriginY + doorHpx} x2={originX + doorWpx - 16} y2={topViewOriginY + doorHpx - 16} stroke="#dc2626" strokeWidth="1.8" />

            {/* Middle Member 150mm Inside-of-Frame & Fold Weld Seams (NOT on vertical member borders) */}
            <line
              x1={originX + (doorWpx - centerPx) / 2}
              y1={topViewOriginY + 16}
              x2={originX + (doorWpx + centerPx) / 2}
              y2={topViewOriginY + 16}
              stroke="#dc2626"
              strokeWidth="2.4"
            />
            <line
              x1={originX + (doorWpx - centerPx) / 2}
              y1={topViewOriginY + 11}
              x2={originX + (doorWpx + centerPx) / 2}
              y2={topViewOriginY + 11}
              stroke="#d97706"
              strokeWidth="1.8"
            />
            <line
              x1={originX + (doorWpx - centerPx) / 2}
              y1={topViewOriginY + doorHpx - 16}
              x2={originX + (doorWpx + centerPx) / 2}
              y2={topViewOriginY + doorHpx - 16}
              stroke="#dc2626"
              strokeWidth="2.4"
            />
            <line
              x1={originX + (doorWpx - centerPx) / 2}
              y1={topViewOriginY + doorHpx - 11}
              x2={originX + (doorWpx + centerPx) / 2}
              y2={topViewOriginY + doorHpx - 11}
              stroke="#d97706"
              strokeWidth="1.8"
            />
            <text
              x={originX + doorWpx / 2}
              y={topViewOriginY + 30}
              textAnchor="middle"
              fontSize="8"
              fontWeight="600"
              fill="#b91c1c"
              fontFamily="IBM Plex Mono, monospace"
            >
              150mm INSIDE + FOLD WELDS
            </text>

            {/* Corner Reference Datum Stopper */}
            <path
              d={`M ${originX - 10} ${topViewOriginY + 26} L ${originX - 10} ${topViewOriginY - 10} L ${originX + 26} ${topViewOriginY - 10}`}
              fill="none"
              stroke="#dc2626"
              strokeWidth="3.2"
            />
            <text x={originX - 10} y={topViewOriginY + 38} fontSize="8.5" fontWeight="600" fill="#dc2626" fontFamily="IBM Plex Mono, monospace">
              DATUM STOPPER (0,0)
            </text>

            {/* Gantry Bridge (Y Beam) + Dual Spaced X Bearing Blocks */}
            <rect
              x={carriageX - blockSpanPx / 2 - 10}
              y={frameY - 9}
              width="24"
              height="12"
              fill="#0f766e"
              stroke="#0f172a"
              strokeWidth="1"
            />
            <rect
              x={carriageX + blockSpanPx / 2 - 14}
              y={frameY - 9}
              width="24"
              height="12"
              fill="#0f766e"
              stroke="#0f172a"
              strokeWidth="1"
            />
            <rect
              x={carriageX - blockSpanPx / 2 - 14}
              y={frameY - 4}
              width={blockSpanPx + 28}
              height="10"
              fill="#334155"
              opacity="0.85"
            />

            {/* Y-Axis Gantry Beam */}
            <rect
              x={carriageX - 8}
              y={frameY}
              width="16"
              height={frameH + 4}
              fill="#94a3b8"
              stroke="#0f172a"
              strokeWidth="1.2"
            />
            {/* NEMA 23 + Gearbox on Drive End */}
            <rect x={carriageX - 10} y={frameY - 26} width="20" height="12" fill="#d97706" stroke="#0f172a" strokeWidth="0.9" />
            <rect x={carriageX - 11} y={frameY - 40} width="22" height="14" fill="#18181b" stroke="#0f172a" strokeWidth="0.9" />

            {/* Torch Carriage on Y Beam */}
            <rect x={carriageX - 14} y={torchY - 14} width="28" height="28" rx="3" fill="#f59e0b" stroke="#0f172a" strokeWidth="1.2" />
            <circle cx={carriageX} cy={torchY} r="4.5" fill="#dc2626" />
            <text x={carriageX + 20} y={torchY + 4} fontSize="9.5" fontWeight="600" fill="#0f172a" fontFamily="IBM Plex Mono, monospace">
              TORCH CARRIAGE (Y)
            </text>

            {/* Dimension Callouts: X Travel & Y Travel */}
            <line
              x1={originX}
              y1={topViewOriginY + doorHpx + 42}
              x2={originX + doorWpx}
              y2={topViewOriginY + doorHpx + 42}
              stroke="#334155"
              strokeWidth="1"
              markerStart="url(#arrow)"
              markerEnd="url(#arrow)"
            />
            <text
              x={originX + doorWpx / 2}
              y={topViewOriginY + doorHpx + 54}
              textAnchor="middle"
              fontSize="10"
              fontWeight="600"
              fill="#0f172a"
              fontFamily="IBM Plex Mono, monospace"
            >
              DOOR: {config.doorLengthMm} mm (8 ft) · X TRAVEL ≥ {config.xTravelMm} mm
            </text>

            <line
              x1={originX + doorWpx + 48}
              y1={topViewOriginY}
              x2={originX + doorWpx + 48}
              y2={topViewOriginY + doorHpx}
              stroke="#334155"
              strokeWidth="1"
              markerStart="url(#arrow)"
              markerEnd="url(#arrow)"
            />
            <text
              x={originX + doorWpx + 58}
              y={topViewOriginY + doorHpx / 2}
              fontSize="10"
              fontWeight="600"
              fill="#0f172a"
              fontFamily="IBM Plex Mono, monospace"
            >
              {config.doorWidthMm} mm (2.5 ft)
            </text>
            <text
              x={originX + doorWpx + 58}
              y={topViewOriginY + doorHpx / 2 + 14}
              fontSize="9.5"
              fill="#b45309"
              fontFamily="IBM Plex Mono, monospace"
            >
              Y TRAVEL ≥ {config.yTravelMm} mm
            </text>

            {/* SECTION B: SIDE ELEVATION PROFILE */}
            <line x1="20" y1="395" x2="920" y2="395" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="4 4" />
            <text x="24" y="420" fontSize="12" fontWeight="700" fill="#0f172a" fontFamily="Outfit, sans-serif">
              {lang === 'hi'
                ? '2. साइड एलिवेशन (रैकिंग रोकने हेतु दूर-दूर X ब्लॉक और मैन्युअल Z टॉर्च)'
                : '2. SIDE ELEVATION (DUAL X BLOCKS, RACK & MANUAL-Z TORCH)'}
            </text>

            {/* Frame Side Rail + Legs */}
            <rect x="75" y={sideFrameTop + 38} width="520" height="14" fill="#334155" />
            <rect x="85" y={sideFrameTop + 52} width="16" height="55" fill="#1e293b" />
            <rect x="565" y={sideFrameTop + 52} width="16" height="55" fill="#1e293b" />
            {/* Door clamped level on fixture bed */}
            <rect x="115" y={sideFrameTop + 26} width="440" height="12" fill="#94a3b8" stroke="#334155" strokeWidth="1" />
            <text x="335" y={sideFrameTop + 35} textAnchor="middle" fontSize="8.5" fontWeight="600" fill="#0f172a" fontFamily="IBM Plex Mono, monospace">
              FRENCH DOOR CLAMPED FLAT (LEVEL BED — NO Z-AXIS)
            </text>

            {/* X Linear Rail + Helical Rack */}
            <rect x="75" y={sideFrameTop + 18} width="520" height="8" fill="#cbd5e1" stroke="#475569" strokeWidth="0.8" />
            <rect x="75" y={sideFrameTop + 11} width="520" height="6" fill="#f59e0b" />

            {/* Dual X Linear Bearing Blocks Spaced Far Apart */}
            <rect
              x={315 - blockSpanPx / 2 - 18}
              y={sideFrameTop + 4}
              width="36"
              height="16"
              fill="#0f766e"
              stroke="#0f172a"
              strokeWidth="1"
            />
            <rect
              x={315 + blockSpanPx / 2 - 18}
              y={sideFrameTop + 4}
              width="36"
              height="16"
              fill="#0f766e"
              stroke="#0f172a"
              strokeWidth="1"
            />
            {/* Saddle Plate + Y-Beam Cross-Section */}
            <rect
              x={315 - blockSpanPx / 2 - 22}
              y={sideFrameTop - 6}
              width={blockSpanPx + 44}
              height="10"
              fill="#1e293b"
            />
            <rect x="303" y={sideFrameTop - 32} width="24" height="26" fill="#94a3b8" stroke="#0f172a" strokeWidth="1.2" />

            {/* Manual Z Clamp & Panasonic 400A Torch */}
            <rect x="327" y={sideFrameTop - 38} width="18" height="32" fill="#f59e0b" stroke="#0f172a" strokeWidth="1" />
            <line x1="336" y1={sideFrameTop - 52} x2="336" y2={sideFrameTop + 18} stroke="#0f172a" strokeWidth="2.5" />
            <circle cx="336" cy={sideFrameTop - 54} r="5" fill="#dc2626" />
            <polygon points="332,492 340,492 337,500 335,500" fill="#d97745" />

            <text x="354" y={sideFrameTop - 48} fontSize="9.5" fontWeight="600" fill="#0f172a" fontFamily="IBM Plex Mono, monospace">
              MANUAL Z KNOB + PANASONIC 400A TORCH
            </text>

            {/* Block Spacing Dimension */}
            <line
              x1={315 - blockSpanPx / 2}
              y1={sideFrameBot + 18}
              x2={315 + blockSpanPx / 2}
              y2={sideFrameBot + 18}
              stroke="#0f766e"
              strokeWidth="1.2"
              markerStart="url(#arrow)"
              markerEnd="url(#arrow)"
            />
            <text
              x="315"
              y={sideFrameBot + 31}
              textAnchor="middle"
              fontSize="10"
              fontWeight="600"
              fill="#0f766e"
              fontFamily="IBM Plex Mono, monospace"
            >
              BLOCK SPAN: {config.xBlockSpanMm} mm (MIN 300–400 mm)
            </text>
          </svg>
        </div>

        {/* Right: Parametric Controls & Structural Beam Deflection Analyzer */}
        <div className="lg:col-span-4 flex flex-col gap-5">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h2 className="text-base font-bold text-slate-900 mb-4">
              {lang === 'hi' ? 'मुख्य नाप और मैकेनिकल सेटअप' : 'Dimensions & Mechanical Layout'}
            </h2>

            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs font-medium text-slate-600">
                    {lang === 'hi' ? 'डोर लंबाई (mm)' : 'Door Length (mm)'}
                  </span>
                  <input
                    type="number"
                    min={1200}
                    max={3000}
                    step={10}
                    value={config.doorLengthMm}
                    onChange={(e) => onUpdateConfig({ doorLengthMm: Number(e.target.value) || 2440 })}
                    className="mt-1 w-full px-3 py-1.5 font-mono text-sm border border-slate-300 rounded-md"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-slate-600">
                    {lang === 'hi' ? 'डोर चौड़ाई (mm)' : 'Door Width (mm)'}
                  </span>
                  <input
                    type="number"
                    min={450}
                    max={1200}
                    step={10}
                    value={config.doorWidthMm}
                    onChange={(e) => onUpdateConfig({ doorWidthMm: Number(e.target.value) || 762 })}
                    className="mt-1 w-full px-3 py-1.5 font-mono text-sm border border-slate-300 rounded-md"
                  />
                </label>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <label className="block">
                  <span className="text-xs font-medium text-slate-600">
                    {lang === 'hi' ? 'X ट्रैवल' : 'X Travel'}
                  </span>
                  <input
                    type="number"
                    min={2450}
                    max={3200}
                    step={50}
                    value={config.xTravelMm}
                    onChange={(e) => onUpdateConfig({ xTravelMm: Number(e.target.value) || 2500 })}
                    className="mt-1 w-full px-2.5 py-1.5 font-mono text-sm border border-slate-300 rounded-md"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-slate-600">
                    {lang === 'hi' ? 'Y ट्रैवल' : 'Y Travel'}
                  </span>
                  <input
                    type="number"
                    min={780}
                    max={1200}
                    step={25}
                    value={config.yTravelMm}
                    onChange={(e) => onUpdateConfig({ yTravelMm: Number(e.target.value) || 850 })}
                    className="mt-1 w-full px-2.5 py-1.5 font-mono text-sm border border-slate-300 rounded-md"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-slate-600">
                    {lang === 'hi' ? 'बीच मेंबर' : 'Center (mm)'}
                  </span>
                  <input
                    type="number"
                    min={80}
                    max={300}
                    step={10}
                    value={config.centerMemberWidthMm}
                    onChange={(e) =>
                      onUpdateConfig({ centerMemberWidthMm: Number(e.target.value) || 150 })
                    }
                    className="mt-1 w-full px-2.5 py-1.5 font-mono text-sm border border-slate-300 rounded-md"
                  />
                </label>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-medium text-slate-600">
                    {lang === 'hi'
                      ? 'X बेयरिंग ब्लॉक दूरी (रैकिंग रोकथाम)'
                      : 'X Bearing Block Span (Anti-Racking)'}
                  </span>
                  <span className="font-mono font-semibold text-slate-900">
                    {config.xBlockSpanMm} mm
                  </span>
                </div>
                <input
                  type="range"
                  min={180}
                  max={480}
                  step={10}
                  value={config.xBlockSpanMm}
                  onChange={(e) => onUpdateConfig({ xBlockSpanMm: Number(e.target.value) })}
                  className="w-full"
                />
                <div className="flex justify-between text-[11px] text-slate-500">
                  <span>180 mm</span>
                  <span className="text-teal-700 font-medium">300–400 mm target</span>
                  <span>480 mm</span>
                </div>
              </div>

              <label className="block">
                <span className="text-xs font-medium text-slate-600">
                  {lang === 'hi'
                    ? 'गैंट्री बीम चौकोर पाइप प्रोफ़ाइल'
                    : 'Y-Beam Structural Square/RHS Tube'}
                </span>
                <select
                  value={config.beamProfile}
                  onChange={(e) => onUpdateConfig({ beamProfile: e.target.value as BeamProfileKey })}
                  className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                >
                  {(Object.keys(BEAM_SPECS) as BeamProfileKey[]).map((key) => (
                    <option key={key} value={key}>
                      {BEAM_SPECS[key].label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex items-center justify-between pt-2 border-t border-slate-100 cursor-pointer">
                <span className="text-xs font-medium text-slate-700">
                  {lang === 'hi'
                    ? 'दूसरी तरफ़ सहायक सपोर्ट रेल / रोलर लगाएँ'
                    : 'Include Opposite-Side Auxiliary Support Roller'}
                </span>
                <input
                  type="checkbox"
                  checked={config.useAuxSupportRail}
                  onChange={(e) => onUpdateConfig({ useAuxSupportRail: e.target.checked })}
                  className="w-4 h-4 accent-amber-600"
                />
              </label>
            </div>
          </div>

          {/* Gantry Beam Deflection & Stiffness Check */}
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold text-slate-900">
                {lang === 'hi' ? 'बीम झुकाव और मज़बूती जाँच' : 'Beam Deflection & Racking Check'}
              </h3>
              {deflection.stiffnessRating === 'optimal' ? (
                <span className="flex items-center gap-1 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{lang === 'hi' ? 'उत्तम' : 'Optimal'}</span>
                </span>
              ) : (
                <span className="flex items-center gap-1 text-xs font-semibold text-amber-700">
                  <AlertTriangle className="w-4 h-4" />
                  <span>{lang === 'hi' ? 'चेतावनी' : 'Check Flex'}</span>
                </span>
              )}
            </div>

            <div className="divide-y divide-slate-100 text-xs">
              <div className="py-2 flex justify-between">
                <span className="text-slate-600">
                  {lang === 'hi' ? 'सक्रिय बीम झुकाव (Torch Sag)' : 'Active Tip Deflection (Sag)'}
                </span>
                <span className="font-mono font-bold text-slate-900 tabular-nums">
                  {deflection.activeSagMm.toFixed(3)} mm
                </span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-slate-600">
                  {lang === 'hi' ? 'बिना सपोर्ट (कैंटिलीवर झुकाव)' : 'Unsupported Cantilever Sag'}
                </span>
                <span className="font-mono text-slate-700 tabular-nums">
                  {deflection.cantileverSagMm.toFixed(3)} mm
                </span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-slate-600">
                  {lang === 'hi' ? 'रोलर सपोर्ट के साथ झुकाव' : 'With Aux Roller Support'}
                </span>
                <span className="font-mono text-emerald-700 font-semibold tabular-nums">
                  {deflection.supportedSagMm.toFixed(3)} mm
                </span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-slate-600">
                  {lang === 'hi' ? 'अनुमानित रैकिंग कोण' : 'Estimated Racking Yaw'}
                </span>
                <span className="font-mono text-slate-800 tabular-nums">
                  {deflection.rackingAngleDeg.toFixed(3)}°
                </span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-slate-600">
                  {lang === 'hi' ? 'पाइप जड़त्व आघूर्ण (Ix)' : 'Section Moment of Inertia (Ix)'}
                </span>
                <span className="font-mono text-slate-800 tabular-nums">
                  {deflection.momentOfInertiaCm4} cm⁴
                </span>
              </div>
            </div>

            <p className="mt-3 text-xs text-slate-500 leading-relaxed">
              {lang === 'hi'
                ? 'क्योंकि इस डिज़ाइन में Z एक्सिस नहीं है, टॉर्च और केबल के भार से बीम का झुकाव 0.25 mm से कम रहना आवश्यक है।'
                : 'With no motorized Z-axis, keeping beam sag under 0.25 mm ensures consistent CO2 contact-tip stick-out across the entire 2.5 ft width.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

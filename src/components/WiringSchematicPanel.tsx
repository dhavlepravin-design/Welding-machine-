import React from 'react';
import { ShieldAlert, Zap } from 'lucide-react';
import { GantryConfig, Language } from '../types/gantry';

interface WiringSchematicPanelProps {
  config: GantryConfig;
  lang: Language;
  onUpdateConfig: (patch: Partial<GantryConfig>) => void;
}

export const WiringSchematicPanel: React.FC<WiringSchematicPanelProps> = ({
  config,
  lang,
  onUpdateConfig,
}) => {
  const totalWeldCycleWidth = 100;
  const startPct = Math.min(25, Math.max(10, (config.arcStartDelayMs / 1000) * 28));
  const craterPct = Math.min(25, Math.max(10, (config.craterFillDelayMs / 1000) * 28));
  const travelPct = totalWeldCycleWidth - startPct - craterPct;

  return (
    <div className="max-w-[1360px] mx-auto px-6 py-8">
      <div className="pb-6 border-b border-slate-200">
        <div className="text-xs font-medium text-amber-700 mb-1">
          {lang === 'hi'
            ? 'सेक्शन 7 और 9 · पैनासोनिक 400A CO2 वायरिंग, रिले और EMI सुरक्षा'
            : 'Sections 7 & 9 · Panasonic 400A CO2 Interfacing, E-Stop & HF EMI Protection'}
        </div>
        <h1 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight">
          {lang === 'hi'
            ? 'कंट्रोल वायरिंग डायग्राम और आर्क टाइमिंग'
            : 'Control Wiring Schematic & Arc-Start / Crater-Fill Timing'}
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-6">
        {/* Main Interactive SVG Wiring Diagram */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-4 overflow-x-auto">
          <svg
            viewBox="0 0 900 540"
            className="w-full h-auto min-w-[660px] bg-[#fbfcfe] border border-slate-200 rounded-lg"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Enclosure Ground Boundary */}
            <rect
              x="20"
              y="20"
              width="585"
              height="500"
              rx="8"
              fill="#ffffff"
              stroke="#334155"
              strokeWidth="1.5"
              strokeDasharray="6 4"
            />
            <text x="34" y="42" fontSize="11" fontWeight="700" fill="#0f172a" fontFamily="Outfit, sans-serif">
              EARTH-BONDED CONTROL ENCLOSURE (SHIELDED CABLE ZONE)
            </text>

            {/* Earth Busbar */}
            <rect x="34" y="485" width="555" height="18" rx="3" fill="#dcfce7" stroke="#15803d" strokeWidth="1.2" />
            <text x="310" y="498" textAnchor="middle" fontSize="10" fontWeight="700" fill="#166534" fontFamily="IBM Plex Mono, monospace">
              COMMON STAR EARTH GROUNDING BUS (CONTROL BOX + CABLE SHIELDS)
            </text>

            {/* 36V SMPS */}
            <rect x="42" y="70" width="145" height="80" rx="6" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.3" />
            <text x="114" y="96" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a" fontFamily="Outfit, sans-serif">
              36V DC SMPS
            </text>
            <text x="114" y="114" textAnchor="middle" fontSize="9.5" fill="#475569" fontFamily="IBM Plex Mono, monospace">
              10A Stepper PSU
            </text>
            <text x="114" y="132" textAnchor="middle" fontSize="9" fill="#dc2626" fontFamily="IBM Plex Mono, monospace">
              +36V / GND
            </text>

            {/* Mushroom E-Stop Button */}
            <rect x="42" y="180" width="145" height="85" rx="6" fill="#fef2f2" stroke="#dc2626" strokeWidth="1.8" />
            <circle cx="70" cy="212" r="14" fill="#dc2626" />
            <text x="128" y="208" textAnchor="middle" fontSize="11" fontWeight="700" fill="#991b1b" fontFamily="Outfit, sans-serif">
              E-STOP (NC)
            </text>
            <text x="114" y="236" textAnchor="middle" fontSize="9" fill="#7f1d1d" fontFamily="IBM Plex Mono, monospace">
              DUAL CUT: MOTORS + WELDER
            </text>

            {/* Arduino Uno / Mega */}
            <rect x="42" y="295" width="175" height="165" rx="6" fill="#eff6ff" stroke="#1d4ed8" strokeWidth="1.5" />
            <text x="129" y="320" textAnchor="middle" fontSize="12" fontWeight="700" fill="#1e3a8a" fontFamily="Outfit, sans-serif">
              ARDUINO UNO / MEGA
            </text>
            <text x="129" y="338" textAnchor="middle" fontSize="9.5" fill="#1e40af" fontFamily="IBM Plex Mono, monospace">
              GRBL / AccelStepper
            </text>
            <text x="54" y="366" fontSize="9.5" fill="#0f172a" fontFamily="IBM Plex Mono, monospace">D2/D5 → X STEP / DIR</text>
            <text x="54" y="384" fontSize="9.5" fill="#0f172a" fontFamily="IBM Plex Mono, monospace">D3/D6 → Y STEP / DIR</text>
            <text x="54" y="402" fontSize="9.5" fill="#0f172a" fontFamily="IBM Plex Mono, monospace">D8    → TB6600 EN</text>
            <text x="54" y="420" fontSize="9.5" fill="#0f172a" fontFamily="IBM Plex Mono, monospace">D9/10 → LIMIT / HOME</text>
            <text x="54" y="438" fontSize="9.5" fill="#b45309" fontWeight="600" fontFamily="IBM Plex Mono, monospace">D12   → OPTO-RELAY IN</text>

            {/* TB6600 X & Y Drivers */}
            <rect x="275" y="70" width="155" height="120" rx="6" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.4" />
            <text x="352" y="95" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a" fontFamily="Outfit, sans-serif">
              TB6600 DRIVER (X)
            </text>
            <text x="352" y="114" textAnchor="middle" fontSize="9.5" fill="#475569" fontFamily="IBM Plex Mono, monospace">
              3.5A · 1/{config.xMicrostep} Microstep
            </text>
            <text x="352" y="138" textAnchor="middle" fontSize="9.5" fill="#0f766e" fontFamily="IBM Plex Mono, monospace">
              A+ A- B+ B- (Shielded)
            </text>
            <text x="352" y="160" textAnchor="middle" fontSize="9.5" fill="#334155" fontFamily="IBM Plex Mono, monospace">
              → NEMA 23 + {config.xGearRatio}:1 Box
            </text>

            <rect x="275" y="210" width="155" height="115" rx="6" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.4" />
            <text x="352" y="235" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a" fontFamily="Outfit, sans-serif">
              TB6600 DRIVER (Y)
            </text>
            <text x="352" y="254" textAnchor="middle" fontSize="9.5" fill="#475569" fontFamily="IBM Plex Mono, monospace">
              1.5A · 1/{config.yMicrostep} Microstep
            </text>
            <text x="352" y="278" textAnchor="middle" fontSize="9.5" fill="#0f766e" fontFamily="IBM Plex Mono, monospace">
              A+ A- B+ B- (Shielded)
            </text>
            <text x="352" y="300" textAnchor="middle" fontSize="9.5" fill="#334155" fontFamily="IBM Plex Mono, monospace">
              → NEMA 17 Torch Axis
            </text>

            {/* Opto-Isolated Relay Module */}
            <rect x="275" y="355" width="195" height="105" rx="6" fill="#fffbeb" stroke="#d97706" strokeWidth="1.6" />
            <text x="372" y="380" textAnchor="middle" fontSize="11" fontWeight="700" fill="#92400e" fontFamily="Outfit, sans-serif">
              OPTO-ISOLATED RELAY
            </text>
            <text x="372" y="398" textAnchor="middle" fontSize="9" fill="#78350f" fontFamily="IBM Plex Mono, monospace">
              Never drive relay coil directly!
            </text>
            <rect x="385" y="412" width="70" height="34" rx="4" fill="#ffffff" stroke="#d97706" strokeWidth="1" />
            <text x="420" y="427" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#0f172a" fontFamily="IBM Plex Mono, monospace">
              NO · COM
            </text>
            <text x="420" y="440" textAnchor="middle" fontSize="8.5" fill="#64748b" fontFamily="IBM Plex Mono, monospace">
              Dry Contact
            </text>

            {/* Wiring Paths inside Box */}
            <path d="M 187 105 L 275 105" stroke="#dc2626" strokeWidth="2" fill="none" />
            <path d="M 230 105 L 230 245 L 275 245" stroke="#dc2626" strokeWidth="2" fill="none" />
            <path d="M 187 222 L 245 222 L 245 145 L 275 145" stroke="#b91c1c" strokeWidth="1.6" strokeDasharray="3 3" fill="none" />
            <path d="M 217 366 L 255 366 L 255 160 L 275 160" stroke="#2563eb" strokeWidth="1.6" fill="none" />
            <path d="M 217 384 L 262 384 L 262 285 L 275 285" stroke="#2563eb" strokeWidth="1.6" fill="none" />
            <path d="M 217 434 L 275 434" stroke="#d97706" strokeWidth="2" fill="none" />

            {/* High-Current Isolation Gap Warning */}
            <line x1="628" y1="30" x2="628" y2="510" stroke="#dc2626" strokeWidth="1.5" strokeDasharray="5 5" />
            <text
              x="644"
              y="270"
              transform="rotate(-90 644 270)"
              textAnchor="middle"
              fontSize="10"
              fontWeight="700"
              fill="#dc2626"
              fontFamily="IBM Plex Mono, monospace"
            >
              KEEP STEPPER/ARDUINO CABLES SEPARATED FROM WELDING LEADS
            </text>

            {/* Panasonic 400A CO2 Welder */}
            <rect x="665" y="290" width="215" height="190" rx="8" fill="#1e293b" stroke="#0f172a" strokeWidth="1.6" />
            <text x="772" y="325" textAnchor="middle" fontSize="13" fontWeight="700" fill="#ffffff" fontFamily="Outfit, sans-serif">
              PANASONIC 400A
            </text>
            <text x="772" y="344" textAnchor="middle" fontSize="10" fill="#fbbf24" fontFamily="IBM Plex Mono, monospace">
              CO2 MIG/MAG WELDER
            </text>
            <rect x="685" y="366" width="175" height="58" rx="4" fill="#0f172a" stroke="#475569" strokeWidth="1" />
            <text x="772" y="388" textAnchor="middle" fontSize="10" fontWeight="600" fill="#e2e8f0" fontFamily="IBM Plex Mono, monospace">
              TORCH TRIGGER PORT
            </text>
            <text x="772" y="408" textAnchor="middle" fontSize="9.5" fill="#94a3b8" fontFamily="IBM Plex Mono, monospace">
              Dry Switch (2-Wire)
            </text>
            <text x="772" y="456" textAnchor="middle" fontSize="9.5" fill="#cbd5e1" fontFamily="IBM Plex Mono, monospace">
              400A Power Cable → Torch
            </text>

            {/* Relay NO/COM to Welder Trigger (via E-Stop Series Cut) */}
            <path d="M 455 422 L 685 385" stroke="#d97706" strokeWidth="2.2" fill="none" />
            <path d="M 455 438 L 685 405" stroke="#475569" strokeWidth="2.2" fill="none" />
            <text x="570" y="388" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#92400e" fontFamily="IBM Plex Mono, monospace">
              NO &amp; COM (2-Core Shielded)
            </text>

            {/* Stepper Motors Outside Box */}
            <rect x="665" y="65" width="215" height="90" rx="6" fill="#f8fafc" stroke="#334155" strokeWidth="1.3" />
            <text x="772" y="94" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a" fontFamily="Outfit, sans-serif">
              X: NEMA 23 + {config.xGearRatio}:1 BOX
            </text>
            <text x="772" y="114" textAnchor="middle" fontSize="9.5" fill="#475569" fontFamily="IBM Plex Mono, monospace">
              + X-Min / X-Max Limit &amp; Home
            </text>
            <path d="M 430 120 L 665 110" stroke="#0f766e" strokeWidth="2.2" fill="none" />

            <rect x="665" y="175" width="215" height="90" rx="6" fill="#f8fafc" stroke="#334155" strokeWidth="1.3" />
            <text x="772" y="204" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a" fontFamily="Outfit, sans-serif">
              Y: NEMA 17 TORCH AXIS
            </text>
            <text x="772" y="224" textAnchor="middle" fontSize="9.5" fill="#475569" fontFamily="IBM Plex Mono, monospace">
              + Y-Min / Y-Max Limit &amp; Home
            </text>
            <path d="M 430 250 L 665 220" stroke="#0f766e" strokeWidth="2.2" fill="none" />
          </svg>
        </div>

        {/* Right: Arc-Start / Crater-Fill Timing & EMI Protection Rules */}
        <div className="lg:col-span-4 flex flex-col gap-5">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-3">
              <Zap className="w-4 h-4 text-amber-600" />
              <h2 className="text-base font-bold text-slate-900">
                {lang === 'hi'
                  ? 'आर्क-स्टार्ट और क्रेटर-फ़िल डिले'
                  : 'Arc-Start & Crater-Fill Sequencing'}
              </h2>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <div className="flex justify-between mb-1">
                  <span className="font-medium text-slate-600">
                    {lang === 'hi' ? 'आर्क-स्टार्ट डिले (ms)' : 'Arc-Start Delay (ms)'}
                  </span>
                  <span className="font-mono font-bold text-slate-900 tabular-nums">
                    {config.arcStartDelayMs} ms
                  </span>
                </div>
                <input
                  type="range"
                  min={100}
                  max={800}
                  step={25}
                  value={config.arcStartDelayMs}
                  onChange={(e) => onUpdateConfig({ arcStartDelayMs: Number(e.target.value) })}
                  className="w-full"
                />
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span className="font-medium text-slate-600">
                    {lang === 'hi' ? 'क्रेटर-फ़िल डिले (ms)' : 'Crater-Fill Delay (ms)'}
                  </span>
                  <span className="font-mono font-bold text-slate-900 tabular-nums">
                    {config.craterFillDelayMs} ms
                  </span>
                </div>
                <input
                  type="range"
                  min={100}
                  max={1000}
                  step={25}
                  value={config.craterFillDelayMs}
                  onChange={(e) => onUpdateConfig({ craterFillDelayMs: Number(e.target.value) })}
                  className="w-full"
                />
              </div>

              {/* Visual Timing Bar */}
              <div className="pt-2">
                <div className="text-[11px] font-medium text-slate-500 mb-1.5">
                  {lang === 'hi' ? 'वेल्ड साइकिल टाइमलाइन' : 'Weld Trigger vs Gantry Motion Cycle'}
                </div>
                <div className="flex h-8 rounded-md overflow-hidden border border-slate-300 font-mono text-[10px] font-semibold">
                  <div
                    style={{ width: `${startPct}%` }}
                    className="bg-amber-200 text-amber-950 flex items-center justify-center border-r border-amber-400"
                    title="Arc Start Dwell"
                  >
                    {config.arcStartDelayMs}ms
                  </div>
                  <div
                    style={{ width: `${travelPct}%` }}
                    className="bg-emerald-600 text-white flex items-center justify-center"
                  >
                    {lang === 'hi' ? 'मोशन + वेल्डिंग' : 'CONSTANT WELD MOTION'}
                  </div>
                  <div
                    style={{ width: `${craterPct}%` }}
                    className="bg-amber-400 text-amber-950 flex items-center justify-center border-l border-amber-600"
                    title="Crater Fill Dwell"
                  >
                    {config.craterFillDelayMs}ms
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-3">
              <ShieldAlert className="w-4 h-4 text-red-600" />
              <h3 className="text-base font-bold text-slate-900">
                {lang === 'hi' ? 'हाई फ़्रीक्वेंसी नॉइज़ (EMI) से बचाव' : 'HF / EMI Noise & Safety Rules'}
              </h3>
            </div>
            <ul className="space-y-2.5 text-xs text-slate-700 leading-relaxed">
              <li>
                <span className="font-semibold text-slate-900">
                  {lang === 'hi' ? '1. सूखा स्विच रिले:' : '1. Dry-Switch Isolation:'}
                </span>{' '}
                {lang === 'hi'
                  ? 'पैनासोनिक 400A टॉर्च ट्रिगर के दोनों तार सीधे Arduino से नहीं, बल्कि ऑप्टो-आइसोलेटेड रिले के NO और COM में जोड़ें।'
                  : 'Wire Panasonic 400A trigger leads exclusively to NO & COM of an opto-isolated relay module—never directly to Arduino GPIO.'}
              </li>
              <li>
                <span className="font-semibold text-slate-900">
                  {lang === 'hi' ? '2. शील्डेड केबल व दूरी:' : '2. Shielded Cabling:'}
                </span>{' '}
                {lang === 'hi'
                  ? 'Arduino, स्टेपर और लिमिट स्विच के लिए शील्डेड केबल इस्तेमाल करें और इन्हें वेल्डिंग की मोटी केबल से दूर रखें।'
                  : 'Use braided shielded cables for steppers and limit switches; route separately from CO2 welding power & earth clamp leads.'}
              </li>
              <li>
                <span className="font-semibold text-slate-900">
                  {lang === 'hi' ? '3. कंट्रोल बॉक्स अर्थिंग:' : '3. Star Earth Grounding:'}
                </span>{' '}
                {lang === 'hi'
                  ? 'कंट्रोल बॉक्स की मज़बूत अर्थिंग करें और E-Stop बटन ऐसा लगाएँ जो मोटर और वेल्डर दोनों को एक साथ रोके।'
                  : 'Bond the steel control enclosure and cable shields to solid earth ground. Wire E-Stop to cut both TB6600 power and trigger.'}
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

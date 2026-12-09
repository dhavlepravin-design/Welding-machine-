import { useEffect, useState } from 'react';
import { BlueprintSheet } from './components/BlueprintSheet';
import { ChecklistBomPanel } from './components/ChecklistBomPanel';
import { DriveKinematicsPanel } from './components/DriveKinematicsPanel';
import { Gantry3DViewport } from './components/Gantry3DViewport';
import { WiringSchematicPanel } from './components/WiringSchematicPanel';
import { GantryConfig, Language, WorkspaceTab } from './types/gantry';
import { DEFAULT_GANTRY_CONFIG } from './utils/engineeringMath';

const CONFIG_STORAGE_KEY = 'gantryweld2x_config_v1';
const CHECKLIST_STORAGE_KEY = 'gantryweld2x_checklist_v1';

export default function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('3d');
  const [lang, setLang] = useState<Language>('en');

  const [config, setConfig] = useState<GantryConfig>(() => {
    try {
      const saved = localStorage.getItem(CONFIG_STORAGE_KEY);
      if (saved) {
        return { ...DEFAULT_GANTRY_CONFIG, ...JSON.parse(saved) };
      }
    } catch {
      // Fallback cleanly
    }
    return DEFAULT_GANTRY_CONFIG;
  });

  const [checkedIds, setCheckedIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(CHECKLIST_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // Fallback cleanly
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(config));
    } catch {
      // Ignore storage quota errors
    }
  }, [config]);

  useEffect(() => {
    try {
      localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(checkedIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [checkedIds]);

  const handleUpdateConfig = (patch: Partial<GantryConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  };

  const handleToggleCheck = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const navItems: { id: WorkspaceTab; en: string; hi: string }[] = [
    { id: '3d', en: '3D Assembly', hi: '3D मॉडल' },
    { id: 'blueprint', en: '2D Blueprint', hi: '2D ब्लूप्रिंट' },
    { id: 'kinematics', en: 'Drive & Math', hi: 'ड्राइव व गणित' },
    { id: 'wiring', en: 'Wiring & E-Stop', hi: 'वायरिंग' },
    { id: 'checklist', en: 'Checklist & BOM', hi: 'चेकलिस्ट व BOM' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#f4f5f7] text-slate-900">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between gap-8 shrink-0 no-print">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          onClick={() => setActiveTab('3d')}
          className="text-lg font-display font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
        >
          GantryWeld 2X
        </button>

        {/* Zone 2: 5 Concise Single-Line Navigation Links */}
        <nav className="flex items-center gap-6 overflow-x-auto">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                  active
                    ? 'text-slate-950 border-amber-600'
                    : 'text-slate-600 border-transparent hover:text-slate-900'
                }`}
              >
                {lang === 'hi' ? item.hi : item.en}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary Action Button (Language Switch EN / हिन्दी) */}
        <div className="shrink-0">
          <button
            onClick={() => setLang((prev) => (prev === 'en' ? 'hi' : 'en'))}
            className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {lang === 'en' ? 'हिन्दी में देखें' : 'View in English'}
          </button>
        </div>
      </header>

      {/* Active Engineering View */}
      <main className="flex-1">
        {activeTab === '3d' && (
          <Gantry3DViewport
            config={config}
            lang={lang}
            onUpdateConfig={handleUpdateConfig}
          />
        )}
        {activeTab === 'blueprint' && (
          <BlueprintSheet
            config={config}
            lang={lang}
            onUpdateConfig={handleUpdateConfig}
          />
        )}
        {activeTab === 'kinematics' && (
          <DriveKinematicsPanel
            config={config}
            lang={lang}
            onUpdateConfig={handleUpdateConfig}
          />
        )}
        {activeTab === 'wiring' && (
          <WiringSchematicPanel
            config={config}
            lang={lang}
            onUpdateConfig={handleUpdateConfig}
          />
        )}
        {activeTab === 'checklist' && (
          <ChecklistBomPanel
            lang={lang}
            checkedIds={checkedIds}
            onToggleCheck={handleToggleCheck}
            onResetChecks={() => setCheckedIds([])}
          />
        )}
      </main>
    </div>
  );
}

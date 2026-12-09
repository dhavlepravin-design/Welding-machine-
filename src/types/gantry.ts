export type Language = 'en' | 'hi';

export type WorkspaceTab = '3d' | 'blueprint' | 'kinematics' | 'wiring' | 'checklist';

export type YDriveType = 'timing_belt' | 'rack_pinion';

export type BeamProfileKey = '50x50x3' | '60x60x3' | '80x40x3' | '80x80x4';

export type WeldSimMode = 'dry_run' | 'live_arc';

export type WeldPathFilter = 'all' | 'corners_45' | 'center_inside' | 'center_fold';

export type CameraPreset = 'iso' | 'top' | 'side' | 'drive' | 'torch';

export interface GantryConfig {
  // Workpiece & Travel (mm)
  doorLengthMm: number;        // Default 2440 (8 ft)
  doorWidthMm: number;         // Default 762 (2.5 ft / 30 in)
  centerMemberWidthMm: number; // Default 150 mm
  doorThicknessMm: number;     // Default 45 mm
  xTravelMm: number;           // Default 2500 (>= 2500 mm)
  yTravelMm: number;           // Default 850 (>= 850 mm)

  // Mechanical Layout
  xBlockSpanMm: number;        // 300 - 400+ mm anti-racking span
  useAuxSupportRail: boolean;  // Opposite-side auxiliary support roller/rail
  beamProfile: BeamProfileKey; // Structural Y-beam tube section
  torchHeightMm: number;       // Manual Z-axis stand-off (12-20 mm)

  // X-Axis Drive (NEMA 23 + Planetary Gearbox + Helical Rack)
  xGearRatio: 5 | 10;
  xRackModule: 1.25 | 1.5 | 2.0;
  xPinionTeeth: number;
  xMicrostep: 8 | 16 | 32;

  // Y-Axis Drive (NEMA 17/16 + Belt or Small Rack)
  yDriveType: YDriveType;
  yPulleyTeeth: number;
  yBeltPitchMm: 2 | 3 | 5;
  yRackModule: 1.0 | 1.25;
  yPinionTeeth: number;
  yMicrostep: 8 | 16 | 32;

  // Welding & Timing Parameters
  weldSpeedMmPerMin: number;   // Constant resultant torch speed
  arcStartDelayMs: number;     // Delay before motion after trigger
  craterFillDelayMs: number;   // Dwell at weld end before releasing trigger
}

export interface WeldSegment {
  id: string;
  labelEn: string;
  labelHi: string;
  category: 'corner_45' | 'center_inside' | 'center_fold';
  x1: number; // mm in workpiece coordinates
  y1: number;
  x2: number;
  y2: number;
  angleDeg: number;
}

export interface KinematicsResult {
  xStepsPerMm: number;
  yStepsPerMm: number;
  xResolutionUm: number;
  yResolutionUm: number;
  xPitchCircumferenceMm: number;
  yTravelPerRevMm: number;
  weldSpeedMmPerSec: number;
  vx45MmPerSec: number;
  vy45MmPerSec: number;
  xPulseHzAt45: number;
  yPulseHzAt45: number;
  totalPulseHzAt45: number;
  arduinoGrblHeadroomOk: boolean;
  xMaxTravelTimeSec: number;
}

export interface DeflectionResult {
  beamLabel: string;
  momentOfInertiaCm4: number;
  massPerMeterKg: number;
  cantileverSagMm: number;
  supportedSagMm: number;
  activeSagMm: number;
  rackingAngleDeg: number;
  stiffnessRating: 'optimal' | 'acceptable' | 'flex_warning';
}

export interface InspectedPartInfo {
  id: string;
  titleEn: string;
  titleHi: string;
  specEn: string;
  specHi: string;
  dimensionText: string;
}

export interface ChecklistItem {
  id: string;
  phase: 'mechanical' | 'electrical' | 'calibration' | 'safety';
  titleEn: string;
  titleHi: string;
  detailEn: string;
  detailHi: string;
}

export interface BomItem {
  id: string;
  subsystem: 'X-Axis' | 'Y-Axis' | 'Frame & Fixture' | 'Electronics & Safety';
  nameEn: string;
  nameHi: string;
  spec: string;
  qty: string;
  notesEn: string;
  notesHi: string;
}

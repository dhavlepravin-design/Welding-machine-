import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Flame,
  Layers,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Sliders,
} from 'lucide-react';
import {
  CameraPreset,
  GantryConfig,
  InspectedPartInfo,
  Language,
  WeldPathFilter,
  WeldSegment,
  WeldSimMode,
} from '../types/gantry';
import { BEAM_SPECS, buildFrenchDoorWeldPaths } from '../utils/engineeringMath';

interface Gantry3DViewportProps {
  config: GantryConfig;
  lang: Language;
  onUpdateConfig: (patch: Partial<GantryConfig>) => void;
}

const PART_METADATA: Record<string, InspectedPartInfo> = {
  frame: {
    id: 'frame',
    titleEn: 'Structural Square-Pipe Frame & Fixture Bed',
    titleHi: 'मज़बूत चौकोर पाइप फ्रेम और डोर फ़िक्सचर',
    specEn: 'Leveled welded square tube base with corner datum stopper & toggle clamps (no Z-axis required).',
    specHi: 'बिल्कुल लेवल चौकोर पाइप फ्रेम, कोने का रेफ़रेंस स्टॉपर और क्लैंप (Z एक्सिस की ज़रूरत नहीं)।',
    dimensionText: '2800 × 1160 × 720 mm',
  },
  door: {
    id: 'door',
    titleEn: 'French Door Workpiece (8 ft × 2.5 ft)',
    titleHi: 'फ्रेंच डोर (8 फ़ीट × 2.5 फ़ीट)',
    specEn: 'Flat tubular steel French door with 150 mm center member and 45° miter corner joints.',
    specHi: 'प्लेन सरफ़ेस फ्रेंच डोर, बीच का मेंबर 150 mm और चारों कोनों पर 45° जॉइंट।',
    dimensionText: '2440 × 762 mm · Center: 150 mm',
  },
  x_rail: {
    id: 'x_rail',
    titleEn: 'Single-Side X-Axis Linear Rail & Helical Rack',
    titleHi: 'एक-तरफ़ा X एक्सिस लीनियर गाइड और हेलिकल रैक',
    specEn: 'Profiled linear guide + hardened helical rack on drive side with dual end limit & home switches.',
    specHi: 'एक तरफ़ मज़बूत गाइड रेल + हेलिकल रैक, और दोनों सिरों पर लिमिट व होम स्विच।',
    dimensionText: 'Travel ≥ 2500 mm',
  },
  x_carriage: {
    id: 'x_carriage',
    titleEn: 'X-Carriage with Dual Anti-Racking Bearing Blocks',
    titleHi: 'X कैरिज और दूर-दूर लगे 2 बेयरिंग ब्लॉक',
    specEn: 'NEMA 23 + planetary gearbox (5:1/10:1) driving helical pinion. Blocks spaced 300–400+ mm apart.',
    specHi: 'NEMA 23 + प्लैनेटरी गियरबॉक्स। रैकिंग रोकने के लिए दोनों ब्लॉक 300–400 mm दूर।',
    dimensionText: 'Block Span: 300–450 mm',
  },
  y_beam: {
    id: 'y_beam',
    titleEn: 'Lightweight Y-Axis Gantry Beam & Drive',
    titleHi: 'हल्की Y एक्सिस गैंट्री बीम और ड्राइव',
    specEn: 'NEMA 17 stepper with timing belt or small rack & pinion; supported by opposite-side V-roller.',
    specHi: 'NEMA 17 मोटर + टाइमिंग बेल्ट/छोटा रैक, दूसरी तरफ़ सहायक सपोर्ट रोलर के साथ।',
    dimensionText: 'Travel ≥ 850 mm',
  },
  torch: {
    id: 'torch',
    titleEn: 'Manual-Z Torch Carriage & Panasonic 400A CO2 Torch',
    titleHi: 'मैन्युअल-Z टॉर्च कैरिज और पैनासोनिक 400A CO2 टॉर्च',
    specEn: 'Hand-set height lock clamp (no motorized Z). Dry-switch trigger wired via opto-isolated relay.',
    specHi: 'हाथ से सेट होने वाली टॉर्च ऊँचाई। ट्रिगर ऑप्टो-रिले के NO/COM से जुड़ा है।',
    dimensionText: '400A CO2 Air-Cooled Neck',
  },
};

const CAMERA_PRESETS: Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number]; labelEn: string; labelHi: string }
> = {
  iso: { pos: [2.35, 1.85, 2.25], target: [0.0, 0.72, 0.0], labelEn: 'Iso', labelHi: 'आइसो' },
  top: { pos: [0.0, 3.6, 0.01], target: [0.0, 0.75, 0.0], labelEn: 'Top Plan', labelHi: 'ऊपर से' },
  side: { pos: [0.0, 1.05, 2.7], target: [0.0, 0.78, 0.0], labelEn: 'Side', labelHi: 'साइड से' },
  drive: { pos: [0.85, 1.15, 1.35], target: [0.0, 0.84, 0.55], labelEn: 'X-Drive', labelHi: 'X-ड्राइव' },
  torch: { pos: [-1.45, 1.28, 0.85], target: [-1.15, 0.78, 0.32], labelEn: '45° Torch', labelHi: '45° टॉर्च' },
};

// Reusable scratch math objects (Zero GC inside animation loop)
const _camTargetPos = new THREE.Vector3();
const _camTargetLook = new THREE.Vector3();
const _rayMouse = new THREE.Vector2();

function createFloorGridTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0f141d';
  ctx.fillRect(0, 0, size, size);

  // Minor grid (10 subdivisions)
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.10)';
  ctx.lineWidth = 1;
  const step = size / 10;
  for (let i = 0; i <= 10; i++) {
    const p = i * step;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  // Major border (1m square)
  ctx.strokeStyle = 'rgba(217, 119, 6, 0.25)';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 18, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
  grad.addColorStop(0.65, 'rgba(0, 0, 0, 0.22)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

export const Gantry3DViewport: React.FC<Gantry3DViewportProps> = ({
  config,
  lang,
  onUpdateConfig,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  // Interactive HUD / Simulation State
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [simMode, setSimMode] = useState<WeldSimMode>('live_arc');
  const [pathFilter, setPathFilter] = useState<WeldPathFilter>('all');
  const [speedMult, setSpeedMult] = useState<number>(8);
  const [exploded, setExploded] = useState<number>(0);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('iso');
  const [manualJog, setManualJog] = useState(false);
  const [jogPos, setJogPos] = useState<{ xMm: number; yMm: number }>({ xMm: 1220, yMm: 381 });
  const [inspectedPart, setInspectedPart] = useState<InspectedPartInfo | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  // Live telemetry readout updated cleanly at ~15Hz to avoid React thrashing
  const [telemetry, setTelemetry] = useState({
    xMm: 0,
    yMm: 0,
    vxMmS: 0,
    vyMmS: 0,
    vResMmS: 0,
    angleDeg: 45,
    arcActive: false,
    segmentLabel: '',
  });

  const segments = useMemo<WeldSegment[]>(
    () => buildFrenchDoorWeldPaths(config, pathFilter),
    [config, pathFilter]
  );

  // Mutable ref synced to Three.js animation loop so React state changes never tear down WebGL
  const simRef = useRef({
    config,
    segments,
    isPlaying,
    simMode,
    speedMult,
    exploded,
    manualJog,
    jogPos,
    lang,
    cameraPreset,
    cameraTransitioning: false,
    segIndex: 0,
    segProgress: 0, // 0..1 along current segment
    inRapid: true,
    dwellTimer: 0,
    currentXMm: 0,
    currentYMm: 0,
    explodedCurrent: 0,
  });

  useEffect(() => {
    simRef.current.config = config;
    simRef.current.segments = segments;
    simRef.current.isPlaying = isPlaying;
    simRef.current.simMode = simMode;
    simRef.current.speedMult = speedMult;
    simRef.current.exploded = exploded;
    simRef.current.manualJog = manualJog;
    simRef.current.jogPos = jogPos;
    simRef.current.lang = lang;
  }, [config, segments, isPlaying, simMode, speedMult, exploded, manualJog, jogPos, lang]);

  // Reset path index when filter changes
  useEffect(() => {
    simRef.current.segIndex = 0;
    simRef.current.segProgress = 0;
    simRef.current.inRapid = true;
    simRef.current.dwellTimer = 0;
  }, [pathFilter]);

  // Keyboard shortcut 'H' to toggle bottom dock
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'h' || e.key === 'H') {
        if (document.activeElement?.tagName !== 'INPUT') {
          setDockCollapsed((prev) => !prev);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Scene-rebuild trigger when geometric dimensions change
  const geometryTriggerRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    geometryTriggerRef.current?.();
  }, [
    config.doorLengthMm,
    config.doorWidthMm,
    config.centerMemberWidthMm,
    config.xTravelMm,
    config.yTravelMm,
    config.xBlockSpanMm,
    config.useAuxSupportRail,
    config.beamProfile,
    config.yDriveType,
    config.xGearRatio,
    config.torchHeightMm,
  ]);

  const handleSelectCameraPreset = (preset: CameraPreset) => {
    setCameraPreset(preset);
    simRef.current.cameraPreset = preset;
    simRef.current.cameraTransitioning = true;
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect software WebGL (SwiftShader / llvmpipe / WARP) via GPU renderer string
    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('WebGL context unavailable in this browser.');
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('3D WebGL context lost. Reload to restore viewport.');
    };
    const onContextRestored = () => setWebglError(null);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#11161f');
    scene.fog = new THREE.Fog('#11161f', 6.5, 19);

    // Studio Environment Map (RoomEnvironment)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTex = pmremGenerator.fromScene(roomEnv, 0.04).texture;
    scene.environment = envTex;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      42,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.05,
      40
    );
    camera.position.set(...CAMERA_PRESETS.iso.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS.iso.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.minDistance = 0.45;
    controls.maxDistance = 8.5;
    controls.addEventListener('start', () => {
      // Cancel scripted preset interpolation immediately if user interacts
      simRef.current.cameraTransitioning = false;
    });

    // 3-Point Industrial Studio Lighting
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.65);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 2.2);
    keyLight.position.set(3.2, 4.8, 3.6);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 14;
    keyLight.shadow.camera.left = -2.4;
    keyLight.shadow.camera.right = 2.4;
    keyLight.shadow.camera.top = 2.4;
    keyLight.shadow.camera.bottom = -2.4;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 1.0);
    rimLight.position.set(-3.4, 2.8, -3.2);
    scene.add(rimLight);

    // Grounded Floor & Contact Shadow
    const floorTex = createFloorGridTexture();
    floorTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const floorGeo = new THREE.PlaneGeometry(16, 16);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.88,
      metalness: 0.1,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const shadowTex = createContactShadowTexture();
    const contactGeo = new THREE.PlaneGeometry(3.8, 2.0);
    contactGeo.rotateX(-Math.PI / 2);
    const contactMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    });
    const contactShadow = new THREE.Mesh(contactGeo, contactMat);
    contactShadow.position.y = 0.002;
    scene.add(contactShadow);

    // Shared PBR Material Library (roughness varied by >= 0.25 between adjacent components)
    const mats = {
      frameSteel: new THREE.MeshStandardMaterial({
        color: 0x263142,
        metalness: 0.72,
        roughness: 0.48,
      }),
      rubberPad: new THREE.MeshStandardMaterial({
        color: 0x111827,
        metalness: 0.05,
        roughness: 0.9,
      }),
      doorSteel: new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        metalness: 0.88,
        roughness: 0.28,
      }),
      doorPanel: new THREE.MeshStandardMaterial({
        color: 0x475569,
        metalness: 0.45,
        roughness: 0.62,
      }),
      chromeRail: new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        metalness: 0.96,
        roughness: 0.14,
      }),
      rackSteel: new THREE.MeshStandardMaterial({
        color: 0x64748b,
        metalness: 0.85,
        roughness: 0.34,
      }),
      blockTeal: new THREE.MeshStandardMaterial({
        color: 0x0f766e,
        metalness: 0.55,
        roughness: 0.32,
      }),
      aluminum: new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        metalness: 0.86,
        roughness: 0.24,
      }),
      stepperBody: new THREE.MeshStandardMaterial({
        color: 0x18181b,
        metalness: 0.35,
        roughness: 0.68,
      }),
      gearboxBronze: new THREE.MeshStandardMaterial({
        color: 0xd97706,
        metalness: 0.82,
        roughness: 0.26,
      }),
      copperNozzle: new THREE.MeshStandardMaterial({
        color: 0xd97745,
        metalness: 0.92,
        roughness: 0.18,
      }),
      stopperRed: new THREE.MeshStandardMaterial({
        color: 0xdc2626,
        metalness: 0.4,
        roughness: 0.42,
      }),
      beltRubber: new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        metalness: 0.05,
        roughness: 0.85,
      }),
      weldSeam: new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xd97706,
        emissiveIntensity: 0.75,
        metalness: 0.7,
        roughness: 0.3,
      }),
      weldPathPreview: new THREE.LineBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.45,
      }),
    };

    // Root Assembly Groups (for Exploded View & Raycast Inspection)
    const gantryRoot = new THREE.Group();
    scene.add(gantryRoot);

    const frameGroup = new THREE.Group();
    const doorGroup = new THREE.Group();
    const xRailGroup = new THREE.Group();
    const xCarriageGroup = new THREE.Group();
    const yCarriageGroup = new THREE.Group();

    gantryRoot.add(frameGroup, doorGroup, xRailGroup, xCarriageGroup);
    xCarriageGroup.add(yCarriageGroup);

    // Welding Arc Light + Core + Sparks (attached dynamically to torch tip)
    const arcLight = new THREE.PointLight(0x7dd3fc, 0, 1.4, 2);
    const arcCoreGeo = new THREE.SphereGeometry(0.011, 12, 12);
    const arcCoreMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
    const arcCoreMesh = new THREE.Mesh(arcCoreGeo, arcCoreMat);
    arcCoreMesh.visible = false;

    const sparkCount = 48;
    const sparkPositions = new Float32Array(sparkCount * 3);
    const sparkVelocities = new Float32Array(sparkCount * 3);
    const sparkGeo = new THREE.BufferGeometry();
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPositions, 3));
    const sparkMat = new THREE.PointsMaterial({
      color: 0xfdba74,
      size: 0.014,
      transparent: true,
      opacity: 0.9,
    });
    const sparkPoints = new THREE.Points(sparkGeo, sparkMat);
    sparkPoints.frustumCulled = false;
    sparkPoints.visible = false;
    scene.add(arcLight, arcCoreMesh, sparkPoints);

    // Track disposable geometries created during dynamic rebuilds
    let dynamicGeometries: THREE.BufferGeometry[] = [];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      dynamicGeometries.push(g);
      return g;
    };

    const tagPart = (obj: THREE.Object3D, partKey: string) => {
      obj.traverse((child) => {
        child.userData.partKey = partKey;
        if ((child as THREE.Mesh).isMesh) {
          child.castShadow = !isSoftwareGl;
          child.receiveShadow = true;
        }
      });
    };

    const clearGroup = (grp: THREE.Group) => {
      while (grp.children.length > 0) {
        grp.remove(grp.children[0]);
      }
    };

    // Base datum heights (meters)
    const bedTopY = 0.72;
    const railBaseY = 0.815;
    let yBeamBaseY = 0.89;
    let torchTipOffsetLocalY = 0.12;

    // Weld bead trail segments group (living on door top surface)
    const weldTrailGroup = new THREE.Group();
    const weldPreviewGroup = new THREE.Group();

    const rebuildGantry = () => {
      dynamicGeometries.forEach((g) => g.dispose());
      dynamicGeometries = [];

      clearGroup(frameGroup);
      clearGroup(doorGroup);
      clearGroup(xRailGroup);
      // Preserve yCarriageGroup inside xCarriageGroup
      xCarriageGroup.remove(yCarriageGroup);
      clearGroup(xCarriageGroup);
      clearGroup(yCarriageGroup);
      xCarriageGroup.add(yCarriageGroup);

      const cfg = simRef.current.config;
      const xTrav = cfg.xTravelMm / 1000;
      const yTrav = cfg.yTravelMm / 1000;
      const doorL = cfg.doorLengthMm / 1000;
      const doorW = cfg.doorWidthMm / 1000;
      const doorT = cfg.doorThicknessMm / 1000;
      const centerW = cfg.centerMemberWidthMm / 1000;
      const blockSpan = cfg.xBlockSpanMm / 1000;

      const frameL = Math.max(xTrav + 0.36, doorL + 0.42);
      const frameW = Math.max(yTrav + 0.32, doorW + 0.38);
      const driveZ = frameW / 2 - 0.04; // Front drive side (+Z)
      const auxZ = -frameW / 2 + 0.04; // Rear aux side (-Z)

      // 1. STRUCTURAL SQUARE-PIPE FRAME & FIXTURE TABLE
      const legSize = 0.065;
      const legH = bedTopY - 0.025;
      const legGeo = trackGeo(new THREE.BoxGeometry(legSize, legH, legSize));
      const padGeo = trackGeo(new THREE.CylinderGeometry(0.045, 0.05, 0.025, 16));
      const legPositions: [number, number][] = [
        [-frameL / 2 + 0.05, driveZ],
        [frameL / 2 - 0.05, driveZ],
        [-frameL / 2 + 0.05, auxZ],
        [frameL / 2 - 0.05, auxZ],
        [0, driveZ],
        [0, auxZ],
      ];
      legPositions.forEach(([lx, lz]) => {
        const pad = new THREE.Mesh(padGeo, mats.rubberPad);
        pad.position.set(lx, 0.0125, lz);
        const leg = new THREE.Mesh(legGeo, mats.frameSteel);
        leg.position.set(lx, 0.025 + legH / 2, lz);
        frameGroup.add(pad, leg);
      });

      // Longitudinal side rails (Square pipe 60x60)
      const sideBeamGeo = trackGeo(new THREE.BoxGeometry(frameL, 0.065, 0.065));
      const frontRailBeam = new THREE.Mesh(sideBeamGeo, mats.frameSteel);
      frontRailBeam.position.set(0, railBaseY - 0.0325, driveZ);
      const rearRailBeam = new THREE.Mesh(sideBeamGeo, mats.frameSteel);
      rearRailBeam.position.set(0, railBaseY - 0.0325, auxZ);
      frameGroup.add(frontRailBeam, rearRailBeam);

      // Cross beams under fixture bed
      const crossGeo = trackGeo(new THREE.BoxGeometry(0.06, 0.055, frameW - 0.04));
      for (let i = -2; i <= 2; i++) {
        const cross = new THREE.Mesh(crossGeo, mats.frameSteel);
        cross.position.set((i / 2) * (frameL * 0.44), bedTopY - 0.03, 0);
        frameGroup.add(cross);
      }

      // Fixture bed longitudinal support slats
      const slatGeo = trackGeo(new THREE.BoxGeometry(doorL + 0.14, 0.018, 0.07));
      [-doorW * 0.35, 0, doorW * 0.35].forEach((sz) => {
        const slat = new THREE.Mesh(slatGeo, mats.rackSteel);
        slat.position.set(0, bedTopY - 0.005, sz);
        frameGroup.add(slat);
      });

      // Corner Reference Datum Stopper (at X0, Y0 = -doorL/2, +doorW/2 or -doorW/2)
      // Workpiece coords: x in [0, doorL] -> worldX = x - doorL/2; y in [0, doorW] -> worldZ = doorW/2 - y
      const datumX = -doorL / 2;
      const datumZ = doorW / 2;
      const stopArmX = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.11, 0.035, 0.02)),
        mats.stopperRed
      );
      stopArmX.position.set(datumX + 0.055, bedTopY + 0.018, datumZ + 0.012);
      const stopArmZ = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.02, 0.035, 0.11)),
        mats.stopperRed
      );
      stopArmZ.position.set(datumX - 0.012, bedTopY + 0.018, datumZ - 0.055);
      frameGroup.add(stopArmX, stopArmZ);

      // 4 Quick-Release Door Clamps
      const clampBaseGeo = trackGeo(new THREE.BoxGeometry(0.045, 0.045, 0.045));
      const clampArmGeo = trackGeo(new THREE.BoxGeometry(0.025, 0.015, 0.08));
      [
        [-doorL * 0.32, datumZ + 0.035, 0],
        [doorL * 0.32, datumZ + 0.035, 0],
        [-doorL * 0.32, -datumZ - 0.035, Math.PI],
        [doorL * 0.32, -datumZ - 0.035, Math.PI],
      ].forEach(([cx, cz, rotY]) => {
        const cBase = new THREE.Mesh(clampBaseGeo, mats.frameSteel);
        cBase.position.set(cx, bedTopY + 0.022, cz);
        const cArm = new THREE.Mesh(clampArmGeo, mats.stopperRed);
        cArm.position.set(cx, bedTopY + doorT + 0.012, cz + (rotY === 0 ? -0.025 : 0.025));
        frameGroup.add(cBase, cArm);
      });
      tagPart(frameGroup, 'frame');

      // 2. FRENCH DOOR WORKPIECE (8 ft x 2.5 ft + 150 mm Center Member)
      const stileW = 0.065;
      const doorTopY = bedTopY + doorT;
      // Top & Bottom Long Stile Members
      const longStileGeo = trackGeo(new THREE.BoxGeometry(doorL, doorT, stileW));
      const frontStile = new THREE.Mesh(longStileGeo, mats.doorSteel);
      frontStile.position.set(0, bedTopY + doorT / 2, doorW / 2 - stileW / 2);
      const backStile = new THREE.Mesh(longStileGeo, mats.doorSteel);
      backStile.position.set(0, bedTopY + doorT / 2, -doorW / 2 + stileW / 2);

      // Left & Right End Rails
      const endRailGeo = trackGeo(new THREE.BoxGeometry(stileW, doorT, doorW - stileW * 2));
      const leftRail = new THREE.Mesh(endRailGeo, mats.doorSteel);
      leftRail.position.set(-doorL / 2 + stileW / 2, bedTopY + doorT / 2, 0);
      const rightRail = new THREE.Mesh(endRailGeo, mats.doorSteel);
      rightRail.position.set(doorL / 2 - stileW / 2, bedTopY + doorT / 2, 0);

      // 150 mm Center Member
      const centerGeo = trackGeo(new THREE.BoxGeometry(centerW, doorT, doorW - stileW * 2));
      const centerMember = new THREE.Mesh(centerGeo, mats.doorSteel);
      centerMember.position.set(0, bedTopY + doorT / 2, 0);

      // Recessed Inner Door Panels (Left & Right bays)
      const bayLen = (doorL - stileW * 2 - centerW) / 2;
      const bayW = doorW - stileW * 2;
      const bayGeo = trackGeo(new THREE.BoxGeometry(bayLen, doorT * 0.45, bayW));
      const leftBay = new THREE.Mesh(bayGeo, mats.doorPanel);
      leftBay.position.set(-centerW / 2 - bayLen / 2, bedTopY + doorT * 0.35, 0);
      const rightBay = new THREE.Mesh(bayGeo, mats.doorPanel);
      rightBay.position.set(centerW / 2 + bayLen / 2, bedTopY + doorT * 0.35, 0);

      // 45-deg Miter Joint & Inner Frame Fold Etch Lines
      const foldOff = 0.018;
      const miterMat = new THREE.LineBasicMaterial({ color: 0x0f172a });
      const miterPts = [
        // 4x 45-deg corners
        new THREE.Vector3(-doorL / 2, doorTopY + 0.001, doorW / 2),
        new THREE.Vector3(-doorL / 2 + stileW, doorTopY + 0.001, doorW / 2 - stileW),
        new THREE.Vector3(doorL / 2, doorTopY + 0.001, doorW / 2),
        new THREE.Vector3(doorL / 2 - stileW, doorTopY + 0.001, doorW / 2 - stileW),
        new THREE.Vector3(doorL / 2, doorTopY + 0.001, -doorW / 2),
        new THREE.Vector3(doorL / 2 - stileW, doorTopY + 0.001, -doorW / 2 + stileW),
        new THREE.Vector3(-doorL / 2, doorTopY + 0.001, -doorW / 2),
        new THREE.Vector3(-doorL / 2 + stileW, doorTopY + 0.001, -doorW / 2 + stileW),
        // Inner frame fold step lines (top & bottom rails)
        new THREE.Vector3(-doorL / 2 + stileW - foldOff, doorTopY + 0.001, doorW / 2 - stileW + foldOff),
        new THREE.Vector3(doorL / 2 - stileW + foldOff, doorTopY + 0.001, doorW / 2 - stileW + foldOff),
        new THREE.Vector3(-doorL / 2 + stileW - foldOff, doorTopY + 0.001, -doorW / 2 + stileW - foldOff),
        new THREE.Vector3(doorL / 2 - stileW + foldOff, doorTopY + 0.001, -doorW / 2 + stileW - foldOff),
      ];
      const miterLines = new THREE.LineSegments(
        trackGeo(new THREE.BufferGeometry().setFromPoints(miterPts)),
        miterMat
      );

      // Weld path preview lines & completed weld bead group
      clearGroup(weldPreviewGroup);
      clearGroup(weldTrailGroup);
      const previewSegs = buildFrenchDoorWeldPaths(cfg, 'all');
      previewSegs.forEach((s) => {
        const p1 = new THREE.Vector3(
          s.x1 / 1000 - doorL / 2,
          doorTopY + 0.002,
          doorW / 2 - s.y1 / 1000
        );
        const p2 = new THREE.Vector3(
          s.x2 / 1000 - doorL / 2,
          doorTopY + 0.002,
          doorW / 2 - s.y2 / 1000
        );
        const line = new THREE.Line(
          trackGeo(new THREE.BufferGeometry().setFromPoints([p1, p2])),
          mats.weldPathPreview
        );
        weldPreviewGroup.add(line);
      });

      doorGroup.add(
        frontStile,
        backStile,
        leftRail,
        rightRail,
        centerMember,
        leftBay,
        rightBay,
        miterLines,
        weldPreviewGroup,
        weldTrailGroup
      );
      tagPart(doorGroup, 'door');

      // 3. X-AXIS LINEAR RAIL, HELICAL RACK & LIMIT SWITCHES (Single-Side Drive on +Z)
      const railLen = xTrav + 0.28;
      const railGeo = trackGeo(new THREE.BoxGeometry(railLen, 0.022, 0.024));
      const xGuideRail = new THREE.Mesh(railGeo, mats.chromeRail);
      xGuideRail.position.set(0, railBaseY + 0.011, driveZ);
      xRailGroup.add(xGuideRail);

      // Helical Rack Backing Bar + Instanced Angled Helical Teeth
      const rackBarGeo = trackGeo(new THREE.BoxGeometry(railLen, 0.022, 0.022));
      const rackBar = new THREE.Mesh(rackBarGeo, mats.rackSteel);
      rackBar.position.set(0, railBaseY + 0.011, driveZ + 0.038);
      xRailGroup.add(rackBar);

      const toothCount = Math.floor(railLen / 0.016);
      const toothGeo = trackGeo(new THREE.BoxGeometry(0.007, 0.009, 0.021));
      const teethInst = new THREE.InstancedMesh(toothGeo, mats.chromeRail, toothCount);
      const dummy = new THREE.Object3D();
      for (let i = 0; i < toothCount; i++) {
        const tx = -railLen / 2 + 0.02 + i * 0.016;
        dummy.position.set(tx, railBaseY + 0.024, driveZ + 0.038);
        dummy.rotation.set(0, 0.34, 0); // ~19.5 deg helix angle!
        dummy.updateMatrix();
        teethInst.setMatrixAt(i, dummy.matrix);
      }
      teethInst.instanceMatrix.needsUpdate = true;
      teethInst.computeBoundingSphere();
      xRailGroup.add(teethInst);

      // Limit & Home Microswitches at both ends of X
      const swBodyGeo = trackGeo(new THREE.BoxGeometry(0.028, 0.02, 0.018));
      const swLeverGeo = trackGeo(new THREE.BoxGeometry(0.024, 0.005, 0.008));
      [-railLen / 2 + 0.03, railLen / 2 - 0.03].forEach((sx) => {
        const sw = new THREE.Mesh(swBodyGeo, mats.stopperRed);
        sw.position.set(sx, railBaseY + 0.01, driveZ - 0.028);
        const lever = new THREE.Mesh(swLeverGeo, mats.chromeRail);
        lever.position.set(sx, railBaseY + 0.022, driveZ - 0.028);
        xRailGroup.add(sw, lever);
      });

      // Opposite-Side Auxiliary Support Rail (-Z)
      if (cfg.useAuxSupportRail) {
        const auxRail = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(railLen, 0.018, 0.022)),
          mats.chromeRail
        );
        auxRail.position.set(0, railBaseY + 0.009, auxZ);
        xRailGroup.add(auxRail);
      }
      tagPart(xRailGroup, 'x_rail');

      // 4. X-CARRIAGE (Dual Widely Spaced Blocks + NEMA 23 + Gearbox) & Y-AXIS BEAM
      const beamSpec = BEAM_SPECS[cfg.beamProfile];
      const beamH = beamSpec.heightMm / 1000;
      const beamW = beamSpec.widthMm / 1000;
      yBeamBaseY = railBaseY + 0.055;

      const saddleLen = Math.max(blockSpan + 0.11, 0.44);
      const saddlePlate = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(saddleLen, 0.016, 0.13)),
        mats.frameSteel
      );
      saddlePlate.position.set(0, railBaseY + 0.044, driveZ + 0.015);
      xCarriageGroup.add(saddlePlate);

      // Dual X Linear Bearing Blocks spaced by config.xBlockSpanMm
      const blockGeo = trackGeo(new THREE.BoxGeometry(0.088, 0.032, 0.054));
      [-blockSpan / 2, blockSpan / 2].forEach((bx) => {
        const blk = new THREE.Mesh(blockGeo, mats.blockTeal);
        blk.position.set(bx, railBaseY + 0.021, driveZ);
        xCarriageGroup.add(blk);
      });

      // NEMA 23 Stepper + Planetary Gearbox + Helical Pinion meshing with rack
      const gearboxLen = cfg.xGearRatio === 10 ? 0.072 : 0.054;
      const pinion = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.024, 18)),
        mats.chromeRail
      );
      pinion.rotation.x = Math.PI / 2;
      pinion.position.set(0, railBaseY + 0.036, driveZ + 0.042);

      const gearbox = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.03, 0.03, gearboxLen, 20)),
        mats.gearboxBronze
      );
      gearbox.rotation.x = Math.PI / 2;
      gearbox.position.set(0, railBaseY + 0.036, driveZ + 0.068 + gearboxLen / 2);

      const nema23Flange = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.057, 0.057, 0.01)),
        mats.aluminum
      );
      nema23Flange.position.set(0, railBaseY + 0.036, driveZ + 0.074 + gearboxLen);

      const nema23Body = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.057, 0.057, 0.078)),
        mats.stepperBody
      );
      nema23Body.position.set(0, railBaseY + 0.036, driveZ + 0.118 + gearboxLen);
      xCarriageGroup.add(pinion, gearbox, nema23Flange, nema23Body);
      tagPart(xCarriageGroup, 'x_carriage');

      // Y-Axis Gantry Beam spanning across frame
      const yBeamGroup = new THREE.Group();
      const yBeamLen = yTrav + 0.34;
      const yBeamMesh = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(beamW, beamH, yBeamLen)),
        mats.aluminum
      );
      yBeamMesh.position.set(0, yBeamBaseY + beamH / 2, 0);
      yBeamGroup.add(yBeamMesh);

      // Y Linear Guide Rail mounted on side of Y beam
      const yLinearRail = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.015, 0.016, yTrav + 0.14)),
        mats.chromeRail
      );
      yLinearRail.position.set(beamW / 2 + 0.008, yBeamBaseY + beamH * 0.5, 0);
      yBeamGroup.add(yLinearRail);

      // Y-Axis Motor (NEMA 17) + Transmission (Timing Belt or Small Rack & Pinion)
      const nema17Body = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.042, 0.042, 0.048)),
        mats.stepperBody
      );
      nema17Body.position.set(0, yBeamBaseY + beamH + 0.032, yBeamLen / 2 - 0.04);
      yBeamGroup.add(nema17Body);

      if (cfg.yDriveType === 'timing_belt') {
        const pulleyGeo = trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.018, 16));
        const drivePulley = new THREE.Mesh(pulleyGeo, mats.aluminum);
        drivePulley.rotation.z = Math.PI / 2;
        drivePulley.position.set(beamW / 2 + 0.014, yBeamBaseY + beamH + 0.014, yBeamLen / 2 - 0.04);

        const idlerPulley = new THREE.Mesh(pulleyGeo, mats.aluminum);
        idlerPulley.rotation.z = Math.PI / 2;
        idlerPulley.position.set(beamW / 2 + 0.014, yBeamBaseY + beamH + 0.014, -yBeamLen / 2 + 0.05);

        const beltSpan = yBeamLen - 0.09;
        const beltUpper = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.006, 0.012, beltSpan)),
          mats.beltRubber
        );
        beltUpper.position.set(beamW / 2 + 0.014, yBeamBaseY + beamH + 0.027, 0.005);
        const beltLower = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.006, 0.012, beltSpan)),
          mats.beltRubber
        );
        beltLower.position.set(beamW / 2 + 0.014, yBeamBaseY + beamH + 0.001, 0.005);
        yBeamGroup.add(drivePulley, idlerPulley, beltUpper, beltLower);
      } else {
        // Small Rack & Pinion on Y beam
        const smallRack = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.014, 0.014, yTrav + 0.14)),
          mats.rackSteel
        );
        smallRack.position.set(beamW / 2 + 0.008, yBeamBaseY + beamH + 0.007, 0);
        yBeamGroup.add(smallRack);
      }

      // Y-Beam Limit/Home switches
      [-yTrav / 2 - 0.04, yTrav / 2 + 0.04].forEach((yz) => {
        const ySw = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.018, 0.018, 0.024)),
          mats.stopperRed
        );
        ySw.position.set(-beamW / 2 - 0.01, yBeamBaseY + beamH * 0.65, yz);
        yBeamGroup.add(ySw);
      });

      // Opposite-side Support Roller Bracket riding on auxZ rail
      if (cfg.useAuxSupportRail) {
        const rollerBracket = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.11, 0.06, 0.055)),
          mats.frameSteel
        );
        rollerBracket.position.set(0, railBaseY + 0.048, auxZ);
        const vRoller = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.022, 18)),
          mats.gearboxBronze
        );
        vRoller.rotation.x = Math.PI / 2;
        vRoller.position.set(0, railBaseY + 0.032, auxZ);
        yBeamGroup.add(rollerBracket, vRoller);
      }

      tagPart(yBeamGroup, 'y_beam');
      xCarriageGroup.add(yBeamGroup);

      // 5. Y TORCH CARRIAGE + MANUAL Z HEIGHT CLAMP + PANASONIC 400A CO2 TORCH
      const yBlk = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.045, 0.048, 0.078)),
        mats.blockTeal
      );
      yBlk.position.set(beamW / 2 + 0.016, yBeamBaseY + beamH * 0.5, 0);

      const yCarriagePlate = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.014, 0.11, 0.11)),
        mats.aluminum
      );
      yCarriagePlate.position.set(beamW / 2 + 0.044, yBeamBaseY + beamH * 0.5, 0);

      // Manual Z-Axis Adjustment Rod & Locking Handwheel (No motor!)
      const zRod = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 12)),
        mats.chromeRail
      );
      zRod.position.set(beamW / 2 + 0.068, yBeamBaseY + beamH * 0.48, 0);

      const zKnob = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.014, 12)),
        mats.stopperRed
      );
      zKnob.position.set(beamW / 2 + 0.068, yBeamBaseY + beamH * 0.48 + 0.085, 0);

      const torchClamp = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.044, 0.028, 0.042)),
        mats.frameSteel
      );
      torchClamp.position.set(beamW / 2 + 0.068, yBeamBaseY + 0.01, 0);

      // Panasonic 400A CO2 Torch Assembly
      const tipTargetWorldY = bedTopY + doorT + cfg.torchHeightMm / 1000;
      const nozzleLen = 0.058;
      const neckLen = 0.11;
      const handleLen = 0.12;
      const torchCenterX = beamW / 2 + 0.088;

      // Torch Handle
      const handleMesh = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.016, 0.018, handleLen, 14)),
        mats.stepperBody
      );
      handleMesh.position.set(torchCenterX, tipTargetWorldY + nozzleLen + neckLen + handleLen * 0.35, 0);
      handleMesh.rotation.z = -0.18;

      // Swan Neck (chrome curved tube)
      const neckCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(torchCenterX + 0.01, tipTargetWorldY + nozzleLen + neckLen * 0.9, 0),
        new THREE.Vector3(torchCenterX + 0.006, tipTargetWorldY + nozzleLen + neckLen * 0.45, 0),
        new THREE.Vector3(torchCenterX, tipTargetWorldY + nozzleLen, 0),
      ]);
      const neckMesh = new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(neckCurve, 12, 0.008, 10, false)),
        mats.chromeRail
      );

      // Conical Copper/Brass Gas Nozzle
      const nozzleMesh = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.012, 0.0085, nozzleLen, 16)),
        mats.copperNozzle
      );
      nozzleMesh.position.set(torchCenterX, tipTargetWorldY + nozzleLen / 2, 0);

      // Contact Tip protruding slightly
      const tipMesh = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.003, 0.002, 0.01, 10)),
        mats.copperNozzle
      );
      tipMesh.position.set(torchCenterX, tipTargetWorldY + 0.003, 0);

      // Cable Whip extending cleanly up from torch handle
      const whipCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(torchCenterX + 0.02, tipTargetWorldY + nozzleLen + neckLen + handleLen * 0.8, 0),
        new THREE.Vector3(torchCenterX + 0.08, tipTargetWorldY + 0.42, 0.08),
        new THREE.Vector3(torchCenterX + 0.02, tipTargetWorldY + 0.56, -0.18),
      ]);
      const whipMesh = new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(whipCurve, 16, 0.011, 8, false)),
        mats.rubberPad
      );

      // Align local offset so yCarriageGroup.position.x/z moves torch tip accurately!
      yCarriageGroup.add(
        yBlk,
        yCarriagePlate,
        zRod,
        zKnob,
        torchClamp,
        handleMesh,
        neckMesh,
        nozzleMesh,
        tipMesh,
        whipMesh
      );
      // Offset torch elements in local X so torch tip sits at xCarriageGroup.x (x=0 local)
      yCarriageGroup.children.forEach((ch) => {
        ch.position.x -= torchCenterX;
      });
      torchTipOffsetLocalY = tipTargetWorldY;

      tagPart(yCarriageGroup, 'torch');
    };

    geometryTriggerRef.current = rebuildGantry;
    rebuildGantry();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Click-to-Inspect Raycasting
    const raycaster = new THREE.Raycaster();
    let pointerDownPos = { x: 0, y: 0 };
    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 6) return; // Ignore orbit drag
      const rect = renderer.domElement.getBoundingClientRect();
      _rayMouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _rayMouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_rayMouse, camera);
      const hits = raycaster.intersectObjects(gantryRoot.children, true);
      if (hits.length > 0) {
        const key = hits[0].object.userData.partKey as string | undefined;
        if (key && PART_METADATA[key]) {
          setInspectedPart(PART_METADATA[key]);
          return;
        }
      }
      setInspectedPart(null);
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // Resize Handler
    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // Animation & Simulation Loop
    const clock = new THREE.Clock();
    let frameId = 0;
    let lastTelemetryPush = 0;
    let lastDrawnSegIdx = -1;

    const addCompletedBead = (seg: WeldSegment, cfg: GantryConfig) => {
      const doorL = cfg.doorLengthMm / 1000;
      const doorW = cfg.doorWidthMm / 1000;
      const doorTopY = bedTopY + cfg.doorThicknessMm / 1000 + 0.003;
      const p1 = new THREE.Vector3(seg.x1 / 1000 - doorL / 2, doorTopY, doorW / 2 - seg.y1 / 1000);
      const p2 = new THREE.Vector3(seg.x2 / 1000 - doorL / 2, doorTopY, doorW / 2 - seg.y2 / 1000);
      const len = p1.distanceTo(p2);
      if (len < 0.005) return;
      const beadGeo = trackGeo(new THREE.CylinderGeometry(0.0045, 0.0045, len, 8));
      beadGeo.rotateX(Math.PI / 2);
      const bead = new THREE.Mesh(beadGeo, mats.weldSeam);
      bead.position.copy(p1).lerp(p2, 0.5);
      bead.lookAt(p2);
      weldTrailGroup.add(bead);
    };

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();
      const sim = simRef.current;
      const cfg = sim.config;

      // 1. Smooth Camera Preset Interpolation
      if (sim.cameraTransitioning) {
        const preset = CAMERA_PRESETS[sim.cameraPreset];
        _camTargetPos.set(...preset.pos);
        _camTargetLook.set(...preset.target);
        const alpha = 1 - Math.exp(-6.5 * delta);
        camera.position.lerp(_camTargetPos, alpha);
        controls.target.lerp(_camTargetLook, alpha);
        if (
          camera.position.distanceTo(_camTargetPos) < 0.015 &&
          controls.target.distanceTo(_camTargetLook) < 0.015
        ) {
          sim.cameraTransitioning = false;
        }
      }
      controls.update();

      // 2. Smooth Exploded View Interpolation
      sim.explodedCurrent = THREE.MathUtils.damp(sim.explodedCurrent, sim.exploded, 7, delta);
      const exp = sim.explodedCurrent;
      frameGroup.position.y = -exp * 0.12;
      doorGroup.position.y = exp * 0.06;
      xRailGroup.position.z = exp * 0.16;
      xCarriageGroup.position.y = exp * 0.24;
      yCarriageGroup.position.y = exp * 0.2;

      // 3. Kinematic Weld Path Playback / Manual Jog
      let arcActive = false;
      let vxMmS = 0;
      let vyMmS = 0;
      let vResMmS = 0;
      let angleDeg = 0;
      let segLabel = '';

      if (sim.manualJog) {
        sim.currentXMm = THREE.MathUtils.damp(sim.currentXMm, sim.jogPos.xMm, 10, delta);
        sim.currentYMm = THREE.MathUtils.damp(sim.currentYMm, sim.jogPos.yMm, 10, delta);
        segLabel = sim.lang === 'hi' ? 'मैन्युअल जॉग मोड' : 'Manual Jog Mode';
      } else if (sim.segments.length > 0) {
        if (sim.segIndex >= sim.segments.length) {
          sim.segIndex = 0;
          clearGroup(weldTrailGroup);
        }
        const seg = sim.segments[sim.segIndex];
        segLabel = sim.lang === 'hi' ? seg.labelHi : seg.labelEn;
        angleDeg = seg.angleDeg;

        if (sim.isPlaying) {
          const weldSpeedMmS = (cfg.weldSpeedMmPerMin / 60) * sim.speedMult;
          const rapidSpeedMmS = 140 * sim.speedMult;

          if (sim.inRapid) {
            const dx = seg.x1 - sim.currentXMm;
            const dy = seg.y1 - sim.currentYMm;
            const dist = Math.hypot(dx, dy);
            const step = rapidSpeedMmS * delta;
            if (dist <= step || dist < 0.5) {
              sim.currentXMm = seg.x1;
              sim.currentYMm = seg.y1;
              sim.inRapid = false;
              sim.dwellTimer = cfg.arcStartDelayMs / 1000;
            } else {
              sim.currentXMm += (dx / dist) * step;
              sim.currentYMm += (dy / dist) * step;
              vxMmS = (dx / dist) * (rapidSpeedMmS / sim.speedMult);
              vyMmS = (dy / dist) * (rapidSpeedMmS / sim.speedMult);
              vResMmS = Math.hypot(vxMmS, vyMmS);
            }
          } else if (sim.dwellTimer > 0) {
            // Arc-Start stabilization delay
            sim.dwellTimer -= delta;
            arcActive = sim.simMode === 'live_arc';
          } else {
            // Active Weld Motion with constant resultant vector velocity!
            const dx = seg.x2 - seg.x1;
            const dy = seg.y2 - seg.y1;
            const segLen = Math.max(Math.hypot(dx, dy), 0.1);
            const progDelta = (weldSpeedMmS * delta) / segLen;
            sim.segProgress = Math.min(1, sim.segProgress + progDelta);
            sim.currentXMm = seg.x1 + dx * sim.segProgress;
            sim.currentYMm = seg.y1 + dy * sim.segProgress;

            const baseV = cfg.weldSpeedMmPerMin / 60;
            vxMmS = Math.abs(dx / segLen) * baseV;
            vyMmS = Math.abs(dy / segLen) * baseV;
            vResMmS = baseV;
            arcActive = sim.simMode === 'live_arc';

            if (sim.segProgress >= 1) {
              if (lastDrawnSegIdx !== sim.segIndex && sim.simMode === 'live_arc') {
                addCompletedBead(seg, cfg);
                lastDrawnSegIdx = sim.segIndex;
              }
              sim.segProgress = 0;
              sim.segIndex = (sim.segIndex + 1) % sim.segments.length;
              if (sim.segIndex === 0) {
                clearGroup(weldTrailGroup);
                lastDrawnSegIdx = -1;
              }
              sim.inRapid = true;
            }
          }
        }
      }

      // Apply X & Y carriage positions (workpiece coords -> world meters)
      const doorL = cfg.doorLengthMm / 1000;
      const doorW = cfg.doorWidthMm / 1000;
      const worldX = sim.currentXMm / 1000 - doorL / 2;
      const worldZ = doorW / 2 - sim.currentYMm / 1000;

      xCarriageGroup.position.x = worldX;
      yCarriageGroup.position.z = worldZ;

      // Update Welding Arc Light & Sparks
      if (arcActive && exp < 0.05) {
        const flicker = 0.75 + Math.sin(elapsed * 65) * 0.25;
        arcLight.intensity = 2.6 * flicker;
        arcLight.position.set(worldX, torchTipOffsetLocalY + 0.005, worldZ);
        arcCoreMesh.visible = true;
        arcCoreMesh.position.set(worldX, torchTipOffsetLocalY, worldZ);
        arcCoreMesh.scale.setScalar(0.85 + Math.sin(elapsed * 80) * 0.25);

        sparkPoints.visible = true;
        const posAttr = sparkGeo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < sparkCount; i++) {
          let sx = posAttr.getX(i);
          let sy = posAttr.getY(i);
          let sz = posAttr.getZ(i);
          if (sy <= torchTipOffsetLocalY - 0.02 || (sx === 0 && sy === 0)) {
            sx = worldX;
            sy = torchTipOffsetLocalY;
            sz = worldZ;
            const theta = Math.random() * Math.PI * 2;
            const spd = 0.2 + Math.random() * 0.45;
            sparkVelocities[i * 3] = Math.cos(theta) * spd;
            sparkVelocities[i * 3 + 1] = 0.22 + Math.random() * 0.35;
            sparkVelocities[i * 3 + 2] = Math.sin(theta) * spd;
          } else {
            sx += sparkVelocities[i * 3] * delta;
            sy += sparkVelocities[i * 3 + 1] * delta;
            sz += sparkVelocities[i * 3 + 2] * delta;
            sparkVelocities[i * 3 + 1] -= 1.8 * delta;
          }
          posAttr.setXYZ(i, sx, sy, sz);
        }
        posAttr.needsUpdate = true;
      } else {
        arcLight.intensity = 0;
        arcCoreMesh.visible = false;
        sparkPoints.visible = false;
      }

      if (elapsed - lastTelemetryPush > 0.07) {
        lastTelemetryPush = elapsed;
        setTelemetry({
          xMm: sim.currentXMm,
          yMm: sim.currentYMm,
          vxMmS,
          vyMmS,
          vResMmS,
          angleDeg,
          arcActive,
          segmentLabel: segLabel,
        });
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      controls.dispose();
      dynamicGeometries.forEach((g) => g.dispose());
      floorGeo.dispose();
      floorMat.dispose();
      floorTex.dispose();
      contactGeo.dispose();
      contactMat.dispose();
      shadowTex.dispose();
      arcCoreGeo.dispose();
      arcCoreMat.dispose();
      sparkGeo.dispose();
      sparkMat.dispose();
      Object.values(mats).forEach((m) => m.dispose());
      envTex.dispose();
      renderer.dispose();

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const handleReset = () => {
    simRef.current.segIndex = 0;
    simRef.current.segProgress = 0;
    simRef.current.inRapid = true;
    simRef.current.dwellTimer = 0;
    simRef.current.currentXMm = 0;
    simRef.current.currentYMm = 0;
    setManualJog(false);
    setExploded(0);
    handleSelectCameraPreset('iso');
  };

  return (
    <div className="relative w-full h-[calc(100vh-64px)] min-h-[600px] bg-[#11161f] overflow-hidden select-none">
      {/* Isolated WebGL Mount Container */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {webglError && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#11161f] text-slate-200 p-8">
          <div className="max-w-md border border-slate-700 bg-slate-900 p-6 rounded-xl text-center">
            <p className="font-display font-semibold text-lg mb-2">3D Viewport Unavailable</p>
            <p className="text-sm text-slate-400">{webglError}</p>
          </div>
        </div>
      )}

      {/* Top-Left Compact Live Kinematics Readout & Selected Part Inspector */}
      <div className="absolute top-4 left-4 z-10 flex flex-col gap-2.5 max-w-sm pointer-events-auto">
        <div className="bg-[#121822]/92 border border-slate-700/80 rounded-lg px-4 py-3 text-slate-100">
          <div className="flex items-center justify-between gap-4 text-xs text-slate-400 mb-1.5">
            <span className="font-medium text-amber-400">
              {telemetry.arcActive
                ? lang === 'hi'
                  ? 'CO2 आर्क सक्रिय (400A)'
                  : 'CO2 Arc Active (400A)'
                : simMode === 'dry_run'
                  ? lang === 'hi'
                    ? 'ड्राई रन (वेल्डर बंद)'
                    : 'Dry Run (Welder OFF)'
                  : lang === 'hi'
                    ? 'रैपिड / पोज़िशनिंग'
                    : 'Positioning'}
            </span>
            <span className="font-mono tabular-nums text-slate-300">
              {telemetry.angleDeg}°
            </span>
          </div>
          <div className="text-sm font-medium text-white truncate mb-2">
            {telemetry.segmentLabel ||
              (lang === 'hi'
                ? '8×2.5 फ़ीट फ्रेंच डोर गैंट्री'
                : '8 × 2.5 ft French Door Gantry')}
          </div>
          <div className="grid grid-cols-3 gap-3 pt-2 border-t border-slate-700/70 text-xs font-mono tabular-nums">
            <div>
              <div className="text-slate-400">X</div>
              <div className="text-slate-100 font-semibold">{telemetry.xMm.toFixed(0)} mm</div>
            </div>
            <div>
              <div className="text-slate-400">Y</div>
              <div className="text-slate-100 font-semibold">{telemetry.yMm.toFixed(0)} mm</div>
            </div>
            <div>
              <div className="text-slate-400">|V|</div>
              <div className="text-amber-400 font-semibold">
                {telemetry.vResMmS.toFixed(1)} mm/s
              </div>
            </div>
          </div>
        </div>

        {inspectedPart && (
          <div className="bg-[#121822]/95 border border-amber-500/50 rounded-lg px-4 py-3 text-slate-100">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-mono text-amber-400 mb-0.5">
                  {inspectedPart.dimensionText}
                </div>
                <div className="text-sm font-semibold text-white">
                  {lang === 'hi' ? inspectedPart.titleHi : inspectedPart.titleEn}
                </div>
              </div>
              <button
                onClick={() => setInspectedPart(null)}
                className="text-xs text-slate-400 hover:text-white px-1.5 py-0.5 cursor-pointer"
                aria-label="Close part inspector"
              >
                ×
              </button>
            </div>
            <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
              {lang === 'hi' ? inspectedPart.specHi : inspectedPart.specEn}
            </p>
          </div>
        )}
      </div>

      {/* Unified Collapsible Bottom Control Dock (Zero Viewport Obstruction) */}
      <div
        className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-20 w-[min(960px,95vw)] transition-transform duration-200 ease-out ${
          dockCollapsed ? 'translate-y-[calc(100%-34px)]' : 'translate-y-0'
        }`}
      >
        <div className="flex justify-center">
          <button
            onClick={() => setDockCollapsed((p) => !p)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-slate-200 bg-[#121822]/95 border border-b-0 border-slate-700/80 rounded-t-lg hover:text-white cursor-pointer whitespace-nowrap shrink-0"
          >
            {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            <span>
              {dockCollapsed
                ? lang === 'hi'
                  ? 'कंट्रोल दिखाएँ (H)'
                  : 'Show Controls (H)'
                : lang === 'hi'
                  ? 'कंट्रोल छुपाएँ (H)'
                  : 'Hide Controls (H)'}
            </span>
          </button>
        </div>

        <div className="bg-[#121822]/95 border border-slate-700/80 rounded-xl px-4 py-3 text-slate-100 shadow-2xl">
          {/* Row 1: Playback, Mode, Path Filter & Camera Presets */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-2.5 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setManualJog(false);
                  setIsPlaying((p) => !p);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {isPlaying && !manualJog ? (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    <span>{lang === 'hi' ? 'रोकें' : 'Pause'}</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    <span>{lang === 'hi' ? 'चलाएँ' : 'Simulate'}</span>
                  </>
                )}
              </button>

              <button
                onClick={handleReset}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
                title="Reset simulation & camera"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{lang === 'hi' ? 'रीसेट' : 'Reset'}</span>
              </button>

              {/* Dry Run vs Live CO2 Arc segmented toggle */}
              <div className="flex items-center p-0.5 bg-slate-800/90 rounded-md border border-slate-700">
                <button
                  onClick={() => setSimMode('dry_run')}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    simMode === 'dry_run'
                      ? 'bg-slate-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {lang === 'hi' ? 'ड्राई रन' : 'Dry Run'}
                </button>
                <button
                  onClick={() => setSimMode('live_arc')}
                  className={`flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    simMode === 'live_arc'
                      ? 'bg-amber-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Flame className="w-3 h-3" />
                  <span>{lang === 'hi' ? 'CO2 वेल्ड' : 'CO2 Arc'}</span>
                </button>
              </div>
            </div>

            {/* Weld Path Selector */}
            <div className="flex items-center gap-1 bg-slate-800/80 p-0.5 rounded-md border border-slate-700">
              {(
                [
                  ['all', 'All Seams', 'सभी वेल्ड'],
                  ['corners_45', '45° Corners', '45° कोने'],
                  ['center_inside', '150mm Inside', '150mm अंदर'],
                  ['center_fold', '150mm Fold', '150mm फ़ोल्ड'],
                ] as const
              ).map(([val, en, hi]) => (
                <button
                  key={val}
                  onClick={() => {
                    setManualJog(false);
                    setPathFilter(val);
                  }}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    pathFilter === val
                      ? 'bg-slate-200 text-slate-900'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {lang === 'hi' ? hi : en}
                </button>
              ))}
            </div>
          </div>

          {/* Row 2: Sliders (Exploded View, Aux Rail, X/Y Jog, Camera Presets) */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-2.5">
            <div className="flex flex-wrap items-center gap-4">
              {/* Exploded Assembly Slider */}
              <label className="flex items-center gap-2 text-xs text-slate-300 whitespace-nowrap">
                <Layers className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>{lang === 'hi' ? 'एक्स्प्लोडेड' : 'Explode'}</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={exploded}
                  onChange={(e) => setExploded(parseFloat(e.target.value))}
                  className="w-20 cursor-pointer"
                />
              </label>

              {/* Opposite-Side Support Rail Toggle */}
              <button
                onClick={() => onUpdateConfig({ useAuxSupportRail: !config.useAuxSupportRail })}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  config.useAuxSupportRail
                    ? 'bg-emerald-950/60 border-emerald-600/60 text-emerald-300'
                    : 'bg-slate-800 border-slate-700 text-slate-400'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{lang === 'hi' ? 'सपोर्ट रेल' : 'Aux Support Rail'}</span>
              </button>

              {/* Manual X/Y Jog Toggle & Quick Sliders */}
              <button
                onClick={() => setManualJog((j) => !j)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  manualJog
                    ? 'bg-sky-950/70 border-sky-500/60 text-sky-300'
                    : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>{lang === 'hi' ? 'मैन्युअल जॉग' : 'Manual Jog'}</span>
              </button>

              {manualJog ? (
                <div className="flex items-center gap-3 text-xs font-mono">
                  <label className="flex items-center gap-1.5 text-slate-300">
                    <span>X</span>
                    <input
                      type="range"
                      min={0}
                      max={config.xTravelMm}
                      value={jogPos.xMm}
                      onChange={(e) =>
                        setJogPos((p) => ({ ...p, xMm: Number(e.target.value) }))
                      }
                      className="w-20 cursor-pointer"
                    />
                  </label>
                  <label className="flex items-center gap-1.5 text-slate-300">
                    <span>Y</span>
                    <input
                      type="range"
                      min={0}
                      max={config.yTravelMm}
                      value={jogPos.yMm}
                      onChange={(e) =>
                        setJogPos((p) => ({ ...p, yMm: Number(e.target.value) }))
                      }
                      className="w-20 cursor-pointer"
                    />
                  </label>
                </div>
              ) : (
                <label className="flex items-center gap-2 text-xs text-slate-300 whitespace-nowrap">
                  <span>{lang === 'hi' ? 'गति' : 'Sim Speed'}</span>
                  <select
                    value={speedMult}
                    onChange={(e) => setSpeedMult(Number(e.target.value))}
                    className="bg-slate-800 border border-slate-700 rounded px-1.5 py-0.5 text-xs font-mono text-slate-100"
                  >
                    <option value={2}>2×</option>
                    <option value={5}>5×</option>
                    <option value={8}>8×</option>
                    <option value={15}>15×</option>
                  </select>
                </label>
              )}
            </div>

            {/* Camera Presets */}
            <div className="flex items-center gap-1">
              <Camera className="w-3.5 h-3.5 text-slate-400 mr-1 shrink-0" />
              {(Object.keys(CAMERA_PRESETS) as CameraPreset[]).map((key) => (
                <button
                  key={key}
                  onClick={() => handleSelectCameraPreset(key)}
                  className={`px-2 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    cameraPreset === key
                      ? 'bg-amber-600/25 text-amber-300 border border-amber-500/40'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {lang === 'hi' ? CAMERA_PRESETS[key].labelHi : CAMERA_PRESETS[key].labelEn}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

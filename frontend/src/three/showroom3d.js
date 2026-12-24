/**
 * RACEX — Interactive 3D Car Showroom & Configurator (#section-dismantle)
 * Performance-tuned Three.js (Vite-bundled) + local Draco GLB + native damped scroll.
 *
 * Assets & Attribution (see MODEL_ATTRIBUTIONS.md for full details):
 *   - Exterior Vehicle : /assets/models/hunterz-car.opt.glb (Draco GLB; base BMW M5
 *                        model metadata by Echoo, CC-BY-NC-ND-4.0)
 *   - 3D Cabin Model   : /assets/models/racex-cabin-3d.glb (Draco GLB; base 2023 Audi Q3
 *                        interior geometry by Ddiaz Design, CC-BY-NC-SA-4.0, OEM logos
 *                        removed + RACEX 3D aftermarket mounts; integrated under project
 *                        owner's confirmed separate permission)
 */

import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

(function () {
  "use strict";

  const EXTERIOR_URL = "/assets/models/hunterz-car.opt.glb?v=20261222j";
  const CABIN_URL = "/assets/models/racex-cabin-3d.glb?v=20261222j";
  const CABIN_ENABLED = true;
  const DRACO_DECODER_PATH = "/draco/gltf/";
  const CONFIG_STORAGE_KEY = "racex_3d_showroom_config_v1";

  // ---------------------------------------------------------------------------
  // 1. Hotspots & Customisation Options
  // ---------------------------------------------------------------------------
  const SEAT_COLORS = [
    { id: "black", label: "Obsidian Black", hex: "#17181c", preview: "/assets/images/products/interior-nappa-seat-covers.jpg", photoNote: "Live 3D seat upholstery updated · Studio Nappa reference" },
    { id: "wine-red", label: "Wine Red", hex: "#681322", preview: "/assets/images/seat-covers/seat-black-red.jpg", photoNote: "Live 3D seat upholstery updated to Wine Red" },
    { id: "tan", label: "Saddle Tan", hex: "#94562e", preview: "/assets/images/seat-covers/seat-tan-diamond.jpg", photoNote: "Live 3D seat upholstery updated · Saddle Tan reference" },
    { id: "beige", label: "Champagne Beige", hex: "#cdb998", preview: "/assets/images/seat-covers/seat-beige-luxury.jpg", photoNote: "Live 3D seat upholstery updated · Champagne Beige reference" },
    { id: "grey", label: "Graphite Grey", hex: "#50555e", preview: "/assets/images/seat-covers/seat-dual-tone.jpg", photoNote: "Live 3D seat upholstery updated · Graphite Grey reference" },
    { id: "navy", label: "Royal Navy", hex: "#1b2d4c", preview: null, photoNote: "Live 3D seat upholstery updated to Royal Navy" }
  ];

  const SEAT_MATERIALS = [
    { id: "leather", label: "Nappa Leather", roughness: 0.54, metalness: 0.0, clearcoat: 0.0 },
    { id: "alcantara", label: "Alcantara", roughness: 0.84, metalness: 0.0, clearcoat: 0.0 },
    { id: "fabric", label: "Woven Fabric", roughness: 0.90, metalness: 0.0, clearcoat: 0.0 }
  ];

  const SEAT_STITCHINGS = [
    { id: "crimson-sport", label: "Red Sport Stitch", hex: "#d41c2c" },
    { id: "gold-diamond", label: "Gold Diamond Quilt", hex: "#d4af37" },
    { id: "silver-contrast", label: "Silver Contrast Stitch", hex: "#d8dce2" },
    { id: "tone-on-tone", label: "Tone-on-Tone Stitch", hex: null }
  ];

  const HOTSPOTS = [
    {
      id: "led-headlights",
      num: "01",
      name: "LED Headlights",
      shortName: "Headlights",
      zone: "exterior",
      assetSource: "GLB_MESH",
      assetNote: "Direct GLB headlight assembly & DRL mesh customisation",
      anchor: new THREE.Vector3(0.66, 0.72, 2.20),
      camPos: new THREE.Vector3(1.85, 1.05, 4.10),
      camTarget: new THREE.Vector3(0.0, 0.68, 1.95),
      categories: ["LED Headlight Bulbs", "LED Projectors"],
      keywords: ["headlight", "bi-led", "projector", "led"],
      customType: "headlights",
      options: {
        beamStyles: [
          { id: "6000k", label: "6000K Pure White LED", color: "#eef6ff", intensity: 2.8 },
          { id: "4500k", label: "4500K Warm White All-Weather", color: "#ffe4b5", intensity: 2.6 },
          { id: "tri-yellow", label: "Bi-LED Tri-Colour (Amber/Fog)", color: "#ffbf3c", intensity: 2.9 },
          { id: "double-laser", label: "Double Laser Bi-LED Optic", color: "#b6dcff", intensity: 3.4 }
        ]
      }
    },
    {
      id: "car-windows",
      num: "02",
      name: "Car Windows (Ceramic Film)",
      shortName: "Windows",
      zone: "exterior",
      assetSource: "GLB_MESH",
      assetNote: "Direct GLB glazing mesh (Object_93) live tint preview",
      anchor: new THREE.Vector3(0.76, 1.14, 0.10),
      camPos: new THREE.Vector3(3.40, 1.55, 1.55),
      camTarget: new THREE.Vector3(0.0, 0.95, 0.05),
      categories: ["Car Glass Films"],
      keywords: ["glass film", "rxc", "rxg", "tint"],
      customType: "windows",
      options: {
        shades: [
          { id: "oem-clear", label: "Factory Clear (No Film)", opacity: 0.14, tint: "#101820", vlt: "85% VLT" },
          { id: "rxc-80", label: "RXC 80 Ceramic (5-Yr)", opacity: 0.22, tint: "#0d1a22", vlt: "76% VLT · 89% IRR" },
          { id: "rxg-70", label: "RXG 70 Performance (3-Yr)", opacity: 0.34, tint: "#0a1117", vlt: "70% VLT · 54% IRR" },
          { id: "rxc-50", label: "RXC 50 Dark Ceramic (5-Yr)", opacity: 0.56, tint: "#06080b", vlt: "50% VLT · 89% IRR" },
          { id: "rxg-50", label: "RXG 50 Charcoal (3-Yr)", opacity: 0.62, tint: "#08090c", vlt: "51% VLT · 50% TSER" }
        ]
      }
    },
    {
      id: "android-infotainment",
      num: "03",
      name: "Android Infotainment",
      shortName: "Infotainment",
      zone: "interior",
      assetSource: "CABIN_GLB",
      assetNote: "3D cabin dashboard touchscreen mesh",
      anchor: new THREE.Vector3(0.0, 1.00, 0.63),
      camPos: new THREE.Vector3(0.06, 1.12, -0.14),
      camTarget: new THREE.Vector3(0.0, 1.00, 0.63),
      categories: ["Android Systems", "Android Frames"],
      keywords: ["android", "carplay", "fascia", "frame"],
      customType: "infotainment",
      options: {
        sizes: [
          { id: "9in", label: '9" QLED OEM Flush', scaleX: 1.0, scaleY: 1.0 },
          { id: "10in", label: '10.1" Floating Cinema', scaleX: 1.10, scaleY: 1.08 }
        ],
        uiModes: [
          { id: "carplay", label: "Wireless CarPlay + Maps" },
          { id: "audio-dsp", label: "RACEX DSP Equalizer" },
          { id: "camera-360", label: "360° Bird-Eye Feed" }
        ]
      }
    },
    {
      id: "digital-cluster",
      num: "04",
      name: "Digital Instrument Cluster",
      shortName: "Digital Cluster",
      zone: "interior",
      assetSource: "CABIN_GLB",
      assetNote: "3D cockpit digital gauge cluster behind steering wheel (price on enquiry)",
      anchor: new THREE.Vector3(-0.37, 1.02, 0.68),
      camPos: new THREE.Vector3(-0.28, 1.10, -0.02),
      camTarget: new THREE.Vector3(-0.37, 1.02, 0.68),
      categories: [],
      keywords: ["digital cluster", "instrument cluster", "cockpit", "speedometer"],
      customType: "cluster",
      fallbackImage: "/assets/images/products/digital-instrument-cluster.jpg",
      options: {
        themes: [
          { id: "sport-gold", label: "Sport Tach · Gold Telemetry" },
          { id: "track-red", label: "Track Red · Boost & Lap" },
          { id: "touring-map", label: "Touring · Full-Screen Nav" }
        ]
      }
    },
    {
      id: "digital-mirror",
      num: "05",
      name: "Digital Rear-View Mirror",
      shortName: "Rear Mirror",
      zone: "interior",
      assetSource: "CABIN_GLB",
      assetNote: "3D windshield frameless rear-view mirror (price on enquiry)",
      anchor: new THREE.Vector3(0.0, 1.385, 0.39),
      camPos: new THREE.Vector3(0.14, 1.24, -0.36),
      camTarget: new THREE.Vector3(0.0, 1.385, 0.39),
      categories: [],
      keywords: ["rear-view mirror", "rear view mirror", "digital mirror", "smart mirror"],
      customType: "mirror",
      fallbackImage: "/assets/images/products/digital-rear-mirror.jpg",
      options: {
        modes: [
          { id: "rear-stream", label: "Full-HD Rear Stream" },
          { id: "auto-dim", label: "Anti-Glare Auto-Dim" },
          { id: "split-dual", label: "Split Front + Rear Feed" }
        ]
      }
    },
    {
      id: "silk-dome-tweeters",
      num: "06",
      name: "Silk Dome Tweeters",
      shortName: "Tweeters",
      zone: "interior",
      assetSource: "CABIN_GLB",
      assetNote: "3D A-pillar corner tweeter pods",
      anchor: new THREE.Vector3(-0.72, 1.02, 0.525),
      camPos: new THREE.Vector3(0.10, 1.14, -0.18),
      camTarget: new THREE.Vector3(-0.68, 1.00, 0.52),
      categories: ["Car Speakers"],
      keywords: ["tweeter", "3-way", "62c", "60c", "speaker"],
      customType: "audio",
      fallbackImage: "/assets/images/products/silk-dome-tweeters.jpg",
      audioRole: "25mm Silk Dome Tweeters (20W RMS · 1350–20,000 Hz)",
      options: {
        finishes: [
          { id: "gold-ring", label: "Brushed Gold Bezel", hex: "#d4af37" },
          { id: "gunmetal", label: "Anodised Gunmetal", hex: "#4a4e58" }
        ]
      }
    },
    {
      id: "midrange-speakers",
      num: "07",
      name: "Midrange Speakers",
      shortName: "Midrange",
      zone: "interior",
      assetSource: "CABIN_GLB",
      assetNote: "3D upper door midrange acoustic panel",
      anchor: new THREE.Vector3(-0.74, 0.85, 0.36),
      camPos: new THREE.Vector3(0.16, 1.06, -0.20),
      camTarget: new THREE.Vector3(-0.73, 0.84, 0.36),
      categories: ["Car Speakers"],
      keywords: ["3-way", "midrange", "speaker", "audison"],
      customType: "audio",
      fallbackImage: "/assets/images/products/midrange-speakers.jpg",
      audioRole: '3" (89mm) Midrange Drivers (80W RMS · 83 dB)',
      options: {
        finishes: [
          { id: "gold-ring", label: "RACEX Gold Grille", hex: "#d4af37" },
          { id: "stealth-black", label: "Stealth Black Mesh", hex: "#20232a" }
        ]
      }
    },
    {
      id: "woofers",
      num: "08",
      name: "Woofers",
      shortName: "Woofers",
      zone: "interior",
      assetSource: "CABIN_GLB",
      assetNote: "3D lower door 6.5\" speaker meshes",
      anchor: new THREE.Vector3(-0.713, 0.555, 0.638),
      camPos: new THREE.Vector3(0.16, 0.96, -0.12),
      camTarget: new THREE.Vector3(-0.70, 0.56, 0.62),
      categories: ["Car Speakers"],
      keywords: ["woofer", "3-way", "62c", "60c", "speaker"],
      customType: "audio",
      fallbackImage: "/assets/images/products/speaker-audison-apk-165.jpg",
      audioRole: '6.5" Glass Fibre Cone Woofers (100W–120W RMS · 4 Ohm)',
      options: {
        finishes: [
          { id: "glass-fibre-gold", label: "Glass-Fibre + Gold Cap", hex: "#d4af37" },
          { id: "carbon-red", label: "Carbon Cone + Crimson Ring", hex: "#e11d48" }
        ]
      }
    },
    {
      id: "crossover-3way",
      num: "09",
      name: "3-Way Crossover",
      shortName: "3-Way Crossover",
      zone: "interior",
      assetSource: "CABIN_GLB",
      assetNote: "3D console tunnel passive crossover bay",
      anchor: new THREE.Vector3(0.145, 0.55, 0.58),
      camPos: new THREE.Vector3(0.42, 1.04, 0.16),
      camTarget: new THREE.Vector3(0.12, 0.56, 0.56),
      categories: ["Car Speakers"],
      keywords: ["3-way", "crossover", "62c"],
      customType: "crossover",
      fallbackImage: "/assets/images/products/crossover-3way.jpg",
      audioRole: "146 × 96 × 39mm · 12 dB Slope Passive Crossover Network",
      options: {
        configs: [
          { id: "3way-12db", label: "3-Way Passive (12 dB Slope)" },
          { id: "2way-62c", label: "2-Way Network (Model 62C)" },
          { id: "bi-amp", label: "Bi-Amp Tuned Studio Setup" }
        ]
      }
    },
    {
      id: "front-dash-cam",
      num: "10",
      name: "Front Dash Camera",
      shortName: "Front Dash Cam",
      zone: "interior",
      assetSource: "CABIN_GLB",
      assetNote: "3D windshield dashcam beside mirror (price on enquiry)",
      anchor: new THREE.Vector3(0.125, 1.37, 0.46),
      camPos: new THREE.Vector3(0.20, 1.22, -0.28),
      camTarget: new THREE.Vector3(0.12, 1.37, 0.46),
      categories: [],
      keywords: ["dashcam", "dash cam", "70mai", "front camera"],
      customType: "camera",
      fallbackImage: "/assets/images/products/dashcam-70mai-a510.png",
      options: {
        models: [
          { id: "2k-hdr-gps", label: "2K QHD HDR + ADAS & GPS" },
          { id: "4k-dual", label: "4K Sony STARVIS 2 Front+Cabin" },
          { id: "compact-wifi", label: "Compact Wi-Fi Loop Recorder" }
        ],
        mountPos: "Upper Windshield · Behind Rear-View Mirror (Hardwire Ready)"
      }
    },
    {
      id: "compact-cam",
      num: "11",
      name: "Compact Camera",
      shortName: "Compact Cam",
      zone: "interior",
      assetSource: "CABIN_GLB",
      assetNote: "3D rear windshield header camera (price on enquiry)",
      anchor: new THREE.Vector3(0.0, 1.40, -1.49),
      camPos: new THREE.Vector3(0.22, 1.22, -0.25),
      camTarget: new THREE.Vector3(0.0, 1.36, -1.45),
      categories: [],
      keywords: ["compact camera", "rear camera", "dashcam", "a400"],
      customType: "camera",
      fallbackImage: "/assets/images/products/dashcam-70mai-a400.png",
      options: {
        models: [
          { id: "rear-1080p", label: "1080p Night-Vision Rear Cam" },
          { id: "cabin-ir", label: "Interior IR Cabin Camera" },
          { id: "reverse-ahd", label: "AHD Wide-Angle Reverse Cam" }
        ],
        mountPos: "Rear Windshield Header · Hidden Coaxial Routing"
      }
    },
    {
      id: "seat-covers",
      num: "12",
      name: "Front & Rear Seats",
      shortName: "Seat Covers",
      zone: "interior",
      assetSource: "CABIN_GLB",
      assetNote: "Sculpted 3D perforated leather front & rear seats + contrast stitching",
      anchor: new THREE.Vector3(-0.36, 0.88, 0.04),
      camPos: new THREE.Vector3(0.34, 1.20, -0.62),
      camTarget: new THREE.Vector3(-0.18, 0.82, 0.08),
      categories: ["Headrests & Cushions"],
      keywords: ["seat cover", "nappa", "seat", "headrest", "cushion"],
      customType: "seats",
      options: {
        colors: SEAT_COLORS,
        materials: SEAT_MATERIALS,
        stitchings: SEAT_STITCHINGS
      }
    }
  ];

  // ---------------------------------------------------------------------------
  // 2. Interior 3D Camera Presets Inside Genuine RHD Cabin GLB
  // ---------------------------------------------------------------------------
  const CABIN_VIEWS = {
    cockpit: {
      label: "Complete Cockpit",
      camPos: new THREE.Vector3(0.0, 1.18, -0.46),
      camTarget: new THREE.Vector3(-0.04, 0.96, 0.55)
    },
    "driver-seat": {
      label: "Driver Seat",
      camPos: new THREE.Vector3(0.24, 1.18, -0.52),
      camTarget: new THREE.Vector3(-0.37, 0.92, 0.16)
    },
    passenger: {
      label: "Passenger Seat",
      camPos: new THREE.Vector3(-0.24, 1.18, -0.52),
      camTarget: new THREE.Vector3(0.37, 0.88, 0.14)
    },
    "rear-seats": {
      label: "Rear Seats",
      camPos: new THREE.Vector3(0.0, 1.22, 0.18),
      camTarget: new THREE.Vector3(0.0, 0.92, -1.00)
    },
    dashboard: {
      label: "Dashboard",
      camPos: new THREE.Vector3(0.0, 1.12, -0.18),
      camTarget: new THREE.Vector3(-0.08, 0.99, 0.62)
    },
    console: {
      label: "Centre Console",
      camPos: new THREE.Vector3(0.40, 1.08, 0.14),
      camTarget: new THREE.Vector3(0.05, 0.64, 0.50)
    },
    "door-panel": {
      label: "Door Panel",
      camPos: new THREE.Vector3(0.18, 1.04, -0.22),
      camTarget: new THREE.Vector3(-0.72, 0.82, 0.46)
    }
  };

  // ---------------------------------------------------------------------------
  // 3. Helpers: Store Access & Escaping
  // ---------------------------------------------------------------------------
  function getStore() {
    return window.HUNTERZ_STORE || null;
  }

  function getCfg() {
    return window.HUNTERZ_CONFIG || {};
  }

  function findCatalogueMatches(hotspot) {
    const store = getStore();
    if (!store) return [];
    const all = store.getProducts() || [];
    const cats = new Set((hotspot.categories || []).map((c) => c.toLowerCase()));
    const kws = (hotspot.keywords || []).map((k) => k.toLowerCase());
    return all.filter((p) => {
      if (!p) return false;
      const pCat = String(p.category || "").toLowerCase();
      if (cats.has(pCat)) return true;
      const hay = [p.name, p.category, p.summary, p.description].join(" ").toLowerCase();
      return kws.some((kw) => hay.includes(kw));
    });
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // ---------------------------------------------------------------------------
  // 4. Main Showroom Controller Factory
  // ---------------------------------------------------------------------------
  function mountShowroom(containerEl) {
    if (!containerEl) return null;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isMobileViewport = window.innerWidth < 768;
    const store = getStore();
    const cfg = getCfg();

    let savedConfig = null;
    try {
      const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
      if (raw) savedConfig = JSON.parse(raw);
    } catch (_) { }

    const state = {
      viewMode: "exterior",
      interiorViewId: "cockpit",
      driving: false,
      autoOrbit: true,
      selectedHotspotId: null,
      hoveredHotspotId: null,
      userInteracted: false,
      selections: {
        "seat-covers": {
          colorId: "tan",
          materialId: "leather",
          stitchingId: "tone-on-tone",
          skuId: null,
          variant: "Saddle Tan · Nappa Leather · Tone-on-Tone Stitch"
        },
        "led-headlights": {
          beamId: "6000k",
          skuId: "racex-x1-led-6000k",
          variant: "6000K Pure White"
        },
        "car-windows": {
          shadeId: "rxc-80",
          skuId: "racex-film-rxc-5yr",
          variant: "RXC 80 (76% VLT, 51% TSER)"
        },
        "android-infotainment": {
          sizeId: "9in",
          uiModeId: "carplay",
          skuId: "racex-android-x1-4-64",
          variant: '9" QLED · 4GB RAM / 64GB ROM'
        },
        "digital-cluster": {
          themeId: "sport-gold",
          skuId: null,
          variant: '12.3" Curved HD IPS · Sport Tach'
        },
        "digital-mirror": {
          modeId: "rear-stream",
          skuId: null,
          variant: "Full-HD Rear Stream"
        },
        "silk-dome-tweeters": {
          finishId: "gold-ring",
          skuId: "racex-speaker-3way",
          variant: "25mm Silk Dome · Brushed Gold Bezel"
        },
        "midrange-speakers": {
          finishId: "gold-ring",
          skuId: "racex-speaker-3way",
          variant: '3" Midrange · RACEX Gold Grille'
        },
        "woofers": {
          finishId: "glass-fibre-gold",
          skuId: "racex-speaker-3way",
          variant: '6.5" Glass-Fibre · Gold Cap'
        },
        "crossover-3way": {
          configId: "3way-12db",
          skuId: "racex-speaker-3way",
          variant: "3-Way Passive (12 dB Slope)"
        },
        "front-dash-cam": {
          modelId: "2k-hdr-gps",
          skuId: null,
          variant: "2K QHD HDR + ADAS & GPS"
        },
        "compact-cam": {
          modelId: "rear-1080p",
          skuId: null,
          variant: "1080p Night-Vision Rear Cam"
        },
        ...(savedConfig && savedConfig.selections ? savedConfig.selections : {})
      },
      configuredIds: new Set(
        savedConfig && Array.isArray(savedConfig.configuredIds)
          ? savedConfig.configuredIds
          : ["seat-covers", "led-headlights", "car-windows", "android-infotainment"]
      )
    };

    containerEl.innerHTML = `
      <div class="sr3d-shell" id="sr3d-shell">
        <div class="sr3d-canvas-wrap" id="sr3d-canvas-wrap">
          <canvas id="sr3d-canvas" class="sr3d-canvas" aria-label="Interactive 3D Car Showroom"></canvas>

          <div class="sr3d-pins-layer" id="sr3d-pins-layer" aria-hidden="true"></div>

          <div class="sr3d-hover-tip" id="sr3d-hover-tip" hidden>
            <span class="sr3d-hover-dot"></span>
            <div>
              <div class="sr3d-hover-title" id="sr3d-hover-title"></div>
              <div class="sr3d-hover-sub">CLICK TO INSPECT &amp; CUSTOMISE</div>
            </div>
          </div>

          <div class="sr3d-loader" id="sr3d-loader" role="status" aria-live="polite">
            <div class="sr3d-loader-card">
              <span class="mono-label gold">LOADING 3D SHOWROOM VEHICLE</span>
              <div class="sr3d-loader-track"><div class="sr3d-loader-fill" id="sr3d-loader-fill"></div></div>
              <div class="sr3d-loader-meta">
                <span id="sr3d-loader-text">Initializing WebGL studio...</span>
                <span id="sr3d-loader-pct">0%</span>
              </div>
            </div>
          </div>

          <div class="sr3d-error" id="sr3d-error" hidden>
            <div class="sr3d-loader-card">
              <span class="mono-label orange">3D SHOWROOM STATUS</span>
              <p class="sr3d-error-msg" id="sr3d-error-msg">Could not load 3D vehicle model.</p>
              <button type="button" class="btn btn-gold-primary btn-sm" id="sr3d-retry-btn">RETRY 3D MODEL</button>
            </div>
          </div>
        </div>

        <div class="sr3d-top-controls" role="toolbar" aria-label="Showroom camera and mode controls">
          <button type="button" class="sr3d-ctrl-btn is-active" id="sr3d-btn-exterior" title="Exterior 360° 3D View">
            <span>EXTERIOR 3D</span>
          </button>
          <button type="button" class="sr3d-ctrl-btn" id="sr3d-btn-interior" title="Enter Genuine 3D Cabin Interior">
            <span>CABIN INTERIOR</span>
          </button>
          <button type="button" class="sr3d-ctrl-btn" id="sr3d-btn-drive" title="Spin Wheels (Driving Mode)">
            <span>DRIVE WHEELS</span>
          </button>
          <button type="button" class="sr3d-ctrl-btn" id="sr3d-btn-elevate" title="Cycle Camera Elevation">
            <span>ELEVATION</span>
          </button>
          <button type="button" class="sr3d-ctrl-btn" id="sr3d-btn-zoom-in" aria-label="Zoom in" title="Zoom In">+</button>
          <button type="button" class="sr3d-ctrl-btn" id="sr3d-btn-zoom-out" aria-label="Zoom out" title="Zoom Out">&minus;</button>
          <button type="button" class="sr3d-ctrl-btn sr3d-ctrl-summary" id="sr3d-btn-summary">
            <span>BUILD SUMMARY</span>
            <span class="sr3d-badge" id="sr3d-summary-count">0</span>
          </button>
        </div>

        <div class="sr3d-bottom-left">
          <div class="sr3d-asset-note" id="sr3d-asset-note" title="Base 3D interior: Ddiaz Design (CC-BY-NC-SA-4.0, used with separate permission). See MODEL_ATTRIBUTIONS.md.">
            <span class="sr3d-note-dot"></span>
            <span id="sr3d-asset-note-text">Drag to orbit 360° · Pinch or +/&minus; to zoom · Scroll to drive · Click any glowing gold hotspot</span>
          </div>
          <div class="sr3d-hotspot-strip" id="sr3d-hotspot-strip" role="navigation" aria-label="12 interactive car hotspots">
            ${HOTSPOTS.map(
      (h) => `
              <button type="button" class="sr3d-hs-pill" data-hs-id="${escapeHtml(h.id)}">
                <span class="sr3d-hs-num">${escapeHtml(h.num)}</span>
                <span class="sr3d-hs-lbl">${escapeHtml(h.shortName)}</span>
              </button>`
    ).join("")}
          </div>
        </div>

        <div class="sr3d-return-bar" id="sr3d-cabin-bar" hidden>
          <button type="button" class="sr3d-return-btn" id="sr3d-return-exterior">
            &larr; RETURN TO EXTERIOR
          </button>
          <div class="sr3d-cabin-views" role="group" aria-label="3D interior camera views">
            <button type="button" class="sr3d-cv-btn is-active" data-cabin-view="cockpit">COCKPIT</button>
            <button type="button" class="sr3d-cv-btn" data-cabin-view="driver-seat">DRIVER SEAT</button>
            <button type="button" class="sr3d-cv-btn" data-cabin-view="passenger">PASSENGER</button>
            <button type="button" class="sr3d-cv-btn" data-cabin-view="rear-seats">REAR SEATS</button>
            <button type="button" class="sr3d-cv-btn" data-cabin-view="dashboard">DASHBOARD</button>
            <button type="button" class="sr3d-cv-btn" data-cabin-view="console">CONSOLE</button>
            <button type="button" class="sr3d-cv-btn" data-cabin-view="door-panel">DOOR PANEL</button>
            <button type="button" class="sr3d-cv-btn" id="sr3d-btn-cam-reset">RESET</button>
          </div>
        </div>

        <aside class="sr3d-panel" id="sr3d-custom-panel" aria-label="Product customisation panel" hidden>
          <div class="sr3d-panel-head">
            <div>
              <span class="mono-label gold" id="sr3d-panel-kicker">COMPONENT</span>
              <h3 class="sr3d-panel-title" id="sr3d-panel-title">CUSTOMISE</h3>
            </div>
            <button type="button" class="sr3d-panel-close" id="sr3d-panel-close" aria-label="Close customisation panel">CLOSE</button>
          </div>
          <div class="sr3d-panel-body" id="sr3d-panel-body"></div>
        </aside>

        <aside class="sr3d-panel sr3d-summary-panel" id="sr3d-summary-panel" aria-label="Configuration summary" hidden>
          <div class="sr3d-panel-head">
            <div>
              <span class="mono-label gold">RACEX STUDIO BUILD</span>
              <h3 class="sr3d-panel-title">CONFIGURATION SUMMARY</h3>
            </div>
            <button type="button" class="sr3d-panel-close" id="sr3d-summary-close" aria-label="Close summary">CLOSE</button>
          </div>
          <div class="sr3d-panel-body" id="sr3d-summary-body"></div>
        </aside>
      </div>
    `;

    const canvas = document.getElementById("sr3d-canvas");
    const canvasWrap = document.getElementById("sr3d-canvas-wrap");
    const pinsLayer = document.getElementById("sr3d-pins-layer");
    const hoverTip = document.getElementById("sr3d-hover-tip");
    const hoverTitle = document.getElementById("sr3d-hover-title");
    const loaderEl = document.getElementById("sr3d-loader");
    const loaderFill = document.getElementById("sr3d-loader-fill");
    const loaderText = document.getElementById("sr3d-loader-text");
    const loaderPct = document.getElementById("sr3d-loader-pct");
    const errorEl = document.getElementById("sr3d-error");
    const errorMsgEl = document.getElementById("sr3d-error-msg");
    const retryBtn = document.getElementById("sr3d-retry-btn");
    const customPanel = document.getElementById("sr3d-custom-panel");
    const customPanelKicker = document.getElementById("sr3d-panel-kicker");
    const customPanelTitle = document.getElementById("sr3d-panel-title");
    const customPanelBody = document.getElementById("sr3d-panel-body");
    const summaryPanel = document.getElementById("sr3d-summary-panel");
    const summaryBody = document.getElementById("sr3d-summary-body");
    const summaryCountBadge = document.getElementById("sr3d-summary-count");
    const returnExtBtn = document.getElementById("sr3d-return-exterior");
    const cabinBarEl = document.getElementById("sr3d-cabin-bar");
    const assetNoteText = document.getElementById("sr3d-asset-note-text");

    const btnExterior = document.getElementById("sr3d-btn-exterior");
    const btnInterior = document.getElementById("sr3d-btn-interior");
    const btnDrive = document.getElementById("sr3d-btn-drive");
    const btnElevate = document.getElementById("sr3d-btn-elevate");
    const btnZoomIn = document.getElementById("sr3d-btn-zoom-in");
    const btnZoomOut = document.getElementById("sr3d-btn-zoom-out");
    const btnSummary = document.getElementById("sr3d-btn-summary");

    // -------------------------------------------------------------------------
    // 5. Three.js Renderer, Scene, Camera, Lighting & Gold Turntable
    // -------------------------------------------------------------------------
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: !isMobileViewport,
        powerPreference: "high-performance",
        alpha: false,
        stencil: false
      });
    } catch (err) {
      if (loaderEl) loaderEl.hidden = true;
      if (errorEl) {
        errorEl.hidden = false;
        if (errorMsgEl) errorMsgEl.textContent = "WebGL is unavailable on this browser/device.";
      }
      return null;
    }

    let currentDpr = Math.min(window.devicePixelRatio || 1, isMobileViewport ? 1.25 : 1.5);
    renderer.setPixelRatio(currentDpr);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    // Key Perf Fix: never re-render static shadow map every frame!
    renderer.shadowMap.autoUpdate = false;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0b0e);
    scene.fog = new THREE.Fog(0x0d0f13, 11, 32);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTex = pmrem.fromScene(roomEnv, 0.04).texture;
    roomEnv.dispose();
    scene.environment = envTex;
    scene.environmentIntensity = 0.96;

    // Bounding-box responsive framing helper (preserves exact desktop framing, fits full car on mobile)
    const exteriorBounds = {
      size: new THREE.Vector3(2.11, 1.46, 5.10),
      center: new THREE.Vector3(0, 0.74, 0),
      ready: false
    };

    function getExteriorFraming() {
      const w = canvasWrap.clientWidth || window.innerWidth || 1280;
      const h = canvasWrap.clientHeight || window.innerHeight || 720;
      const aspect = Math.max(0.4, w / Math.max(1, h));
      const isNarrow = w < 768 || aspect < 1.15;

      if (!isNarrow) {
        return {
          isNarrow: false,
          fov: 40,
          distance: 5.55,
          maxDistance: 6.6,
          target: new THREE.Vector3(0, 0.74, 0),
          pos: new THREE.Vector3(3.75, 1.62, 4.02),
          elevations: [1.02, 1.68, 2.75, 0.72]
        };
      }

      const fov = aspect < 0.9 ? 48 : aspect < 1.08 ? 46 : 44;
      const vFovRad = THREE.MathUtils.degToRad(fov);
      const hFovRad = 2 * Math.atan(Math.tan(vFovRad / 2) * aspect);

      // Fit full car length (plus margin) horizontally at any 360° orbit angle without bumper clipping
      const fitWidth = Math.max(exteriorBounds.size.x, exteriorBounds.size.z) * 1.24;
      const fitHeight = (exteriorBounds.size.y + 0.65) * 1.28;
      const distH = (fitWidth * 0.5) / Math.max(0.18, Math.tan(hFovRad / 2));
      const distV = (fitHeight * 0.5) / Math.max(0.18, Math.tan(vFovRad / 2));
      // Also keep the gold circular platform nicely visible in frame on narrow portrait screens
      const distPlatform = (6.86 * 0.48) / Math.max(0.18, Math.tan(hFovRad / 2));
      const distance = Math.max(distH, distV, distPlatform * 0.92, 6.4);

      const target = new THREE.Vector3(0, exteriorBounds.center.y, 0);
      // Match classic 3/4 angle direction of desktop camera (4.1, 1.75, 4.35) scaled to responsive distance
      const dir = new THREE.Vector3(4.1, 1.55 + distance * 0.14, 4.35).normalize();
      const pos = target.clone().addScaledVector(dir, distance);

      return {
        isNarrow: true,
        fov,
        distance,
        maxDistance: Math.max(10.5, distance * 1.45),
        target,
        pos,
        elevations: [1.35, pos.y, Math.max(3.6, pos.y + 1.5), 0.95]
      };
    }

    const initialFraming = getExteriorFraming();
    const camera = new THREE.PerspectiveCamera(initialFraming.fov, 16 / 9, 0.06, 65);
    camera.position.copy(initialFraming.pos);

    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.09;
    controls.rotateSpeed = 0.85;
    controls.zoomSpeed = 0.9;
    controls.enablePan = false;
    // Plain wheel scrolls the page in exterior mode (no scroll trap); enabled inside cabin interior + Ctrl+Wheel + pinch
    controls.enableZoom = false;
    controls.minDistance = 0.30;
    controls.maxDistance = initialFraming.maxDistance;
    controls.minPolarAngle = 0.16;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.target.copy(initialFraming.target);
    controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_ROTATE
    };

    // Damped Camera Target Ref (replaces GSAP camera tweens so OrbitControls never fights)
    const camAnim = {
      active: false,
      pos: initialFraming.pos.clone(),
      target: initialFraming.target.clone()
    };
    const scrollCamState = {
      active: false,
      pos: initialFraming.pos.clone(),
      target: initialFraming.target.clone()
    };

    // Architectural Garage Overhead LED Lighting (cool white linear bars + crisp rim highlights)
    const hemiLight = new THREE.HemisphereLight(0xd8e0ec, 0x16191e, 0.62);
    scene.add(hemiLight);

    const keyLight = new THREE.SpotLight(0xf6f9ff, 108, 22, Math.PI / 3.0, 0.65, 1.4);
    keyLight.position.set(1.8, 3.85, 2.2);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(isMobileViewport ? 1024 : 2048, isMobileViewport ? 1024 : 2048);
    keyLight.shadow.radius = 5;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.camera.near = 0.8;
    keyLight.shadow.camera.far = 14;
    scene.add(keyLight);

    const goldRimLight = new THREE.DirectionalLight(0xdce8f8, 1.55);
    goldRimLight.position.set(-4.5, 4.2, -4.5);
    scene.add(goldRimLight);

    const redAccentLeft = new THREE.PointLight(0xffffff, 0.0, 8.5, 1.6);
    redAccentLeft.position.set(2.4, 3.2, 0.0);
    scene.add(redAccentLeft);

    const redAccentRight = new THREE.PointLight(0xffffff, 0.0, 8.5, 1.6);
    redAccentRight.position.set(-2.4, 3.2, 0.0);
    scene.add(redAccentRight);

    const interiorLight = new THREE.PointLight(0xf6f8fc, 0.0, 4.2, 1.3);
    interiorLight.position.set(0, 1.28, 0.28);
    scene.add(interiorLight);

    const interiorRearLight = new THREE.PointLight(0xfff4e6, 0.0, 4.0, 1.35);
    interiorRearLight.position.set(0, 1.30, -0.78);
    scene.add(interiorRearLight);

    // 3D Architectural Brutalist Concrete Garage (inspired by user's reference image 2):
    // Raw concrete walls with tie-rod holes, dark corrugated steel rolling shutter bays,
    // dark beam ceiling with 3 suspended glowing linear LED light bars, and polished
    // concrete floor with expansion seams + soft grounded under-car contact shadow.
    const platformGroup = new THREE.Group();
    scene.add(platformGroup);

    function createGroundShadowTexture() {
      const c = document.createElement("canvas");
      c.width = 512;
      c.height = 512;
      const ctx = c.getContext("2d");
      ctx.clearRect(0, 0, 512, 512);

      const drawSoftOval = (cx, cy, rx, ry, alpha) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(1, ry / rx);
        const g = ctx.createRadialGradient(0, 0, rx * 0.12, 0, 0, rx);
        g.addColorStop(0, `rgba(6, 8, 12, ${alpha})`);
        g.addColorStop(0.55, `rgba(6, 8, 12, ${alpha * 0.56})`);
        g.addColorStop(1, "rgba(6, 8, 12, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };

      drawSoftOval(256, 256, 182, 244, 0.54);
      drawSoftOval(256, 256, 132, 200, 0.78);
      drawSoftOval(166, 146, 36, 46, 0.68);
      drawSoftOval(346, 146, 36, 46, 0.68);
      drawSoftOval(166, 368, 36, 46, 0.68);
      drawSoftOval(346, 368, 36, 46, 0.68);

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    }

    function createConcreteFloorTexture() {
      const c = document.createElement("canvas");
      c.width = 1024;
      c.height = 1024;
      const ctx = c.getContext("2d");
      // Deep satin-black garage floor with ultra-subtle overhead sheen
      const g = ctx.createRadialGradient(512, 512, 40, 512, 512, 680);
      g.addColorStop(0, "#14161b");
      g.addColorStop(0.45, "#0b0c0f");
      g.addColorStop(0.85, "#060709");
      g.addColorStop(1, "#030405");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 1024, 1024);

      // Subtle dark troweling patina patches
      for (let i = 0; i < 420; i++) {
        const px = (i * 173) % 1024;
        const py = (i * 289) % 1024;
        const r = 24 + (i % 78);
        const pg = ctx.createRadialGradient(px, py, 2, px, py, r);
        const light = i % 2 === 0;
        pg.addColorStop(0, light ? "rgba(120,128,142,0.03)" : "rgba(0,0,0,0.22)");
        pg.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Fine mineral micro-grain
      for (let i = 0; i < 9000; i++) {
        const gx = (i * 97) % 1024;
        const gy = (i * 193) % 1024;
        ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.015)" : "rgba(0,0,0,0.08)";
        ctx.fillRect(gx, gy, 2, 2);
      }

      // Clean architectural concrete slab expansion joint lines
      ctx.strokeStyle = "rgba(0, 0, 0, 0.92)";
      ctx.lineWidth = 3;
      [256, 512, 768].forEach((pos) => {
        ctx.beginPath();
        ctx.moveTo(pos, 0);
        ctx.lineTo(pos, 1024);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, pos);
        ctx.lineTo(1024, pos);
        ctx.stroke();
      });

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      return tex;
    }

    function createConcreteWallTexture(withShutter) {
      const W = 1024;
      const H = 512;
      const c = document.createElement("canvas");
      c.width = W;
      c.height = H;
      const ctx = c.getContext("2d");

      // Deep matte black-shade architectural concrete wall base
      const wg = ctx.createLinearGradient(0, 0, 0, H);
      wg.addColorStop(0, "#1c1f25");
      wg.addColorStop(0.55, "#23272e");
      wg.addColorStop(1, "#111317");
      ctx.fillStyle = wg;
      ctx.fillRect(0, 0, W, H);

      // Mottled concrete patina & subtle vertical shadow streaks
      for (let i = 0; i < 360; i++) {
        const px = (i * 149) % W;
        const py = (i * 223) % H;
        const r = 20 + (i % 64);
        const pg = ctx.createRadialGradient(px, py, 2, px, py, r);
        pg.addColorStop(0, i % 2 === 0 ? "rgba(180,190,206,0.04)" : "rgba(4,5,7,0.18)");
        pg.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Subtle architectural champagne-gold panel seam grid
      const cols = 4;
      const panelW = W / cols;
      ctx.strokeStyle = "rgba(4, 5, 7, 0.88)";
      ctx.lineWidth = 4;
      for (let col = 1; col < cols; col++) {
        ctx.beginPath();
        ctx.moveTo(col * panelW, 0);
        ctx.lineTo(col * panelW, H);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(0, H * 0.50);
      ctx.lineTo(W, H * 0.50);
      ctx.stroke();

      // Tie-rod holes (2x2 per slab)
      ctx.fillStyle = "rgba(3, 4, 6, 0.94)";
      for (let col = 0; col < cols; col++) {
        [0.24, 0.76].forEach((fx) => {
          [0.14, 0.37, 0.63, 0.86].forEach((fy) => {
            ctx.beginPath();
            ctx.arc(col * panelW + fx * panelW, fy * H, 4.0, 0, Math.PI * 2);
            ctx.fill();
          });
        });
      }

      // Overhead soft spotlight wash onto the dark wall from the 3 suspended LED bars
      [0.25, 0.50, 0.75].forEach((lx) => {
        const sg = ctx.createRadialGradient(W * lx, H * 0.08, 12, W * lx, H * 0.22, W * 0.24);
        sg.addColorStop(0, "rgba(210, 222, 240, 0.14)");
        sg.addColorStop(0.5, "rgba(180, 194, 214, 0.04)");
        sg.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = sg;
        ctx.fillRect(0, 0, W, H);
      });

      // Bespoke brushed champagne-gold & ivory rolling shutter garage door
      if (withShutter) {
        const sx = W * 0.22;
        const sy = H * 0.08;
        const sw = W * 0.56;
        const sh = H * 0.92;

        // Recessed shadow frame around shutter
        ctx.fillStyle = "#08090c";
        ctx.fillRect(sx - 10, sy - 8, sw + 20, sh + 8);

        // Shutter matte black-gunmetal horizontal slats
        const slatCount = 30;
        const slatH = sh / slatCount;
        for (let s = 0; s < slatCount; s++) {
          const y0 = sy + s * slatH;
          const sg = ctx.createLinearGradient(0, y0, 0, y0 + slatH);
          sg.addColorStop(0, "#0c0e12");
          sg.addColorStop(0.32, "#242830");
          sg.addColorStop(0.68, "#1b1e25");
          sg.addColorStop(1, "#090a0d");
          ctx.fillStyle = sg;
          ctx.fillRect(sx, y0, sw, slatH);
        }

        // Soft warm-white overhead highlight wash across shutter slats
        const lit = ctx.createRadialGradient(W * 0.5, sy + 20, 25, W * 0.5, sy + sh * 0.35, sw * 0.58);
        lit.addColorStop(0, "rgba(210, 222, 240, 0.16)");
        lit.addColorStop(0.55, "rgba(140, 154, 174, 0.04)");
        lit.addColorStop(1, "rgba(0,0,0,0.58)");
        ctx.fillStyle = lit;
        ctx.fillRect(sx, sy, sw, sh);

        // Dark left/right steel guide tracks
        ctx.fillStyle = "#0a0b0e";
        ctx.fillRect(sx - 4, sy, 10, sh);
        ctx.fillRect(sx + sw - 6, sy, 10, sh);
      }

      // Subtle floor-base contact shadow darkening
      const baseG = ctx.createLinearGradient(0, H * 0.80, 0, H);
      baseG.addColorStop(0, "rgba(0,0,0,0)");
      baseG.addColorStop(1, "rgba(0,0,0,0.68)");
      ctx.fillStyle = baseG;
      ctx.fillRect(0, H * 0.80, W, H * 0.20);

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      return tex;
    }

    // Pure matte-black garage floor slab (envMapIntensity: 0 removes grey floor glare completely)
    const studioFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(15, 15),
      new THREE.MeshStandardMaterial({
        map: createConcreteFloorTexture(),
        color: 0xffffff,
        roughness: 1.0,
        metalness: 0.0,
        envMapIntensity: 0.0
      })
    );
    studioFloor.rotation.x = -Math.PI / 2;
    studioFloor.position.y = -0.005;
    studioFloor.receiveShadow = true;
    platformGroup.add(studioFloor);

    // -------------------------------------------------------------------------
    // Auto-Show 360° Rotating Display Stand (Turntable Stage)
    // -------------------------------------------------------------------------
    const TURNTABLE_H = 0.14;
    const turntableGroup = new THREE.Group();
    turntableGroup.name = "RACEX_AutoShowTurntable";
    platformGroup.add(turntableGroup);

    function createTurntableDeckTexture() {
      const c = document.createElement("canvas");
      c.width = 1024;
      c.height = 1024;
      const ctx = c.getContext("2d");
      const cx = 512;
      const cy = 512;

      // Radial dark brushed-obsidian auto-show stage surface
      const g = ctx.createRadialGradient(cx, cy, 30, cx, cy, 512);
      g.addColorStop(0, "#1d2026");
      g.addColorStop(0.55, "#111318");
      g.addColorStop(0.88, "#090a0d");
      g.addColorStop(1, "#050608");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 1024, 1024);

      // Subtle concentric machined rings so rotation reads clearly
      [180, 310, 415, 468].forEach((r, idx) => {
        ctx.strokeStyle = idx === 3 ? "rgba(212,164,55,0.55)" : "rgba(255,255,255,0.06)";
        ctx.lineWidth = idx === 3 ? 4 : 2;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      });

      // 72 precision degree ticks around the outer turntable perimeter
      for (let i = 0; i < 72; i++) {
        const ang = (i / 72) * Math.PI * 2;
        const isMajor = i % 6 === 0;
        const r0 = isMajor ? 450 : 458;
        const r1 = 486;
        ctx.strokeStyle = isMajor ? "rgba(240,190,64,0.72)" : "rgba(200,208,220,0.22)";
        ctx.lineWidth = isMajor ? 4 : 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
        ctx.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
        ctx.stroke();
      }

      // Subtle cardinal brushed spoke lines
      for (let s = 0; s < 12; s++) {
        const ang = (s / 12) * Math.PI * 2;
        ctx.strokeStyle = "rgba(255,255,255,0.04)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * 90, cy + Math.sin(ang) * 90);
        ctx.lineTo(cx + Math.cos(ang) * 442, cy + Math.sin(ang) * 442);
        ctx.stroke();
      }

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      return tex;
    }

    // Fixed lower plinth skirt (stationary base anchored to garage floor)
    const stageBase = new THREE.Mesh(
      new THREE.CylinderGeometry(3.16, 3.30, 0.06, 72),
      new THREE.MeshStandardMaterial({
        color: 0x0b0c10,
        roughness: 0.78,
        metalness: 0.20,
        envMapIntensity: 0.14
      })
    );
    stageBase.position.y = 0.03;
    stageBase.receiveShadow = true;
    platformGroup.add(stageBase);

    // Subtle warm-gold recessed LED halo under the rotating rim
    const stageUnderglow = new THREE.Mesh(
      new THREE.TorusGeometry(3.17, 0.015, 10, 96),
      new THREE.MeshBasicMaterial({ color: 0xfbc131 })
    );
    stageUnderglow.rotation.x = Math.PI / 2;
    stageUnderglow.position.y = 0.062;
    platformGroup.add(stageUnderglow);

    // Soft outer floor glow pool right beneath the gold LED rim
    const rimGlowCanvas = document.createElement("canvas");
    rimGlowCanvas.width = 256;
    rimGlowCanvas.height = 256;
    const rgCtx = rimGlowCanvas.getContext("2d");
    const rgGrad = rgCtx.createRadialGradient(128, 128, 86, 128, 128, 128);
    rgGrad.addColorStop(0, "rgba(251,193,49,0.22)");
    rgGrad.addColorStop(0.55, "rgba(204,156,45,0.08)");
    rgGrad.addColorStop(1, "rgba(204,156,45,0)");
    rgCtx.fillStyle = rgGrad;
    rgCtx.fillRect(0, 0, 256, 256);
    const rimGlowTex = new THREE.CanvasTexture(rimGlowCanvas);
    rimGlowTex.colorSpace = THREE.SRGBColorSpace;
    const rimGlowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(7.9, 7.9),
      new THREE.MeshBasicMaterial({ map: rimGlowTex, transparent: true, depthWrite: false })
    );
    rimGlowPlane.rotation.x = -Math.PI / 2;
    rimGlowPlane.position.y = 0.002;
    platformGroup.add(rimGlowPlane);

    // Rotating upper display deck (turns smoothly 360° with the car!)
    const stageDeck = new THREE.Mesh(
      new THREE.CylinderGeometry(3.04, 3.12, 0.08, 72),
      new THREE.MeshStandardMaterial({
        map: createTurntableDeckTexture(),
        color: 0xffffff,
        roughness: 0.52,
        metalness: 0.35,
        envMapIntensity: 0.22
      })
    );
    stageDeck.position.y = 0.10;
    stageDeck.receiveShadow = true;
    turntableGroup.add(stageDeck);

    // Brushed gold chamfer trim ring riding on the rotating upper deck
    const stageGoldRim = new THREE.Mesh(
      new THREE.TorusGeometry(3.05, 0.020, 12, 96),
      new THREE.MeshStandardMaterial({
        color: 0xd4a437,
        roughness: 0.24,
        metalness: 0.92,
        emissive: 0x6c4809,
        emissiveIntensity: 0.42
      })
    );
    stageGoldRim.rotation.x = Math.PI / 2;
    stageGoldRim.position.y = 0.138;
    turntableGroup.add(stageGoldRim);

    // Grounded under-car contact shadow & 4 tire patches mounted ON the rotating stand
    const carContactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.25, 6.05),
      new THREE.MeshBasicMaterial({
        map: createGroundShadowTexture(),
        transparent: true,
        depthWrite: false,
        opacity: 0.96
      })
    );
    carContactShadow.rotation.x = -Math.PI / 2;
    carContactShadow.position.y = TURNTABLE_H + 0.004;
    turntableGroup.add(carContactShadow);

    // Tight, cinematic architectural concrete garage bay (14.4m x 14.4m x 4.2m)
    const wallH = 4.2;
    const wallDist = 7.2;
    const shutterWallMat = new THREE.MeshStandardMaterial({
      map: createConcreteWallTexture(true),
      color: 0xffffff,
      roughness: 0.88,
      metalness: 0.08,
      envMapIntensity: 0.10
    });
    const plainWallMat = new THREE.MeshStandardMaterial({
      map: createConcreteWallTexture(false),
      color: 0xffffff,
      roughness: 0.94,
      metalness: 0.04,
      envMapIntensity: 0.08
    });

    // Back & front hero rolling-shutter walls
    [
      { z: -wallDist, ry: 0, mat: shutterWallMat },
      { z: wallDist, ry: Math.PI, mat: shutterWallMat },
      { x: -wallDist, ry: Math.PI / 2, mat: plainWallMat },
      { x: wallDist, ry: -Math.PI / 2, mat: plainWallMat }
    ].forEach((cfgWall) => {
      const wall = new THREE.Mesh(new THREE.PlaneGeometry(wallDist * 2, wallH), cfgWall.mat);
      wall.position.set(cfgWall.x || 0, wallH * 0.5 - 0.01, cfgWall.z || 0);
      wall.rotation.y = cfgWall.ry;
      wall.receiveShadow = true;
      platformGroup.add(wall);
    });

    // Dark ceiling slab + architectural steel soffit beam + 3 suspended linear LED bars
    const ceilingMat = new THREE.MeshStandardMaterial({ color: 0x0c0e11, roughness: 0.90, metalness: 0.18 });
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(wallDist * 2, wallDist * 2), ceilingMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = wallH;
    platformGroup.add(ceiling);

    const beamMat = new THREE.MeshStandardMaterial({ color: 0x15181d, roughness: 0.68, metalness: 0.45 });
    const ledHousingMat = new THREE.MeshStandardMaterial({ color: 0x14171c, roughness: 0.4, metalness: 0.65 });
    const ledGlowMat = new THREE.MeshBasicMaterial({ color: 0xf4f8ff });

    // Crossbeam header near back & front walls (matches horizontal soffit in reference image 2)
    [-wallDist + 1.2, 0, wallDist - 1.2].forEach((bz) => {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(wallDist * 2, 0.28, 0.34), beamMat);
      beam.position.set(0, wallH - 0.18, bz);
      platformGroup.add(beam);
    });

    // 3 iconic suspended cool-white linear LED light bars running overhead
    [-2.5, 0, 2.5].forEach((lx) => {
      const barY = 3.42;
      const barLen = 4.8;
      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, barLen), ledHousingMat);
      housing.position.set(lx, barY + 0.045, 0);
      platformGroup.add(housing);

      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.02, barLen - 0.08), ledGlowMat);
      strip.position.set(lx, barY, 0);
      platformGroup.add(strip);

      // Twin slender suspension rods to ceiling
      [-barLen * 0.38, barLen * 0.38].forEach((rz) => {
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, wallH - barY, 8), ledHousingMat);
        rod.position.set(lx, barY + (wallH - barY) * 0.5, rz);
        platformGroup.add(rod);
      });
    });

    // Framed Backlit Official RACEX Showroom Poster mounted on ONE concrete side wall (-X)
    {
      const posterGroup = new THREE.Group();
      posterGroup.name = "RACEX_GarageWallPoster";
      posterGroup.position.set(-wallDist + 0.08, 2.28, 0);
      posterGroup.rotation.y = Math.PI / 2;

      const posterW = 6.2;
      const posterH = 2.2;

      // Soft warm-gold backlit halo glowing on the concrete wall behind the frame
      const haloCanvas = document.createElement("canvas");
      haloCanvas.width = 512;
      haloCanvas.height = 256;
      const hCtx = haloCanvas.getContext("2d");
      const hGrad = hCtx.createRadialGradient(256, 128, 70, 256, 128, 256);
      hGrad.addColorStop(0, "rgba(251, 193, 49, 0.34)");
      hGrad.addColorStop(0.55, "rgba(204, 156, 45, 0.14)");
      hGrad.addColorStop(1, "rgba(204, 156, 45, 0)");
      hCtx.fillStyle = hGrad;
      hCtx.fillRect(0, 0, 512, 256);
      const haloTex = new THREE.CanvasTexture(haloCanvas);
      haloTex.colorSpace = THREE.SRGBColorSpace;
      const haloPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(posterW + 2.4, posterH + 1.8),
        new THREE.MeshBasicMaterial({ map: haloTex, transparent: true, depthWrite: false })
      );
      haloPlane.position.z = -0.05;
      posterGroup.add(haloPlane);

      // Matte obsidian outer aluminum frame box
      const frameBox = new THREE.Mesh(
        new THREE.BoxGeometry(posterW + 0.24, posterH + 0.24, 0.08),
        new THREE.MeshStandardMaterial({ color: 0x0f1115, roughness: 0.36, metalness: 0.72 })
      );
      posterGroup.add(frameBox);

      // Hairline burnished-gold inner bezel border
      const bezelMat = new THREE.MeshStandardMaterial({
        color: 0xd4a437,
        roughness: 0.26,
        metalness: 0.9,
        emissive: 0x805a10,
        emissiveIntensity: 0.45
      });
      [
        { w: posterW + 0.06, h: 0.032, x: 0, y: posterH * 0.5 + 0.016 },
        { w: posterW + 0.06, h: 0.032, x: 0, y: -posterH * 0.5 - 0.016 },
        { w: 0.032, h: posterH + 0.06, x: -posterW * 0.5 - 0.016, y: 0 },
        { w: 0.032, h: posterH + 0.06, x: posterW * 0.5 + 0.016, y: 0 }
      ].forEach((b) => {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, 0.025), bezelMat);
        bar.position.set(b.x, b.y, 0.045);
        posterGroup.add(bar);
      });

      // Brushed obsidian-carbon poster backing board
      const backCanvas = document.createElement("canvas");
      backCanvas.width = 512;
      backCanvas.height = 256;
      const bCtx = backCanvas.getContext("2d");
      const bGrad = bCtx.createRadialGradient(256, 128, 18, 256, 128, 320);
      bGrad.addColorStop(0, "#1c1f26");
      bGrad.addColorStop(0.55, "#111318");
      bGrad.addColorStop(1, "#08090c");
      bCtx.fillStyle = bGrad;
      bCtx.fillRect(0, 0, 512, 256);
      // Subtle diagonal architectural carbon sheen
      bCtx.strokeStyle = "rgba(255,255,255,0.028)";
      bCtx.lineWidth = 2;
      for (let i = -256; i < 768; i += 14) {
        bCtx.beginPath();
        bCtx.moveTo(i, 0);
        bCtx.lineTo(i + 256, 256);
        bCtx.stroke();
      }
      const backTex = new THREE.CanvasTexture(backCanvas);
      backTex.colorSpace = THREE.SRGBColorSpace;
      const backing = new THREE.Mesh(
        new THREE.PlaneGeometry(posterW, posterH),
        new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.5, metalness: 0.25 })
      );
      backing.position.z = 0.042;
      posterGroup.add(backing);

      // Official RaceX transparent PNG logo mounted centered cleanly inside the poster frame
      const logoLoader = new THREE.TextureLoader();
      logoLoader.load("/assets/logo/racex-logo.png", (logoTex) => {
        logoTex.colorSpace = THREE.SRGBColorSpace;
        logoTex.anisotropy = 4;
        const img = logoTex.image;
        const aspect = img && img.width && img.height ? img.width / img.height : 4.2;
        const maxW = posterW * 0.86;
        const maxH = posterH * 0.78;
        let lw = maxW;
        let lh = lw / aspect;
        if (lh > maxH) {
          lh = maxH;
          lw = lh * aspect;
        }
        const logoMesh = new THREE.Mesh(
          new THREE.PlaneGeometry(lw, lh),
          new THREE.MeshBasicMaterial({ map: logoTex, transparent: true })
        );
        logoMesh.position.z = 0.056;
        posterGroup.add(logoMesh);
      });

      // Twin slim black architectural picture-light sconces mounted above the frame
      [-posterW * 0.26, posterW * 0.26].forEach((sx) => {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.34), ledHousingMat);
        arm.position.set(sx, posterH * 0.5 + 0.16, 0.15);
        posterGroup.add(arm);

        const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.036, 0.06), ledHousingMat);
        lamp.position.set(sx, posterH * 0.5 + 0.15, 0.32);
        posterGroup.add(lamp);

        const glow = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.015, 0.03), ledGlowMat);
        glow.position.set(sx, posterH * 0.5 + 0.128, 0.32);
        posterGroup.add(glow);
      });

      platformGroup.add(posterGroup);
    }

    // Big Mounted LED Cinema Video Wall on the OPPOSITE side concrete wall (+X)
    // Cycles sequentially through all unique product & service video clips from /assets/videos/
    let cleanupVideoWall = null;
    {
      const SHOWROOM_VIDEO_PLAYLIST = [
        { src: "/assets/videos/android-systems-bg.mp4", label: "ANDROID SYSTEMS" },
        { src: "/assets/videos/led-headlight-bg.mp4", label: "LED HEADLIGHT BULBS" },
        { src: "/assets/videos/led-projectors-bg.mp4", label: "LED PROJECTORS" },
        { src: "/assets/videos/car-glass-films-bg.mp4", label: "CAR GLASS FILMS" },
        { src: "/assets/videos/car-speakers-bg.mp4", label: "CAR SPEAKERS" },
        { src: "/assets/videos/seat-covers-bg.mp4", label: "SEAT COVERS & HEADRESTS" },
        { src: "/assets/videos/car-mats-bg.mp4", label: "CAR MATS" },
        { src: "/assets/videos/steering-accessories-bg.mp4", label: "STEERING ACCESSORIES" },
        { src: "/assets/videos/android-frames-bg.mp4", label: "ANDROID FRAMES" },
        { src: "/assets/videos/horns-bg.mp4", label: "HORNS & ACCESSORIES" }
      ];

      const videoWallGroup = new THREE.Group();
      videoWallGroup.name = "RACEX_GarageVideoWall";
      videoWallGroup.position.set(wallDist - 0.09, 2.34, 0);
      videoWallGroup.rotation.y = -Math.PI / 2;

      const screenW = 6.4;
      const screenH = 2.95;

      // Soft ambient bias glow behind the cinema screen onto the concrete wall
      const wallHaloCanvas = document.createElement("canvas");
      wallHaloCanvas.width = 512;
      wallHaloCanvas.height = 256;
      const whCtx = wallHaloCanvas.getContext("2d");
      const whGrad = whCtx.createRadialGradient(256, 128, 70, 256, 128, 256);
      whGrad.addColorStop(0, "rgba(220, 232, 255, 0.28)");
      whGrad.addColorStop(0.55, "rgba(204, 156, 45, 0.12)");
      whGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
      whCtx.fillStyle = whGrad;
      whCtx.fillRect(0, 0, 512, 256);
      const wallHaloTex = new THREE.CanvasTexture(wallHaloCanvas);
      wallHaloTex.colorSpace = THREE.SRGBColorSpace;
      const wallHalo = new THREE.Mesh(
        new THREE.PlaneGeometry(screenW + 2.8, screenH + 2.0),
        new THREE.MeshBasicMaterial({ map: wallHaloTex, transparent: true, depthWrite: false })
      );
      wallHalo.position.z = -0.06;
      videoWallGroup.add(wallHalo);

      // Matte obsidian slim aluminum cinema chassis + recessed bezel
      const chassis = new THREE.Mesh(
        new THREE.BoxGeometry(screenW + 0.34, screenH + 0.34, 0.12),
        new THREE.MeshStandardMaterial({ color: 0x0c0e12, roughness: 0.34, metalness: 0.78 })
      );
      videoWallGroup.add(chassis);

      // Hairline burnished-gold outer trim matching the opposite RACEX poster
      const trimMat = new THREE.MeshStandardMaterial({
        color: 0xd4a437,
        roughness: 0.26,
        metalness: 0.90,
        emissive: 0x70500e,
        emissiveIntensity: 0.38
      });
      [
        { w: screenW + 0.10, h: 0.032, x: 0, y: screenH * 0.5 + 0.025 },
        { w: screenW + 0.10, h: 0.032, x: 0, y: -screenH * 0.5 - 0.025 },
        { w: 0.032, h: screenH + 0.10, x: -screenW * 0.5 - 0.025, y: 0 },
        { w: 0.032, h: screenH + 0.10, x: screenW * 0.5 + 0.025, y: 0 }
      ].forEach((b) => {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, 0.022), trimMat);
        bar.position.set(b.x, b.y, 0.065);
        videoWallGroup.add(bar);
      });

      // Dark backing panel behind video mesh so aspect-letterboxed videos stay clean black
      const screenBack = new THREE.Mesh(
        new THREE.PlaneGeometry(screenW, screenH),
        new THREE.MeshBasicMaterial({ color: 0x050608 })
      );
      screenBack.position.z = 0.062;
      videoWallGroup.add(screenBack);

      // Caption LED strip beneath the big screen showing current product/service & index
      const capCanvas = document.createElement("canvas");
      capCanvas.width = 1024;
      capCanvas.height = 96;
      const capCtx = capCanvas.getContext("2d");
      const capTex = new THREE.CanvasTexture(capCanvas);
      capTex.colorSpace = THREE.SRGBColorSpace;
      capTex.anisotropy = 4;

      const drawWallCaption = (idx) => {
        const item = SHOWROOM_VIDEO_PLAYLIST[idx];
        capCtx.fillStyle = "#0b0d11";
        capCtx.fillRect(0, 0, 1024, 96);
        capCtx.fillStyle = "#d4a437";
        capCtx.fillRect(0, 0, 1024, 3);
        capCtx.font = "600 22px monospace";
        capCtx.fillStyle = "#d4a437";
        capCtx.textBaseline = "middle";
        capCtx.fillText("NOW PLAYING", 34, 48);
        capCtx.fillStyle = "rgba(255,255,255,0.28)";
        capCtx.fillRect(218, 28, 2, 40);
        capCtx.font = "700 32px sans-serif";
        capCtx.fillStyle = "#f5f7fb";
        capCtx.fillText(item.label, 244, 49);
        const counter = `${String(idx + 1).padStart(2, "0")} / ${String(SHOWROOM_VIDEO_PLAYLIST.length).padStart(2, "0")}`;
        capCtx.font = "700 26px monospace";
        capCtx.fillStyle = "#f0be40";
        const cw = capCtx.measureText(counter).width;
        capCtx.fillText(counter, 1024 - cw - 34, 49);
        capTex.needsUpdate = true;
      };

      const captionBar = new THREE.Mesh(
        new THREE.PlaneGeometry(screenW + 0.16, 0.56),
        new THREE.MeshBasicMaterial({ map: capTex, toneMapped: false })
      );
      captionBar.position.set(0, -screenH * 0.5 - 0.50, 0.068);
      videoWallGroup.add(captionBar);

      // HTML5 Video element feeding sharp unlit VideoTexture (no glare/tone-mapping washout)
      const videoEl = document.createElement("video");
      videoEl.muted = true;
      videoEl.defaultMuted = true;
      videoEl.playsInline = true;
      videoEl.setAttribute("playsinline", "");
      videoEl.setAttribute("muted", "");
      videoEl.crossOrigin = "anonymous";
      videoEl.preload = "auto";
      videoEl.loop = false;

      const videoTex = new THREE.VideoTexture(videoEl);
      videoTex.colorSpace = THREE.SRGBColorSpace;
      videoTex.minFilter = THREE.LinearFilter;
      videoTex.magFilter = THREE.LinearFilter;
      videoTex.wrapS = THREE.ClampToEdgeWrapping;
      videoTex.wrapT = THREE.ClampToEdgeWrapping;
      videoTex.generateMipmaps = false;
      videoTex.anisotropy = 4;

      const videoMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(screenW, screenH),
        new THREE.MeshBasicMaterial({ map: videoTex, toneMapped: false, color: 0xffffff })
      );
      videoMesh.position.z = 0.068;
      videoWallGroup.add(videoMesh);

      let currentIdx = 0;
      let wallDisposed = false;

      // Full-screen "object-fit: cover" UV mapping so every video fills 100% edge-to-edge
      // inside the gold bezel with ZERO black sidebars or shrunken center box.
      const fitVideoAspect = () => {
        if (!videoEl.videoWidth || !videoEl.videoHeight) return;
        const vAspect = videoEl.videoWidth / videoEl.videoHeight;
        const sAspect = screenW / screenH;
        videoMesh.scale.set(1, 1, 1);
        if (vAspect > sAspect) {
          // Video wider than screen -> trim left/right edges evenly
          const rx = sAspect / vAspect;
          videoTex.repeat.set(rx, 1);
          videoTex.offset.set((1 - rx) * 0.5, 0);
        } else {
          // Portrait / taller video -> fill full width & center-crop top/bottom cleanly
          const ry = vAspect / sAspect;
          videoTex.repeat.set(1, ry);
          videoTex.offset.set(0, (1 - ry) * 0.5);
        }
        videoTex.needsUpdate = true;
      };

      const playTrack = (idx) => {
        if (wallDisposed) return;
        currentIdx = (idx + SHOWROOM_VIDEO_PLAYLIST.length) % SHOWROOM_VIDEO_PLAYLIST.length;
        const item = SHOWROOM_VIDEO_PLAYLIST[currentIdx];
        drawWallCaption(currentIdx);
        videoEl.src = item.src;
        videoEl.load();
        const p = videoEl.play();
        if (p && typeof p.catch === "function") p.catch(() => { });
      };

      const onEnded = () => playTrack(currentIdx + 1);
      const onError = () => {
        if (!wallDisposed) setTimeout(() => playTrack(currentIdx + 1), 600);
      };
      const onLoadedMeta = () => fitVideoAspect();
      const resumeOnGesture = () => {
        if (!wallDisposed && videoEl.paused) {
          const p = videoEl.play();
          if (p && typeof p.catch === "function") p.catch(() => { });
        }
      };

      videoEl.addEventListener("ended", onEnded);
      videoEl.addEventListener("error", onError);
      videoEl.addEventListener("loadedmetadata", onLoadedMeta);
      canvas.addEventListener("pointerdown", resumeOnGesture);

      // Start playlist immediately
      playTrack(0);

      cleanupVideoWall = () => {
        wallDisposed = true;
        videoEl.removeEventListener("ended", onEnded);
        videoEl.removeEventListener("error", onError);
        videoEl.removeEventListener("loadedmetadata", onLoadedMeta);
        canvas.removeEventListener("pointerdown", resumeOnGesture);
        videoEl.pause();
        videoEl.removeAttribute("src");
        videoEl.load();
        videoTex.dispose();
        capTex.dispose();
        wallHaloTex.dispose();
      };

      platformGroup.add(videoWallGroup);
    }

    // -------------------------------------------------------------------------
    // 6. Car Root, Exterior GLB + Genuine 3D Cabin GLB Classification
    // -------------------------------------------------------------------------
    const carRoot = new THREE.Group();
    carRoot.position.y = TURNTABLE_H;
    scene.add(carRoot);

    const glbGroup = new THREE.Group();
    carRoot.add(glbGroup);

    const cabinGroup = new THREE.Group();
    cabinGroup.visible = false;
    carRoot.add(cabinGroup);

    const exteriorRaycastTargets = [];
    const exteriorInteriorTargets = [];
    const cabinRaycastTargets = [];
    const hotspotMeshMap = new Map();
    const wheelNodes = [];
    const headlightMeshes = [];
    const windowGlassMats = [];
    const cabinRefs = {
      seatMainMats: [],
      seatStitchMats: [],
      doorArmrestMats: [],
      doorCardPainters: [],
      glassMats: [],
      tweeterGoldMats: [],
      crossoverGoldMats: []
    };
    const doorState = {
      FL: { pivot: null, handleObj: null, open: false, current: 0, target: 0, maxAngle: 0.94 },
      FR: { pivot: null, handleObj: null, open: false, current: 0, target: 0, maxAngle: -0.94 }
    };
    let windowGlassMesh = null;
    let headlightBeamGroup = null;
    let headlightBeamMat = null;

    function toggleDoor(side) {
      const ds = doorState[side];
      if (!ds || !ds.pivot) return;
      ds.open = !ds.open;
      ds.target = ds.open ? ds.maxAngle : 0;
      const pin = pinButtons.get("door-handle-" + side);
      if (pin) {
        pin.classList.toggle("is-selected", ds.open);
        const tag = pin.querySelector(".sr3d-pin-tag");
        if (tag) tag.textContent = ds.open ? "CLOSE DOOR" : "OPEN DOOR";
        pin.setAttribute("aria-label", ds.open ? "Close front door" : "Open front door");
      }
      if (assetNoteText && state.viewMode === "exterior") {
        assetNoteText.textContent = ds.open
          ? "Door Open · Click anywhere inside the cabin to enter 3D CABIN INTERIOR (or click handle to close)"
          : "360° Drag · Click door handle to open · Click inside cabin to enter 3D CABIN INTERIOR";
      }
      updateProjectedPins(true);
    }

    function registerHotspotMesh(mesh, hotspotId, scope) {
      if (!mesh) return;
      mesh.userData.hotspotId = hotspotId;
      if (scope === "interior") cabinRaycastTargets.push(mesh);
      else exteriorRaycastTargets.push(mesh);
      if (!hotspotMeshMap.has(hotspotId)) hotspotMeshMap.set(hotspotId, []);
      hotspotMeshMap.get(hotspotId).push(mesh);
      if (mesh.material && !mesh.userData._origSaved) {
        mesh.userData._origSaved = true;
        mesh.userData._origEmissive = mesh.material.emissive ? mesh.material.emissive.clone() : new THREE.Color(0x000000);
        mesh.userData._origEmissiveIntensity = mesh.material.emissiveIntensity || 0;
      }
    }

    // Headlight cone meshes removed (keep actual glowing LED lenses on the car)
    function buildHeadlightBeams() {
      headlightBeamGroup = new THREE.Group();
      headlightBeamGroup.visible = false;
      headlightBeamMat = null;
      carRoot.add(headlightBeamGroup);
    }
    buildHeadlightBeams();

    // -------------------------------------------------------------------------
    // 7. Apply Live 3D Material Updates (Exterior + Genuine 3D Cabin Upholstery)
    // -------------------------------------------------------------------------
    function apply3DCustomisationUpdates() {
      // Headlights live color temperature
      const hlSel = state.selections["led-headlights"] || {};
      const hlOpt =
        HOTSPOTS.find((h) => h.id === "led-headlights").options.beamStyles.find((b) => b.id === hlSel.beamId) ||
        HOTSPOTS.find((h) => h.id === "led-headlights").options.beamStyles[0];
      if (headlightBeamMat) {
        headlightBeamMat.color.set(hlOpt.color);
        headlightBeamMat.opacity = 0.08 + (hlOpt.intensity - 2.5) * 0.04;
      }
      headlightMeshes.forEach((m) => {
        if (!m.material) return;
        m.material.emissive = new THREE.Color(hlOpt.color);
        m.material.emissiveIntensity = hlOpt.intensity;
      });

      // Car Windows live Ceramic Film VLT tint (Exterior glazing + Interior cabin windows)
      const winSel = state.selections["car-windows"] || {};
      const winOpt =
        HOTSPOTS.find((h) => h.id === "car-windows").options.shades.find((s) => s.id === winSel.shadeId) ||
        HOTSPOTS.find((h) => h.id === "car-windows").options.shades[1];
      const allGlassMats = [];
      if (windowGlassMesh && windowGlassMesh.material) allGlassMats.push(windowGlassMesh.material);
      windowGlassMats.forEach((gm) => {
        if (!allGlassMats.includes(gm)) allGlassMats.push(gm);
      });
      cabinRefs.glassMats.forEach((gm) => allGlassMats.push(gm));
      allGlassMats.forEach((mat) => {
        mat.transparent = true;
        if ("transmission" in mat) mat.transmission = 0;
        mat.opacity = Math.max(0.14, winOpt.opacity);
        mat.depthWrite = false;
        mat.color.set(winOpt.tint);
        mat.roughness = 0.06;
        mat.metalness = 0.15;
        if ("clearcoat" in mat) mat.clearcoat = 1.0;
        mat.envMapIntensity = 1.5;
        mat.needsUpdate = true;
      });

      // Seat Covers live 3D upholstery colour, material roughness & contrast stitching
      const seatSel = state.selections["seat-covers"] || {};
      const colObj = SEAT_COLORS.find((c) => c.id === seatSel.colorId) || SEAT_COLORS[0];
      const matObj = SEAT_MATERIALS.find((m) => m.id === seatSel.materialId) || SEAT_MATERIALS[0];
      const stitchObj = SEAT_STITCHINGS.find((s) => s.id === seatSel.stitchingId) || SEAT_STITCHINGS[0];

      cabinRefs.seatMainMats.forEach((mat) => {
        mat.color.set(colObj.hex);
        mat.roughness = matObj.roughness;
        mat.metalness = 0.0;
        mat.envMapIntensity = 0.55;
        mat.needsUpdate = true;
      });
      cabinRefs.doorArmrestMats.forEach((mat) => {
        mat.color.set(colObj.hex);
        mat.roughness = matObj.roughness;
        mat.needsUpdate = true;
      });
      cabinRefs.doorCardPainters.forEach((paint) => {
        paint(colObj.hex, stitchObj.hex || colObj.hex, matObj.roughness);
      });
      cabinRefs.seatStitchMats.forEach((mat) => {
        mat.color.set(stitchObj.hex || colObj.hex);
        mat.needsUpdate = true;
      });

      // Audio Tweeter trim finish live update on 3D pods
      const twSel = state.selections["silk-dome-tweeters"] || {};
      cabinRefs.tweeterGoldMats.forEach((m) => {
        m.color.set(twSel.finishId === "gunmetal" ? "#545966" : "#d4af37");
        m.needsUpdate = true;
      });
    }

    // -------------------------------------------------------------------------
    // 8. GLTF + Draco Lazy Loader (Exterior + Complete 3D Cabin GLB)
    // -------------------------------------------------------------------------
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath(DRACO_DECODER_PATH);
    const gltfLoader = new GLTFLoader();
    gltfLoader.setDRACOLoader(dracoLoader);

    let modelsLoaded = false;
    let modelsLoading = false;
    let cabinLoaded = false;
    let cabinLoading = false;
    const cabinReadyQueue = [];

    // Parts from the cabin GLB that belong to its outer shell / tall headliner / boot / wider door frames
    // so only seats, dashboard, steering wheel, console & interior speakers render inside exterior car body.
    const CABIN_EXT_SHELL_RE = /Boot_|boot_|Carpaint|CarPaint|_Ext\b|Ext_|Windshild|Winshield|Roof_glass|Roof_cover|Roof_Control|Roof_rear|Roof_contrl|Boot_net|Int_Beige|Hl_Cover|AO_Rubber|AO_Chassis|AO_Carpet_Int|AO_PlasticR_Ex|AO_Plastic_Int|AO_Chorne_Int|AO_Metal_Door|Primeam_|Door_INT|Dooricon|polySurface5788|polySurface5790|polySurface5791|polySurface5792|polySurface2889|polySurface2899|polySurface2908|polySurface2912|polySurface2997|polySurface2999|polySurface3001|polySurface3004|polySurface3010|polySurface3011|polySurface3021|polySurface3027|polySurface3048|polySurface3049|polySurface3095|polySurface3097|polySurface3102|polySurface3103|polySurface3104|polySurface3172|polySurface3173|polySurface3175|polySurface5626|polySurface5627|polySurface5628|polySurface5630|polySurface5632|polySurface5634|polySurface5636|polySurface5638|polySurface5639|polySurface5642|polySurface5643|polySurface5645|Texture_Mesh_215|Interior1_4|Interior1_14|Interior23|Interior36|Interior61|Interior63|Interior66|Interior70|Interior86|Interior28|Interior_Icon|interior_Mesh_193|RACEX_Compact_Cam|RACEX_Front_Dash_Cam|RACEX_Digital_Mirror_Hitbox|Q3_Technology7|Q3_Technology14/;

    function syncCabinPlacement() {
      if (!cabinLoaded) {
        cabinGroup.visible = false;
        return;
      }
      const isInterior = state.viewMode === "interior";
      cabinGroup.visible = true;
      if (isInterior) {
        cabinGroup.scale.set(1, 1, 1);
        cabinGroup.position.set(0, 0, 0);
        cabinGroup.traverse((m) => {
          if (m.isMesh) m.visible = true;
        });
        interiorLight.intensity = 2.6;
        interiorRearLight.intensity = 2.1;
      } else {
        cabinGroup.scale.set(0.88, 0.84, 0.88);
        cabinGroup.position.set(0, 0.08, -0.14);
        cabinGroup.traverse((m) => {
          if (m.isMesh) m.visible = !m.userData.isCabinExtShell;
        });
        interiorLight.intensity = 2.8;
        interiorRearLight.intensity = 2.2;
      }
    }

    function processCabinGLB(gltf) {
      const cabin = gltf.scene;
      cabin.traverse((obj) => {
        if (!obj.isMesh) return;
        const name = obj.name || "";
        const matName = (obj.material && obj.material.name) || "";
        obj.userData.isCabinExtShell = CABIN_EXT_SHELL_RE.test(name + " " + matName);
        if (!obj.userData.isCabinExtShell && !matName.startsWith("D_glass") && !name.includes("Windshild") && !name.includes("Roof_glass")) {
          obj.userData.enterCabinOnClick = true;
          exteriorInteriorTargets.push(obj);
        }

        if (obj.material) {
          ["map", "normalMap", "roughnessMap", "metalnessMap"].forEach((k) => {
            if (obj.material[k]) obj.material[k].anisotropy = 2;
          });
        }

        // Seat upholstery & contrast stitching (clone mats so hover highlight/updates stay isolated)
        if (matName.startsWith("AO_Leather_Seats") || name.includes("Seat_Soft_Leather")) {
          obj.material = obj.material.clone();
          cabinRefs.seatMainMats.push(obj.material);
          registerHotspotMesh(obj, "seat-covers", "interior");
          return;
        }
        if (matName.startsWith("Stich") || name.includes("Seat_Stich")) {
          obj.material = obj.material.clone();
          cabinRefs.seatStitchMats.push(obj.material);
          registerHotspotMesh(obj, "seat-covers", "interior");
          return;
        }
        if (name.includes("Seat_Plastic") || name.includes("Seat_Belt") || name.includes("Seat_Carpet") || name.includes("Seat_Chrome")) {
          registerHotspotMesh(obj, "seat-covers", "interior");
          return;
        }

        // Glass windows inside cabin (shared Ceramic Film tinting)
        if (matName.startsWith("D_glass") || name.includes("Windshild") || name.includes("Roof_glass")) {
          obj.material = obj.material.clone();
          obj.material.side = THREE.DoubleSide;
          cabinRefs.glassMats.push(obj.material);
          registerHotspotMesh(obj, "car-windows", "interior");
          return;
        }

        // RACEX split digital displays & custom accessory mounts
        if (name.startsWith("RACEX_Infotainment_Screen")) {
          obj.material = obj.material.clone();
          registerHotspotMesh(obj, "android-infotainment", "interior");
          return;
        }
        if (name.startsWith("RACEX_Digital_Cluster")) {
          obj.material = obj.material.clone();
          registerHotspotMesh(obj, "digital-cluster", "interior");
          return;
        }
        if (name.startsWith("RACEX_Digital_Mirror_Hitbox")) {
          obj.material = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.0, depthWrite: false });
          registerHotspotMesh(obj, "digital-mirror", "interior");
          return;
        }
        if (name.startsWith("RACEX_Tweeters")) {
          if (name.includes("Gold") && obj.material) {
            obj.material = obj.material.clone();
            cabinRefs.tweeterGoldMats.push(obj.material);
          }
          registerHotspotMesh(obj, "silk-dome-tweeters", "interior");
          return;
        }
        if (name.startsWith("RACEX_Crossover_3Way")) {
          if (obj.material) obj.material = obj.material.clone();
          registerHotspotMesh(obj, "crossover-3way", "interior");
          return;
        }
        if (name.startsWith("RACEX_Front_Dash_Cam")) {
          if (obj.material) obj.material = obj.material.clone();
          registerHotspotMesh(obj, "front-dash-cam", "interior");
          return;
        }
        if (name.startsWith("RACEX_Compact_Cam")) {
          if (obj.material) obj.material = obj.material.clone();
          registerHotspotMesh(obj, "compact-cam", "interior");
          return;
        }

        // OEM door speaker grilles -> Woofers, Upper Door Panels -> Midrange Speakers
        if (name.includes("Door_Seat_Speaker")) {
          obj.material = obj.material.clone();
          registerHotspotMesh(obj, "woofers", "interior");
          return;
        }
        if (name.includes("Door_Brown_seat_metrial") || name.includes("Door_Soft_Black_Pattern")) {
          obj.material = obj.material.clone();
          registerHotspotMesh(obj, "midrange-speakers", "interior");
          return;
        }

        // Selectable dashboard / console / steering focus when clicked directly
        if (
          name.includes("Dash_Board") ||
          name.includes("Staring") ||
          name.includes("Consol") ||
          name.includes("Soft_leather")
        ) {
          obj.userData.cockpitSelect = name.includes("Consol") ? "crossover-3way" : "android-infotainment";
          cabinRaycastTargets.push(obj);
        }
      });

      cabinGroup.add(cabin);
    }

    function processExteriorGLB(gltf) {
      const model = gltf.scene;
      model.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(model);
      const center = box.getCenter(new THREE.Vector3());
      model.position.set(-center.x, -box.min.y + 0.01, -center.z);
      model.updateMatrixWorld(true);

      // Record exact centered vehicle bounding box for responsive mobile camera framing
      const centeredBox = new THREE.Box3().setFromObject(model);
      centeredBox.getSize(exteriorBounds.size);
      centeredBox.getCenter(exteriorBounds.center);
      exteriorBounds.ready = true;

      const seenWheels = new Set();
      model.traverse((obj) => {
        if (
          obj.isMesh &&
          !seenWheels.has(obj) &&
          obj.name &&
          (/^(Tire|esr cs1 gloss black)/i.test(obj.name) ||
            /^(Object_144|Object_146|Object_147|Object_149|Object_151|Object_152|Object_154|Object_156|Object_157|Object_159|Object_161|Object_162)$/i.test(obj.name))
        ) {
          seenWheels.add(obj);
          const gBox = obj.geometry ? (obj.geometry.computeBoundingBox(), obj.geometry.boundingBox) : null;
          let axis = "z";
          if (gBox) {
            const s = gBox.getSize(new THREE.Vector3());
            axis = s.x <= s.y && s.x <= s.z ? "x" : s.y <= s.z ? "y" : "z";
          }
          wheelNodes.push({ obj, axis });
        }

        if (obj.name === "RACEX_Door_FL") doorState.FL.pivot = obj;
        if (obj.name === "RACEX_Door_FR") doorState.FR.pivot = obj;

        if (!obj.isMesh) return;
        const matName = (obj.material && obj.material.name) || "";
        const nodeName = obj.name || "";

        if (nodeName.includes("InnerCard") && obj.material) {
          obj.material.side = THREE.DoubleSide;
        }

        // Remove BMW emblem cap geometry completely (no raised roundel disc on hood/trunk)
        if (
          nodeName === "Object_138" ||
          nodeName === "Object_25" ||
          matName === "MAT_Unbranded_Cap" ||
          /bmwlogo|m5_023/i.test(nodeName) ||
          (obj.parent && /bmwlogo|m5_023/i.test(obj.parent.name || "")) ||
          (obj.parent && obj.parent.parent && /bmwlogo|m5_023/i.test(obj.parent.parent.name || ""))
        ) {
          obj.visible = false;
          obj.castShadow = false;
          return;
        }

        // Front door handles (left & right) -> click to smoothly open/close front doors
        if (nodeName === "RACEX_DoorFL_Object_60" || nodeName === "RACEX_DoorFR_Object_60") {
          const side = nodeName.includes("FL") ? "FL" : "FR";
          doorState[side].handleObj = obj;
          obj.userData.doorHandle = side;
          exteriorRaycastTargets.push(obj);
          return;
        }

        // Cap anisotropy & disable slow transmission pass on ALL exterior glass/lenses
        if (obj.material) {
          ["map", "normalMap", "roughnessMap", "metalnessMap"].forEach((k) => {
            if (obj.material[k]) obj.material[k].anisotropy = 2;
          });
          if ("transmission" in obj.material && obj.material.transmission > 0) {
            obj.material.transmission = 0;
            obj.material.transparent = true;
            obj.material.opacity = Math.max(0.32, obj.material.opacity || 0.38);
            obj.material.roughness = 0.08;
            obj.material.envMapIntensity = 1.5;
          }
        }

        // Cast shadows only from main body & tires (skip intricate rim spokes for fast shadow pass)
        const isRimSpokes = /^(Object_146|Object_147|Object_151|Object_152|Object_156|Object_157|Object_161|Object_162)$/.test(nodeName);
        obj.castShadow = !isRimSpokes && nodeName !== "Object_93" && !nodeName.includes("Object_93");
        obj.receiveShadow = true;

        if (nodeName === "Object_93" || nodeName.endsWith("_Object_93") || matName === "TEX.017") {
          if (nodeName === "Object_93") windowGlassMesh = obj;
          obj.renderOrder = 4;
          if (obj.material) {
            obj.material.depthWrite = false;
            windowGlassMats.push(obj.material);
          }
          registerHotspotMesh(obj, "car-windows", "exterior");
          return;
        }

        if (
          nodeName === "Object_78" ||
          nodeName === "Object_120" ||
          matName === "TEX.013" ||
          matName === "TEX.025"
        ) {
          headlightMeshes.push(obj);
          registerHotspotMesh(obj, "led-headlights", "exterior");
          return;
        }
      });

      const hlLensMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.0, depthWrite: false });
      [-0.68, 0.68].forEach((hx) => {
        const hlHit = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.36), hlLensMat);
        hlHit.position.set(hx, 0.72, 2.20);
        registerHotspotMesh(hlHit, "led-headlights", "exterior");
        glbGroup.add(hlHit);
      });

      // Attach invisible generous hitboxes to both front door handles so clicking the handle spot is effortless
      ["FL", "FR"].forEach((side) => {
        const ds = doorState[side];
        if (!ds.pivot || !ds.handleObj) return;
        const hBox = new THREE.Box3().setFromObject(ds.handleObj);
        const hCenterWorld = hBox.getCenter(new THREE.Vector3());
        const localPos = ds.pivot.worldToLocal(hCenterWorld.clone());
        ds.handleLocalAnchor = localPos.clone();
        const hit = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.32), hlLensMat);
        hit.position.copy(localPos);
        hit.userData.doorHandle = side;
        ds.pivot.add(hit);
        exteriorRaycastTargets.push(hit);
      });

      glbGroup.add(model);

      // Build sculpted dark cabin floor pan, 7D quilted mats, center tunnel & door sills
      // so opening the exterior front doors never exposes the bare showroom deck beneath.
      buildExteriorCabinFloor(centeredBox);
    }

    function createCarpetFloorTexture() {
      const c = document.createElement("canvas");
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext("2d");
      // Deep OEM jet-black molded automotive carpet base (matches reference interior)
      ctx.fillStyle = "#090a0c";
      ctx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 3200; i++) {
        const x = (i * 73) % 256;
        const y = (i * 151) % 256;
        const v = 11 + (i % 10);
        ctx.fillStyle = `rgb(${v},${v},${v + 2})`;
        ctx.fillRect(x, y, 2, 2);
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(5, 5);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    }

    function createOemMatTexture() {
      const c = document.createElement("canvas");
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext("2d");
      // Matte obsidian 3D custom-fit floor tray with subtle sculpted channels & raised lip
      ctx.fillStyle = "#0e0f12";
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = "rgba(38, 41, 48, 0.72)";
      ctx.lineWidth = 4;
      ctx.strokeRect(8, 8, 240, 240);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.04)";
      ctx.lineWidth = 2;
      for (let y = 38; y < 224; y += 26) {
        ctx.beginPath();
        ctx.moveTo(28, y);
        ctx.lineTo(228, y);
        ctx.stroke();
      }
      // Subtle OEM heel pad block texture
      ctx.fillStyle = "#121418";
      ctx.fillRect(58, 148, 140, 62);
      ctx.strokeStyle = "rgba(60, 64, 72, 0.45)";
      ctx.lineWidth = 2;
      ctx.strokeRect(58, 148, 140, 62);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    }

    function buildExteriorCabinFloor(carBox) {
      const existing = glbGroup.getObjectByName("RACEX_CabinFloorPan");
      if (existing) glbGroup.remove(existing);
      cabinRefs.doorArmrestMats.length = 0;

      const floorGroup = new THREE.Group();
      floorGroup.name = "RACEX_CabinFloorPan";

      const carW = carBox.max.x - carBox.min.x;
      const carL = carBox.max.z - carBox.min.z;

      // Measure closed front door opening so the floor basement sits flush inside the rocker sill
      let floorY = carBox.min.y + 0.19;
      let floorWidth = Math.min(carW * 0.74, 1.46);
      let floorMinZ = -carL * 0.24;
      let floorMaxZ = carL * 0.26;
      let doorMaxY = floorY + 0.85;
      const refDoor = doorState.FL.pivot || doorState.FR.pivot;
      if (refDoor) {
        const dBox = new THREE.Box3().setFromObject(refDoor);
        if (!dBox.isEmpty()) {
          floorY = Math.max(carBox.min.y + 0.155, Math.min(dBox.min.y + 0.04, carBox.min.y + 0.26));
          floorMinZ = Math.min(dBox.min.z - 0.68, -carL * 0.22);
          floorMaxZ = Math.max(dBox.max.z + 0.18, carL * 0.24);
          doorMaxY = dBox.max.y;
          const halfSpan = Math.max(Math.abs(dBox.min.x), Math.abs(dBox.max.x));
          if (halfSpan > 0.55) floorWidth = Math.min(carW * 0.76, halfSpan * 1.90);
        }
      }

      const floorLen = Math.max(1.90, floorMaxZ - floorMinZ);
      const floorCenterZ = (floorMinZ + floorMaxZ) * 0.5;
      const frontFootZ = floorMaxZ - 0.42;

      const carpetMat = new THREE.MeshStandardMaterial({
        map: createCarpetFloorTexture(),
        color: 0xffffff,
        roughness: 0.96,
        metalness: 0.02,
        side: THREE.DoubleSide
      });

      const oemTrayMat = new THREE.MeshStandardMaterial({
        map: createOemMatTexture(),
        color: 0xffffff,
        roughness: 0.86,
        metalness: 0.06
      });

      const sealRubberMat = new THREE.MeshStandardMaterial({
        color: 0x0b0c0e,
        roughness: 0.88,
        metalness: 0.08
      });

      const sillTrimMat = new THREE.MeshStandardMaterial({
        color: 0x15171b,
        roughness: 0.48,
        metalness: 0.55
      });

      const seatBaseMat = new THREE.MeshStandardMaterial({
        color: 0x101114,
        roughness: 0.72,
        metalness: 0.22
      });

      const satinMetalMat = new THREE.MeshStandardMaterial({
        color: 0x8f959e,
        roughness: 0.34,
        metalness: 0.82
      });

      const seatSel = state.selections["seat-covers"] || {};
      const seatColObj = SEAT_COLORS.find((c) => c.id === seatSel.colorId) || SEAT_COLORS[2];
      const armrestMat = new THREE.MeshStandardMaterial({
        color: seatColObj.hex,
        roughness: 0.54,
        metalness: 0.0
      });
      cabinRefs.doorArmrestMats.push(armrestMat);

      const markClickable = (mesh) => {
        mesh.receiveShadow = true;
        mesh.userData.enterCabinOnClick = true;
        exteriorInteriorTargets.push(mesh);
        return mesh;
      };

      // 1. Solid deep jet-black molded cabin floor pan + undertray seal
      const pan = markClickable(
        new THREE.Mesh(new THREE.BoxGeometry(floorWidth, 0.06, floorLen), carpetMat)
      );
      pan.position.set(0, floorY - 0.03, floorCenterZ);
      floorGroup.add(pan);

      // 2. Sculpted center transmission tunnel running between front footwells into console
      const tunnel = markClickable(
        new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, floorLen * 0.94), carpetMat)
      );
      tunnel.position.set(0, floorY + 0.075, floorCenterZ + 0.04);
      floorGroup.add(tunnel);

      // Satin-silver console edge trim strips hinting at the reference dashboard side cheeks
      [-0.145, 0.145].forEach((tx) => {
        const cheek = markClickable(
          new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.24, 0.032), satinMetalMat)
        );
        cheek.position.set(tx, floorY + 0.26, floorMaxZ - 0.26);
        cheek.rotation.x = -0.34;
        floorGroup.add(cheek);
      });

      // 3. Recessed OEM 3D custom-fit mats, sloped toe-board ramps, door-sill seals & seat bases
      const footMatW = (floorWidth - 0.34) * 0.45;
      const footMatL = Math.min(0.64, floorLen * 0.32);
      const seatZ = floorCenterZ + 0.02;
      [-1, 1].forEach((side) => {
        const laneX = side * (0.17 + footMatW * 0.5);

        // Matte black 3D rubber floor mat with slight molded lip
        const tray = markClickable(
          new THREE.Mesh(new THREE.BoxGeometry(footMatW, 0.014, footMatL), oemTrayMat)
        );
        tray.position.set(laneX, floorY + 0.008, frontFootZ);
        floorGroup.add(tray);

        // Sloped front toe-board carpet ramp rising cleanly up beneath the dashboard
        const ramp = markClickable(
          new THREE.Mesh(new THREE.BoxGeometry(footMatW + 0.08, 0.04, 0.42), carpetMat)
        );
        ramp.position.set(laneX, floorY + 0.105, floorMaxZ - 0.12);
        ramp.rotation.x = -0.58;
        floorGroup.add(ramp);

        // Outer raised door-sill rocker lip + weatherstrip rubber seal
        const sillX = side * (floorWidth * 0.5 - 0.035);
        const sillStep = markClickable(
          new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.036, floorLen * 0.88), sillTrimMat)
        );
        sillStep.position.set(sillX, floorY + 0.018, floorCenterZ);
        floorGroup.add(sillStep);

        const weatherStrip = markClickable(
          new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.026, floorLen * 0.84), sealRubberMat)
        );
        weatherStrip.position.set(sillX - side * 0.036, floorY + 0.038, floorCenterZ);
        floorGroup.add(weatherStrip);

        // Lower A-pillar & B-pillar inner kick panels closing the vertical edges of the doorway
        const kickH = Math.min(0.46, Math.max(0.32, (doorMaxY - floorY) * 0.42));
        const aKick = markClickable(
          new THREE.Mesh(new THREE.BoxGeometry(0.055, kickH, 0.22), sealRubberMat)
        );
        aKick.position.set(sillX - side * 0.01, floorY + kickH * 0.5, floorMaxZ - 0.14);
        floorGroup.add(aKick);

        const bKick = markClickable(
          new THREE.Mesh(new THREE.BoxGeometry(0.055, kickH * 0.9, 0.12), sealRubberMat)
        );
        bKick.position.set(sillX - side * 0.01, floorY + kickH * 0.45, floorCenterZ - 0.34);
        floorGroup.add(bKick);

        // Solid dark front seat pedestal base, twin rails & outer power-seat valance
        const seatPlinth = markClickable(
          new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.15, 0.44), seatBaseMat)
        );
        seatPlinth.position.set(laneX, floorY + 0.075, seatZ);
        floorGroup.add(seatPlinth);

        [-0.17, 0.17].forEach((rOff) => {
          const rail = markClickable(
            new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.028, 0.56), sillTrimMat)
          );
          rail.position.set(laneX + rOff, floorY + 0.014, seatZ + 0.02);
          floorGroup.add(rail);
        });

        // Subtle power-seat switch toggles on the outer cushion valance (matches reference photo)
        [-0.08, -0.02, 0.05].forEach((sz, idx) => {
          const sw = markClickable(
            new THREE.Mesh(new THREE.BoxGeometry(0.012, idx === 0 ? 0.026 : 0.016, 0.032), satinMetalMat)
          );
          sw.position.set(laneX + side * 0.236, floorY + 0.135, seatZ + sz + 0.05);
          floorGroup.add(sw);
        });
      });

      // Driver-side brake, accelerator & dead pedal footrest hint (left side in LHD / right in RHD)
      const pedalX = -0.36;
      [
        { dx: -0.08, w: 0.085, h: 0.065 },
        { dx: 0.04, w: 0.055, h: 0.11 }
      ].forEach((p) => {
        const pedal = markClickable(
          new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, 0.016), satinMetalMat)
        );
        pedal.position.set(pedalX + p.dx, floorY + 0.15, floorMaxZ - 0.14);
        pedal.rotation.x = -0.58;
        floorGroup.add(pedal);
      });

      // 4. Full-height front firewall bulkhead, upper cowl apron, A-pillar side cheeks & under-dash baffle
      //    Strictly tucked INSIDE the cabin body AND hidden automatically whenever both front doors
      //    are closed — so the exterior car always stays 100% clean, plain, and factory-normal.
      const firewallGroup = new THREE.Group();
      firewallGroup.name = "RACEX_FirewallSeal";
      firewallGroup.visible = false;

      const firewallMat = new THREE.MeshStandardMaterial({
        color: 0x0c0d10,
        roughness: 0.94,
        metalness: 0.04,
        side: THREE.DoubleSide
      });

      const firewallH = Math.min(0.68, Math.max(0.56, (doorMaxY - floorY) * 0.58));
      const firewallW = floorWidth * 0.92;
      const firewallZ = floorMaxZ - 0.10;

      // Full-height front firewall strictly inside the fenders & below hood line
      const firewall = markClickable(
        new THREE.Mesh(new THREE.BoxGeometry(firewallW, firewallH, 0.06), firewallMat)
      );
      firewall.position.set(0, floorY + firewallH * 0.5 - 0.01, firewallZ);
      firewallGroup.add(firewall);

      // Sloped upper cowl shelf tucked cleanly under the dashboard top edge
      const cowlApron = markClickable(
        new THREE.Mesh(new THREE.BoxGeometry(firewallW * 0.96, 0.04, 0.36), firewallMat)
      );
      cowlApron.position.set(0, floorY + firewallH - 0.06, firewallZ - 0.16);
      cowlApron.rotation.x = 0.12;
      firewallGroup.add(cowlApron);

      // Solid under-dash footwell baffle closing the gap beneath steering column & glovebox
      const underDashBaffle = markClickable(
        new THREE.Mesh(new THREE.BoxGeometry(firewallW * 0.94, 0.05, 0.38), firewallMat)
      );
      underDashBaffle.position.set(0, floorY + firewallH * 0.56, firewallZ - 0.18);
      underDashBaffle.rotation.x = -0.16;
      firewallGroup.add(underDashBaffle);

      // Left & right inner A-pillar / dash side cheeks strictly inside the door jamb
      [-1, 1].forEach((side) => {
        const cheek = markClickable(
          new THREE.Mesh(new THREE.BoxGeometry(0.10, firewallH * 0.90, 0.38), firewallMat)
        );
        cheek.position.set(side * (floorWidth * 0.43), floorY + firewallH * 0.44, firewallZ - 0.18);
        firewallGroup.add(cheek);

        const endCap = markClickable(
          new THREE.Mesh(new THREE.BoxGeometry(0.04, firewallH * 0.48, 0.28), sealRubberMat)
        );
        endCap.position.set(side * (floorWidth * 0.44), floorY + firewallH * 0.62, firewallZ - 0.24);
        firewallGroup.add(endCap);
      });

      floorGroup.add(firewallGroup);

      const rearWall = markClickable(
        new THREE.Mesh(new THREE.BoxGeometry(floorWidth * 0.92, 0.26, 0.05), carpetMat)
      );
      rearWall.position.set(0, floorY + 0.13, floorMinZ + 0.04);
      floorGroup.add(rearWall);

      glbGroup.add(floorGroup);

      // 5. Replace plain dark InnerCard texture on FL & FR doors with a bespoke
      //    high-resolution PBR luxury door panel (inspired by reference image 1,
      //    upgraded with diamond quilting, brushed gold accent strip, piano-black
      //    grab handle, chrome latch, window switches & metallic speaker grille).
      buildPremiumDoorCards();
    }

    function roundedRectPath(ctx, x, y, w, h, r) {
      const rr = Math.min(r, w * 0.5, h * 0.5);
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + w, y, x + w, y + h, rr);
      ctx.arcTo(x + w, y + h, x, y + h, rr);
      ctx.arcTo(x, y + h, x, y, rr);
      ctx.arcTo(x, y, x + w, y, rr);
      ctx.closePath();
    }

    function drawPremiumDoorPanelCanvas(ctx, bumpCtx, W, H, leatherHex, stitchHex) {
      const shadeHex = (hex, amt) => {
        const n = parseInt(String(hex || "#94562e").replace("#", ""), 16);
        const r = Math.min(255, Math.max(0, ((n >> 16) & 255) + amt));
        const g = Math.min(255, Math.max(0, ((n >> 8) & 255) + amt));
        const b = Math.min(255, Math.max(0, (n & 255) + amt));
        return `rgb(${r},${g},${b})`;
      };

      // --- 1. Obsidian Soft-Touch Base Shell + Pebbled Leatherette Grain ---
      const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
      bgGrad.addColorStop(0, "#1c1e23");
      bgGrad.addColorStop(0.16, "#14161a");
      bgGrad.addColorStop(0.65, "#111317");
      bgGrad.addColorStop(1, "#0b0c0f");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      bumpCtx.fillStyle = "#505050";
      bumpCtx.fillRect(0, 0, W, H);

      // Soft-touch upper shoulder bolster sheen (near beltline)
      const topSheen = ctx.createLinearGradient(0, 0, 0, H * 0.19);
      topSheen.addColorStop(0, "rgba(255,255,255,0.08)");
      topSheen.addColorStop(0.45, "rgba(255,255,255,0.025)");
      topSheen.addColorStop(1, "rgba(0,0,0,0.35)");
      ctx.fillStyle = topSheen;
      ctx.fillRect(0, 0, W, H * 0.19);

      // Fine leatherette micro-grain across entire panel
      for (let i = 0; i < 6500; i++) {
        const gx = (i * 137) % W;
        const gy = (i * 251) % H;
        ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.022)" : "rgba(0,0,0,0.045)";
        ctx.fillRect(gx, gy, 2, 2);
      }

      // --- 2. Sculpted Two-Tone Luxury Leather Insert Panel ---
      // Coordinates: x=0 rear latch side -> x=W front hinge/mirror side
      const drawInsertPath = (target) => {
        target.beginPath();
        target.moveTo(W * 0.08, H * 0.24);
        target.quadraticCurveTo(W * 0.36, H * 0.19, W * 0.66, H * 0.22);
        target.quadraticCurveTo(W * 0.72, H * 0.225, W * 0.73, H * 0.30);
        target.quadraticCurveTo(W * 0.72, H * 0.45, W * 0.59, H * 0.535);
        target.quadraticCurveTo(W * 0.36, H * 0.565, W * 0.10, H * 0.51);
        target.quadraticCurveTo(W * 0.055, H * 0.49, W * 0.055, H * 0.38);
        target.quadraticCurveTo(W * 0.055, H * 0.26, W * 0.08, H * 0.24);
        target.closePath();
      };

      // Outer recessed seam shadow
      ctx.save();
      drawInsertPath(ctx);
      ctx.lineWidth = 18;
      ctx.strokeStyle = "rgba(0,0,0,0.72)";
      ctx.stroke();

      // Leather cushion gradient (3D pillowed contour)
      const insGrad = ctx.createLinearGradient(0, H * 0.20, 0, H * 0.56);
      insGrad.addColorStop(0, shadeHex(leatherHex, 26));
      insGrad.addColorStop(0.38, leatherHex);
      insGrad.addColorStop(0.56, shadeHex(leatherHex, -20));
      insGrad.addColorStop(0.68, shadeHex(leatherHex, 22));
      insGrad.addColorStop(1, shadeHex(leatherHex, -34));
      ctx.fillStyle = insGrad;
      ctx.fill();

      // Clip inside leather insert for diamond quilting & horizontal armrest crease
      ctx.clip();
      ctx.strokeStyle = "rgba(0,0,0,0.18)";
      ctx.lineWidth = 2;
      const qStep = 44;
      for (let i = -H; i < W + H; i += qStep) {
        ctx.beginPath();
        ctx.moveTo(i, H * 0.16);
        ctx.lineTo(i + H * 0.42, H * 0.60);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(i + H * 0.42, H * 0.16);
        ctx.lineTo(i, H * 0.60);
        ctx.stroke();
      }
      // Subtle diamond stitching highlights
      ctx.setLineDash([4, 6]);
      ctx.strokeStyle = "rgba(255,244,218,0.16)";
      ctx.lineWidth = 1.4;
      for (let i = -H; i < W + H; i += qStep) {
        ctx.beginPath();
        ctx.moveTo(i + 1, H * 0.16);
        ctx.lineTo(i + 1 + H * 0.42, H * 0.60);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // Soft pillowed armrest horizontal shadow crease
      const armCrease = ctx.createLinearGradient(0, H * 0.39, 0, H * 0.47);
      armCrease.addColorStop(0, "rgba(0,0,0,0.0)");
      armCrease.addColorStop(0.42, "rgba(0,0,0,0.34)");
      armCrease.addColorStop(0.60, "rgba(255,255,255,0.16)");
      armCrease.addColorStop(1, "rgba(0,0,0,0.0)");
      ctx.fillStyle = armCrease;
      ctx.fillRect(0, H * 0.39, W, H * 0.08);
      ctx.restore();

      // Double-stitch luxury border around the leather insert
      ctx.save();
      drawInsertPath(ctx);
      ctx.setLineDash([7, 5]);
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = stitchHex || "#e6c373";
      ctx.globalAlpha = 0.72;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Raise insert height in bump map
      bumpCtx.save();
      drawInsertPath(bumpCtx);
      bumpCtx.fillStyle = "#b8b8b8";
      bumpCtx.fill();
      bumpCtx.lineWidth = 10;
      bumpCtx.strokeStyle = "#202020";
      bumpCtx.stroke();
      bumpCtx.restore();

      // --- 3. Brushed Champagne-Gold Accent & Ambient Light Strip (Upper Seam) ---
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(W * 0.085, H * 0.228);
      ctx.quadraticCurveTo(W * 0.37, H * 0.178, W * 0.675, H * 0.212);
      const trimGrad = ctx.createLinearGradient(W * 0.08, 0, W * 0.68, 0);
      trimGrad.addColorStop(0, "#755516");
      trimGrad.addColorStop(0.32, "#e0b64e");
      trimGrad.addColorStop(0.65, "#f7d46c");
      trimGrad.addColorStop(1, "#8c671d");
      ctx.strokeStyle = trimGrad;
      ctx.lineWidth = 5;
      ctx.stroke();
      // Faint warm ambient glow right underneath the brushed strip
      ctx.strokeStyle = "rgba(251,193,49,0.22)";
      ctx.lineWidth = 14;
      ctx.stroke();
      ctx.restore();

      // --- 4. Recessed Door Handle Pocket & Brushed Chrome Lever ---
      ctx.save();
      roundedRectPath(ctx, W * 0.43, H * 0.275, W * 0.155, H * 0.082, 18);
      ctx.fillStyle = "#0a0b0e";
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#2a2d35";
      ctx.stroke();

      // Inner deep recess shadow
      roundedRectPath(ctx, W * 0.445, H * 0.289, W * 0.125, H * 0.054, 12);
      ctx.fillStyle = "#050608";
      ctx.fill();

      // Satin-chrome release lever inside pocket
      const levGrad = ctx.createLinearGradient(0, H * 0.296, 0, H * 0.336);
      levGrad.addColorStop(0, "#d7dce4");
      levGrad.addColorStop(0.5, "#8f96a2");
      levGrad.addColorStop(1, "#4c515c");
      roundedRectPath(ctx, W * 0.452, H * 0.298, W * 0.098, H * 0.036, 9);
      ctx.fillStyle = levGrad;
      ctx.fill();

      // Lock indicator dot
      ctx.fillStyle = "#c99a2e";
      ctx.beginPath();
      ctx.arc(W * 0.562, H * 0.316, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      bumpCtx.save();
      roundedRectPath(bumpCtx, W * 0.43, H * 0.275, W * 0.155, H * 0.082, 18);
      bumpCtx.fillStyle = "#121212";
      bumpCtx.fill();
      bumpCtx.restore();

      // --- 5. Recessed Window Switch Pod (Armrest Shelf) ---
      ctx.save();
      roundedRectPath(ctx, W * 0.34, H * 0.415, W * 0.175, H * 0.044, 10);
      ctx.fillStyle = "#0d0f13";
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "#525864";
      ctx.stroke();

      // 4 crisp window rocker switches with subtle warm-gold backlit slits
      for (let s = 0; s < 4; s++) {
        const sx = W * (0.358 + s * 0.036);
        roundedRectPath(ctx, sx, H * 0.424, W * 0.025, H * 0.025, 4);
        ctx.fillStyle = "#1c1f26";
        ctx.fill();
        ctx.fillStyle = "rgba(240,196,88,0.8)";
        ctx.fillRect(sx + 5, H * 0.433, W * 0.025 - 10, 2.5);
      }
      ctx.restore();

      // --- 6. Sculpted Piano-Black Diagonal Grab Handle (Iconic Ref Image 1 Curve) ---
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(W * 0.46, H * 0.56);
      ctx.quadraticCurveTo(W * 0.57, H * 0.545, W * 0.615, H * 0.455);
      ctx.lineTo(W * 0.70, H * 0.285);
      // Soft drop shadow on door card
      ctx.strokeStyle = "rgba(0,0,0,0.65)";
      ctx.lineWidth = 42;
      ctx.stroke();
      // Gloss piano-black grip body
      ctx.strokeStyle = "#121419";
      ctx.lineWidth = 30;
      ctx.stroke();
      // Satin gunmetal highlight spine
      ctx.strokeStyle = "rgba(215,220,232,0.28)";
      ctx.lineWidth = 8;
      ctx.stroke();
      // Hairline brushed gold edge reflection
      ctx.strokeStyle = "rgba(218,176,72,0.34)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      bumpCtx.save();
      bumpCtx.lineCap = "round";
      bumpCtx.beginPath();
      bumpCtx.moveTo(W * 0.46, H * 0.56);
      bumpCtx.quadraticCurveTo(W * 0.57, H * 0.545, W * 0.615, H * 0.455);
      bumpCtx.lineTo(W * 0.70, H * 0.285);
      bumpCtx.strokeStyle = "#f0f0f0";
      bumpCtx.lineWidth = 30;
      bumpCtx.stroke();
      bumpCtx.restore();

      // --- 7. Lower Recessed Map & Bottle Pocket ---
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(W * 0.14, H * 0.63);
      ctx.lineTo(W * 0.57, H * 0.60);
      ctx.quadraticCurveTo(W * 0.66, H * 0.60, W * 0.67, H * 0.74);
      ctx.lineTo(W * 0.66, H * 0.80);
      ctx.lineTo(W * 0.17, H * 0.81);
      ctx.quadraticCurveTo(W * 0.12, H * 0.78, W * 0.14, H * 0.63);
      ctx.closePath();
      const pktGrad = ctx.createLinearGradient(0, H * 0.60, 0, H * 0.82);
      pktGrad.addColorStop(0, "#050608");
      pktGrad.addColorStop(0.65, "#0d0f13");
      pktGrad.addColorStop(1, "#181a20");
      ctx.fillStyle = pktGrad;
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#22252c";
      ctx.stroke();
      ctx.restore();

      // --- 8. Premium Lower-Front Honeycomb Speaker Grille + Gold Acoustic Ring ---
      const spkX = W * 0.80;
      const spkY = H * 0.695;
      const spkR = H * 0.135;
      ctx.save();
      // Speaker bezel housing
      const bezelGrad = ctx.createRadialGradient(spkX - 10, spkY - 10, spkR * 0.3, spkX, spkY, spkR * 1.18);
      bezelGrad.addColorStop(0, "#1c1f26");
      bezelGrad.addColorStop(0.84, "#0d0e11");
      bezelGrad.addColorStop(1, "#2a2e37");
      ctx.fillStyle = bezelGrad;
      ctx.beginPath();
      ctx.arc(spkX, spkY, spkR * 1.12, 0, Math.PI * 2);
      ctx.fill();

      // Subtle inner woofer cone shadow
      ctx.fillStyle = "#08090b";
      ctx.beginPath();
      ctx.arc(spkX, spkY, spkR * 0.94, 0, Math.PI * 2);
      ctx.fill();

      // Crisp honeycomb perforation matrix clipped to grille circle
      ctx.save();
      ctx.beginPath();
      ctx.arc(spkX, spkY, spkR * 0.92, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = "#030405";
      for (let py = spkY - spkR; py < spkY + spkR; py += 9) {
        const rowShift = Math.floor(py / 9) % 2 === 0 ? 0 : 4.5;
        for (let px = spkX - spkR; px < spkX + spkR; px += 9) {
          ctx.beginPath();
          ctx.arc(px + rowShift, py, 2.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      // Brushed champagne-gold trim ring around woofer
      ctx.strokeStyle = "rgba(204,156,45,0.72)";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(spkX, spkY, spkR * 0.96, 0, Math.PI * 2);
      ctx.stroke();

      // Subtle center acoustic emblem dot
      ctx.fillStyle = "#d4af37";
      ctx.beginPath();
      ctx.arc(spkX, spkY, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // --- 9. Upper-Front Tweeter Pod (Near Mirror Sail) ---
      const twX = W * 0.875;
      const twY = H * 0.145;
      const twR = H * 0.052;
      ctx.save();
      ctx.fillStyle = "#0b0c0f";
      ctx.beginPath();
      ctx.arc(twX, twY, twR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(204,156,45,0.68)";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = "#2b2f38";
      for (let a = 0; a < 10; a++) {
        const ang = (a / 10) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(twX + Math.cos(ang) * twR * 0.48, twY + Math.sin(ang) * twR * 0.48, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // --- 10. Lower Kick Guard Edge ---
      const botGrad = ctx.createLinearGradient(0, H * 0.84, 0, H);
      botGrad.addColorStop(0, "rgba(0,0,0,0.0)");
      botGrad.addColorStop(1, "rgba(0,0,0,0.55)");
      ctx.fillStyle = botGrad;
      ctx.fillRect(0, H * 0.84, W, H * 0.16);
    }

    function buildPremiumDoorCards() {
      cabinRefs.doorCardPainters.length = 0;
      const seatSel = state.selections["seat-covers"] || {};
      const seatColObj = SEAT_COLORS.find((c) => c.id === seatSel.colorId) || SEAT_COLORS[2];
      const stitchObj = SEAT_STITCHINGS.find((s) => s.id === seatSel.stitchingId) || SEAT_STITCHINGS[0];
      const initialLeather = seatColObj.hex || "#94562e";
      const initialStitch = stitchObj.hex || "#e6c373";

      ["FL", "FR"].forEach((side) => {
        const ds = doorState[side];
        if (!ds || !ds.pivot) return;
        const oldPad = ds.pivot.getObjectByName("RACEX_DoorArmrest_" + side);
        if (oldPad) ds.pivot.remove(oldPad);

        // Locate the actual curved InnerCard mesh inside the door pivot
        const innerMeshes = [];
        ds.pivot.traverse((obj) => {
          if (obj.isMesh && obj.name && obj.name.includes("InnerCard")) {
            innerMeshes.push(obj);
          }
        });
        if (!innerMeshes.length) return;

        // Shared offscreen canvases for this door card (live-updated on seat colour change)
        const W = 1024;
        const H = 640;
        const colorCanvas = document.createElement("canvas");
        colorCanvas.width = W;
        colorCanvas.height = H;
        const colorCtx = colorCanvas.getContext("2d");

        const bumpCanvas = document.createElement("canvas");
        bumpCanvas.width = W;
        bumpCanvas.height = H;
        const bumpCtx = bumpCanvas.getContext("2d");

        drawPremiumDoorPanelCanvas(colorCtx, bumpCtx, W, H, initialLeather, initialStitch);

        const colorTex = new THREE.CanvasTexture(colorCanvas);
        colorTex.colorSpace = THREE.SRGBColorSpace;
        colorTex.anisotropy = 4;

        const bumpTex = new THREE.CanvasTexture(bumpCanvas);

        const cardMat = new THREE.MeshStandardMaterial({
          map: colorTex,
          bumpMap: bumpTex,
          bumpScale: 0.018,
          roughness: 0.56,
          metalness: 0.14,
          side: THREE.DoubleSide
        });

        // Project planar UVs in closed-door world space (Z: rear->front, Y: bottom->top)
        // so the panel orientation is ALWAYS upright & front-aligned regardless of GLB node rotation.
        ds.pivot.updateMatrixWorld(true);
        const _vWorld = new THREE.Vector3();
        innerMeshes.forEach((mesh) => {
          const geo = mesh.geometry.clone();
          const posAttr = geo.attributes.position;
          let minZ = Infinity, maxZ = -Infinity, minY = Infinity, maxY = -Infinity;
          for (let i = 0; i < posAttr.count; i++) {
            _vWorld.fromBufferAttribute(posAttr, i).applyMatrix4(mesh.matrixWorld);
            if (_vWorld.z < minZ) minZ = _vWorld.z;
            if (_vWorld.z > maxZ) maxZ = _vWorld.z;
            if (_vWorld.y < minY) minY = _vWorld.y;
            if (_vWorld.y > maxY) maxY = _vWorld.y;
          }
          const spanZ = Math.max(0.001, maxZ - minZ);
          const spanY = Math.max(0.001, maxY - minY);
          const uvs = new Float32Array(posAttr.count * 2);
          for (let i = 0; i < posAttr.count; i++) {
            _vWorld.fromBufferAttribute(posAttr, i).applyMatrix4(mesh.matrixWorld);
            uvs[i * 2] = (_vWorld.z - minZ) / spanZ;
            uvs[i * 2 + 1] = (_vWorld.y - minY) / spanY;
          }
          geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
          mesh.geometry = geo;
          mesh.material = cardMat;
          mesh.receiveShadow = true;
          mesh.castShadow = false;
        });

        cabinRefs.doorCardPainters.push((leatherHex, stitchHex, roughness) => {
          drawPremiumDoorPanelCanvas(colorCtx, bumpCtx, W, H, leatherHex, stitchHex);
          colorTex.needsUpdate = true;
          bumpTex.needsUpdate = true;
          if (typeof roughness === "number") {
            cardMat.roughness = Math.max(0.42, Math.min(0.86, roughness));
            cardMat.needsUpdate = true;
          }
        });

        // Remove any previous 3D door-card hardware group before rebuilding
        const oldHw = ds.pivot.getObjectByName("RACEX_DoorHardware3D_" + side);
        if (oldHw) ds.pivot.remove(oldHw);

        // Build vertex cache in closed-door world space so every 3D part hugs the exact curve
        const worldVerts = [];
        let cMinZ = Infinity, cMaxZ = -Infinity, cMinY = Infinity, cMaxY = -Infinity;
        let cMinX = Infinity, cMaxX = -Infinity;
        innerMeshes.forEach((mesh) => {
          const posAttr = mesh.geometry.attributes.position;
          for (let i = 0; i < posAttr.count; i++) {
            _vWorld.fromBufferAttribute(posAttr, i).applyMatrix4(mesh.matrixWorld);
            worldVerts.push({ x: _vWorld.x, y: _vWorld.y, z: _vWorld.z });
            if (_vWorld.x < cMinX) cMinX = _vWorld.x;
            if (_vWorld.x > cMaxX) cMaxX = _vWorld.x;
            if (_vWorld.y < cMinY) cMinY = _vWorld.y;
            if (_vWorld.y > cMaxY) cMaxY = _vWorld.y;
            if (_vWorld.z < cMinZ) cMinZ = _vWorld.z;
            if (_vWorld.z > cMaxZ) cMaxZ = _vWorld.z;
          }
        });
        const cSpanZ = Math.max(0.001, cMaxZ - cMinZ);
        const cSpanY = Math.max(0.001, cMaxY - cMinY);
        const cMidX = (cMinX + cMaxX) * 0.5;
        // Toward vehicle centerline (x = 0)
        const inwardSign = cMidX >= 0 ? -1 : 1;

        const sampleFaceX = (tz, ty) => {
          let bestDist = Infinity;
          let sumX = 0;
          let cnt = 0;
          const r2 = 0.0085; // ~9.2 cm sampling radius
          for (let i = 0; i < worldVerts.length; i++) {
            const p = worldVerts[i];
            const dz = p.z - tz;
            const dy = p.y - ty;
            const d2 = dz * dz + dy * dy;
            if (d2 < r2) {
              sumX += p.x;
              cnt++;
            }
            if (d2 < bestDist) bestDist = d2;
          }
          if (cnt > 0) return sumX / cnt;
          for (let i = 0; i < worldVerts.length; i++) {
            const p = worldVerts[i];
            const d2 = (p.z - tz) ** 2 + (p.y - ty) ** 2;
            if (d2 === bestDist) return p.x;
          }
          return cMidX;
        };

        // Note: canvas V=0 is bottom (y=cMinY), canvas Y=0 is top (y=cMaxY), so pass uvY = 1 - canvasY/H
        const doorPt = (u, vFromTop, depthOut) => {
          const tz = cMinZ + u * cSpanZ;
          const ty = cMinY + (1 - vFromTop) * cSpanY;
          const fx = sampleFaceX(tz, ty);
          return ds.pivot.worldToLocal(new THREE.Vector3(fx + inwardSign * depthOut, ty, tz));
        };

        const hwGroup = new THREE.Group();
        hwGroup.name = "RACEX_DoorHardware3D_" + side;
        // Hidden whenever this door is closed so zero inner hardware ever bleeds through the outer door skin
        hwGroup.visible = false;

        const matLeather3D = new THREE.MeshStandardMaterial({
          color: initialLeather,
          roughness: 0.52,
          metalness: 0.04
        });
        const matPianoBlack = new THREE.MeshStandardMaterial({
          color: 0x0d0f13,
          roughness: 0.14,
          metalness: 0.45
        });
        const matSoftBlack = new THREE.MeshStandardMaterial({
          color: 0x16181d,
          roughness: 0.72,
          metalness: 0.12
        });
        const matChrome = new THREE.MeshStandardMaterial({
          color: 0xd9dee6,
          roughness: 0.22,
          metalness: 0.92
        });
        const matGoldTrim = new THREE.MeshStandardMaterial({
          color: 0xd4a437,
          roughness: 0.24,
          metalness: 0.90,
          emissive: 0x6c4809,
          emissiveIntensity: 0.35
        });
        const matGoldLed = new THREE.MeshStandardMaterial({
          color: 0xfbc131,
          emissive: 0xfbc131,
          emissiveIntensity: 1.4,
          roughness: 0.2
        });

        // 1. TRUE 3D Brushed Champagne-Gold Ambient Trim Bar along upper shoulder seam
        const ambientPts = [];
        for (let k = 0; k <= 10; k++) {
          const t = k / 10;
          const u = 0.09 + t * 0.58;
          const v = 0.228 - Math.sin(t * Math.PI) * 0.032;
          ambientPts.push(doorPt(u, v, 0.008));
        }
        const ambientCurve = new THREE.CatmullRomCurve3(ambientPts);
        hwGroup.add(new THREE.Mesh(new THREE.TubeGeometry(ambientCurve, 28, 0.0042, 8, false), matGoldTrim));

        // 2. TRUE 3D Sculpted Leather Armrest Cushion (smooth rounded 3D bolster shelf)
        const armPts = [];
        for (let k = 0; k <= 8; k++) {
          const t = k / 8;
          const u = 0.11 + t * 0.48;
          const v = 0.468 + Math.sin(t * Math.PI) * 0.006;
          armPts.push(doorPt(u, v, 0.022));
        }
        const armCurve = new THREE.CatmullRomCurve3(armPts);
        const armTube = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 24, 0.026, 12, false), matLeather3D);
        hwGroup.add(armTube);

        // Flat top shelf cap on armrest holding the 3D power-window switch pod
        const swCenter = doorPt(0.415, 0.436, 0.028);
        const swBezel = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.014, 0.165), matPianoBlack);
        swBezel.position.copy(swCenter);
        hwGroup.add(swBezel);

        const swRim = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.004, 0.169), matChrome);
        swRim.position.copy(doorPt(0.415, 0.443, 0.028));
        hwGroup.add(swRim);

        // 4 Raised Individual 3D Window Rocker Switches with warm-gold micro-LED bars
        for (let s = 0; s < 4; s++) {
          const su = 0.365 + s * 0.033;
          const btn = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.010, 0.024), matSoftBlack);
          btn.position.copy(doorPt(su, 0.427, 0.034));
          hwGroup.add(btn);

          const led = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.0025, 0.008), matGoldLed);
          led.position.copy(doorPt(su, 0.422, 0.041));
          hwGroup.add(led);
        }

        // 3. TRUE 3D Piano-Black Diagonal Sculpted Grab Handle (sweeps inward with real parallax!)
        const grabCurve = new THREE.CatmullRomCurve3([
          doorPt(0.46, 0.562, 0.004),
          doorPt(0.555, 0.535, 0.038),
          doorPt(0.618, 0.448, 0.042),
          doorPt(0.688, 0.305, 0.016),
          doorPt(0.702, 0.285, 0.004)
        ]);
        hwGroup.add(new THREE.Mesh(new THREE.TubeGeometry(grabCurve, 28, 0.017, 12, false), matPianoBlack));
        // Brushed chrome highlight spine running along the inner grip edge
        const spineCurve = new THREE.CatmullRomCurve3([
          doorPt(0.495, 0.552, 0.026),
          doorPt(0.565, 0.520, 0.054),
          doorPt(0.625, 0.435, 0.056),
          doorPt(0.680, 0.320, 0.032)
        ]);
        hwGroup.add(new THREE.Mesh(new THREE.TubeGeometry(spineCurve, 22, 0.0038, 8, false), matChrome));

        // 4. TRUE 3D Recessed Door-Handle Bezel + Pullable Satin-Chrome Release Lever
        const hCenter = doorPt(0.506, 0.316, 0.006);
        const hBezel = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.052, 0.148), matPianoBlack);
        hBezel.position.copy(hCenter);
        hwGroup.add(hBezel);

        const hFrame = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.056, 0.154), matSoftBlack);
        hFrame.position.copy(doorPt(0.506, 0.316, 0.002));
        hwGroup.add(hFrame);

        const lever = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.024, 0.092), matChrome);
        lever.position.copy(doorPt(0.496, 0.316, 0.017));
        lever.rotation.y = inwardSign * 0.09;
        hwGroup.add(lever);

        const lockPin = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.010, 12), matGoldTrim);
        lockPin.rotation.z = Math.PI / 2;
        lockPin.position.copy(doorPt(0.560, 0.316, 0.014));
        hwGroup.add(lockPin);

        // 5. TRUE 3D Lower Map Pocket Outer Sculpted Lip
        const pktPts = [
          doorPt(0.14, 0.65, 0.005),
          doorPt(0.24, 0.635, 0.028),
          doorPt(0.48, 0.618, 0.032),
          doorPt(0.62, 0.625, 0.022),
          doorPt(0.665, 0.72, 0.008)
        ];
        hwGroup.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pktPts), 24, 0.011, 10, false), matSoftBlack));
        // Subtle lower-pocket bottom cradle ridge
        const pktBot = new THREE.CatmullRomCurve3([
          doorPt(0.155, 0.79, 0.006),
          doorPt(0.39, 0.795, 0.022),
          doorPt(0.645, 0.785, 0.006)
        ]);
        hwGroup.add(new THREE.Mesh(new THREE.TubeGeometry(pktBot, 16, 0.008, 8, false), matSoftBlack));

        // 6. TRUE 3D Lower-Front Acoustic Speaker Pod (Bezel Ring + Inner Cone + Gold Center Cap)
        const spkPos = doorPt(0.80, 0.695, 0.009);
        const spkRadius = Math.max(0.068, Math.min(0.095, cSpanY * 0.132));
        const spkOuter = new THREE.Mesh(new THREE.TorusGeometry(spkRadius, 0.009, 12, 36), matPianoBlack);
        spkOuter.rotation.y = Math.PI / 2;
        spkOuter.position.copy(spkPos);
        hwGroup.add(spkOuter);

        const spkGoldRing = new THREE.Mesh(new THREE.TorusGeometry(spkRadius * 0.90, 0.0032, 10, 36), matGoldTrim);
        spkGoldRing.rotation.y = Math.PI / 2;
        spkGoldRing.position.copy(doorPt(0.80, 0.695, 0.015));
        hwGroup.add(spkGoldRing);

        const spkCap = new THREE.Mesh(new THREE.SphereGeometry(0.014, 14, 12), matGoldTrim);
        spkCap.scale.set(0.45, 1, 1);
        spkCap.position.copy(doorPt(0.80, 0.695, 0.010));
        hwGroup.add(spkCap);

        // 7. TRUE 3D Upper-Front Tweeter Pod Bezel (Near Mirror Sail)
        const twRadius = Math.max(0.024, Math.min(0.036, cSpanY * 0.050));
        const twOuter = new THREE.Mesh(new THREE.TorusGeometry(twRadius, 0.0055, 10, 24), matPianoBlack);
        twOuter.rotation.y = Math.PI / 2;
        twOuter.position.copy(doorPt(0.875, 0.145, 0.006));
        hwGroup.add(twOuter);

        const twGold = new THREE.Mesh(new THREE.TorusGeometry(twRadius * 0.85, 0.0022, 8, 24), matGoldTrim);
        twGold.rotation.y = Math.PI / 2;
        twGold.position.copy(doorPt(0.875, 0.145, 0.010));
        hwGroup.add(twGold);

        // Allow clicking the 3D door-card hardware to inspect cabin seamlessly
        hwGroup.traverse((child) => {
          if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
          }
        });

        ds.pivot.add(hwGroup);

        // Keep 3D leather armrest bolster synced live with seat upholstery colour changes
        cabinRefs.doorCardPainters.push((leatherHex, _stitchHex, roughness) => {
          matLeather3D.color.set(leatherHex);
          if (typeof roughness === "number") {
            matLeather3D.roughness = Math.max(0.42, Math.min(0.86, roughness));
          }
          matLeather3D.needsUpdate = true;
        });
      });
    }

    function loadModels() {
      if (modelsLoaded || modelsLoading) return;
      modelsLoading = true;
      if (errorEl) errorEl.hidden = true;
      if (loaderEl) loaderEl.hidden = false;
      if (loaderText) loaderText.textContent = "Streaming exterior 3D luxury vehicle...";

      const loadExterior = (url) =>
        new Promise((resolve, reject) => {
          gltfLoader.load(
            url,
            resolve,
            (xhr) => {
              if (xhr.lengthComputable && xhr.total > 0) {
                const pct = Math.min(100, Math.round((xhr.loaded / xhr.total) * 100));
                if (loaderFill) loaderFill.style.transform = `scaleX(${pct / 100})`;
                if (loaderPct) loaderPct.textContent = pct + "%";
              }
            },
            reject
          );
        });

      loadExterior(EXTERIOR_URL)
        .then((extGltf) => {
          if (disposed) return;
          modelsLoaded = true;
          modelsLoading = false;
          processExteriorGLB(extGltf);
          apply3DCustomisationUpdates();
          // Frame complete vehicle dynamically once bounding box is known
          if (state.viewMode === "exterior") {
            const framing = getExteriorFraming();
            targetFov = framing.fov;
            controls.maxDistance = framing.maxDistance;
            if (!state.userInteracted && !state.selectedHotspotId) {
              camera.fov = framing.fov;
              camera.position.copy(framing.pos);
              controls.target.copy(framing.target);
              camera.updateProjectionMatrix();
              controls.update();
            }
          }
          renderer.shadowMap.needsUpdate = true;
          if (loaderEl) loaderEl.hidden = true;
          if (assetNoteText && state.viewMode === "exterior") {
            assetNoteText.textContent =
              "360° Drag · Scroll to Drive · Click Headlights/Windows or Enter 3D Cabin Interior";
          }
          renderHotspotPins();
          ensureCabinLoaded(() => {
            syncCabinPlacement();
            apply3DCustomisationUpdates();
          }, true);
        })
        .catch((err) => {
          modelsLoading = false;
          if (loaderEl) loaderEl.hidden = true;
          if (errorEl) {
            errorEl.hidden = false;
            if (errorMsgEl) {
              errorMsgEl.textContent = "Failed to load 3D vehicle model (" + ((err && err.message) || "network error") + ").";
            }
          }
        });
    }

    function ensureCabinLoaded(onReady, silentBg) {
      if (!CABIN_ENABLED || disposed) {
        cabinLoading = false;
        cabinReadyQueue.length = 0;
        return;
      }
      if (cabinLoaded) {
        if (onReady) onReady();
        return;
      }
      if (onReady) cabinReadyQueue.push(onReady);
      if (!silentBg) {
        if (errorEl) errorEl.hidden = true;
        if (loaderEl) loaderEl.hidden = false;
        if (loaderText) loaderText.textContent = "Streaming genuine 3D SUV cabin interior...";
      }
      if (cabinLoading) return;
      cabinLoading = true;
      if (!silentBg) {
        if (loaderFill) loaderFill.style.transform = "scaleX(0.05)";
        if (loaderPct) loaderPct.textContent = "5%";
      }

      gltfLoader.load(
        CABIN_URL,
        (cabGltf) => {
          if (disposed) return;
          cabinLoaded = true;
          cabinLoading = false;
          processCabinGLB(cabGltf);
          syncCabinPlacement();
          apply3DCustomisationUpdates();
          if (loaderEl) loaderEl.hidden = true;
          while (cabinReadyQueue.length) {
            const cb = cabinReadyQueue.shift();
            if (cb) cb();
          }
        },
        (xhr) => {
          if (!silentBg && xhr.lengthComputable && xhr.total > 0) {
            const pct = Math.min(100, Math.round((xhr.loaded / xhr.total) * 100));
            if (loaderFill) loaderFill.style.transform = `scaleX(${pct / 100})`;
            if (loaderPct) loaderPct.textContent = pct + "%";
          }
        },
        (err) => {
          if (disposed) return;
          cabinLoading = false;
          cabinReadyQueue.length = 0;
          if (!silentBg) {
            if (loaderEl) loaderEl.hidden = true;
            if (errorEl) {
              errorEl.hidden = false;
              if (errorMsgEl) {
                errorMsgEl.textContent = "Failed to load 3D cabin interior (" + ((err && err.message) || "network error") + ").";
              }
            }
          }
        }
      );
    }

    if (retryBtn) {
      retryBtn.addEventListener("click", () => {
        if (state.viewMode === "interior" && !cabinLoaded) {
          ensureCabinLoaded(() => setViewMode("interior", CABIN_VIEWS[state.interiorViewId] || CABIN_VIEWS.cockpit));
        } else {
          loadModels();
        }
      });
    }

    // -------------------------------------------------------------------------
    // 9. Damped Camera Transitions (Exterior 3D <-> Genuine 3D Cabin Interior)
    // -------------------------------------------------------------------------
    function moveCameraTo(pos, target) {
      scrollCamState.active = false;
      if (reducedMotion) {
        camAnim.active = false;
        camera.position.copy(pos);
        controls.target.copy(target);
        controls.update();
      } else {
        camAnim.pos.copy(pos);
        camAnim.target.copy(target);
        camAnim.active = true;
      }
    }

    let targetFov = initialFraming.fov;

    function setViewMode(mode, customCam) {
      state.viewMode = mode;
      const isInterior = mode === "interior";
      if (btnExterior) btnExterior.classList.toggle("is-active", !isInterior);
      if (btnInterior) btnInterior.classList.toggle("is-active", isInterior);
      if (cabinBarEl) cabinBarEl.hidden = !isInterior;
      if (btnDrive) btnDrive.disabled = isInterior;
      if (btnElevate) btnElevate.disabled = isInterior;

      if (isInterior) {
        state.autoOrbit = false;
        glbGroup.visible = false;
        if (headlightBeamGroup) headlightBeamGroup.visible = false;
        platformGroup.visible = false;
        carRoot.position.y = 0;
        carRoot.rotation.y = 0;
        turntableGroup.rotation.y = 0;
        scene.environmentIntensity = 0.92;
        syncCabinPlacement();

        targetFov = 54;
        controls.enableZoom = true;
        controls.minDistance = 0.25;
        controls.maxDistance = 1.55;
        controls.maxPolarAngle = Math.PI * 0.72;
        if (assetNoteText) {
          assetNoteText.textContent =
            "360° Cabin Orbit · Scroll/Pinch to Zoom inside 3D Cabin · Click any interior component to customise";
        }

        const applyCabinCam = () => {
          syncCabinPlacement();
          const camView = customCam && customCam.camPos ? customCam : CABIN_VIEWS.cockpit;
          if (!customCam) {
            state.interiorViewId = "cockpit";
            containerEl.querySelectorAll("[data-cabin-view]").forEach((b) => {
              b.classList.toggle("is-active", b.getAttribute("data-cabin-view") === "cockpit");
            });
          }
          moveCameraTo(camView.camPos, camView.camTarget);
          syncHotspotHighlight();
          renderHotspotPins();
          updateProjectedPins(true);
        };

        ensureCabinLoaded(applyCabinCam);
      } else {
        glbGroup.visible = true;
        if (headlightBeamGroup) headlightBeamGroup.visible = false;
        platformGroup.visible = true;
        carRoot.position.y = TURNTABLE_H;
        scene.environmentIntensity = 0.72;
        syncCabinPlacement();

        const framing = getExteriorFraming();
        targetFov = framing.fov;
        controls.enableZoom = false;
        controls.minDistance = 1.65;
        controls.maxDistance = framing.maxDistance;
        controls.maxPolarAngle = Math.PI * 0.49;
        if (assetNoteText) {
          assetNoteText.textContent =
            "360° Drag · Click door handle to open · Click inside cabin to enter 3D CABIN INTERIOR";
        }
        renderHotspotPins();
        if (!customCam) {
          state.selectedHotspotId = null;
          syncHotspotHighlight();
          if (customPanel) customPanel.hidden = true;
          containerEl.querySelectorAll(".sr3d-hs-pill").forEach((pill) => pill.classList.remove("is-active"));
          moveCameraTo(framing.pos, framing.target);
        }
        updateProjectedPins(true);
      }
    }

    // -------------------------------------------------------------------------
    // 10. Throttled Raycasting, Hover Highlight & Hotspot Selection
    // -------------------------------------------------------------------------
    const raycaster = new THREE.Raycaster();
    const pointerNDC = new THREE.Vector2();
    let pointerDownPos = null;
    let isPointerDown = false;
    let lastRaycastAt = 0;
    let lastHighlightedId = null;

    function applyGoldHighlight(hotspotId, active) {
      const meshes = hotspotMeshMap.get(hotspotId) || [];
      const hs = HOTSPOTS.find((h) => h.id === hotspotId);
      const isInterior = hs && hs.zone === "interior";
      meshes.forEach((m) => {
        if (!m.material || m.userData.isScreen) return;
        if (active) {
          m.material.emissive = new THREE.Color(isInterior ? 0xcc9c2d : 0xfbc131);
          m.material.emissiveIntensity = isInterior ? 0.14 : 0.45;
        } else {
          if (m.userData._origEmissive) m.material.emissive.copy(m.userData._origEmissive);
          m.material.emissiveIntensity = m.userData._origEmissiveIntensity || 0;
        }
      });
    }

    function syncHotspotHighlight() {
      const targetId = state.hoveredHotspotId || state.selectedHotspotId;
      if (lastHighlightedId && lastHighlightedId !== targetId) {
        applyGoldHighlight(lastHighlightedId, false);
        apply3DCustomisationUpdates();
      }
      if (targetId) applyGoldHighlight(targetId, true);
      lastHighlightedId = targetId;
    }

    function pickHit(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return null;
      pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNDC, camera);

      if (state.viewMode === "exterior") {
        // 1. Priority: Door handles & LED headlights on exterior
        const extHits = raycaster.intersectObjects(exteriorRaycastTargets, false);
        for (const hit of extHits) {
          if (hit.object.userData.doorHandle) {
            return { type: "door", side: hit.object.userData.doorHandle };
          }
          if (hit.object.userData.hotspotId === "led-headlights") {
            const hs = HOTSPOTS.find((h) => h.id === "led-headlights");
            if (hs) return { type: "hotspot", hotspot: hs };
          }
        }
        // 2. Clicking anywhere on the visible interior inside the car navigates straight to CABIN INTERIOR
        if (exteriorInteriorTargets.length) {
          const intHits = raycaster.intersectObjects(exteriorInteriorTargets, false);
          if (intHits.length) {
            return { type: "enter-cabin" };
          }
        }
        // 3. Fallback: exterior glass window tint hotspot
        for (const hit of extHits) {
          if (hit.object.userData.hotspotId) {
            const hs = HOTSPOTS.find((h) => h.id === hit.object.userData.hotspotId);
            if (hs) return { type: "hotspot", hotspot: hs };
          }
        }
        return null;
      }

      const hits = raycaster.intersectObjects(cabinRaycastTargets, false);
      if (!hits.length) return null;
      for (const hit of hits) {
        const obj = hit.object;
        if (obj.userData.hotspotId) {
          const hs = HOTSPOTS.find((h) => h.id === obj.userData.hotspotId);
          if (hs) return { type: "hotspot", hotspot: hs };
        }
        if (obj.userData.cockpitSelect) {
          return { type: "cockpit", hotspotId: obj.userData.cockpitSelect };
        }
      }
      return null;
    }

    canvas.addEventListener("pointermove", (e) => {
      if (isPointerDown) return; // Zero raycast overhead while orbiting!
      const now = performance.now();
      if (now - lastRaycastAt < 34) return;
      lastRaycastAt = now;

      const picked = pickHit(e.clientX, e.clientY);
      const hs = picked && picked.type === "hotspot" ? picked.hotspot : null;
      const nextId = hs ? hs.id : null;

      if (nextId !== state.hoveredHotspotId) {
        state.hoveredHotspotId = nextId;
        syncHotspotHighlight();
      }
      canvas.style.cursor = picked ? "pointer" : "grab";

      if (picked && hoverTip && hoverTitle) {
        const rect = canvasWrap.getBoundingClientRect();
        if (picked.type === "door") {
          const isOpen = doorState[picked.side] && doorState[picked.side].open;
          hoverTitle.textContent = isOpen ? "CLOSE FRONT DOOR" : "OPEN FRONT DOOR";
        } else if (picked.type === "enter-cabin") {
          hoverTitle.textContent = "ENTER 3D CABIN INTERIOR";
        } else {
          hoverTitle.textContent = hs ? `${hs.num} · ${hs.name.toUpperCase()}` : "COCKPIT & DASHBOARD";
        }
        hoverTip.style.left = Math.min(rect.width - 210, Math.max(12, e.clientX - rect.left + 16)) + "px";
        hoverTip.style.top = Math.max(12, e.clientY - rect.top - 18) + "px";
        hoverTip.hidden = false;
      } else if (hoverTip && !hoverTip.hidden) {
        hoverTip.hidden = true;
      }
    });

    canvas.addEventListener("pointerleave", () => {
      isPointerDown = false;
      state.hoveredHotspotId = null;
      if (hoverTip) hoverTip.hidden = true;
      syncHotspotHighlight();
    });

    canvas.addEventListener("pointerdown", (e) => {
      isPointerDown = true;
      pointerDownPos = { x: e.clientX, y: e.clientY };
      if (hoverTip) hoverTip.hidden = true;
    });

    canvas.addEventListener("pointerup", (e) => {
      isPointerDown = false;
      if (!pointerDownPos) return;
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      pointerDownPos = null;
      if (dist > 6) return;
      const picked = pickHit(e.clientX, e.clientY);
      if (picked && picked.type === "door") {
        toggleDoor(picked.side);
      } else if (picked && picked.type === "enter-cabin") {
        setViewMode("interior", CABIN_VIEWS.cockpit);
      } else if (picked && picked.type === "hotspot") {
        selectHotspot(picked.hotspot.id);
      } else if (picked && picked.type === "cockpit") {
        selectHotspot(picked.hotspotId || "android-infotainment");
      }
    });

    // Projected 2D indicator pins bound to active 3D mode (Exterior or Cabin Interior)
    const pinButtons = new Map();
    const pinCache = new Map();
    function renderHotspotPins() {
      if (!pinsLayer) return;
      pinsLayer.innerHTML = "";
      pinButtons.clear();
      pinCache.clear();
      const activeZone = state.viewMode === "interior" ? "interior" : "exterior";
      HOTSPOTS.filter((hs) => hs.zone === activeZone).forEach((hs) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "sr3d-pin";
        btn.setAttribute("aria-label", "Inspect " + hs.name);
        btn.innerHTML = `<span class="sr3d-pin-ring"></span><span class="sr3d-pin-dot"></span><span class="sr3d-pin-tag">${escapeHtml(hs.shortName)}</span>`;
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          selectHotspot(hs.id);
        });
        pinsLayer.appendChild(btn);
        pinButtons.set(hs.id, btn);
        pinCache.set(hs.id, { x: -999, y: -999, op: "", sel: false });
      });

      // Add live interactive gold spots on BOTH front door handles in Exterior mode
      if (activeZone === "exterior") {
        ["FL", "FR"].forEach((side) => {
          const id = "door-handle-" + side;
          const isOpen = Boolean(doorState[side] && doorState[side].open);
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "sr3d-pin sr3d-pin-door" + (isOpen ? " is-selected" : "");
          btn.setAttribute("aria-label", isOpen ? "Close front door" : "Open front door");
          btn.innerHTML = `<span class="sr3d-pin-ring"></span><span class="sr3d-pin-dot"></span><span class="sr3d-pin-tag">${isOpen ? "CLOSE DOOR" : "OPEN DOOR"}</span>`;
          btn.addEventListener("click", (e) => {
            e.stopPropagation();
            toggleDoor(side);
          });
          pinsLayer.appendChild(btn);
          pinButtons.set(id, btn);
          pinCache.set(id, { x: -999, y: -999, op: "", sel: isOpen });
        });
      }
    }
    renderHotspotPins();

    const _projVec = new THREE.Vector3();
    let lastCamSig = "";
    function updateProjectedPins(force) {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (w < 10 || h < 10) return;

      const sig =
        camera.position.x.toFixed(3) +
        "," +
        camera.position.y.toFixed(3) +
        "," +
        camera.position.z.toFixed(3) +
        "|" +
        controls.target.x.toFixed(3) +
        "," +
        controls.target.y.toFixed(3) +
        "|" +
        state.viewMode +
        "|" +
        (state.selectedHotspotId || "");
      if (!force && sig === lastCamSig) return;
      lastCamSig = sig;

      const activeZone = state.viewMode === "interior" ? "interior" : "exterior";
      HOTSPOTS.filter((hs) => hs.zone === activeZone).forEach((hs) => {
        const btn = pinButtons.get(hs.id);
        const cache = pinCache.get(hs.id);
        if (!btn || !cache) return;

        _projVec.copy(hs.anchor).applyMatrix4(carRoot.matrixWorld).project(camera);
        if (_projVec.z > 1 || _projVec.z < -1) {
          if (cache.op !== "0") {
            cache.op = "0";
            btn.style.opacity = "0";
            btn.style.pointerEvents = "none";
          }
          return;
        }
        const x = Math.round((_projVec.x * 0.5 + 0.5) * w * 2) * 0.5;
        const y = Math.round((-_projVec.y * 0.5 + 0.5) * h * 2) * 0.5;
        const op = "1";
        const sel = state.selectedHotspotId === hs.id;

        if (cache.x !== x || cache.y !== y) {
          cache.x = x;
          cache.y = y;
          btn.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        }
        if (cache.op !== op) {
          cache.op = op;
          btn.style.opacity = op;
          btn.style.pointerEvents = "auto";
        }
        if (cache.sel !== sel) {
          cache.sel = sel;
          btn.classList.toggle("is-selected", sel);
        }
      });

      // Keep door handle spots glued to the actual swinging handle meshes (and hide far-side door pin)
      if (activeZone === "exterior") {
        const _hWorld = new THREE.Vector3();
        ["FL", "FR"].forEach((side) => {
          const ds = doorState[side];
          const btn = pinButtons.get("door-handle-" + side);
          const cache = pinCache.get("door-handle-" + side);
          if (!btn || !cache) return;
          if (!ds.pivot || !ds.handleLocalAnchor) {
            btn.style.opacity = "0";
            btn.style.pointerEvents = "none";
            return;
          }
          _hWorld.copy(ds.handleLocalAnchor);
          ds.pivot.localToWorld(_hWorld);
          // Hide far-side door handle spot cleanly when orbiting behind the car
          const sideDot = camera.position.x * _hWorld.x;
          const isFacing = ds.open || sideDot >= -0.35;
          _projVec.copy(_hWorld).project(camera);
          if (!isFacing || _projVec.z > 1 || _projVec.z < -1) {
            if (cache.op !== "0") {
              cache.op = "0";
              btn.style.opacity = "0";
              btn.style.pointerEvents = "none";
            }
            return;
          }
          const x = Math.round((_projVec.x * 0.5 + 0.5) * w * 2) * 0.5;
          const y = Math.round((-_projVec.y * 0.5 + 0.5) * h * 2) * 0.5;
          if (cache.x !== x || cache.y !== y) {
            cache.x = x;
            cache.y = y;
            btn.style.transform = `translate3d(${x}px, ${y}px, 0)`;
          }
          if (cache.op !== "1") {
            cache.op = "1";
            btn.style.opacity = "1";
            btn.style.pointerEvents = "auto";
          }
        });
      }
    }

    // -------------------------------------------------------------------------
    // 11. Reusable Product Customisation Panel
    // -------------------------------------------------------------------------
    function updateSummaryBadge() {
      if (summaryCountBadge) summaryCountBadge.textContent = String(state.configuredIds.size);
    }
    updateSummaryBadge();

    function selectHotspot(hotspotId) {
      const hs = HOTSPOTS.find((h) => h.id === hotspotId);
      if (!hs) return;

      state.selectedHotspotId = hs.id;
      state.userInteracted = true;
      state.autoOrbit = false;

      containerEl.querySelectorAll(".sr3d-hs-pill").forEach((pill) => {
        pill.classList.toggle("is-active", pill.getAttribute("data-hs-id") === hs.id);
      });

      if (hs.zone === "interior") {
        setViewMode("interior", { camPos: hs.camPos, camTarget: hs.camTarget });
      } else if (hs.id === "car-windows" && state.viewMode === "interior") {
        setViewMode("interior", CABIN_VIEWS.cockpit);
      } else {
        setViewMode("exterior", true);
        moveCameraTo(hs.camPos, hs.camTarget);
      }
      syncHotspotHighlight();
      updateProjectedPins(true);

      if (summaryPanel) summaryPanel.hidden = true;
      renderCustomisationPanel(hs);
      if (customPanel) customPanel.hidden = false;
    }

    function renderCustomisationPanel(hs) {
      if (!customPanelBody) return;
      if (customPanelKicker) customPanelKicker.textContent = `${hs.num} · ${hs.zone.toUpperCase()} ACCESSORY`;
      if (customPanelTitle) customPanelTitle.textContent = hs.name.toUpperCase();

      const matches = findCatalogueMatches(hs);
      const sel = state.selections[hs.id] || {};
      const activeSku = matches.find((m) => m.id === sel.skuId) || matches[0] || null;
      if (activeSku && !sel.skuId) sel.skuId = activeSku.id;

      const seatColObj = SEAT_COLORS.find((c) => c.id === sel.colorId) || SEAT_COLORS[0];
      const leadImg =
        hs.id === "seat-covers"
          ? seatColObj.preview
          : (activeSku && activeSku.image) || hs.fallbackImage || "";

      const priceBadge =
        activeSku && activeSku.pricePaise > 0
          ? `<span class="sr3d-price-val">${escapeHtml(store ? store.formatINR(activeSku.pricePaise) : "₹" + activeSku.pricePaise / 100)}</span>`
          : hs.id === "seat-covers"
            ? `<span class="sr3d-price-enquiry">STUDIO PRICING GUIDE: from ₹8,000 (Hatch/Sedan) · from ₹15,000 (SUV) — Exact Quote on Enquiry</span>`
            : `<span class="sr3d-price-enquiry">PRICE ON ENQUIRY (No published SKU price in catalogue)</span>`;

      let customControlsHtml = "";

      if (hs.customType === "seats") {
        customControlsHtml = `
          <div class="sr3d-opt-group">
            <span class="sr3d-opt-label">SEAT COVER COLOUR (LIVE 3D SEATS)</span>
            <div class="sr3d-swatch-row">
              ${SEAT_COLORS.map(
          (c) => `
                <button type="button" class="sr3d-swatch ${sel.colorId === c.id ? "is-active" : ""}" data-seat-color="${escapeHtml(c.id)}" title="${escapeHtml(c.label)}">
                  <span class="sr3d-swatch-dot" style="background:${escapeHtml(c.hex)}"></span>
                  <span>${escapeHtml(c.label)}</span>
                </button>`
        ).join("")}
            </div>
            <p class="sr3d-spec-note">${escapeHtml(seatColObj.photoNote || "")}</p>
          </div>
          <div class="sr3d-opt-group">
            <span class="sr3d-opt-label">MATERIAL</span>
            <div class="sr3d-chip-row">
              ${SEAT_MATERIALS.map(
          (m) => `<button type="button" class="sr3d-chip ${sel.materialId === m.id ? "is-active" : ""}" data-seat-mat="${escapeHtml(m.id)}">${escapeHtml(m.label)}</button>`
        ).join("")}
            </div>
          </div>
          <div class="sr3d-opt-group">
            <span class="sr3d-opt-label">STITCHING OPTION</span>
            <div class="sr3d-chip-row">
              ${SEAT_STITCHINGS.map(
          (st) => `<button type="button" class="sr3d-chip ${sel.stitchingId === st.id ? "is-active" : ""}" data-seat-stitch="${escapeHtml(st.id)}">${escapeHtml(st.label)}</button>`
        ).join("")}
            </div>
          </div>
        `;
      } else if (hs.customType === "headlights") {
        customControlsHtml = `
          <div class="sr3d-opt-group">
            <span class="sr3d-opt-label">BEAM &amp; COLOUR TEMPERATURE (LIVE 3D)</span>
            <div class="sr3d-chip-row">
              ${hs.options.beamStyles
            .map(
              (b) =>
                `<button type="button" class="sr3d-chip ${sel.beamId === b.id ? "is-active" : ""}" data-hl-beam="${escapeHtml(b.id)}">${escapeHtml(b.label)}</button>`
            )
            .join("")}
            </div>
          </div>
        `;
      } else if (hs.customType === "windows") {
        customControlsHtml = `
          <div class="sr3d-opt-group">
            <span class="sr3d-opt-label">CERAMIC FILM TINT SHADE (LIVE 3D GLASS)</span>
            <div class="sr3d-chip-row">
              ${hs.options.shades
            .map(
              (sh) =>
                `<button type="button" class="sr3d-chip ${sel.shadeId === sh.id ? "is-active" : ""}" data-win-shade="${escapeHtml(sh.id)}">${escapeHtml(sh.label)} (${escapeHtml(sh.vlt)})</button>`
            )
            .join("")}
            </div>
          </div>
        `;
      } else if (hs.customType === "infotainment") {
        customControlsHtml = `
          <div class="sr3d-opt-group">
            <span class="sr3d-opt-label">SCREEN SIZE FITMENT</span>
            <div class="sr3d-chip-row">
              ${hs.options.sizes
            .map(
              (sz) =>
                `<button type="button" class="sr3d-chip ${sel.sizeId === sz.id ? "is-active" : ""}" data-info-size="${escapeHtml(sz.id)}">${escapeHtml(sz.label)}</button>`
            )
            .join("")}
            </div>
          </div>
          <div class="sr3d-opt-group">
            <span class="sr3d-opt-label">INTERFACE CAPABILITY</span>
            <div class="sr3d-chip-row">
              ${hs.options.uiModes
            .map(
              (um) =>
                `<button type="button" class="sr3d-chip ${sel.uiModeId === um.id ? "is-active" : ""}" data-info-mode="${escapeHtml(um.id)}">${escapeHtml(um.label)}</button>`
            )
            .join("")}
            </div>
          </div>
        `;
      } else if (hs.customType === "cluster") {
        customControlsHtml = `
          <div class="sr3d-opt-group">
            <span class="sr3d-opt-label">CLUSTER DISPLAY LAYOUT</span>
            <div class="sr3d-chip-row">
              ${hs.options.themes
            .map(
              (th) =>
                `<button type="button" class="sr3d-chip ${sel.themeId === th.id ? "is-active" : ""}" data-clus-theme="${escapeHtml(th.id)}">${escapeHtml(th.label)}</button>`
            )
            .join("")}
            </div>
          </div>
        `;
      } else if (hs.customType === "mirror") {
        customControlsHtml = `
          <div class="sr3d-opt-group">
            <span class="sr3d-opt-label">MIRROR DISPLAY OPTION</span>
            <div class="sr3d-chip-row">
              ${hs.options.modes
            .map(
              (md) =>
                `<button type="button" class="sr3d-chip ${sel.modeId === md.id ? "is-active" : ""}" data-mir-mode="${escapeHtml(md.id)}">${escapeHtml(md.label)}</button>`
            )
            .join("")}
            </div>
          </div>
        `;
      } else if (hs.customType === "audio") {
        customControlsHtml = `
          <div class="sr3d-opt-group">
            <span class="sr3d-opt-label">DRIVER SPECIFICATION</span>
            <p class="sr3d-spec-note">${escapeHtml(hs.audioRole || "")}</p>
          </div>
          <div class="sr3d-opt-group">
            <span class="sr3d-opt-label">TRIM FINISH</span>
            <div class="sr3d-chip-row">
              ${hs.options.finishes
            .map(
              (fn) =>
                `<button type="button" class="sr3d-chip ${sel.finishId === fn.id ? "is-active" : ""}" data-audio-finish="${escapeHtml(fn.id)}">${escapeHtml(fn.label)}</button>`
            )
            .join("")}
            </div>
          </div>
        `;
      } else if (hs.customType === "crossover") {
        customControlsHtml = `
          <div class="sr3d-opt-group">
            <span class="sr3d-opt-label">CROSSOVER CONFIGURATION</span>
            <div class="sr3d-chip-row">
              ${hs.options.configs
            .map(
              (cf) =>
                `<button type="button" class="sr3d-chip ${sel.configId === cf.id ? "is-active" : ""}" data-xover-cfg="${escapeHtml(cf.id)}">${escapeHtml(cf.label)}</button>`
            )
            .join("")}
            </div>
          </div>
        `;
      } else if (hs.customType === "camera") {
        customControlsHtml = `
          <div class="sr3d-opt-group">
            <span class="sr3d-opt-label">INSTALLATION POSITION</span>
            <p class="sr3d-spec-note">${escapeHtml(hs.options.mountPos)}</p>
          </div>
          <div class="sr3d-opt-group">
            <span class="sr3d-opt-label">CAMERA CONFIGURATION</span>
            <div class="sr3d-chip-row">
              ${hs.options.models
            .map(
              (cm) =>
                `<button type="button" class="sr3d-chip ${sel.modelId === cm.id ? "is-active" : ""}" data-cam-model="${escapeHtml(cm.id)}">${escapeHtml(cm.label)}</button>`
            )
            .join("")}
            </div>
          </div>
        `;
      }

      const modelsHtml =
        matches.length > 0
          ? `
          <div class="sr3d-opt-group">
            <span class="sr3d-opt-label">AVAILABLE RACEX MODELS (${matches.length})</span>
            <div class="sr3d-model-list">
              ${matches
            .map(
              (m) => `
                <button type="button" class="sr3d-model-item ${activeSku && activeSku.id === m.id ? "is-active" : ""}" data-sku-select="${escapeHtml(m.id)}">
                  <span class="sr3d-model-name">${escapeHtml(m.name)}</span>
                  <span class="sr3d-model-price">${m.pricePaise > 0 && store ? escapeHtml(store.formatINR(m.pricePaise)) : "Enquiry"}</span>
                </button>`
            )
            .join("")}
            </div>
          </div>`
          : "";

      const specsHtml =
        activeSku && Array.isArray(activeSku.specs) && activeSku.specs.length > 0
          ? `
          <div class="sr3d-opt-group">
            <span class="sr3d-opt-label">SPECIFICATIONS</span>
            <ul class="sr3d-spec-list">
              ${activeSku.specs.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}
            </ul>
          </div>`
          : "";

      const compatHtml =
        activeSku && activeSku.compatibility
          ? `<div class="sr3d-opt-group"><span class="sr3d-opt-label">COMPATIBILITY</span><p class="sr3d-spec-note">${escapeHtml(activeSku.compatibility)}</p></div>`
          : "";

      const variantsHtml =
        activeSku && Array.isArray(activeSku.variants) && activeSku.variants.length > 0
          ? `
          <div class="sr3d-opt-group">
            <span class="sr3d-opt-label">AVAILABLE VARIANTS</span>
            <div class="sr3d-chip-row">
              ${activeSku.variants
            .map(
              (v) =>
                `<button type="button" class="sr3d-chip ${sel.variant === v ? "is-active" : ""}" data-variant-pick="${escapeHtml(v)}">${escapeHtml(v)}</button>`
            )
            .join("")}
            </div>
          </div>`
          : "";

      const seatHeroHtml =
        hs.id === "seat-covers" && !leadImg
          ? `
            <div class="sr3d-swatch-hero" style="--swatch-hex:${escapeHtml(seatColObj.hex)}">
              <div class="sr3d-swatch-sample">
                <span class="sr3d-swatch-grain"></span>
                <span class="sr3d-swatch-code">${escapeHtml(seatColObj.label.toUpperCase())}</span>
              </div>
              <p class="sr3d-swatch-caption">${escapeHtml(seatColObj.photoNote)}</p>
            </div>`
          : leadImg
            ? `<div class="sr3d-prod-thumb"><img src="${escapeHtml(leadImg)}" alt="${escapeHtml(hs.name)}" /></div>`
            : "";

      const HOTSPOT_VIDEO_CARDS = {
        "led-headlights": {
          video: "/assets/videos/led-headlight-bg.mp4",
          kicker: "LED HEADLIGHTS · LIVE PREVIEW",
          cta: "EXPLORE LED HEADLIGHTS",
          href: "#/shop?cat=LED%20Headlight%20Bulbs"
        },
        "car-windows": {
          video: "/assets/videos/car-glass-films-bg.mp4",
          kicker: "CAR GLASS FILMS · LIVE PREVIEW",
          cta: "EXPLORE GLASS FILMS",
          href: "#/shop?cat=Car%20Glass%20Films"
        },
        "android-infotainment": {
          video: "/assets/videos/android-systems-bg.mp4",
          kicker: "ANDROID SYSTEMS · LIVE PREVIEW",
          cta: "EXPLORE ANDROID SYSTEMS",
          href: "#/shop?cat=Android%20Systems"
        },
        "digital-cluster": {
          video: "/assets/videos/android-frames-bg.mp4",
          kicker: "DIGITAL CLUSTER · LIVE PREVIEW",
          cta: "EXPLORE ALL ACCESSORIES",
          href: "#/shop"
        },
        "digital-mirror": {
          video: "/assets/videos/android-frames-bg.mp4",
          kicker: "DIGITAL MIRROR · LIVE PREVIEW",
          cta: "EXPLORE ALL ACCESSORIES",
          href: "#/shop"
        },
        "silk-dome-tweeters": {
          video: "/assets/videos/car-speakers-bg.mp4",
          kicker: "CAR SPEAKERS · LIVE PREVIEW",
          cta: "EXPLORE CAR SPEAKERS",
          href: "#/shop?cat=Car%20Speakers"
        },
        "midrange-speakers": {
          video: "/assets/videos/car-speakers-bg.mp4",
          kicker: "CAR SPEAKERS · LIVE PREVIEW",
          cta: "EXPLORE CAR SPEAKERS",
          href: "#/shop?cat=Car%20Speakers"
        },
        woofers: {
          video: "/assets/videos/car-speakers-bg.mp4",
          kicker: "CAR SPEAKERS · LIVE PREVIEW",
          cta: "EXPLORE CAR SPEAKERS",
          href: "#/shop?cat=Car%20Speakers"
        },
        "crossover-3way": {
          video: "/assets/videos/car-speakers-bg.mp4",
          kicker: "3-WAY AUDIO · LIVE PREVIEW",
          cta: "EXPLORE CAR SPEAKERS",
          href: "#/shop?cat=Car%20Speakers"
        },
        "front-dash-cam": {
          video: "/assets/videos/led-projectors-bg.mp4",
          kicker: "DASH CAMERAS · LIVE PREVIEW",
          cta: "EXPLORE ALL ACCESSORIES",
          href: "#/shop"
        },
        "compact-cam": {
          video: "/assets/videos/led-projectors-bg.mp4",
          kicker: "COMPACT CAMERA · LIVE PREVIEW",
          cta: "EXPLORE ALL ACCESSORIES",
          href: "#/shop"
        },
        "seat-covers": {
          video: "/assets/videos/seat-covers-bg.mp4",
          kicker: "SEAT COVERS & COMFORT · LIVE PREVIEW",
          cta: "EXPLORE SEATS & CUSHIONS",
          href: "#/shop?cat=Headrests%20%26%20Cushions"
        }
      };

      const heroCard = HOTSPOT_VIDEO_CARDS[hs.id];
      const priceBoxHtml = heroCard
        ? `
            <div class="sr3d-android-hero">
              <video class="sr3d-android-hero-video" src="${escapeHtml(heroCard.video)}" autoplay muted loop playsinline preload="metadata"></video>
              <div class="sr3d-android-hero-scrim"></div>
              <div class="sr3d-android-hero-content">
                <span class="sr3d-android-hero-kicker">${escapeHtml(heroCard.kicker)}</span>
                <div class="sr3d-price-box sr3d-price-box--overlay">${priceBadge}</div>
                <a href="${escapeHtml(heroCard.href)}" class="btn btn-gold-primary btn-full sr3d-android-nav-btn">
                  ${escapeHtml(heroCard.cta)} &rarr;
                </a>
              </div>
            </div>`
        : `<div class="sr3d-price-box">${priceBadge}</div>`;

      customPanelBody.innerHTML = `
        <div class="sr3d-asset-pill ${hs.assetSource === "GLB_MESH" ? "is-glb" : "is-kit"}">
          ${hs.assetSource === "GLB_MESH" ? "EXTERIOR 3D MESH" : "3D CABIN GLB"} · ${escapeHtml(hs.assetNote)}
        </div>

        ${seatHeroHtml}

        ${priceBoxHtml}

        ${modelsHtml}
        ${customControlsHtml}
        ${variantsHtml}
        ${specsHtml}
        ${compatHtml}

        <div class="sr3d-panel-actions">
          <button type="button" class="btn btn-gold-primary btn-full" id="sr3d-apply-build-btn">
            SELECT FOR BUILD SUMMARY
          </button>
          ${activeSku && activeSku.id && activeSku.stock > 0
          ? `<button type="button" class="btn btn-outline btn-full" id="sr3d-add-cart-btn" data-sku-id="${escapeHtml(activeSku.id)}">
                   ADD SKU TO GARAGE CART
                 </button>`
          : ""
        }
        </div>
      `;

      const androidHeroVideo = customPanelBody.querySelector(".sr3d-android-hero-video");
      if (androidHeroVideo) {
        androidHeroVideo.muted = true;
        const p = androidHeroVideo.play();
        if (p && typeof p.catch === "function") p.catch(() => {});
      }

      const commitSelection = (rerender = true) => {
        state.selections[hs.id] = sel;
        state.configuredIds.add(hs.id);
        updateSummaryBadge();
        apply3DCustomisationUpdates();
        if (rerender) renderCustomisationPanel(hs);
      };

      customPanelBody.querySelectorAll("[data-sku-select]").forEach((btn) => {
        btn.addEventListener("click", () => {
          sel.skuId = btn.getAttribute("data-sku-select");
          const chosen = matches.find((m) => m.id === sel.skuId);
          if (chosen && chosen.variants && chosen.variants[0]) sel.variant = chosen.variants[0];
          commitSelection(true);
        });
      });

      customPanelBody.querySelectorAll("[data-variant-pick]").forEach((btn) => {
        btn.addEventListener("click", () => {
          sel.variant = btn.getAttribute("data-variant-pick");
          commitSelection(true);
        });
      });

      const refreshSeatLabel = () => {
        const c = SEAT_COLORS.find((x) => x.id === sel.colorId) || SEAT_COLORS[0];
        const m = SEAT_MATERIALS.find((x) => x.id === sel.materialId) || SEAT_MATERIALS[0];
        const st = SEAT_STITCHINGS.find((x) => x.id === sel.stitchingId) || SEAT_STITCHINGS[0];
        sel.variant = `${c.label} · ${m.label} · ${st.label}`;
        commitSelection(true);
      };

      customPanelBody.querySelectorAll("[data-seat-color]").forEach((btn) => {
        btn.addEventListener("click", () => {
          sel.colorId = btn.getAttribute("data-seat-color");
          refreshSeatLabel();
        });
      });
      customPanelBody.querySelectorAll("[data-seat-mat]").forEach((btn) => {
        btn.addEventListener("click", () => {
          sel.materialId = btn.getAttribute("data-seat-mat");
          refreshSeatLabel();
        });
      });
      customPanelBody.querySelectorAll("[data-seat-stitch]").forEach((btn) => {
        btn.addEventListener("click", () => {
          sel.stitchingId = btn.getAttribute("data-seat-stitch");
          refreshSeatLabel();
        });
      });

      customPanelBody.querySelectorAll("[data-hl-beam]").forEach((btn) => {
        btn.addEventListener("click", () => {
          sel.beamId = btn.getAttribute("data-hl-beam");
          const opt = hs.options.beamStyles.find((b) => b.id === sel.beamId);
          sel.variant = opt ? opt.label : sel.beamId;
          commitSelection(true);
        });
      });

      customPanelBody.querySelectorAll("[data-win-shade]").forEach((btn) => {
        btn.addEventListener("click", () => {
          sel.shadeId = btn.getAttribute("data-win-shade");
          const opt = hs.options.shades.find((s) => s.id === sel.shadeId);
          sel.variant = opt ? `${opt.label} (${opt.vlt})` : sel.shadeId;
          if (sel.shadeId.startsWith("rxc")) sel.skuId = "racex-film-rxc-5yr";
          else if (sel.shadeId.startsWith("rxg")) sel.skuId = "racex-film-rxg-3yr";
          commitSelection(true);
        });
      });

      customPanelBody.querySelectorAll("[data-info-size]").forEach((btn) => {
        btn.addEventListener("click", () => {
          sel.sizeId = btn.getAttribute("data-info-size");
          const opt = hs.options.sizes.find((s) => s.id === sel.sizeId);
          sel.variant = `${opt ? opt.label : sel.sizeId} · ${activeSku ? activeSku.name : "Android"}`;
          commitSelection(true);
        });
      });
      customPanelBody.querySelectorAll("[data-info-mode]").forEach((btn) => {
        btn.addEventListener("click", () => {
          sel.uiModeId = btn.getAttribute("data-info-mode");
          commitSelection(true);
        });
      });

      customPanelBody.querySelectorAll("[data-clus-theme]").forEach((btn) => {
        btn.addEventListener("click", () => {
          sel.themeId = btn.getAttribute("data-clus-theme");
          const opt = hs.options.themes.find((t) => t.id === sel.themeId);
          sel.variant = `12.3" Curved HD IPS · ${opt ? opt.label : sel.themeId}`;
          commitSelection(true);
        });
      });

      customPanelBody.querySelectorAll("[data-mir-mode]").forEach((btn) => {
        btn.addEventListener("click", () => {
          sel.modeId = btn.getAttribute("data-mir-mode");
          const opt = hs.options.modes.find((m) => m.id === sel.modeId);
          sel.variant = opt ? opt.label : sel.modeId;
          commitSelection(true);
        });
      });

      customPanelBody.querySelectorAll("[data-audio-finish]").forEach((btn) => {
        btn.addEventListener("click", () => {
          sel.finishId = btn.getAttribute("data-audio-finish");
          const opt = hs.options.finishes.find((f) => f.id === sel.finishId);
          sel.variant = opt ? opt.label : sel.finishId;
          commitSelection(true);
        });
      });

      customPanelBody.querySelectorAll("[data-xover-cfg]").forEach((btn) => {
        btn.addEventListener("click", () => {
          sel.configId = btn.getAttribute("data-xover-cfg");
          const opt = hs.options.configs.find((c) => c.id === sel.configId);
          sel.variant = opt ? opt.label : sel.configId;
          commitSelection(true);
        });
      });

      customPanelBody.querySelectorAll("[data-cam-model]").forEach((btn) => {
        btn.addEventListener("click", () => {
          sel.modelId = btn.getAttribute("data-cam-model");
          const opt = hs.options.models.find((c) => c.id === sel.modelId);
          sel.variant = opt ? opt.label : sel.modelId;
          commitSelection(true);
        });
      });

      const applyBtn = document.getElementById("sr3d-apply-build-btn");
      if (applyBtn) {
        applyBtn.addEventListener("click", () => {
          state.configuredIds.add(hs.id);
          updateSummaryBadge();
          applyBtn.textContent = "ADDED TO BUILD SUMMARY ✓";
          window.setTimeout(() => {
            if (applyBtn) applyBtn.textContent = "SELECT FOR BUILD SUMMARY";
          }, 1500);
        });
      }

      const cartBtn = document.getElementById("sr3d-add-cart-btn");
      if (cartBtn && store) {
        cartBtn.addEventListener("click", () => {
          const skuId = cartBtn.getAttribute("data-sku-id");
          const res = store.addToCart(skuId, 1);
          if (res && res.ok) {
            cartBtn.textContent = "ADDED TO CART ✓";
            const badge = document.getElementById("nav-cart-count");
            if (badge) badge.textContent = String(store.getCartCount());
            window.dispatchEvent(new CustomEvent("racex:cart-updated"));
          } else {
            cartBtn.textContent = (res && res.reason) || "UNAVAILABLE";
          }
        });
      }
    }

    // -------------------------------------------------------------------------
    // 12. Configuration Summary & Enquiry
    // -------------------------------------------------------------------------
    function buildSummaryRows() {
      const ids = Array.from(state.configuredIds);
      const rows = [];
      let verifiedSubtotalPaise = 0;
      let enquiryOnlyCount = 0;
      const seenSkuTotals = new Set();

      ids.forEach((id) => {
        const hs = HOTSPOTS.find((h) => h.id === id);
        if (!hs) return;
        const sel = state.selections[id] || {};
        const matches = findCatalogueMatches(hs);
        const sku = matches.find((m) => m.id === sel.skuId) || null;
        let priceLabel = "Price on Enquiry";
        if (sku && sku.pricePaise > 0 && store) {
          priceLabel = store.formatINR(sku.pricePaise);
          if (!seenSkuTotals.has(sku.id)) {
            verifiedSubtotalPaise += sku.pricePaise;
            seenSkuTotals.add(sku.id);
          } else {
            priceLabel += " (Included in System)";
          }
        } else {
          enquiryOnlyCount++;
        }
        rows.push({
          id: hs.id,
          name: hs.name,
          modelName: sku ? sku.name : "Custom Studio Fitment",
          variant: sel.variant || "Standard",
          priceLabel
        });
      });

      return { rows, verifiedSubtotalPaise, enquiryOnlyCount };
    }

    function renderSummaryPanel() {
      if (!summaryBody) return;
      const { rows, verifiedSubtotalPaise, enquiryOnlyCount } = buildSummaryRows();
      const user = store && store.auth ? store.auth.getUser() : null;

      summaryBody.innerHTML = `
        <div class="sr3d-sum-list">
          ${rows.length === 0
          ? `<p class="sr3d-spec-note">No accessories selected yet. Click any 3D component on the car to configure it.</p>`
          : rows
            .map(
              (r) => `
              <div class="sr3d-sum-row">
                <div>
                  <div class="sr3d-sum-title">${escapeHtml(r.name)}</div>
                  <div class="sr3d-sum-meta">${escapeHtml(r.modelName)}</div>
                  <div class="sr3d-sum-var">${escapeHtml(r.variant)}</div>
                </div>
                <div class="sr3d-sum-right">
                  <span class="sr3d-sum-price">${escapeHtml(r.priceLabel)}</span>
                  <div class="sr3d-sum-btns">
                    <button type="button" class="sr3d-sum-edit" data-sum-edit="${escapeHtml(r.id)}">Edit</button>
                    <button type="button" class="sr3d-sum-remove" data-sum-remove="${escapeHtml(r.id)}">Remove</button>
                  </div>
                </div>
              </div>`
            )
            .join("")
        }
        </div>

        <div class="sr3d-sum-totals">
          <div class="sr3d-sum-total-line">
            <span>VERIFIED SKU SUBTOTAL</span>
            <strong>${store ? escapeHtml(store.formatINR(verifiedSubtotalPaise)) : "₹" + verifiedSubtotalPaise / 100}</strong>
          </div>
          ${enquiryOnlyCount > 0
          ? `<div class="sr3d-sum-note">+ ${enquiryOnlyCount} custom/enquiry item(s) quoted by studio after vehicle check</div>`
          : ""
        }
        </div>

        <div class="sr3d-panel-actions">
          <button type="button" class="btn btn-outline btn-full" id="sr3d-save-cfg-btn">SAVE CONFIGURATION</button>
        </div>
        <div id="sr3d-save-feedback" class="sr3d-feedback" aria-live="polite"></div>

        <form id="sr3d-enquiry-form" class="sr3d-enq-form" novalidate>
          <span class="sr3d-opt-label">SEND BUILD ENQUIRY TO RACEX STUDIO</span>
          <input type="text" id="sr3d-enq-name" class="input" placeholder="Your name" value="${escapeHtml(user ? user.name : "")}" required />
          <input type="tel" id="sr3d-enq-phone" class="input" placeholder="10-digit mobile number" maxlength="10" value="${escapeHtml(user ? user.mobile || "" : "")}" required />
          <input type="text" id="sr3d-enq-vehicle" class="input" placeholder="Vehicle make & model (e.g. Creta / Thar)" required />
          <button type="submit" class="btn btn-gold-primary btn-full" id="sr3d-send-enq-btn">SEND ENQUIRY</button>
          <div id="sr3d-enq-feedback" class="sr3d-feedback" aria-live="polite"></div>
        </form>
      `;

      summaryBody.querySelectorAll("[data-sum-edit]").forEach((btn) => {
        btn.addEventListener("click", () => selectHotspot(btn.getAttribute("data-sum-edit")));
      });

      summaryBody.querySelectorAll("[data-sum-remove]").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.configuredIds.delete(btn.getAttribute("data-sum-remove"));
          updateSummaryBadge();
          renderSummaryPanel();
        });
      });

      const saveBtn = document.getElementById("sr3d-save-cfg-btn");
      const saveFb = document.getElementById("sr3d-save-feedback");
      if (saveBtn) {
        saveBtn.addEventListener("click", () => {
          try {
            localStorage.setItem(
              CONFIG_STORAGE_KEY,
              JSON.stringify({
                savedAt: new Date().toISOString(),
                selections: state.selections,
                configuredIds: Array.from(state.configuredIds)
              })
            );
            if (saveFb) {
              saveFb.innerHTML = `<div class="inline-banner is-ok">CONFIGURATION SAVED IN BROWSER (${rows.length} ITEMS).</div>`;
            }
          } catch (_) {
            if (saveFb) saveFb.innerHTML = `<div class="inline-banner is-error">COULD NOT SAVE CONFIGURATION LOCALLY.</div>`;
          }
        });
      }

      const enqForm = document.getElementById("sr3d-enquiry-form");
      const enqFb = document.getElementById("sr3d-enq-feedback");
      if (enqForm && store) {
        enqForm.addEventListener("submit", async (e) => {
          e.preventDefault();
          const name = (document.getElementById("sr3d-enq-name").value || "").trim();
          const phone = (document.getElementById("sr3d-enq-phone").value || "").trim();
          const vehicle = (document.getElementById("sr3d-enq-vehicle").value || "").trim();
          if (name.length < 2) {
            enqFb.innerHTML = `<div class="inline-banner is-error">ENTER YOUR NAME (MIN 2 CHARACTERS).</div>`;
            return;
          }
          if (!store.validateMobile(phone)) {
            enqFb.innerHTML = `<div class="inline-banner is-error">ENTER A VALID 10-DIGIT MOBILE NUMBER.</div>`;
            return;
          }
          if (!vehicle) {
            enqFb.innerHTML = `<div class="inline-banner is-error">ENTER VEHICLE MAKE AND MODEL.</div>`;
            return;
          }

          const cleanPhone = store.normalizeMobile(phone);
          const buildSummaryText = rows
            .map((r) => `• ${r.name}: ${r.modelName} (${r.variant}) [${r.priceLabel}]`)
            .join("\n");

          const submitBtn = document.getElementById("sr3d-send-enq-btn");
          if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.textContent = "SENDING...";
          }
          try {
            const saved = await store.submitEnquiry({
              name,
              phone: "+91 " + cleanPhone,
              vehicle,
              service: "3D Showroom Custom Build",
              requirement: buildSummaryText.slice(0, 1000),
              source: "#/3d-showroom"
            });
            const waMsg =
              `Hi ROYAL CAR ACCESSORIES,\n3D Configurator Build Enquiry:\nName: ${name}\nPhone: +91 ${cleanPhone}\nVehicle: ${vehicle}\n\nSelected Build:\n` +
              buildSummaryText;
            const waNum = (cfg.contact && cfg.contact.whatsappNumber) || "919912438876";
            window.open(`https://wa.me/${waNum}?text=${encodeURIComponent(waMsg)}`, "_blank", "noopener,noreferrer");
            enqFb.innerHTML = `<div class="inline-banner is-ok">ENQUIRY SAVED (REF ${escapeHtml(saved && saved.id ? saved.id.slice(0, 8).toUpperCase() : "OK")}) &amp; WHATSAPP OPENED.</div>`;
          } catch (err) {
            enqFb.innerHTML = `<div class="inline-banner is-error">${escapeHtml((err && err.message) || "COULD NOT REACH BACKEND API.")}</div>`;
          } finally {
            if (submitBtn) {
              submitBtn.disabled = false;
              submitBtn.textContent = "SEND ENQUIRY";
            }
          }
        });
      }
    }

    // -------------------------------------------------------------------------
    // 13. Controls, Damped ScrollTrigger & Adaptive Animation Loop
    // -------------------------------------------------------------------------
    controls.addEventListener("start", () => {
      state.userInteracted = true;
      state.autoOrbit = false;
      camAnim.active = false;
      scrollCamState.active = false;
    });

    if (btnExterior) btnExterior.addEventListener("click", () => setViewMode("exterior"));
    const camResetBtn = document.getElementById("sr3d-btn-cam-reset");
    if (camResetBtn) {
      camResetBtn.addEventListener("click", () => {
        if (state.viewMode === "interior") {
          setViewMode("interior", CABIN_VIEWS.cockpit);
        } else {
          const framing = getExteriorFraming();
          targetFov = framing.fov;
          controls.maxDistance = framing.maxDistance;
          moveCameraTo(framing.pos, framing.target);
        }
      });
    }
    if (btnInterior) btnInterior.addEventListener("click", () => setViewMode("interior", CABIN_VIEWS[state.interiorViewId] || CABIN_VIEWS.cockpit));
    if (returnExtBtn) returnExtBtn.addEventListener("click", () => setViewMode("exterior"));
    if (btnDrive) {
      btnDrive.addEventListener("click", () => {
        if (state.viewMode !== "exterior") return;
        state.driving = !state.driving;
        btnDrive.classList.toggle("is-active", state.driving);
      });
    }

    const cabinElevations = [0.96, 1.18, 1.36, 0.84];
    let elevIdx = 1;
    const _tmpDir = new THREE.Vector3();
    if (btnElevate) {
      btnElevate.addEventListener("click", () => {
        const activeElevations = state.viewMode === "interior" ? cabinElevations : getExteriorFraming().elevations;
        elevIdx = (elevIdx + 1) % activeElevations.length;
        _tmpDir.copy(camera.position);
        _tmpDir.y = activeElevations[elevIdx];
        moveCameraTo(_tmpDir, controls.target);
      });
    }

    function zoomCameraBy(factor) {
      _tmpDir.copy(camera.position).sub(controls.target);
      const nextLen = Math.max(controls.minDistance, Math.min(controls.maxDistance, _tmpDir.length() * factor));
      _tmpDir.setLength(nextLen);
      moveCameraTo(_tmpDir.add(controls.target), controls.target);
    }
    if (btnZoomIn) btnZoomIn.addEventListener("click", () => zoomCameraBy(0.78));
    if (btnZoomOut) btnZoomOut.addEventListener("click", () => zoomCameraBy(1.25));

    canvas.addEventListener(
      "wheel",
      (e) => {
        if (state.viewMode === "interior" || e.ctrlKey || e.metaKey) {
          e.preventDefault();
          zoomCameraBy(e.deltaY > 0 ? 1.10 : 0.90);
        }
      },
      { passive: false }
    );

    if (btnSummary) {
      btnSummary.addEventListener("click", () => {
        if (customPanel) customPanel.hidden = true;
        renderSummaryPanel();
        if (summaryPanel) summaryPanel.hidden = !summaryPanel.hidden;
      });
    }

    const closeCustomBtn = document.getElementById("sr3d-panel-close");
    if (closeCustomBtn) {
      closeCustomBtn.addEventListener("click", () => {
        if (customPanel) customPanel.hidden = true;
        state.selectedHotspotId = null;
        syncHotspotHighlight();
        updateProjectedPins(true);
      });
    }
    const closeSumBtn = document.getElementById("sr3d-summary-close");
    if (closeSumBtn) {
      closeSumBtn.addEventListener("click", () => {
        if (summaryPanel) summaryPanel.hidden = true;
      });
    }

    containerEl.querySelectorAll(".sr3d-hs-pill").forEach((pill) => {
      pill.addEventListener("click", () => selectHotspot(pill.getAttribute("data-hs-id")));
    });

    containerEl.querySelectorAll("[data-cabin-view]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-cabin-view");
        const view = CABIN_VIEWS[key];
        if (!view) return;
        state.interiorViewId = key;
        containerEl.querySelectorAll("[data-cabin-view]").forEach((b) => b.classList.toggle("is-active", b === btn));
        setViewMode("interior", view);
      });
    });

    // Native JS Scroll Progress & Damped Camera Orbit (zero GSAP dependency)
    let lastScrollProg = 0;
    let scrollWheelVelocity = 0;
    const progressFillEl = document.getElementById("dismantle-progress-fill");
    const sectionEl = document.getElementById("section-dismantle");

    function updateNativeScrollProgress() {
      if (!sectionEl) return;
      const rect = sectionEl.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const total = Math.max(1, sectionEl.offsetHeight - vh);
      const p = Math.max(0, Math.min(1, -rect.top / total));
      const isActive = rect.top <= 0 && rect.bottom >= vh * 0.25;

      if (progressFillEl) progressFillEl.style.transform = `scaleX(${p})`;
      if (reducedMotion) return;

      const delta = p - lastScrollProg;
      lastScrollProg = p;
      scrollWheelVelocity = Math.max(-0.45, Math.min(0.45, delta * 36));

      if (isActive && !state.userInteracted && state.viewMode === "exterior" && !state.selectedHotspotId) {
        const framing = getExteriorFraming();
        const angle = Math.PI * 0.24 + p * Math.PI * 1.45;
        const radius = framing.isNarrow
          ? framing.distance
          : 5.65 - Math.sin(p * Math.PI) * 0.9;
        const elev = framing.isNarrow
          ? framing.pos.y + Math.sin(p * Math.PI * 1.5) * 0.45
          : 1.65 + Math.sin(p * Math.PI * 1.5) * 0.55;
        scrollCamState.pos.set(Math.sin(angle) * radius, elev, Math.cos(angle) * radius);
        scrollCamState.target.copy(framing.target);
        scrollCamState.active = true;
      } else {
        scrollCamState.active = false;
      }
    }

    let scrollTicking = false;
    const onNativeScroll = () => {
      if (scrollTicking) return;
      scrollTicking = true;
      window.requestAnimationFrame(() => {
        scrollTicking = false;
        updateNativeScrollProgress();
      });
    };
    if (sectionEl) {
      window.addEventListener("scroll", onNativeScroll, { passive: true });
      updateNativeScrollProgress();
    }

    // Pause animation loop completely when offscreen!
    let disposed = false;
    let rafHandle = null;
    let isSectionVisible = false;
    let prevTs = performance.now();

    function startLoop() {
      if (disposed || rafHandle !== null) return;
      prevTs = performance.now();
      rafHandle = requestAnimationFrame(animate);
    }

    function stopLoop() {
      if (rafHandle !== null) {
        cancelAnimationFrame(rafHandle);
        rafHandle = null;
      }
    }

    const visObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          isSectionVisible = entry.isIntersecting;
          if (isSectionVisible) {
            if (!modelsLoaded && !modelsLoading) loadModels();
            startLoop();
          } else {
            stopLoop();
          }
        });
      },
      { rootMargin: "700px 0px" }
    );
    visObs.observe(sectionEl || containerEl);

    const onProductsReady = () => {
      if (state.selectedHotspotId && customPanel && !customPanel.hidden) {
        const hs = HOTSPOTS.find((h) => h.id === state.selectedHotspotId);
        if (hs) renderCustomisationPanel(hs);
      }
    };
    window.addEventListener("racex:products-ready", onProductsReady);

    function syncSize() {
      const w = canvasWrap.clientWidth || window.innerWidth;
      const h = canvasWrap.clientHeight || window.innerHeight;
      if (w < 10 || h < 10) return;
      camera.aspect = w / h;
      if (state.viewMode === "exterior") {
        const framing = getExteriorFraming();
        targetFov = framing.fov;
        camera.fov = framing.fov;
        controls.maxDistance = framing.maxDistance;
        if (!state.selectedHotspotId && !state.userInteracted) {
          camera.position.copy(framing.pos);
          controls.target.copy(framing.target);
          camAnim.active = false;
          controls.update();
        }
      }
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      updateProjectedPins(true);
    }
    syncSize();
    const resizeObs = new ResizeObserver(syncSize);
    resizeObs.observe(canvasWrap);
    const onOrientationChange = () => window.setTimeout(syncSize, 120);
    window.addEventListener("orientationchange", onOrientationChange);

    // Adaptive quality monitor (steps down DPR if consecutive frames exceed 28ms)
    let slowFrames = 0;

    function animate(ts) {
      if (disposed || !isSectionVisible) {
        rafHandle = null;
        return;
      }
      rafHandle = requestAnimationFrame(animate);

      const frameMs = ts - prevTs;
      const dt = Math.min(0.05, Math.max(0.001, frameMs / 1000));
      prevTs = ts;

      if (frameMs > 28 && frameMs < 200) {
        slowFrames++;
        if (slowFrames >= 24 && currentDpr > 1.0) {
          currentDpr = Math.max(0.95, currentDpr - 0.25);
          renderer.setPixelRatio(currentDpr);
          syncSize();
          slowFrames = 0;
        }
      } else {
        slowFrames = 0;
      }

      // Smooth damped camera transition (hotspot focus / elevation / view reset / scroll scrub)
      if (camAnim.active) {
        const alpha = 1 - Math.exp(-7.5 * dt);
        camera.position.lerp(camAnim.pos, alpha);
        controls.target.lerp(camAnim.target, alpha);
        if (camera.position.distanceToSquared(camAnim.pos) < 0.0004 && controls.target.distanceToSquared(camAnim.target) < 0.0004) {
          camera.position.copy(camAnim.pos);
          controls.target.copy(camAnim.target);
          camAnim.active = false;
        }
      } else if (scrollCamState.active && !state.userInteracted && state.viewMode === "exterior") {
        const alpha = 1 - Math.exp(-8.5 * dt);
        camera.position.lerp(scrollCamState.pos, alpha);
        controls.target.lerp(scrollCamState.target, alpha);
      }

      // Smooth 360° auto-show turntable rotation (spins display stand + car together;
      // pauses cleanly when a door is open, a hotspot is selected, or inside cabin view)
      controls.autoRotate = false;
      const anyDoorActive =
        doorState.FL.open || doorState.FR.open ||
        Math.abs(doorState.FL.current) > 0.02 || Math.abs(doorState.FR.current) > 0.02;
      const shouldSpinStand =
        state.viewMode === "exterior" &&
        !anyDoorActive &&
        !state.selectedHotspotId &&
        !reducedMotion;
      let standMoving = false;
      if (shouldSpinStand) {
        const dAng = dt * 0.28;
        turntableGroup.rotation.y += dAng;
        carRoot.rotation.y += dAng;
        standMoving = true;
      }

      // Wheel rotation during driving mode or scroll scrub
      const spin = (state.driving ? dt * 5.2 : 0) + scrollWheelVelocity;
      scrollWheelVelocity *= 0.88;
      if (Math.abs(spin) > 0.0001) {
        for (let i = 0; i < wheelNodes.length; i++) {
          const w = wheelNodes[i];
          w.obj.rotation[w.axis] += spin;
        }
      }

      // Smooth damped front door hinge animation
      let doorMoving = false;
      const doorAlpha = 1 - Math.exp(-7.5 * dt);
      ["FL", "FR"].forEach((side) => {
        const ds = doorState[side];
        if (!ds.pivot) return;
        const diff = ds.target - ds.current;
        if (Math.abs(diff) > 0.002) {
          ds.current += diff * doorAlpha;
          ds.pivot.rotation.y = ds.current;
          doorMoving = true;
        } else if (ds.current !== ds.target) {
          ds.current = ds.target;
          ds.pivot.rotation.y = ds.current;
          doorMoving = true;
        }
      });

      // Keep internal firewall seal and 3D door-card hardware hidden when doors are closed
      // so the closed exterior car body stays 100% spotless and factory-clean.
      const fwSeal = glbGroup.getObjectByName("RACEX_FirewallSeal");
      if (fwSeal) {
        fwSeal.visible =
          Math.abs(doorState.FL.current) > 0.02 || Math.abs(doorState.FR.current) > 0.02;
      }
      ["FL", "FR"].forEach((side) => {
        const ds = doorState[side];
        if (!ds || !ds.pivot) return;
        const hw = ds.pivot.getObjectByName("RACEX_DoorHardware3D_" + side);
        if (hw) hw.visible = Math.abs(ds.current) > 0.02;
      });

      controls.update();

      // Smooth interior/exterior FOV transition
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov += (targetFov - camera.fov) * (1 - Math.exp(-8.0 * dt));
        camera.updateProjectionMatrix();
      }

      // Prevent 3D cabin camera from clipping outside door cards, roof, floor or windshield
      if (state.viewMode === "interior") {
        camera.position.x = Math.max(-0.65, Math.min(0.65, camera.position.x));
        camera.position.y = Math.max(0.62, Math.min(1.42, camera.position.y));
        camera.position.z = Math.max(-1.25, Math.min(0.45, camera.position.z));
        controls.target.x = Math.max(-0.75, Math.min(0.75, controls.target.x));
        controls.target.y = Math.max(0.42, Math.min(1.40, controls.target.y));
        controls.target.z = Math.max(-1.50, Math.min(0.85, controls.target.z));
      }

      updateProjectedPins(doorMoving || standMoving);
      renderer.render(scene, camera);
    }

    // Proper full Three.js resource disposal
    function disposeScene() {
      disposed = true;
      stopLoop();
      visObs.disconnect();
      resizeObs.disconnect();
      window.removeEventListener("orientationchange", onOrientationChange);
      window.removeEventListener("racex:products-ready", onProductsReady);
      window.removeEventListener("scroll", onNativeScroll);
      controls.dispose();

      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            ["map", "normalMap", "roughnessMap", "metalnessMap", "emissiveMap", "aoMap"].forEach((k) => {
              if (m[k]) m[k].dispose();
            });
            m.dispose();
          });
        }
      });

      if (cleanupVideoWall) cleanupVideoWall();
      dracoLoader.dispose();
      pmrem.dispose();
      envTex.dispose();
      renderer.dispose();
    }

    return {
      dispose: disposeScene,
      selectHotspot,
      setViewMode,
      getState: () => state
    };
  }

  window.RACEX_SHOWROOM_3D = {
    mount: mountShowroom,
    HOTSPOTS
  };
  window.dispatchEvent(new CustomEvent("racex:showroom3d-ready"));
})();

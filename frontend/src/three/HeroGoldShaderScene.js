import * as THREE from 'three';

/**
 * Three.js port of royal-car-main's createHeroGoldRenderer.
 * Uses THREE.WebGLRenderer + THREE.OrthographicCamera + THREE.ShaderMaterial
 * to render the exact original f2–f5 scroll-scrubbed hero sequence with
 * burnished metallic gold fire, volumetric smoke, car silhouette protection,
 * tail-light isolation, corner-sparkle cleanup, and champagne-gold embers.
 */

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    // Flip Y to match original UNPACK_FLIP_Y_WEBGL = false UV orientation
    vUv = vec2(uv.x, 1.0 - uv.y);
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision mediump float;
  varying vec2 vUv;
  uniform sampler2D uTex;
  uniform vec2 uCanvasSize;
  uniform vec2 uImgSize;
  uniform float uTime;
  uniform float uFrameIdx;
  uniform float uIsPortrait;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = rot * p * 2.04 + vec2(11.3, 7.1);
      a *= 0.5;
    }
    return v;
  }

  vec3 goldRamp(float e) {
    // Exact sampled RaceX logo gold ramp on pure neutral black (#000000)
    vec3 cVoid   = vec3(0.000, 0.000, 0.000); // #000000 (racex-logo-og.jpg background)
    vec3 cDeep   = vec3(0.424, 0.282, 0.035); // #6C4809 (deep bevel bronze)
    vec3 cGold   = vec3(0.800, 0.612, 0.176); // #CC9C2D (primary RaceX gold body)
    vec3 cPeak   = vec3(0.984, 0.757, 0.192); // #FBC131 (exact peak gold pixel in RACE)

    vec3 col = mix(cVoid, cDeep, smoothstep(0.05, 0.34, e));
    col = mix(col, cGold, smoothstep(0.32, 0.68, e));
    col = mix(col, cPeak, smoothstep(0.66, 1.00, e));
    return col;
  }

  float inBox(vec2 uv, vec4 b, float feather) {
    float x = smoothstep(b.x - feather, b.x, uv.x) * (1.0 - smoothstep(b.z, b.z + feather, uv.x));
    float y = smoothstep(b.y - feather, b.y, uv.y) * (1.0 - smoothstep(b.w, b.w + feather, uv.y));
    return x * y;
  }

  float ellipseMask(vec2 uv, vec2 c, vec2 r, float feather) {
    vec2 d = (uv - c) / max(r, vec2(0.001));
    return 1.0 - smoothstep(1.0 - feather, 1.0 + feather, length(d));
  }

  void main() {
    vec2 uv = vUv;
    float cAspect = uCanvasSize.x / max(uCanvasSize.y, 1.0);
    float iAspect = uImgSize.x / max(uImgSize.y, 1.0);

    vec2 imgUv = uv;
    float edgeAlpha = 1.0;

    if (uIsPortrait < 0.5) {
      if (cAspect > iAspect) {
        float sy = iAspect / cAspect;
        imgUv.y = 0.5 + (uv.y - 0.5) * sy;
      } else {
        float sx = cAspect / iAspect;
        imgUv.x = 0.5 + (uv.x - 0.5) * sx;
      }
    } else {
      float drawW = 1.22;
      float drawH = (drawW * cAspect) / iAspect;
      float topY = max(0.16, 0.265);
      imgUv.x = 0.5 + (uv.x - 0.5) / drawW;
      imgUv.y = (uv.y - topY) / drawH;
      float inside = step(0.0, imgUv.y) * step(imgUv.y, 1.0);
      float topFade = smoothstep(0.0, 0.20, imgUv.y);
      float botFade = 1.0 - smoothstep(0.80, 1.0, imgUv.y);
      edgeAlpha = inside * topFade * botFade;
    }

    vec2 sampleUv = clamp(imgUv, 0.0, 1.0);
    float wmMask = inBox(sampleUv, vec4(0.876, 0.785, 0.934, 0.906), 0.014);
    vec3 rawCol = texture2D(uTex, sampleUv).rgb;
    if (wmMask > 0.01) {
      vec3 cleanFloor = texture2D(uTex, clamp(sampleUv - vec2(0.075, 0.0), 0.0, 1.0)).rgb;
      rawCol = mix(rawCol, cleanFloor, wmMask);
    }

    float f = uFrameIdx;
    float t2 = clamp(f / 95.0, 0.0, 1.0);
    float t3 = clamp((f - 96.0) / 95.0, 0.0, 1.0);
    float w2 = 1.0 - smoothstep(78.0, 96.0, f);
    float w3 = smoothstep(78.0, 96.0, f) * (1.0 - smoothstep(174.0, 192.0, f));
    float w4 = smoothstep(174.0, 192.0, f) * (1.0 - smoothstep(270.0, 288.0, f));
    float w5 = smoothstep(270.0, 288.0, f);

    // Debadge BMW roundel & ///M stripes across all 4 clips (rear trunk, front hood, grille, wheel hubs)
    {
      float rLuma = dot(rawCol, vec3(0.2126, 0.7152, 0.0722));
      float rMax = max(rawCol.r, max(rawCol.g, rawCol.b));
      float rBlue = rawCol.b - max(rawCol.r, rawCol.g);
      float isBadgeTone = smoothstep(0.10, 0.26, rLuma) * max(
        smoothstep(0.04, 0.14, rBlue),
        smoothstep(0.18, 0.38, rMax) * (1.0 - smoothstep(0.10, 0.24, abs(rawCol.r - rawCol.b)))
      );
      float z2 = mix(1.0, 0.36, t2);
      // Rear view trunk BMW roundel + ///M badge (f2, early f3)
      float rearLogo = (
        ellipseMask(sampleUv, vec2(0.50, 0.525), vec2(0.032 * z2, 0.040 * z2), 0.28) +
        ellipseMask(sampleUv, vec2(0.50 + 0.095 * z2, 0.578), vec2(0.028 * z2, 0.018 * z2), 0.28)
      ) * w2;
      // Transitioning rear-3/4 view trunk badge (f3)
      float midLogo = (
        ellipseMask(sampleUv, mix(vec2(0.50, 0.556), vec2(0.205, 0.532), t3), vec2(0.028, 0.032), 0.28) +
        ellipseMask(sampleUv, mix(vec2(0.53, 0.575), vec2(0.688, 0.596), t3), vec2(0.026, 0.022), 0.28)
      ) * w3;
      // Side/3/4 wheel center caps & front hood badge (f4 — fade hood ellipse before right headlight rotates into it)
      float f4HoodFade = 1.0 - smoothstep(240.0, 260.0, f);
      float sideLogo = (
        ellipseMask(sampleUv, vec2(0.562, 0.652), vec2(0.024, 0.032), 0.30) +
        ellipseMask(sampleUv, vec2(0.208, 0.655), vec2(0.024, 0.032), 0.30) +
        ellipseMask(sampleUv, vec2(0.778, 0.536), vec2(0.020, 0.018), 0.30) * f4HoodFade
      ) * w4;
      // Front view hood BMW roundel & kidney grille ///M badge (settled straight-on f5 only — clear of both headlights)
      float t5Front = smoothstep(355.0, 366.0, f);
      float frontLogo = (
        ellipseMask(sampleUv, vec2(0.500, 0.566), vec2(0.019, 0.019), 0.25) +
        ellipseMask(sampleUv, vec2(0.582, 0.619), vec2(0.017, 0.012), 0.25)
      ) * t5Front;
      float badgeHit = clamp((rearLogo + midLogo + sideLogo + frontLogo) * max(isBadgeTone, 0.45), 0.0, 1.0);
      if (badgeHit > 0.01) {
        vec3 cleanPaint = min(
          texture2D(uTex, clamp(sampleUv + vec2(0.0, -0.028), 0.0, 1.0)).rgb,
          texture2D(uTex, clamp(sampleUv + vec2(-0.028, 0.0), 0.0, 1.0)).rgb
        );
        rawCol = mix(rawCol, cleanPaint * 0.55, badgeHit);
      }
    }

    vec2 c2 = vec2(0.50, 0.58); vec2 r2 = mix(vec2(0.215, 0.245), vec2(0.088, 0.115), t2);
    vec2 c3 = vec2(0.49, 0.57); vec2 r3 = mix(vec2(0.088, 0.115), vec2(0.335, 0.185), t3);
    vec2 c4 = vec2(0.49, 0.56); vec2 r4 = vec2(0.335, 0.205);
    vec2 c5 = vec2(0.50, 0.57); vec2 r5 = vec2(0.305, 0.235);

    float carMask = clamp(
      ellipseMask(sampleUv, c2, r2, 0.22) * w2 +
      ellipseMask(sampleUv, c3, r3, 0.22) * w3 +
      ellipseMask(sampleUv, c4, r4, 0.22) * w4 +
      ellipseMask(sampleUv, c5, r5, 0.22) * w5,
      0.0, 1.0
    );

    float luma = dot(rawCol, vec3(0.2126, 0.7152, 0.0722));
    float maxC = max(rawCol.r, max(rawCol.g, rawCol.b));
    float minC = min(rawCol.r, min(rawCol.g, rawCol.b));
    float sat = (maxC - minC) / max(maxC, 0.0001);
    float rExcess = max(0.0, rawCol.r - max(rawCol.g, rawCol.b));
    float isCoolWhite = smoothstep(0.74, 0.92, rawCol.b / max(rawCol.r, 0.001)) * smoothstep(0.72, 0.90, rawCol.g / max(rawCol.r, 0.001));

    float lUp    = dot(texture2D(uTex, clamp(sampleUv + vec2(0.0, -0.022), 0.0, 1.0)).rgb, vec3(0.2126, 0.7152, 0.0722));
    float lDown  = dot(texture2D(uTex, clamp(sampleUv + vec2(0.0,  0.022), 0.0, 1.0)).rgb, vec3(0.2126, 0.7152, 0.0722));
    float lLeft  = dot(texture2D(uTex, clamp(sampleUv + vec2(-0.022, 0.0), 0.0, 1.0)).rgb, vec3(0.2126, 0.7152, 0.0722));
    float lRight = dot(texture2D(uTex, clamp(sampleUv + vec2( 0.022, 0.0), 0.0, 1.0)).rgb, vec3(0.2126, 0.7152, 0.0722));
    float minNeigh = min(min(lUp, lDown), min(lLeft, lRight));
    float onDarkCarBody = 1.0 - smoothstep(0.04, 0.11, minNeigh);

    float zoom2 = mix(1.0, 0.36, t2);
    vec2 tailC2 = vec2(0.50, 0.548);
    vec2 tailR2 = vec2(0.185, 0.036) * zoom2;
    float tailZone2 = ellipseMask(sampleUv, tailC2, tailR2, 0.25) * (1.0 - ellipseMask(sampleUv, tailC2, vec2(0.036 * zoom2, 0.05), 0.2));

    vec2 tailC3 = mix(vec2(0.50, 0.558), vec2(0.185, 0.535), t3);
    vec2 tailR3 = mix(vec2(0.068, 0.022), vec2(0.055, 0.024), t3);
    float tailZone3 = ellipseMask(sampleUv, tailC3, tailR3, 0.25);

    float tailZone4 = ellipseMask(sampleUv, vec2(0.175, 0.535), vec2(0.048, 0.024), 0.25);
    float tailZone = clamp(tailZone2 * w2 + tailZone3 * w3 + tailZone4 * w4, 0.0, 1.0);

    float isTailLed = tailZone * onDarkCarBody * smoothstep(0.46, 0.68, rawCol.r) * smoothstep(0.62, 0.86, sat) * (1.0 - smoothstep(0.16, 0.34, rawCol.g));

    float isFlameRed = smoothstep(0.020, 0.11, rExcess) * smoothstep(0.14, 0.42, sat) * (1.0 - isCoolWhite);
    float goldSelect = isFlameRed * (1.0 - isTailLed);

    vec2 fireP = vec2((uv.x - 0.5) * 3.1 * (uIsPortrait > 0.5 ? 0.72 : 1.0), (1.0 - uv.y) * 2.5);
    vec2 q = vec2(
      fbm(fireP + vec2(0.0, -uTime * 0.26)),
      fbm(fireP + vec2(5.2, -uTime * 0.34 + 1.3))
    );
    vec2 r = vec2(
      fbm(fireP + 2.3 * q + vec2(1.7, -uTime * 0.48)),
      fbm(fireP + 2.3 * q + vec2(8.3, -uTime * 0.62))
    );
    float smokeField = fbm(fireP * 1.2 + 1.8 * r + vec2(0.0, -uTime * 0.24));
    float rawFlame = fbm(fireP * 1.75 + 2.2 * r + vec2(0.0, -uTime * 0.60));
    float flameRidge = pow(clamp(1.0 - abs(rawFlame * 2.0 - 1.0), 0.0, 1.0), 2.35);
    float liveEnergy = clamp(smokeField * 0.48 + flameRidge * 0.68, 0.0, 1.0);

    float rawE = clamp(max(luma * 1.04, rawCol.r * 0.86 - 0.08), 0.0, 1.0);
    float flameE = pow(smoothstep(0.11, 0.96, rawE), 1.32);
    float surge = mix(0.86, 0.70 + 0.36 * liveEnergy, 1.0 - carMask * 0.90);
    vec3 bakedGold = goldRamp(clamp(flameE * surge, 0.0, 0.98));

    vec3 baseCol = mix(rawCol, bakedGold, goldSelect);

    float pureBlackKeep = carMask * (1.0 - smoothstep(0.04, 0.16, maxC));
    baseCol = mix(baseCol, rawCol * 0.90, pureBlackKeep);

    float bgMask = 1.0 - carMask;
    float flankShape = smoothstep(0.08, 0.32, abs(uv.x - 0.5)) * 0.78 + 0.24;
    float vertShape = smoothstep(0.05, 0.55, uv.y) * (1.0 - smoothstep(0.75, 0.98, uv.y) * 0.48);
    float floorZone = smoothstep(0.74, 0.88, uv.y);

    float volDensity = smoothstep(0.36, 0.90, liveEnergy) * vertShape * flankShape;
    float shapedVol = pow(volDensity, 1.65) * (0.34 + 0.36 * smoothstep(0.12, 0.65, rawE + 0.14));
    vec3 liveGold = goldRamp(clamp(shapedVol * 0.95, 0.0, 0.96)) * bgMask;

    vec3 finalCol = mix(vec3(0.0, 0.0, 0.0), baseCol, edgeAlpha);
    vec3 liveLayer = liveGold * 0.42;
    finalCol = 1.0 - (1.0 - finalCol) * (1.0 - liveLayer);

    float floorShimmer = floorZone * bgMask * smoothstep(0.38, 0.86, fbm(vec2(uv.x * 9.0, uv.y * 4.5 - uTime * 0.42))) * 0.16;
    finalCol = 1.0 - (1.0 - finalCol) * (1.0 - goldRamp(0.74) * floorShimmer);

    vec2 sparkGrid = vec2(uv.x * 18.0, uv.y * 11.0 + uTime * 1.25);
    vec2 sCell = floor(sparkGrid);
    vec2 sF = fract(sparkGrid) - 0.5;
    float sSeed = hash21(sCell);
    vec2 sOff = vec2(sin(uTime * 1.7 + sSeed * 19.0) * 0.24, (hash21(sCell + 3.7) - 0.5) * 0.34);
    float sDist = length(sF - sOff);
    float sBright = step(0.86, sSeed) * smoothstep(0.085, 0.0, sDist) * (0.45 + 0.55 * sin(uTime * 4.0 + sSeed * 25.0));
    float sparkMask = bgMask * smoothstep(0.94, 0.10, uv.y);
    finalCol = finalCol + vec3(0.984, 0.757, 0.192) * sBright * sparkMask * 0.78;

    gl_FragColor = vec4(clamp(finalCol, 0.0, 1.0), 1.0);
  }
`;

export function createHeroGoldShaderScene(canvas) {
  if (!canvas) return null;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: false,
      antialias: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
  } catch {
    return null;
  }

  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const texture = new THREE.Texture();
  texture.flipY = false;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;

  const uniforms = {
    uTex: { value: texture },
    uCanvasSize: { value: new THREE.Vector2(1, 1) },
    uImgSize: { value: new THREE.Vector2(1920, 1080) },
    uTime: { value: 0 },
    uFrameIdx: { value: 0 },
    uIsPortrait: { value: 0 },
  };

  const geometry = new THREE.PlaneGeometry(2, 2);
  const material = new THREE.ShaderMaterial({
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    uniforms,
    depthTest: false,
    depthWrite: false,
  });

  const quad = new THREE.Mesh(geometry, material);
  scene.add(quad);

  let hasFrame = false;
  let lastW = 0;
  let lastH = 0;

  return {
    setFrame(img) {
      if (!img || !img.naturalWidth) return;
      uniforms.uImgSize.value.set(img.naturalWidth, img.naturalHeight);
      texture.image = img;
      texture.needsUpdate = true;
      hasFrame = true;
    },
    render(timeSec, frameIdx) {
      if (!hasFrame) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 1 || rect.height < 1) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      const targetW = Math.max(1, Math.round(rect.width * dpr));
      const targetH = Math.max(1, Math.round(rect.height * dpr));
      if (targetW !== lastW || targetH !== lastH) {
        renderer.setPixelRatio(1);
        renderer.setSize(targetW, targetH, false);
        lastW = targetW;
        lastH = targetH;
      }
      uniforms.uCanvasSize.value.set(targetW, targetH);
      uniforms.uTime.value = timeSec;
      uniforms.uFrameIdx.value = frameIdx;
      uniforms.uIsPortrait.value = rect.height > rect.width ? 1.0 : 0.0;
      renderer.render(scene, camera);
    },
    dispose() {
      texture.dispose();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    },
  };
}

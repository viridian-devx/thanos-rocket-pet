import * as THREE from "three";

/**
 * Weathered deep Titan plum-violet skin texture (matte, cinematic, NOT pastel lilac!)
 */
function createSkinTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#5f4378";
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1100; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 1 + Math.random() * 4.5;
    ctx.fillStyle =
      Math.random() > 0.5
        ? "rgba(42, 26, 58, 0.2)"
        : "rgba(116, 88, 142, 0.14)";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Brushed dark metal / antique gold PBR texture
 */
function createMetalTexture(baseHex, streakHex, contrast = 0.14) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = streakHex;
  for (let i = 0; i < 280; i++) {
    ctx.lineWidth = 0.5 + Math.random() * 1.4;
    ctx.globalAlpha = 0.05 + Math.random() * contrast;
    const y = Math.random() * 256;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y + (Math.random() - 0.5) * 6);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function extrudeShape(points, depth, bevel = 0.03) {
  const s = new THREE.Shape();
  s.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    s.lineTo(points[i][0], points[i][1]);
  }
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 3,
  });
  geo.center();
  return geo;
}

/**
 * V4 Complete Overhaul: Imposing MCU Avengers: Endgame Warlord Thanos
 * - Heroic ~5-head broad V-taper Titan silhouette (tall, commanding, NOT squat/chubby!)
 * - Iconic Endgame dual-crested Golden Battle Helmet framing a chiseled angular jaw
 * - Fierce narrow glowing icy-blue eyes shadowed under helmet brow visor
 * - Layered antique gold + dark gunmetal war armor + tasset battle skirt + heavy greaves
 * - Forged Uru Infinity Gauntlet (left arm) with all 6 vividly glowing Infinity Stones
 * - Massive Double-Bladed Titan Sword (right hand) + sweeping slash arc VFX
 */
export function buildThanosModel() {
  const root = new THREE.Group();
  root.name = "Thanos";

  const skinTex = createSkinTexture();
  const gunmetalTex = createMetalTexture("#1f2530", "#4d586b", 0.14);
  const steelTex = createMetalTexture("#7f8b9c", "#dce6f2", 0.22);
  const goldTex = createMetalTexture("#c89128", "#ffdf82", 0.18);
  const uruTex = createMetalTexture("#bd8422", "#ffe088", 0.16);

  const skinMat = new THREE.MeshStandardMaterial({
    map: skinTex,
    roughness: 0.72,
    metalness: 0.04,
  });
  const skinShadowMat = new THREE.MeshStandardMaterial({
    color: 0x3f2952,
    roughness: 0.78,
    metalness: 0.04,
  });
  const gunmetalMat = new THREE.MeshStandardMaterial({
    map: gunmetalTex,
    roughness: 0.36,
    metalness: 0.84,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    map: steelTex,
    roughness: 0.22,
    metalness: 0.94,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    map: goldTex,
    roughness: 0.26,
    metalness: 0.92,
  });
  const uruMat = new THREE.MeshStandardMaterial({
    map: uruTex,
    roughness: 0.24,
    metalness: 0.92,
  });
  const darkClothMat = new THREE.MeshStandardMaterial({
    color: 0x16121d,
    roughness: 0.88,
    metalness: 0.08,
  });
  const eyeGlowMat = new THREE.MeshStandardMaterial({
    color: 0xbfdbfe,
    emissive: 0x60a5fa,
    emissiveIntensity: 2.2,
    roughness: 0.1,
  });

  const body = new THREE.Group();
  body.name = "body";
  root.add(body);

  // ===== TORSO (Heroic Broad V-Taper Warlord Physique) =====
  const torso = new THREE.Group();
  torso.position.set(0, 1.56, 0);
  body.add(torso);

  // Athletic tapered gunmetal torso core
  const torsoCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.4, 1.12, 24),
    gunmetalMat,
  );
  torsoCore.scale.set(1.18, 1.0, 0.76);
  torsoCore.position.y = 0.22;
  torso.add(torsoCore);

  // Sharp angular layered gold chest cuirass
  const mainCuirass = new THREE.Mesh(
    extrudeShape(
      [
        [-0.64, 0.42],
        [0.64, 0.42],
        [0.52, -0.05],
        [0.36, -0.34],
        [0, -0.46],
        [-0.36, -0.34],
        [-0.52, -0.05],
      ],
      0.16,
      0.04,
    ),
    goldMat,
  );
  mainCuirass.scale.set(1.0, 0.9, 1.0);
  mainCuirass.position.set(0, 0.34, 0.36);
  mainCuirass.rotation.x = -0.14;
  torso.add(mainCuirass);

  // Inset dark armored pectoral facets
  [-1, 1].forEach((side) => {
    const facet = new THREE.Mesh(
      extrudeShape(
        [
          [side * 0.08, 0.26],
          [side * 0.5, 0.31],
          [side * 0.42, -0.12],
          [side * 0.08, -0.2],
        ],
        0.09,
        0.025,
      ),
      gunmetalMat,
    );
    facet.position.set(0, 0.35, 0.44);
    facet.rotation.x = -0.14;
    facet.rotation.y = side * -0.14;
    torso.add(facet);
  });

  // Center sternal blade-crest
  const crest = new THREE.Mesh(
    extrudeShape(
      [
        [0, 0.44],
        [0.09, 0.14],
        [0.06, -0.36],
        [0, -0.44],
        [-0.06, -0.36],
        [-0.09, 0.14],
      ],
      0.08,
      0.02,
    ),
    goldMat,
  );
  crest.position.set(0, 0.34, 0.49);
  crest.rotation.x = -0.14;
  torso.add(crest);

  // V-shaped segmented waist & ab plates
  for (let i = 0; i < 3; i++) {
    const w = 0.54 - i * 0.07;
    const plate = new THREE.Mesh(
      extrudeShape(
        [
          [-w, 0.07],
          [w, 0.07],
          [w * 0.85, -0.07],
          [0, -0.11],
          [-w * 0.85, -0.07],
        ],
        0.1,
        0.02,
      ),
      i === 1 ? gunmetalMat : goldMat,
    );
    plate.scale.set(0.86, 1.0, 1.0);
    plate.position.set(0, -0.06 - i * 0.13, 0.36 - i * 0.02);
    torso.add(plate);
  }

  // Heavy sweeping back carapace
  const backArmor = new THREE.Mesh(
    extrudeShape(
      [
        [-0.58, 0.42],
        [0.58, 0.42],
        [0.4, -0.36],
        [0, -0.44],
        [-0.4, -0.36],
      ],
      0.16,
      0.04,
    ),
    gunmetalMat,
  );
  backArmor.position.set(0, 0.34, -0.32);
  backArmor.rotation.x = 0.1;
  torso.add(backArmor);

  const backSpine = new THREE.Mesh(
    extrudeShape(
      [
        [-0.1, 0.44],
        [0.1, 0.44],
        [0.06, -0.42],
        [-0.06, -0.42],
      ],
      0.09,
      0.02,
    ),
    goldMat,
  );
  backSpine.position.set(0, 0.35, -0.42);
  torso.add(backSpine);

  // High armored collar gorget framing neck
  const gorget = new THREE.Mesh(
    new THREE.CylinderGeometry(0.4, 0.5, 0.24, 24, 1, true),
    goldMat.clone(),
  );
  gorget.material.side = THREE.DoubleSide;
  gorget.scale.set(1.16, 1.0, 0.9);
  gorget.position.set(0, 0.78, -0.02);
  torso.add(gorget);

  // Battle belt & dramatic flowing war-skirt tassets
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.5, 0.22, 24), darkClothMat);
  belt.scale.set(1.12, 1.0, 0.8);
  belt.position.set(0, -0.42, 0);
  torso.add(belt);

  const beltBuckle = new THREE.Mesh(
    extrudeShape(
      [
        [-0.16, 0.13],
        [0.16, 0.13],
        [0.12, -0.14],
        [0, -0.19],
        [-0.12, -0.14],
      ],
      0.08,
      0.02,
    ),
    goldMat,
  );
  beltBuckle.position.set(0, -0.42, 0.41);
  torso.add(beltBuckle);

  // Sharp front center banner-tasset
  const frontTasset = new THREE.Mesh(
    extrudeShape(
      [
        [-0.18, 0.32],
        [0.18, 0.32],
        [0.14, -0.26],
        [0, -0.38],
        [-0.14, -0.26],
      ],
      0.055,
      0.018,
    ),
    gunmetalMat,
  );
  frontTasset.position.set(0, -0.78, 0.37);
  frontTasset.rotation.x = -0.1;
  torso.add(frontTasset);

  const frontTassetGold = new THREE.Mesh(
    extrudeShape(
      [
        [-0.1, 0.26],
        [0.1, 0.26],
        [0.06, -0.2],
        [0, -0.29],
        [-0.06, -0.2],
      ],
      0.05,
      0.012,
    ),
    goldMat,
  );
  frontTassetGold.position.set(0, -0.78, 0.4);
  frontTassetGold.rotation.x = -0.1;
  torso.add(frontTassetGold);

  [-1, 1].forEach((side) => {
    const tasset = new THREE.Mesh(
      extrudeShape(
        [
          [-0.22, 0.3],
          [0.22, 0.3],
          [0.26, -0.28],
          [-0.16, -0.22],
        ],
        0.06,
        0.018,
      ),
      goldMat,
    );
    tasset.rotation.y = side * (Math.PI / 2 - 0.14);
    tasset.rotation.z = side * 0.18;
    tasset.position.set(side * 0.52, -0.75, 0.04);
    torso.add(tasset);

    const tassetInlay = new THREE.Mesh(
      extrudeShape(
        [
          [-0.15, 0.22],
          [0.15, 0.22],
          [0.18, -0.18],
          [-0.12, -0.15],
        ],
        0.05,
        0.012,
      ),
      gunmetalMat,
    );
    tassetInlay.rotation.y = side * (Math.PI / 2 - 0.14);
    tassetInlay.rotation.z = side * 0.18;
    tassetInlay.position.set(side * 0.555, -0.75, 0.04);
    torso.add(tassetInlay);
  });

  // Back tasset cape-guard
  const backTasset = new THREE.Mesh(
    extrudeShape(
      [
        [-0.36, 0.3],
        [0.36, 0.3],
        [0.44, -0.34],
        [-0.44, -0.34],
      ],
      0.06,
      0.018,
    ),
    gunmetalMat,
  );
  backTasset.position.set(0, -0.78, -0.36);
  backTasset.rotation.x = 0.14;
  torso.add(backTasset);

  // ===== HEAD + ICONIC ENDGAME GOLDEN BATTLE HELMET =====
  const head = new THREE.Group();
  head.name = "head";
  head.position.set(0, 1.0, 0.02);
  torso.add(head);

  // Thick Titan neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.31, 0.32, 18), skinMat);
  neck.position.set(0, -0.1, -0.02);
  head.add(neck);

  // Chiseled angular skull & strong Titan jaw (NO goofy balloon cheeks!)
  const faceCore = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.23, 0.44, 10), skinMat);
  faceCore.scale.set(0.98, 1.0, 1.04);
  faceCore.position.set(0, 0.18, 0.06);
  head.add(faceCore);

  // Sculpted sharp jawblock with beveled tapered chin
  const jawGeo = extrudeShape(
    [
      [-0.22, 0.12],
      [0.22, 0.12],
      [0.17, -0.1],
      [0.08, -0.18],
      [-0.08, -0.18],
      [-0.17, -0.1],
    ],
    0.26,
    0.04,
  );
  const jaw = new THREE.Mesh(jawGeo, skinMat);
  jaw.position.set(0, 0.04, 0.18);
  jaw.rotation.x = 0.12;
  head.add(jaw);

  // Subtle chiseled vertical chin ridges (sleek, recessed, NOT sausages!)
  for (let i = -2; i <= 2; i++) {
    const groove = new THREE.Mesh(
      new THREE.BoxGeometry(0.024, 0.18, 0.04),
      i === 0 ? skinShadowMat : skinMat,
    );
    groove.position.set(i * 0.042, -0.055, 0.335 - Math.abs(i) * 0.014);
    groove.rotation.x = 0.18;
    head.add(groove);
  }

  // Sharp angular nose
  const nose = new THREE.Mesh(
    extrudeShape(
      [
        [0, 0.1],
        [0.06, -0.06],
        [0, -0.08],
        [-0.06, -0.06],
      ],
      0.08,
      0.018,
    ),
    skinShadowMat,
  );
  nose.position.set(0, 0.18, 0.34);
  nose.rotation.x = -0.15;
  head.add(nose);

  // Serious thin menacing mouth scowl
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.024, 0.04), skinShadowMat);
  mouth.position.set(0, 0.065, 0.345);
  head.add(mouth);

  // Deep shadow recess behind eyes so glowing eyes pop menacingly under helmet!
  const eyeShadowBand = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.12), skinShadowMat);
  eyeShadowBand.position.set(0, 0.27, 0.27);
  head.add(eyeShadowBand);

  // Fierce narrow glowing icy-blue Titan eyes
  const makeEye = (side) => {
    const eye = new THREE.Mesh(
      extrudeShape(
        [
          [-0.055, 0.012],
          [0.055, -0.008],
          [0.045, -0.024],
          [-0.048, -0.016],
        ],
        0.025,
        0.006,
      ),
      eyeGlowMat,
    );
    eye.position.set(side * 0.115, 0.268, 0.335);
    eye.rotation.z = side * 0.22; // fierce V-slanted stare!
    return eye;
  };
  const eyeL = makeEye(1);
  const eyeR = makeEye(-1);
  head.add(eyeL, eyeR);

  // ---- ICONIC MCU ENDGAME GOLDEN BATTLE HELMET ----
  const helmet = new THREE.Group();
  helmet.name = "helmet";
  head.add(helmet);

  // Main brushed-gold dome wrapping cranium
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.37, 26, 20, 0, Math.PI * 2, 0, Math.PI * 0.62),
    goldMat.clone(),
  );
  dome.material.side = THREE.DoubleSide;
  dome.scale.set(0.95, 1.05, 1.04);
  dome.position.set(0, 0.28, -0.01);
  helmet.add(dome);

  // Rear dark neck guard armor
  const rearGuard = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.4, 0.36, 18, 1, true, Math.PI * 0.55, Math.PI * 0.9),
    gunmetalMat.clone(),
  );
  rearGuard.material.side = THREE.DoubleSide;
  rearGuard.position.set(0, 0.18, -0.04);
  helmet.add(rearGuard);

  // Dramatic front pointed crown brow visor (casts brooding shadow over eyes!)
  const visor = new THREE.Mesh(
    extrudeShape(
      [
        [-0.36, 0.08],
        [-0.18, 0.12],
        [0, 0.18],
        [0.18, 0.12],
        [0.36, 0.08],
        [0.32, -0.04],
        [0.12, -0.02],
        [0, -0.09],
        [-0.12, -0.02],
        [-0.32, -0.04],
      ],
      0.1,
      0.02,
    ),
    goldMat,
  );
  visor.position.set(0, 0.41, 0.31);
  visor.rotation.x = 0.14;
  helmet.add(visor);

  // Swept-back central gold dorsal mohawk crest
  const helmetCrest = new THREE.Mesh(
    extrudeShape(
      [
        [0, 0.2],
        [0.32, 0.06],
        [0.44, -0.14],
        [0.24, -0.12],
        [-0.24, -0.04],
        [-0.34, 0.06],
      ],
      0.075,
      0.018,
    ),
    goldMat,
  );
  helmetCrest.rotation.y = Math.PI / 2;
  helmetCrest.position.set(0, 0.62, -0.02);
  helmet.add(helmetCrest);

  // Sharp angular cheek-guards framing Thanos's chiseled jaw!
  [-1, 1].forEach((side) => {
    const guard = new THREE.Mesh(
      extrudeShape(
        [
          [side * -0.06, 0.24],
          [side * 0.12, 0.24],
          [side * 0.14, -0.16],
          [side * -0.02, -0.28],
          [side * -0.09, -0.04],
        ],
        0.08,
        0.018,
      ),
      goldMat,
    );
    guard.position.set(side * 0.285, 0.15, 0.16);
    guard.rotation.y = side * -0.58;
    guard.rotation.z = side * 0.1;
    helmet.add(guard);

    // Dual subtle angular temple wing ridges
    const wing = new THREE.Mesh(
      extrudeShape(
        [
          [0, 0],
          [side * 0.16, 0.26],
          [side * 0.05, 0.12],
          [side * -0.02, 0.02],
        ],
        0.05,
        0.014,
      ),
      goldMat,
    );
    wing.position.set(side * 0.34, 0.48, 0.02);
    wing.rotation.y = side * -0.35;
    wing.rotation.x = -0.32;
    helmet.add(wing);
  });

  // ===== SWEEPING LAYERED WARLORD PAULDRONS =====
  const makePauldron = (side) => {
    const p = new THREE.Group();
    const top = new THREE.Mesh(
      new THREE.SphereGeometry(0.39, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
      goldMat.clone(),
    );
    top.material.side = THREE.DoubleSide;
    top.scale.set(1.22, 0.84, 1.08);
    top.rotation.z = side * -0.44;
    top.position.set(side * 0.05, 0.12, 0);
    p.add(top);

    const mid = new THREE.Mesh(
      new THREE.SphereGeometry(0.34, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.54),
      gunmetalMat.clone(),
    );
    mid.material.side = THREE.DoubleSide;
    mid.scale.set(1.16, 0.78, 1.04);
    mid.rotation.z = side * -0.62;
    mid.position.set(side * 0.1, -0.02, 0);
    p.add(mid);

    const fin = new THREE.Mesh(
      extrudeShape(
        [
          [0, 0],
          [side * 0.24, 0.16],
          [side * 0.14, 0.28],
          [0, 0.18],
        ],
        0.07,
        0.018,
      ),
      goldMat,
    );
    fin.position.set(side * 0.08, 0.31, 0);
    p.add(fin);
    return p;
  };

  // ===== RIGHT ARM (-X) + MASSIVE DOUBLE-BLADED TITAN SWORD =====
  const shoulderR = new THREE.Group();
  shoulderR.position.set(-0.84, 0.54, 0);
  torso.add(shoulderR);
  shoulderR.add(makePauldron(-1));

  const upperArmR = new THREE.Mesh(new THREE.CapsuleGeometry(0.21, 0.42, 8, 16), skinMat);
  upperArmR.position.set(-0.08, -0.31, 0);
  shoulderR.add(upperArmR);

  const elbowR = new THREE.Group();
  elbowR.position.set(-0.08, -0.6, 0);
  shoulderR.add(elbowR);

  const bracerR = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.215, 0.56, 18), gunmetalMat);
  bracerR.position.set(0, -0.27, 0);
  elbowR.add(bracerR);

  const bracerGoldR = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.032, 10, 22), goldMat);
  bracerGoldR.rotation.x = Math.PI / 2;
  bracerGoldR.position.set(0, -0.04, 0);
  elbowR.add(bracerGoldR);

  const fistR = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 14), skinMat);
  fistR.scale.set(1.0, 0.96, 1.08);
  fistR.position.set(0, -0.6, 0.02);
  elbowR.add(fistR);

  // Iconic Endgame Double-Bladed Sword ("Helicopter Blade")
  const sword = new THREE.Group();
  sword.name = "doubleBladedSword";
  sword.position.set(-0.02, -0.62, 0.14);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.72, 12), darkClothMat);
  grip.rotation.x = Math.PI / 2;
  sword.add(grip);
  [-0.36, 0.36].forEach((z) => {
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.1, 12), goldMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0, z);
    sword.add(collar);
  });
  const makeBlade = (dir) => {
    const geo = extrudeShape(
      [
        [0, -0.14],
        [1.15, -0.12],
        [1.42, 0.0],
        [1.12, 0.16],
        [0, 0.08],
      ],
      0.042,
      0.015,
    );
    const blade = new THREE.Mesh(geo, steelMat);
    blade.rotation.y = dir > 0 ? -Math.PI / 2 : Math.PI / 2;
    blade.position.set(0, 0, dir * 1.05);
    return blade;
  };
  sword.add(makeBlade(1), makeBlade(-1));

  // Sweeping metallic-purple slash arc VFX (only visible in `slash`)
  const slashArc = new THREE.Mesh(
    new THREE.TorusGeometry(1.45, 0.09, 10, 48, Math.PI * 1.15),
    new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
    }),
  );
  slashArc.rotation.set(Math.PI / 2 - 0.3, 0, -0.8);
  slashArc.position.set(0.55, 0.15, 0.35);
  slashArc.visible = false;
  sword.add(slashArc);

  elbowR.add(sword);

  // ===== LEFT ARM (+X) + FORGED URU INFINITY GAUNTLET =====
  const shoulderL = new THREE.Group();
  shoulderL.position.set(0.84, 0.54, 0);
  torso.add(shoulderL);
  shoulderL.add(makePauldron(1));

  const upperArmL = new THREE.Mesh(new THREE.CapsuleGeometry(0.21, 0.42, 8, 16), skinMat);
  upperArmL.position.set(0.08, -0.31, 0);
  shoulderL.add(upperArmL);

  const elbowL = new THREE.Group();
  elbowL.position.set(0.08, -0.6, 0);
  shoulderL.add(elbowL);

  const gauntletCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.255, 0.58, 22), uruMat);
  gauntletCuff.position.set(0, -0.27, 0);
  elbowL.add(gauntletCuff);

  [-0.02, -0.26, -0.5].forEach((y) => {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.246, 0.025, 10, 22), goldMat);
    band.rotation.x = Math.PI / 2;
    band.position.set(0, y, 0);
    elbowL.add(band);
  });

  const gauntletHand = new THREE.Group();
  gauntletHand.position.set(0, -0.62, 0.02);
  elbowL.add(gauntletHand);

  const palm = new THREE.Mesh(
    extrudeShape(
      [
        [-0.18, 0.15],
        [0.18, 0.15],
        [0.16, -0.15],
        [-0.16, -0.15],
      ],
      0.2,
      0.04,
    ),
    uruMat,
  );
  gauntletHand.add(palm);

  const fingers = [];
  for (let i = 0; i < 4; i++) {
    const fg = new THREE.Group();
    const xOff = -0.115 + i * 0.077;
    fg.position.set(xOff, -0.16, 0.02);
    const seg = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.14, 6, 10), uruMat);
    seg.position.set(0, -0.08, 0);
    fg.add(seg);
    gauntletHand.add(fg);
    fingers.push(fg);
  }
  const thumb = new THREE.Group();
  thumb.position.set(-0.19, 0.02, 0.05);
  const thumbSeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.13, 6, 10), uruMat);
  thumbSeg.position.set(-0.06, -0.04, 0.02);
  thumbSeg.rotation.z = 0.65;
  thumb.add(thumbSeg);
  gauntletHand.add(thumb);

  // 6 Vivid Faceted Infinity Stones mounted prominently on +Z face!
  const stoneDefs = [
    { color: 0xc04dff, pos: [0.115, -0.095, 0.155], r: 0.048 }, // Power
    { color: 0x3b82f6, pos: [0.038, -0.095, 0.155], r: 0.048 }, // Space
    { color: 0xef4444, pos: [-0.038, -0.095, 0.155], r: 0.048 }, // Reality
    { color: 0xf97316, pos: [-0.115, -0.095, 0.155], r: 0.048 }, // Soul
    { color: 0xfde047, pos: [0.0, 0.048, 0.165], r: 0.078 }, // Mind
    { color: 0x22c55e, pos: [-0.205, 0.025, 0.125], r: 0.05 }, // Time
  ];
  const stoneMats = [];
  for (const s of stoneDefs) {
    const mat = new THREE.MeshStandardMaterial({
      color: s.color,
      emissive: s.color,
      emissiveIntensity: 2.5,
      roughness: 0.05,
      metalness: 0.12,
    });
    stoneMats.push(mat);
    const bezel = new THREE.Mesh(
      new THREE.CylinderGeometry(s.r * 1.18, s.r * 1.3, 0.034, 12),
      goldMat,
    );
    bezel.rotation.x = Math.PI / 2;
    bezel.position.set(s.pos[0], s.pos[1], s.pos[2] - 0.016);
    gauntletHand.add(bezel);

    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(s.r, 1), mat);
    gem.position.set(...s.pos);
    gem.scale.set(1.0, 1.0, 0.65);
    gauntletHand.add(gem);
  }

  // Cosmic snap burst VFX
  const snapBurst = new THREE.Group();
  snapBurst.position.set(0, 0.04, 0.3);
  snapBurst.visible = false;
  snapBurst.add(
    new THREE.Mesh(
      new THREE.TorusGeometry(0.5, 0.03, 12, 40),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.94 }),
    ),
  );
  const ring2 = new THREE.Mesh(
    new THREE.TorusGeometry(0.34, 0.024, 10, 32),
    new THREE.MeshBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.9 }),
  );
  ring2.rotation.set(0.6, 0.4, 0);
  snapBurst.add(ring2);
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const len = i % 2 === 0 ? 0.58 : 0.34;
    const spike = new THREE.Mesh(
      new THREE.ConeGeometry(0.03, len, 6),
      new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xfff8c4 : 0xd8b4fe,
        transparent: true,
        opacity: 0.94,
      }),
    );
    spike.position.set(Math.cos(angle) * (len * 0.54), Math.sin(angle) * (len * 0.54), 0);
    spike.rotation.z = angle - Math.PI / 2;
    snapBurst.add(spike);
  }
  gauntletHand.add(snapBurst);

  const gauntletLight = new THREE.PointLight(0xffcf55, 2.8, 3.6);
  gauntletLight.position.set(0, 0.02, 0.5);
  gauntletHand.add(gauntletLight);

  // ===== LONG POWERFUL LEGS & HEAVY GREAVES =====
  const makeLeg = (side) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.29, 1.02, 0);
    body.add(hip);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.5, 18), darkClothMat);
    thigh.position.set(0, -0.24, 0);
    hip.add(thigh);

    const thighGuard = new THREE.Mesh(
      extrudeShape(
        [
          [-0.14, 0.2],
          [0.14, 0.2],
          [0.11, -0.18],
          [-0.11, -0.18],
        ],
        0.08,
        0.02,
      ),
      gunmetalMat,
    );
    thighGuard.position.set(side * 0.04, -0.24, 0.16);
    hip.add(thighGuard);

    const knee = new THREE.Mesh(
      extrudeShape(
        [
          [0, 0.14],
          [0.14, 0],
          [0, -0.14],
          [-0.14, 0],
        ],
        0.1,
        0.025,
      ),
      goldMat,
    );
    knee.position.set(0, -0.5, 0.18);
    hip.add(knee);

    const greave = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.25, 0.5, 18), gunmetalMat);
    greave.position.set(0, -0.74, 0);
    hip.add(greave);

    const greaveGold = new THREE.Mesh(
      extrudeShape(
        [
          [-0.08, 0.22],
          [0.08, 0.22],
          [0.06, -0.2],
          [-0.06, -0.2],
        ],
        0.06,
        0.015,
      ),
      goldMat,
    );
    greaveGold.position.set(0, -0.74, 0.21);
    hip.add(greaveGold);

    const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.26, 8, 14), gunmetalMat);
    foot.rotation.x = Math.PI / 2;
    foot.scale.set(1.06, 1.0, 0.68);
    foot.position.set(0, -0.94, 0.11);
    hip.add(foot);

    const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), goldMat);
    toeCap.scale.set(0.96, 0.52, 0.85);
    toeCap.position.set(0, -0.95, 0.28);
    hip.add(toeCap);
    return hip;
  };
  const legL = makeLeg(1);
  const legR = makeLeg(-1);

  // ===== POSE LIBRARY (6 Imposing Warlord Actions!) =====
  function resetPose() {
    body.position.set(0, 0, 0);
    body.rotation.set(0, 0, 0);
    torso.rotation.set(0, 0, 0);
    head.rotation.set(0, 0, 0);
    shoulderL.rotation.set(0, 0, 0);
    elbowL.rotation.set(0, 0, 0);
    gauntletHand.rotation.set(0, 0, 0);
    shoulderR.rotation.set(0, 0, 0);
    elbowR.rotation.set(0, 0, 0);
    legL.rotation.set(0, 0, 0);
    legR.rotation.set(0, 0, 0);
    fingers.forEach((f) => f.rotation.set(-0.85, 0, 0));
    thumb.rotation.set(-0.35, 0, -0.2);

    sword.visible = true;
    sword.position.set(-0.02, -0.62, 0.14);
    sword.rotation.set(0, 0, 0);
    slashArc.visible = false;
    snapBurst.visible = false;
    snapBurst.scale.setScalar(1);
    gauntletLight.intensity = 2.6;
    stoneMats.forEach((m) => (m.emissiveIntensity = 2.3));
  }

  function applyPose(poseName = "idle") {
    resetPose();
    if (poseName === "idle") {
      // Towering Endgame warlord stance: Gauntlet poised forward, double-bladed sword angled behind!
      torso.rotation.set(0.03, 0.04, 0);
      head.rotation.set(0.06, 0.08, 0);
      shoulderL.rotation.set(-0.32, 0.1, 0.22);
      elbowL.rotation.set(-0.88, 0.08, 0.04);
      gauntletHand.rotation.set(0.16, -0.08, 0.04);

      shoulderR.rotation.set(0.12, -0.1, -0.28);
      elbowR.rotation.set(-0.28, 0, -0.1);
      sword.rotation.set(0.55, 0.1, -0.25);

      legL.rotation.set(0, 0.1, 0.08);
      legR.rotation.set(0, -0.1, -0.08);
    } else if (poseName === "drag") {
      body.position.y = 0.18;
      body.rotation.z = -0.06;
      torso.rotation.x = 0.06;
      head.rotation.set(0.02, 0.18, 0.05);
      shoulderL.rotation.set(-0.2, 0, 0.42);
      elbowL.rotation.set(-0.5, 0, 0.1);
      shoulderR.rotation.set(-0.1, 0, -0.42);
      elbowR.rotation.set(-0.46, 0, -0.1);
      sword.visible = false;
      legL.rotation.set(0.2, 0, 0.12);
      legR.rotation.set(-0.18, 0, -0.1);
    } else if (poseName === "snap") {
      torso.rotation.set(-0.04, -0.08, -0.03);
      head.rotation.set(-0.02, 0.16, 0.04);
      shoulderL.rotation.set(-0.52, -0.16, 1.32);
      elbowL.rotation.set(-0.26, -0.1, 1.24);
      gauntletHand.rotation.set(0.1, -0.1, -0.08);
      fingers[0].rotation.set(-0.25, 0, -0.18);
      fingers[1].rotation.set(-0.58, 0, 0);
      fingers[2].rotation.set(-0.35, 0, 0.12);
      fingers[3].rotation.set(-0.12, 0, 0.2);
      thumb.rotation.set(-0.45, 0.2, -0.35);

      shoulderR.rotation.set(0.12, 0, -0.3);
      elbowR.rotation.set(-0.34, 0, 0);
      sword.rotation.set(0.75, 0, -0.3);
      legL.rotation.set(-0.05, 0.1, 0.1);
      legR.rotation.set(0.07, -0.1, -0.1);

      snapBurst.visible = true;
      gauntletLight.intensity = 6.0;
      stoneMats.forEach((m) => (m.emissiveIntensity = 4.0));
    } else if (poseName === "glare") {
      // Menacing Titan crossed-arms glare for 「灭建国 -> 扎啤吧」
      torso.rotation.set(0.1, 0.02, 0);
      head.rotation.set(0.18, 0.04, 0);
      sword.visible = false;
      shoulderL.rotation.set(-0.62, 0.22, 0.34);
      elbowL.rotation.set(-1.38, -0.58, -0.82);
      gauntletHand.rotation.set(0.18, 0.15, 0);
      shoulderR.rotation.set(-0.68, -0.22, -0.34);
      elbowR.rotation.set(-1.38, 0.58, 0.82);
      legL.rotation.set(0, 0.1, 0.1);
      legR.rotation.set(0, -0.1, -0.1);
      stoneMats.forEach((m) => (m.emissiveIntensity = 3.2));
      gauntletLight.intensity = 3.6;
    } else if (poseName === "flex") {
      // Commanding display of all 6 glowing stones with sword held low
      torso.rotation.set(-0.04, 0.06, 0.03);
      head.rotation.set(0.02, -0.06, -0.03);
      shoulderL.rotation.set(-0.92, -0.06, 0.28);
      elbowL.rotation.set(-0.56, 0.08, -0.08);
      gauntletHand.rotation.set(0.18, -0.12, 0.06);
      fingers.forEach((f) => f.rotation.set(0.14, 0, 0));
      thumb.rotation.set(0.1, 0, 0.28);

      shoulderR.rotation.set(0.08, -0.16, -0.32);
      elbowR.rotation.set(-0.32, 0, -0.08);
      sword.rotation.set(0.6, 0, -0.22);
      legL.rotation.set(0, 0.12, 0.1);
      legR.rotation.set(0, -0.12, -0.1);
      snapBurst.visible = true;
      snapBurst.scale.setScalar(0.68);
      gauntletLight.intensity = 4.6;
      stoneMats.forEach((m) => (m.emissiveIntensity = 3.4));
    } else if (poseName === "slash") {
      // NEW: Sweeping Double-Bladed Titan Sword cleave with golden slash arc!
      torso.rotation.set(0.12, -0.28, -0.05);
      head.rotation.set(0.04, 0.28, 0.04);

      shoulderR.rotation.set(-0.95, 0.35, -0.82);
      elbowR.rotation.set(-0.42, 0.25, 0.2);
      sword.rotation.set(-0.25, -0.45, 0.9);
      slashArc.visible = true;

      shoulderL.rotation.set(-0.35, 0.12, 0.48);
      elbowL.rotation.set(-0.68, 0, -0.1);
      legL.rotation.set(0.22, 0.18, 0.12);
      legR.rotation.set(-0.26, -0.18, -0.12);
      stoneMats.forEach((m) => (m.emissiveIntensity = 3.0));
    }
  }

  applyPose("idle");
  return {
    root,
    applyPose,
    poses: ["idle", "drag", "snap", "glare", "flex", "slash"],
  };
}

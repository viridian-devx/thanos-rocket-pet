import * as THREE from "three";

/**
 * Procedural grizzled raccoon fur canvas texture
 */
function createFurTexture(baseHex, strandHex1, strandHex2) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const len = 5 + Math.random() * 11;
    ctx.strokeStyle = Math.random() > 0.45 ? strandHex1 : strandHex2;
    ctx.globalAlpha = 0.2 + Math.random() * 0.2;
    ctx.lineWidth = 1.2 + Math.random() * 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (Math.random() - 0.5) * 3.5, y + len);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Procedural striped raccoon tail texture (seamless smooth bushy bands!)
 */
function createTailRingTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  const bands = [
    { stop: 0.0, col: "#252126" },
    { stop: 0.16, col: "#7a6658" },
    { stop: 0.34, col: "#231f24" },
    { stop: 0.52, col: "#b9ada0" },
    { stop: 0.68, col: "#231f24" },
    { stop: 0.84, col: "#6e5a4d" },
    { stop: 1.0, col: "#1d1a1f" },
  ];
  const grad = ctx.createLinearGradient(0, 0, 256, 0);
  for (const b of bands) grad.addColorStop(b.stop, b.col);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle longitudinal fur streaks
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    ctx.strokeStyle = Math.random() > 0.5 ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.16)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 9, y + (Math.random() - 0.5) * 4);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Helper to create rounded beveled armor/vest plates
 */
function createBeveledRect(w, h, depth, radius = 0.04, bevel = 0.02) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  const r = Math.min(radius, w / 2 - 0.005, h / 2 - 0.005);
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
  });
  geo.center();
  return geo;
}

/**
 * Build a polished, vinyl-collectible 3D stylized MCU Rocket Raccoon
 */
export function buildRocketModel() {
  const root = new THREE.Group();
  root.name = "RocketRaccoon";

  const furTex = createFurTexture("#6f5b4e", "#947f71", "#3e312b");
  const whiteFurTex = createFurTexture("#efeae2", "#ffffff", "#d2c9bc");
  const vestBlueTex = createFurTexture("#25426e", "#365c94", "#1b3050");
  const tailTex = createTailRingTexture();

  const furMat = new THREE.MeshStandardMaterial({
    map: furTex,
    roughness: 0.84,
    metalness: 0.02,
  });
  const darkFurMat = new THREE.MeshStandardMaterial({
    color: 0x221f25,
    roughness: 0.86,
    metalness: 0.02,
  });
  const whiteFurMat = new THREE.MeshStandardMaterial({
    map: whiteFurTex,
    roughness: 0.82,
    metalness: 0.02,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    map: tailTex,
    roughness: 0.82,
    metalness: 0.02,
  });
  const earPinkMat = new THREE.MeshStandardMaterial({
    color: 0xd4908b,
    roughness: 0.72,
    metalness: 0.0,
  });
  const noseMat = new THREE.MeshStandardMaterial({
    color: 0x161418,
    roughness: 0.16,
    metalness: 0.1,
  });
  const vestBlueMat = new THREE.MeshStandardMaterial({
    map: vestBlueTex,
    roughness: 0.62,
    metalness: 0.12,
  });
  const vestOrangeMat = new THREE.MeshStandardMaterial({
    color: 0xe65c24,
    roughness: 0.54,
    metalness: 0.08,
  });
  const strapMat = new THREE.MeshStandardMaterial({
    color: 0x3b2a22,
    roughness: 0.74,
    metalness: 0.1,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.28,
    metalness: 0.88,
  });
  const gunDarkMat = new THREE.MeshStandardMaterial({
    color: 0x2b3240,
    roughness: 0.36,
    metalness: 0.8,
  });
  const plasmaMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 2.2,
    roughness: 0.1,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x26170f,
    roughness: 0.08,
    metalness: 0.06,
  });
  const catchlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const tongueMat = new THREE.MeshStandardMaterial({ color: 0xe06072, roughness: 0.4 });
  const toothMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 });

  const body = new THREE.Group();
  body.name = "body";
  root.add(body);

  // ===== TORSO (Guardians Tactical Vest) =====
  const torso = new THREE.Group();
  torso.position.set(0, 0.72, 0);
  body.add(torso);

  const vestCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.31, 0.285, 0.54, 24),
    vestBlueMat,
  );
  vestCore.scale.set(1.06, 1.0, 0.9);
  torso.add(vestCore);

  // Rounded beveled orange chest armor plate
  const chestOrange = new THREE.Mesh(
    createBeveledRect(0.38, 0.26, 0.1, 0.05, 0.025),
    vestOrangeMat,
  );
  chestOrange.position.set(0, 0.08, 0.25);
  torso.add(chestOrange);

  const centerZip = new THREE.Mesh(
    createBeveledRect(0.055, 0.46, 0.04, 0.02, 0.01),
    metalMat,
  );
  centerZip.position.set(0, 0.02, 0.31);
  torso.add(centerZip);

  // High collar
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.06, 12, 24), vestOrangeMat);
  collar.rotation.x = Math.PI / 2;
  collar.scale.set(1.08, 0.92, 1.0);
  collar.position.set(0, 0.27, 0);
  torso.add(collar);

  // Shoulder straps, buckles & pads (offset Z forward slightly to prevent z-fighting!)
  [-1, 1].forEach((side) => {
    const strap = new THREE.Mesh(
      createBeveledRect(0.075, 0.46, 0.05, 0.02, 0.012),
      strapMat,
    );
    strap.position.set(side * 0.17, 0.05, 0.285);
    strap.rotation.z = side * 0.16;
    torso.add(strap);

    const buckle = new THREE.Mesh(
      createBeveledRect(0.105, 0.068, 0.055, 0.015, 0.01),
      metalMat,
    );
    buckle.position.set(side * 0.16, 0.14, 0.325);
    torso.add(buckle);

    const pad = new THREE.Mesh(new THREE.SphereGeometry(0.155, 16, 12), vestOrangeMat);
    pad.scale.set(1.0, 0.65, 0.95);
    pad.position.set(side * 0.31, 0.2, 0);
    torso.add(pad);
  });

  // Back cybernetic pack (Vol. 3 homage)
  const backPack = new THREE.Mesh(
    createBeveledRect(0.3, 0.32, 0.1, 0.04, 0.02),
    gunDarkMat,
  );
  backPack.position.set(0, 0.06, -0.26);
  torso.add(backPack);

  const packGlow = new THREE.Mesh(
    createBeveledRect(0.14, 0.04, 0.03, 0.015, 0.008),
    plasmaMat,
  );
  packGlow.position.set(0, 0.12, -0.32);
  torso.add(packGlow);

  // Tool belt + rounded orange pouches
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.315, 0.325, 0.13, 24), strapMat);
  belt.scale.set(1.08, 1.0, 0.94);
  belt.position.set(0, -0.22, 0);
  torso.add(belt);

  const beltBuckle = new THREE.Mesh(
    createBeveledRect(0.13, 0.1, 0.06, 0.02, 0.015),
    metalMat,
  );
  beltBuckle.position.set(0, -0.22, 0.31);
  torso.add(beltBuckle);

  [-0.24, 0.24].forEach((px) => {
    const pouch = new THREE.Mesh(
      createBeveledRect(0.12, 0.12, 0.1, 0.028, 0.016),
      vestOrangeMat,
    );
    pouch.position.set(px, -0.22, 0.22);
    torso.add(pouch);
  });

  // ===== HEAD (Oversized Expressive Raccoon Head) =====
  const head = new THREE.Group();
  head.name = "head";
  head.position.set(0, 0.56, 0.03);
  torso.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.41, 32, 26), furMat);
  skull.scale.set(1.18, 0.94, 0.98);
  skull.position.set(0, 0.16, 0);
  head.add(skull);

  // White cheek fur tufts & classic black eye mask + EXPLICIT brow refs (bug fixed!)
  let browL;
  let browR;
  [-1, 1].forEach((side) => {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 16), whiteFurMat);
    cheek.scale.set(1.1, 0.68, 0.78);
    cheek.position.set(side * 0.27, 0.015, 0.14);
    cheek.rotation.z = side * -0.18;
    head.add(cheek);

    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.18, 10), whiteFurMat);
    tuft.position.set(side * 0.45, 0.01, 0.08);
    tuft.rotation.z = side * -1.38;
    head.add(tuft);

    const maskPatch = new THREE.Mesh(new THREE.SphereGeometry(0.162, 20, 16), darkFurMat);
    maskPatch.scale.set(1.16, 0.84, 0.52);
    maskPatch.position.set(side * 0.17, 0.19, 0.305);
    maskPatch.rotation.z = side * -0.22;
    head.add(maskPatch);

    const browTuft = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.022, 0.11, 6, 8),
      whiteFurMat,
    );
    browTuft.rotation.z = Math.PI / 2 + side * -0.2;
    browTuft.position.set(side * 0.155, 0.315, 0.355);
    head.add(browTuft);
    if (side === 1) browL = browTuft;
    else browR = browTuft;
  });

  // Center forehead dark fur stripe
  const foreheadStripe = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.055, 0.22, 6, 10),
    darkFurMat,
  );
  foreheadStripe.position.set(0, 0.33, 0.295);
  foreheadStripe.rotation.x = -0.35;
  head.add(foreheadStripe);

  // Cute glossy eyes with curved hugging eyelid caps (no boxy lid clipping!)
  const makeEye = (x) => {
    const g = new THREE.Group();
    g.position.set(x, 0.19, 0.355);

    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.082, 20, 16), eyeMat);
    ball.scale.set(1.0, 1.04, 0.72);
    g.add(ball);

    const hl1 = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), catchlightMat);
    hl1.position.set(-0.026, 0.032, 0.054);
    g.add(hl1);

    const hl2 = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), catchlightMat);
    hl2.position.set(0.028, -0.022, 0.053);
    g.add(hl2);

    // Smooth hemisphere eyelid that rotates cleanly over the eye
    const lidPivot = new THREE.Group();
    const lid = new THREE.Mesh(
      new THREE.SphereGeometry(0.088, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.45),
      darkFurMat,
    );
    lid.scale.set(1.03, 1.05, 0.78);
    lidPivot.add(lid);
    lidPivot.rotation.x = -0.9; // wide open cute default
    g.add(lidPivot);
    return { group: g, lidPivot };
  };
  const eyeL = makeEye(0.16);
  const eyeR = makeEye(-0.16);
  head.add(eyeL.group, eyeR.group);

  // Pointed expressive ears with pink interior
  const makeEar = (side) => {
    const eg = new THREE.Group();
    eg.position.set(side * 0.285, 0.42, -0.02);
    eg.rotation.z = side * -0.22;

    const outer = new THREE.Mesh(new THREE.ConeGeometry(0.155, 0.34, 14), furMat);
    outer.scale.set(0.92, 1.0, 0.52);
    outer.position.y = 0.13;
    eg.add(outer);

    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 12), earPinkMat);
    inner.scale.set(0.9, 1.0, 0.35);
    inner.position.set(0, 0.115, 0.045);
    eg.add(inner);

    const fluff = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), whiteFurMat);
    fluff.scale.set(1.0, 0.85, 0.45);
    fluff.position.set(side * -0.025, 0.035, 0.045);
    eg.add(fluff);
    return eg;
  };
  const earL = makeEar(1);
  const earR = makeEar(-1);
  head.add(earL, earR);

  // Rounded white muzzle & shiny black nose & whiskers
  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.185, 22, 16), whiteFurMat);
  muzzle.scale.set(1.16, 0.82, 1.1);
  muzzle.position.set(0, 0.055, 0.35);
  head.add(muzzle);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 12), noseMat);
  nose.scale.set(1.18, 0.78, 0.82);
  nose.position.set(0, 0.11, 0.525);
  head.add(nose);

  [-1, 1].forEach((side) => {
    for (let i = -1; i <= 1; i++) {
      const whisker = new THREE.Mesh(
        new THREE.CylinderGeometry(0.006, 0.003, 0.23, 6),
        whiteFurMat,
      );
      whisker.position.set(side * 0.25, 0.06 + i * 0.032, 0.42);
      whisker.rotation.z = side * (Math.PI / 2 + i * 0.16);
      whisker.rotation.y = side * -0.2;
      head.add(whisker);
    }
  });

  // Rigged mouth
  const mouth = new THREE.Group();
  mouth.position.set(0, -0.015, 0.49);
  const smileBar = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.015, 0.13, 6, 8),
    darkFurMat,
  );
  smileBar.rotation.z = Math.PI / 2;
  mouth.add(smileBar);

  const openMouth = new THREE.Group();
  openMouth.visible = false;
  const cavity = new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 10), darkFurMat);
  cavity.scale.set(1.1, 0.9, 0.45);
  openMouth.add(cavity);
  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), tongueMat);
  tongue.position.set(0, -0.032, 0.02);
  tongue.scale.set(1.0, 0.58, 0.5);
  openMouth.add(tongue);
  const teeth = new THREE.Mesh(createBeveledRect(0.1, 0.03, 0.02, 0.008, 0.004), toothMat);
  teeth.position.set(0, 0.035, 0.035);
  openMouth.add(teeth);
  mouth.add(openMouth);
  head.add(mouth);

  // ===== SMOOTH BUSHY RINGED TAIL (single curved TubeGeometry!) =====
  const tailPivot = new THREE.Group();
  tailPivot.name = "tailPivot";
  tailPivot.position.set(0, -0.18, -0.25);
  torso.add(tailPivot);

  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.08, -0.24),
    new THREE.Vector3(0, 0.34, -0.44),
    new THREE.Vector3(0, 0.64, -0.48),
    new THREE.Vector3(0, 0.88, -0.36),
  ]);
  const tailGeo = new THREE.TubeGeometry(tailCurve, 28, 0.165, 16, false);
  // Gently taper tail base and tip for plush silhouette!
  const posAttr = tailGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const u = Math.floor(i / 17) / 28;
    const center = tailCurve.getPointAt(Math.min(1, Math.max(0, u)));
    const scale = 0.62 + Math.sin(u * Math.PI) * 0.62;
    const vx = posAttr.getX(i) - center.x;
    const vy = posAttr.getY(i) - center.y;
    const vz = posAttr.getZ(i) - center.z;
    posAttr.setXYZ(
      i,
      center.x + vx * scale,
      center.y + vy * scale,
      center.z + vz * scale,
    );
  }
  tailGeo.computeVertexNormals();
  const tailMesh = new THREE.Mesh(tailGeo, tailMat);
  tailPivot.add(tailMesh);

  const tailTipBall = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 12), darkFurMat);
  tailTipBall.position.set(0, 0.88, -0.36);
  tailPivot.add(tailTipBall);

  // ===== ARMS & CHUNKY SCI-FI PLASMA BLASTER =====
  const makeArm = (side) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.35, 0.16, 0);
    torso.add(shoulder);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.22, 8, 12), furMat);
    upper.position.set(side * 0.05, -0.14, 0);
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.set(side * 0.05, -0.27, 0);
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.18, 8, 12), furMat);
    forearm.position.set(0, -0.11, 0.04);
    forearm.rotation.x = -0.35;
    elbow.add(forearm);

    const glove = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.092, 0.075, 14), strapMat);
    glove.position.set(0, -0.16, 0.06);
    glove.rotation.x = -0.35;
    elbow.add(glove);

    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 12), darkFurMat);
    paw.scale.set(1.0, 0.9, 1.15);
    paw.position.set(0, -0.23, 0.09);
    elbow.add(paw);

    return { shoulder, elbow, paw };
  };
  const armL = makeArm(1);
  const armR = makeArm(-1);

  const blaster = new THREE.Group();
  blaster.name = "blaster";
  blaster.position.set(-0.02, -0.23, 0.26);

  const gunBody = new THREE.Mesh(
    createBeveledRect(0.12, 0.15, 0.36, 0.025, 0.015),
    gunDarkMat,
  );
  blaster.add(gunBody);

  const gunOrangeTrim = new THREE.Mesh(
    createBeveledRect(0.145, 0.06, 0.2, 0.018, 0.01),
    vestOrangeMat,
  );
  gunOrangeTrim.position.set(0, -0.04, -0.04);
  blaster.add(gunOrangeTrim);

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.062, 0.24, 16), metalMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.02, 0.28);
  blaster.add(barrel);

  const muzzleRing = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.016, 10, 18), plasmaMat);
  muzzleRing.position.set(0, 0.02, 0.395);
  blaster.add(muzzleRing);

  const energyCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.044, 0.044, 0.2, 14),
    plasmaMat,
  );
  energyCore.rotation.x = Math.PI / 2;
  energyCore.position.set(0, 0.08, 0.04);
  blaster.add(energyCore);

  const grip = new THREE.Mesh(
    createBeveledRect(0.06, 0.14, 0.075, 0.015, 0.01),
    strapMat,
  );
  grip.position.set(0, -0.13, -0.09);
  grip.rotation.x = 0.28;
  blaster.add(grip);

  armR.elbow.add(blaster);

  // ===== LEGS & ROUNDED PAWS =====
  const makeLeg = (side) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.165, 0.42, 0);
    body.add(hip);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.16, 8, 12), furMat);
    thigh.position.set(0, -0.1, 0);
    hip.add(thigh);

    const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.112, 0.19, 14), vestBlueMat);
    calf.position.set(0, -0.23, -0.01);
    hip.add(calf);

    const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.12, 8, 12), darkFurMat);
    foot.rotation.x = Math.PI / 2;
    foot.scale.set(1.12, 1.0, 0.72);
    foot.position.set(0, -0.35, 0.06);
    hip.add(foot);

    for (let i = -1; i <= 1; i++) {
      const toe = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), darkFurMat);
      toe.position.set(i * 0.05, -0.36, 0.165);
      hip.add(toe);
    }
    return hip;
  };
  const legL = makeLeg(1);
  const legR = makeLeg(-1);

  // ===== DISINTEGRATION DUST PARTICLES =====
  const dustCloud = new THREE.Group();
  dustCloud.visible = false;
  const ashColors = [0x9ca3af, 0xd4d4d8, 0x6b7280, 0xc4b5fd, 0xfde68a];
  for (let i = 0; i < 65; i++) {
    const s = 0.024 + Math.random() * 0.05;
    const p = new THREE.Mesh(
      new THREE.BoxGeometry(s, s, s),
      new THREE.MeshStandardMaterial({
        color: ashColors[i % ashColors.length],
        emissive: i % 5 === 3 ? 0xa855f7 : 0x000000,
        emissiveIntensity: i % 5 === 3 ? 0.9 : 0,
        roughness: 0.9,
        transparent: true,
        opacity: 0.55 + Math.random() * 0.4,
      }),
    );
    p.position.set(
      0.16 + Math.random() * 0.88,
      0.16 + Math.random() * 1.4,
      (Math.random() - 0.5) * 0.5,
    );
    p.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    dustCloud.add(p);
  }
  root.add(dustCloud);

  // ===== MUZZLE BLAST VFX (only visible in `shoot`) =====
  const blastVfx = new THREE.Group();
  blastVfx.position.set(0, 0.02, 0.41);
  blastVfx.visible = false;
  const blastCore = new THREE.Mesh(
    new THREE.ConeGeometry(0.15, 0.48, 12),
    new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.92 }),
  );
  blastCore.rotation.x = Math.PI / 2;
  blastCore.position.z = 0.24;
  blastVfx.add(blastCore);
  const blastRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.11, 0.022, 8, 20),
    new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.94 }),
  );
  blastRing.position.z = 0.02;
  blastVfx.add(blastRing);
  blaster.add(blastVfx);

  // ===== POSE LIBRARY =====
  function resetPose() {
    body.position.set(0, 0, 0);
    body.rotation.set(0, 0, 0);
    torso.rotation.set(0, 0, 0);
    head.rotation.set(0, 0, 0);
    earL.rotation.set(0, 0, -0.22);
    earR.rotation.set(0, 0, 0.22);
    eyeL.lidPivot.rotation.x = -0.9;
    eyeR.lidPivot.rotation.x = -0.9;
    browL.rotation.z = Math.PI / 2 - 0.2;
    browR.rotation.z = Math.PI / 2 + 0.2;
    browL.position.y = 0.315;
    browR.position.y = 0.315;
    smileBar.visible = true;
    smileBar.rotation.z = Math.PI / 2;
    openMouth.visible = false;
    openMouth.scale.set(1, 1, 1);

    tailPivot.rotation.set(0, 0, 0);
    armL.shoulder.rotation.set(0, 0, 0);
    armL.elbow.rotation.set(0, 0, 0);
    armR.shoulder.rotation.set(0, 0, 0);
    armR.elbow.rotation.set(0, 0, 0);
    legL.rotation.set(0, 0, 0);
    legR.rotation.set(0, 0, 0);
    blaster.visible = true;
    blaster.position.set(-0.02, -0.23, 0.26);
    blaster.rotation.set(0, 0, 0);
    blastVfx.visible = false;
    dustCloud.visible = false;
    body.traverse((obj) => {
      if (obj.isMesh && obj.material && obj.material.transparent) {
        obj.material.opacity = 1;
        obj.material.transparent = false;
      }
    });
  }

  function applyPose(poseName = "idle") {
    resetPose();
    if (poseName === "idle") {
      torso.rotation.set(0.04, -0.08, 0);
      head.rotation.set(-0.02, -0.1, 0.04);
      smileBar.rotation.z = Math.PI / 2 + 0.16;
      eyeL.lidPivot.rotation.x = -0.78;
      eyeR.lidPivot.rotation.x = -0.78;
      armR.shoulder.rotation.set(-0.34, -0.1, -0.2);
      armR.elbow.rotation.set(-0.3, 0.06, 0);
      armL.shoulder.rotation.set(-0.18, 0.18, 0.32);
      armL.elbow.rotation.set(-0.76, 0, -0.18);
      legL.rotation.set(0, 0.12, 0.08);
      legR.rotation.set(0, -0.12, -0.08);
      tailPivot.rotation.set(0.05, 0.28, 0.08);
    } else if (poseName === "drag") {
      body.position.y = 0.18;
      body.rotation.z = 0.1;
      head.rotation.set(-0.16, 0.04, -0.08);
      earL.rotation.set(-0.26, 0, -0.72);
      earR.rotation.set(-0.26, 0, 0.72);
      eyeL.lidPivot.rotation.x = -1.25;
      eyeR.lidPivot.rotation.x = -1.25;
      browL.position.y = 0.35;
      browR.position.y = 0.35;
      smileBar.visible = false;
      openMouth.visible = true;
      armL.shoulder.rotation.set(-0.36, 0, 1.32);
      armL.elbow.rotation.set(-0.5, 0, 0);
      armR.shoulder.rotation.set(-0.36, 0, -1.26);
      armR.elbow.rotation.set(-0.42, 0, 0);
      blaster.rotation.z = -0.35;
      legL.rotation.set(0.36, 0, 0.16);
      legR.rotation.set(-0.26, 0, -0.14);
      tailPivot.rotation.set(-0.45, -0.16, -0.14);
    } else if (poseName === "steal") {
      torso.rotation.set(0.34, -0.32, 0);
      head.rotation.set(-0.22, 0.1, -0.05);
      earL.rotation.set(-0.18, 0, -0.32);
      earR.rotation.set(-0.18, 0, 0.32);
      eyeL.lidPivot.rotation.x = -0.45;
      eyeR.lidPivot.rotation.x = -0.45;
      browL.rotation.z = Math.PI / 2 - 0.32;
      browR.rotation.z = Math.PI / 2 + 0.32;
      smileBar.rotation.z = Math.PI / 2 + 0.22;

      blaster.visible = false;
      armL.shoulder.rotation.set(-1.14, -0.32, 0.12);
      armL.elbow.rotation.set(-0.22, 0, 0);
      armR.shoulder.rotation.set(-1.08, -0.22, -0.18);
      armR.elbow.rotation.set(-0.32, 0, 0);
      legL.rotation.set(-0.34, 0, 0.14);
      legR.rotation.set(0.32, 0, -0.14);
      tailPivot.rotation.set(0.65, 0.14, 0);
    } else if (poseName === "dust") {
      body.position.set(-0.06, 0.1, 0);
      body.rotation.set(-0.08, 0.08, 0.2);
      head.rotation.set(-0.2, -0.2, -0.12);
      eyeL.lidPivot.rotation.x = -1.25;
      eyeR.lidPivot.rotation.x = -1.25;
      smileBar.visible = false;
      openMouth.visible = true;
      armL.shoulder.rotation.set(-0.58, 0, 0.7);
      armR.shoulder.rotation.set(-0.48, 0, -0.58);
      tailPivot.rotation.set(-0.28, -0.18, 0);
      dustCloud.visible = true;
      body.traverse((obj) => {
        if (obj.isMesh && obj.material && !dustCloud.children.includes(obj)) {
          obj.material = obj.material.clone();
          obj.material.transparent = true;
          obj.material.opacity = 0.62;
        }
      });
    } else if (poseName === "laugh") {
      torso.rotation.set(-0.16, -0.1, 0.05);
      head.rotation.set(-0.2, -0.12, 0.1);
      eyeL.lidPivot.rotation.x = -0.05; // gleeful squint!
      eyeR.lidPivot.rotation.x = -0.05;
      smileBar.visible = false;
      openMouth.visible = true;
      openMouth.scale.set(1.22, 1.05, 1);

      blaster.visible = false;
      armR.shoulder.rotation.set(-1.14, -0.4, -0.18);
      armR.elbow.rotation.set(-0.16, 0, 0);
      armL.shoulder.rotation.set(-0.66, 0.42, 0.18);
      armL.elbow.rotation.set(-1.26, 0, -0.25);

      legL.rotation.set(0.08, 0.14, 0.1);
      legR.rotation.set(-0.08, -0.14, -0.1);
      tailPivot.rotation.set(-0.1, 0.36, 0.14);
    } else if (poseName === "salute") {
      torso.rotation.set(-0.04, -0.06, -0.03);
      head.rotation.set(0.03, -0.06, -0.06);
      eyeL.lidPivot.rotation.x = -0.05; // cheeky wink!
      eyeR.lidPivot.rotation.x = -0.82;
      smileBar.rotation.z = Math.PI / 2 + 0.24;

      armL.shoulder.rotation.set(-1.42, 0.22, 0.36);
      armL.elbow.rotation.set(-1.48, -0.2, 0.15);
      armR.shoulder.rotation.set(-0.52, -0.1, -0.26);
      armR.elbow.rotation.set(-0.82, 0, 0.05);
      blaster.rotation.set(-0.35, 0, 0);
      legL.rotation.set(0, 0.08, 0.08);
      legR.rotation.set(0, -0.08, -0.08);
      tailPivot.rotation.set(0.14, -0.32, -0.08);
    } else if (poseName === "shoot") {
      // NEW: Braced firing plasma blaster with glowing cyan muzzle blast!
      torso.rotation.set(-0.1, -0.2, 0.04);
      head.rotation.set(0.06, 0.16, -0.04);
      eyeL.lidPivot.rotation.x = -0.2;
      eyeR.lidPivot.rotation.x = -0.58;
      smileBar.visible = false;
      openMouth.visible = true;
      openMouth.scale.set(1.05, 0.85, 1);

      armR.shoulder.rotation.set(-1.18, -0.18, -0.2);
      armR.elbow.rotation.set(-0.22, 0, 0);
      blaster.rotation.set(0.18, 0, 0);
      blastVfx.visible = true;

      armL.shoulder.rotation.set(-0.82, 0.45, 0.18);
      armL.elbow.rotation.set(-0.55, 0, -0.2);
      legL.rotation.set(0.24, 0.14, 0.12);
      legR.rotation.set(-0.22, -0.14, -0.12);
      tailPivot.rotation.set(0.28, -0.1, 0);
    }
  }

  applyPose("idle");
  return {
    root,
    applyPose,
    poses: ["idle", "drag", "steal", "dust", "laugh", "salute", "shoot"],
  };
}

/* Sculpted 3D Mannequin Engine for Body Balance AI */
(function (w) {
  'use strict';

  let scene, camera, renderer, root, rig, floorMesh, wallMesh, benchMesh;
  let camYaw = 0.65, camPitch = 0.28, camDist = 2.45, camTargetY = 0.85;
  let dragging = false, lastX = 0, lastY = 0, ready = false, currentId = 'standing';

  function init3D(host) {
    if (!w.THREE || !host) return false;
    host.innerHTML = '';
    const W = host.clientWidth || 640, H = host.clientHeight || 420;

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1220);

    camera = new THREE.PerspectiveCamera(38, W / H, 0.1, 30);
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setSize(W, H);
    renderer.setPixelRatio(Math.min(w.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    host.appendChild(renderer.domElement);

    const amb = new THREE.AmbientLight(0xdbeafe, 0.55);
    const key = new THREE.DirectionalLight(0xffffff, 1.15);
    key.position.set(2.5, 4.2, 3.0);
    key.castShadow = true;
    const rim = new THREE.DirectionalLight(0x38bdf8, 0.65);
    rim.position.set(-2.5, 2.2, -2.5);
    const fill = new THREE.DirectionalLight(0x94a3b8, 0.4);
    fill.position.set(0, 1.2, -3.0);
    scene.add(amb, key, rim, fill);

    const grid = new THREE.GridHelper(6, 24, 0x334155, 0x1e293b);
    floorMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(6, 6),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 })
    );
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh, grid);

    wallMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 2.1, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 })
    );
    wallMesh.position.set(0, 1.05, 0.72);
    wallMesh.visible = false;

    benchMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.44, 0.42),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 })
    );
    benchMesh.position.set(0, 0.22, -0.36);
    benchMesh.visible = false;
    scene.add(wallMesh, benchMesh);

    bindOrbit(renderer.domElement);
    w.addEventListener('resize', () => {
      if (!host.clientWidth) return;
      camera.aspect = host.clientWidth / host.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(host.clientWidth, host.clientHeight);
    });
    return true;
  }
  function bindOrbit(dom) {
    dom.style.cursor = 'grab';
    dom.style.touchAction = 'none';
    dom.addEventListener('pointerdown', e => {
      dragging = true; lastX = e.clientX; lastY = e.clientY;
      dom.setPointerCapture(e.pointerId);
    });
    dom.addEventListener('pointermove', e => {
      if (!dragging) return;
      camYaw -= (e.clientX - lastX) * 0.008;
      camPitch = Math.max(0.05, Math.min(1.2, camPitch + (e.clientY - lastY) * 0.006));
      lastX = e.clientX; lastY = e.clientY;
    });
    dom.addEventListener('pointerup', () => { dragging = false; });
    dom.addEventListener('wheel', e => {
      e.preventDefault();
      camDist = Math.max(1.3, Math.min(4.2, camDist + e.deltaY * 0.0015));
    }, { passive: false });
  }

  function buildSculptMesh(pts, segs, mat) {
    const v2 = pts.map(([r, y]) => new THREE.Vector2(r, y));
    const geo = new THREE.LatheGeometry(v2, segs || 24);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    return m;
  }

  function createMannequin(isFemale) {
    if (root) scene.remove(root);
    root = new THREE.Group();
    const baseMat = new THREE.MeshStandardMaterial({
      color: isFemale ? 0xf1f5f9 : 0x94a3b8,
      roughness: isFemale ? 0.38 : 0.52,
      metalness: 0.08
    });
    const limb = (rTop, rMid, rBot, len) => {
      const m = buildSculptMesh([
        [0.001, 0], [rTop * 0.9, 0.015], [rTop, len * 0.15],
        [rMid, len * 0.52], [rBot, len * 0.88], [rBot * 0.85, len - 0.01], [0.001, len]
      ], 20, baseMat.clone());
      return m;
    };
    const torso = buildSculptMesh([
      [0.001, 0], [0.13, 0.02], [isFemale ? 0.115 : 0.135, 0.16],
      [isFemale ? 0.105 : 0.125, 0.26], [isFemale ? 0.145 : 0.175, 0.44],
      [0.12, 0.51], [0.001, 0.53]
    ], 28, baseMat.clone());
    torso.scale.set(1.15, 1, 0.72);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.102, 24, 24), baseMat.clone());
    head.scale.set(0.92, 1.14, 1.02);

    const makeHand = () => {
      const g = new THREE.Group();
      const palm = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.022, 0.095), baseMat.clone());
      palm.position.set(0, -0.005, 0.042);
      g.add(palm);
      return g;
    };
    const makeFoot = () => {
      const g = new THREE.Group();
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.076, 0.036, 0.19), baseMat.clone());
      sole.position.set(0, -0.02, 0.055);
      g.add(sole);
      return g;
    };

    rig = {
      torso, head,
      uArmL: limb(0.052, 0.044, 0.036, 0.28), fArmL: limb(0.038, 0.034, 0.026, 0.26), handL: makeHand(),
      uArmR: limb(0.052, 0.044, 0.036, 0.28), fArmR: limb(0.038, 0.034, 0.026, 0.26), handR: makeHand(),
      thighL: limb(0.082, 0.068, 0.048, 0.42), shinL: limb(0.050, 0.054, 0.034, 0.41), footL: makeFoot(),
      thighR: limb(0.082, 0.068, 0.048, 0.42), shinR: limb(0.050, 0.054, 0.034, 0.41), footR: makeFoot()
    };
    Object.values(rig).forEach(m => root.add(m));
    scene.add(root);
  }
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const lerpV = (a, b, t) => V3(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t);

  function solveTwoBoneIK(A, B, len1, len2, pole) {
    const ab = B.clone().sub(A);
    const maxL = (len1 + len2) * 0.992;
    const minL = Math.abs(len1 - len2) + 0.01;
    const d = Math.max(minL, Math.min(maxL, ab.length()));
    const dir = ab.clone().normalize();
    const cosA = (len1 * len1 + d * d - len2 * len2) / (2 * len1 * d);
    const h = len1 * Math.sqrt(Math.max(0, 1 - cosA * cosA));
    const proj = pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir)));
    if (proj.lengthSq() < 1e-6) proj.set(0, 1, 0);
    proj.normalize();
    return A.clone().add(dir.multiplyScalar(len1 * cosA)).add(proj.multiplyScalar(h));
  }

  function placeLimb(mesh, p1, p2) {
    const dir = p2.clone().sub(p1);
    const len = dir.length() || 0.001;
    mesh.position.copy(p1);
    mesh.quaternion.setFromUnitVectors(V3(0, 1, 0), dir.normalize());
  }

  const POSES_3D = {
    standing: {
      a: { pel: V3(0, 0.86, 0), neck: V3(0, 1.38, 0), wL: V3(-0.24, 0.82, 0.03), wR: V3(0.24, 0.82, 0.03), aL: V3(-0.11, 0.04, 0), aR: V3(0.11, 0.04, 0) },
      b: { pel: V3(0, 0.85, 0), neck: V3(0, 1.37, 0.02), wL: V3(-0.24, 0.81, 0.04), wR: V3(0.24, 0.81, 0.04), aL: V3(-0.11, 0.04, 0), aR: V3(0.11, 0.04, 0) }
    },
    pushup: {
      a: { pel: V3(0, 0.36, -0.05), neck: V3(0, 0.52, 0.44), wL: V3(-0.23, 0.012, 0.46), wR: V3(0.23, 0.012, 0.46), aL: V3(-0.10, 0.14, -0.82), aR: V3(0.10, 0.14, -0.82) },
      b: { pel: V3(0, 0.19, -0.05), neck: V3(0, 0.24, 0.46), wL: V3(-0.23, 0.012, 0.46), wR: V3(0.23, 0.012, 0.46), aL: V3(-0.10, 0.14, -0.82), aR: V3(0.10, 0.14, -0.82) }
    },
    wall_pushup: {
      prop: 'wall',
      a: { pel: V3(0, 0.81, 0.18), neck: V3(0, 1.29, 0.38), wL: V3(-0.22, 1.24, 0.68), wR: V3(0.22, 1.24, 0.68), aL: V3(-0.10, 0.04, -0.05), aR: V3(0.10, 0.04, -0.05) },
      b: { pel: V3(0, 0.77, 0.30), neck: V3(0, 1.22, 0.56), wL: V3(-0.22, 1.24, 0.68), wR: V3(0.22, 1.24, 0.68), aL: V3(-0.10, 0.04, -0.05), aR: V3(0.10, 0.04, -0.05) }
    },
    squat: {
      a: { pel: V3(0, 0.86, 0), neck: V3(0, 1.38, 0), wL: V3(-0.23, 0.84, 0.05), wR: V3(0.23, 0.84, 0.05), aL: V3(-0.14, 0.04, 0), aR: V3(0.14, 0.04, 0) },
      b: { pel: V3(0, 0.48, -0.16), neck: V3(0, 0.94, 0.06), wL: V3(-0.20, 0.92, 0.46), wR: V3(0.20, 0.92, 0.46), aL: V3(-0.14, 0.04, 0), aR: V3(0.14, 0.04, 0) }
    },
    lunge: {
      a: { pel: V3(0, 0.84, 0), neck: V3(0, 1.36, 0), wL: V3(-0.23, 0.82, 0.02), wR: V3(0.23, 0.82, 0.02), aL: V3(-0.11, 0.04, -0.36), aR: V3(0.11, 0.04, 0.36) },
      b: { pel: V3(0, 0.52, 0.04), neck: V3(0, 1.04, 0.08), wL: V3(-0.23, 0.52, 0.06), wR: V3(0.23, 0.52, 0.06), aL: V3(-0.11, 0.04, -0.36), aR: V3(0.11, 0.04, 0.36) }
    },
    bridge: {
      a: { pel: V3(0, 0.08, -0.05), neck: V3(0, 0.07, -0.56), wL: V3(-0.24, 0.02, -0.04), wR: V3(0.24, 0.02, -0.04), aL: V3(-0.12, 0.04, 0.56), aR: V3(0.12, 0.04, 0.56) },
      b: { pel: V3(0, 0.34, -0.05), neck: V3(0, 0.07, -0.56), wL: V3(-0.24, 0.02, -0.04), wR: V3(0.24, 0.02, -0.04), aL: V3(-0.12, 0.04, 0.56), aR: V3(0.12, 0.04, 0.56) }
    },
    bench_dips: {
      prop: 'bench',
      a: { pel: V3(0, 0.44, -0.06), neck: V3(0, 0.95, -0.10), wL: V3(-0.22, 0.45, -0.22), wR: V3(0.22, 0.45, -0.22), aL: V3(-0.11, 0.04, 0.55), aR: V3(0.11, 0.04, 0.55) },
      b: { pel: V3(0, 0.24, -0.02), neck: V3(0, 0.75, -0.08), wL: V3(-0.22, 0.45, -0.22), wR: V3(0.22, 0.45, -0.22), aL: V3(-0.11, 0.04, 0.55), aR: V3(0.11, 0.04, 0.55) }
    },
    side_bend: {
      front: true,
      a: { pel: V3(0, 0.86, 0), neck: V3(0, 1.38, 0), wL: V3(-0.24, 0.82, 0), wR: V3(0.24, 0.82, 0), aL: V3(-0.19, 0.04, 0), aR: V3(0.19, 0.04, 0) },
      b: { pel: V3(-0.04, 0.85, 0), neck: V3(0.20, 1.32, 0), wL: V3(-0.08, 1.82, 0), wR: V3(0.30, 0.74, 0), aL: V3(-0.19, 0.04, 0), aR: V3(0.19, 0.04, 0) }
    }
  };
  const MUSCLE_PARTS = {
    chest: ['torso'],
    triceps: ['uArmL', 'uArmR'],
    biceps: ['uArmL', 'uArmR', 'fArmL', 'fArmR'],
    shoulders: ['uArmL', 'uArmR'],
    core: ['torso'],
    back: ['torso'],
    glutes: ['thighL', 'thighR', 'torso'],
    legs: ['thighL', 'thighR', 'shinL', 'shinR'],
    calves: ['shinL', 'shinR']
  };

  function resolveId(title) {
    const t = String(title || '').toLowerCase();
    if (/обратн\w*\s+отжиман|отжиман.{0,15}(?:стул|скамь)/.test(t)) return 'bench_dips';
    if (/стен/.test(t) && /отжиман/.test(t)) return 'wall_pushup';
    if (/отжиман/.test(t)) return 'pushup';
    if (/присед/.test(t)) return 'squat';
    if (/выпад/.test(t)) return 'lunge';
    if (/мостик|ягодичн\w*\s+мост|подъ[её]м\s+таза/.test(t)) return 'bridge';
    if (/боков\w*\s+наклон|наклон\w*\s+в\s+сторон/.test(t)) return 'side_bend';
    return 'standing';
  }

  function renderPose(id, t, effort, muscles) {
    if (!rig) return;
    const spec = POSES_3D[id] || POSES_3D.standing;
    wallMesh.visible = spec.prop === 'wall';
    benchMesh.visible = spec.prop === 'bench';
    if (spec.front && !dragging) camYaw += (0 - camYaw) * 0.08;

    const pel = lerpV(spec.a.pel, spec.b.pel, t);
    const neck = lerpV(spec.a.neck, spec.b.neck, t);
    const wL = lerpV(spec.a.wL, spec.b.wL, t), wR = lerpV(spec.a.wR, spec.b.wR, t);
    const aL = lerpV(spec.a.aL, spec.b.aL, t), aR = lerpV(spec.a.aR, spec.b.aR, t);

    placeLimb(rig.torso, pel, neck);
    const up = neck.clone().sub(pel).normalize();
    const side = V3(1, 0, 0);
    rig.head.position.copy(neck).add(up.clone().multiplyScalar(0.145));

    const shL = neck.clone().add(side.clone().multiplyScalar(-0.185)).add(up.clone().multiplyScalar(-0.04));
    const shR = neck.clone().add(side.clone().multiplyScalar(0.185)).add(up.clone().multiplyScalar(-0.04));
    const hipL = pel.clone().add(side.clone().multiplyScalar(-0.095));
    const hipR = pel.clone().add(side.clone().multiplyScalar(0.095));

    const elPole = id === 'pushup' || id === 'bench_dips' || id === 'wall_pushup' ? V3(0, 0.3, -1) : V3(0, -0.2, -1);
    const knPole = id === 'bridge' ? V3(0, 1, 0.2) : V3(0, 0.2, 1);

    const elL = solveTwoBoneIK(shL, wL, 0.28, 0.26, elPole);
    const elR = solveTwoBoneIK(shR, wR, 0.28, 0.26, elPole);
    const knL = solveTwoBoneIK(hipL, aL, 0.42, 0.41, knPole);
    const knR = solveTwoBoneIK(hipR, aR, 0.42, 0.41, knPole);

    placeLimb(rig.uArmL, shL, elL); placeLimb(rig.fArmL, elL, wL); rig.handL.position.copy(wL);
    placeLimb(rig.uArmR, shR, elR); placeLimb(rig.fArmR, elR, wR); rig.handR.position.copy(wR);
    placeLimb(rig.thighL, hipL, knL); placeLimb(rig.shinL, knL, aL); rig.footL.position.copy(aL);
    placeLimb(rig.thighR, hipR, knR); placeLimb(rig.shinR, knR, aR); rig.footR.position.copy(aR);

    camTargetY += ((pel.y + neck.y) * 0.48 - camTargetY) * 0.1;
    camera.position.set(
      Math.sin(camYaw) * Math.cos(camPitch) * camDist,
      camTargetY + Math.sin(camPitch) * camDist,
      Math.cos(camYaw) * Math.cos(camPitch) * camDist
    );
    camera.lookAt(0, camTargetY, 0);

    const active = new Set();
    (muscles || []).forEach(m => (MUSCLE_PARTS[m] || []).forEach(p => active.add(p)));
    Object.entries(rig).forEach(([k, obj]) => {
      if (!obj.material) return;
      const glow = active.has(k) ? 0.15 + effort * 0.45 : 0;
      obj.material.emissive.setHex(glow > 0 ? 0xf97316 : 0x000000);
      obj.material.emissiveIntensity = glow;
    });
    renderer.render(scene, camera);
  }

  w.BtMannequin3D = {
    mount(host, isFemale) {
      if (!init3D(host)) return false;
      createMannequin(Boolean(isFemale));
      ready = true;
      return true;
    },
    update(title, t, effort, muscles) {
      if (!ready) return;
      currentId = resolveId(title);
      renderPose(currentId, t, effort, muscles);
    }
  };
})(window);

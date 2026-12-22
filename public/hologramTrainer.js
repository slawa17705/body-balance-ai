/* Real 3D GLB + FBX Motion Capture Engine for Body Balance AI */
(function (w) {
  'use strict';

    let scene, camera, renderer, mixer, currentModel, currentAction, hostEl = null;
  let camYaw = 0, camPitch = 0.16, camDist = 2.65, camTargetY = 0.9;
  let dragging = false, lastX = 0, lastY = 0, ready = false;

  let lastGender = '', lastAnimFile = '', loadSeq = 0, lastTime = performance.now();
  let leftHandBone = null, rightHandBone = null;
  const gltfCache = new Map();
  const fbxCache = new Map();

  function loadScriptOnce(src) {
    return new Promise((resolve, reject) => {
      if (document.querySelector('script[data-bt-src="' + src + '"]')) return resolve();
      const s = document.createElement('script');
      s.src = src;
      s.setAttribute('data-bt-src', src);
      s.onload = () => resolve();
      s.onerror = () => reject(new Error('Failed: ' + src));
      document.head.appendChild(s);
    });
  }

  async function ensureLibs() {
    if (!w.THREE) await loadScriptOnce('/vendor/three.min.js');
    if (!w.fflate) {
      try {
        await loadScriptOnce('/vendor/fflate.min.js');
      } catch (e) {
        const cdn = ['https:/', 'unpkg.com', 'fflate@0.7.4', 'umd', 'index.js'].join('/');
        await loadScriptOnce(cdn);
      }
    }
    if (!w.THREE.GLTFLoader) await loadScriptOnce('/vendor/GLTFLoader.js');
    if (!w.THREE.FBXLoader) await loadScriptOnce('/vendor/FBXLoader.js');
  }
  function bindOrbit(dom) {
    dom.style.cursor = 'grab';
    dom.style.touchAction = 'none';
    dom.addEventListener('pointerdown', e => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    });
    dom.addEventListener('pointermove', e => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      if (Math.abs(dx) >= Math.abs(dy) * 0.6) {
        camYaw -= dx * 0.01;
      }
      lastX = e.clientX;
      lastY = e.clientY;
    });
    dom.addEventListener('pointerup', () => { dragging = false; });
    dom.addEventListener('pointercancel', () => { dragging = false; });

  
   dom.addEventListener('wheel', e => {
      e.preventDefault();
      camDist = Math.max(1.4, Math.min(4.8, camDist + e.deltaY * 0.0015));
    }, { passive: false });
  }

  function buildGymGear() {
    const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.75, roughness: 0.25 });
    const plateMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.35, roughness: 0.55 });
    const accentMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, metalness: 0.4, roughness: 0.4 });

    const barbell = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.65, 16), steelMat);
    shaft.rotation.z = Math.PI / 2;
    barbell.add(shaft);
    [-0.64, 0.64].forEach(x => {
      const bigPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.032, 24), plateMat);
      bigPlate.rotation.z = Math.PI / 2;
      bigPlate.position.x = x;
      const smallPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.026, 24), accentMat);
      smallPlate.rotation.z = Math.PI / 2;
      smallPlate.position.x = x + (x < 0 ? -0.032 : 0.032);
      barbell.add(bigPlate, smallPlate);
    });
    barbell.visible = false;

    const makeDumbbell = () => {
      const g = new THREE.Group();
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.24, 14), steelMat);
      handle.rotation.z = Math.PI / 2;
      g.add(handle);
      [-0.095, 0.095].forEach(x => {
        const wMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.036, 18), plateMat);
        wMesh.rotation.z = Math.PI / 2;
        wMesh.position.x = x;
        g.add(wMesh);
      });
      g.visible = false;
      return g;
    };
    const dbLeft = makeDumbbell();
    const dbRight = makeDumbbell();

    const kettlebell = new THREE.Group();
    const kbBody = new THREE.Mesh(new THREE.SphereGeometry(0.105, 20, 16), plateMat);
    kbBody.position.y = -0.11;
    const kbHandle = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.014, 12, 24, Math.PI), steelMat);
    kbHandle.position.y = -0.02;
    kettlebell.add(kbBody, kbHandle);
    kettlebell.visible = false;

    scene.add(barbell, dbLeft, dbRight, kettlebell);
    return { barbell, dbLeft, dbRight, kettlebell };
  }

  function initScene(host) {
    host.innerHTML = '';
    const W = host.clientWidth || 640, H = host.clientHeight || 420;
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1220);

    camera = new THREE.PerspectiveCamera(38, W / H, 0.1, 50);
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'default', alpha: false });
    renderer.setSize(W, H);
    renderer.setPixelRatio(Math.min(w.devicePixelRatio || 1, 1.75));
    renderer.outputEncoding = THREE.sRGBEncoding;
    host.appendChild(renderer.domElement);

    const amb = new THREE.AmbientLight(0xffffff, 0.85);
    const key = new THREE.DirectionalLight(0xffffff, 1.15);
    key.position.set(2.5, 4.5, 3.0);
    const rim = new THREE.DirectionalLight(0x38bdf8, 0.65);
    rim.position.set(-2.5, 2.5, -2.5);
    scene.add(amb, key, rim);

    const grid = new THREE.GridHelper(6, 24, 0x334155, 0x1e293b);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(6, 6),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 })
    );
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor, grid);

    const matMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.8, 0.85),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.85 })
    );
    matMesh.rotation.x = -Math.PI / 2;
    matMesh.position.set(0, 0.002, 0.1);
    matMesh.visible = false;

    const wallMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 2.1, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.22, roughness: 0.5 })
    );
    wallMesh.position.set(0, 1.05, 0.62);
    wallMesh.visible = false;
    scene.add(matMesh, wallMesh);

    const gear = buildGymGear();
    w._btProps3D = { mat: matMesh, wall: wallMesh, ...gear };
    bindOrbit(renderer.domElement);

    w.addEventListener('resize', () => {
      if (!host.clientWidth || !renderer || !camera) return;
      camera.aspect = host.clientWidth / (host.clientHeight || 420);
      camera.updateProjectionMatrix();
      renderer.setSize(host.clientWidth, host.clientHeight || 420);
    });
  }

  const cleanBone = name => String(name || '').replace(/^.*mixamorig\d*[:_]?/i, '');

  function loadGltf(url, isFemale) {
    if (gltfCache.has(url)) return gltfCache.get(url);
    const p = new Promise((resolve, reject) => {
      new THREE.GLTFLoader().load(url, gltf => {
        const model = gltf.scene;
        const box = new THREE.Box3().setFromObject(model);
        const h = box.max.y - box.min.y || 1;
        const sc = 1.72 / h;
        model.scale.setScalar(sc);
        const box2 = new THREE.Box3().setFromObject(model);
        model.position.y = -box2.min.y;
        const boneMap = new Map();
        const boneObjs = new Map();
        model.traverse(o => {
          if (o.isBone) {
            const clean = cleanBone(o.name);
            boneMap.set(clean, o.name);
            boneObjs.set(clean, o);
          }
          if (o.isMesh && o.material) {
            const mats = Array.isArray(o.material) ? o.material : [o.material];
            mats.forEach(m => {
              if (o.isSkinnedMesh) m.skinning = true;
              if (m.map) { m.map.encoding = THREE.sRGBEncoding; m.map.needsUpdate = true; }
              else m.color.setHex(isFemale ? 0xe2e8f0 : 0x94a3b8);
              m.roughness = 0.55;
              m.metalness = 0.05;
              m.needsUpdate = true;
            });
          }
        });
        resolve({ model, boneMap, boneObjs });
      }, undefined, reject);
    });
    gltfCache.set(url, p);
    return p;
  }

  function tryLoadSingleFbx(url) {
    return new Promise((resolve, reject) => {
      new THREE.FBXLoader().load(encodeURI(url), resolve, undefined, reject);
    });
  }

  async function loadFbxAnim(animFile, boneMap) {
    const key = animFile + '::' + (boneMap.get('Hips') || '');
    if (fbxCache.has(key)) return fbxCache.get(key);
    const p = (async () => {
      const candidates = [
        '/models/anims/' + animFile,
        '/models/anims/' + animFile.toLowerCase(),
        '/models/' + animFile,
        '/models/' + animFile.toLowerCase()
      ];
      let obj = null;
      for (const url of candidates) {
        try {
          obj = await tryLoadSingleFbx(url);
          if (obj) break;
        } catch (e) { }
      }
      if (!obj || !obj.animations || !obj.animations.length) return null;
      const srcClip = obj.animations[0];
      let useClip = srcClip;
      if (animFile === 'Glute_Bridge.fbx') {
        const FPS = 30;
        useClip = THREE.AnimationUtils.subclip(srcClip, 'BridgeUp', Math.round(4.50*FPS), Math.round(6.90*FPS), FPS);
      }
            if (animFile === 'Side_Plank.fbx') {
        const FPS = 30;
        useClip = THREE.AnimationUtils.subclip(srcClip, 'SidePlankHold', Math.round(0.60*FPS), Math.round(1.60*FPS), FPS);
      }




      const tracks = [];
      (useClip.tracks || []).forEach(tr => {
        const dot = tr.name.lastIndexOf('.');
        const rawBone = dot >= 0 ? tr.name.slice(0, dot) : tr.name;
        const prop = dot >= 0 ? tr.name.slice(dot) : '';
        const suffix = cleanBone(rawBone);
        const targetName = boneMap.get(suffix);
        if (!targetName) return;
        if (prop === '.position' && suffix !== 'Hips') return;
        const cloned = tr.clone();
        if (prop === '.position' && suffix === 'Hips') {
          for (let i = 0; i < cloned.values.length; i += 3) {
            cloned.values[i] = 0;
            cloned.values[i + 2] = 0;
          }
        }
        cloned.name = targetName + prop;
        tracks.push(cloned);
      });

      console.log('[BtMannequin3D] Loaded:', animFile, 'tracks:', tracks.length);
      return new THREE.AnimationClip(useClip.name || animFile, useClip.duration, tracks);
    })();
    fbxCache.set(key, p);
    return p;
  }

  function analyzeExercise(rawText) {
    if (rawText && typeof rawText === 'object' && rawText.animFile) {
      const isFloorFile = /Start Bicycle Sit Up\.fbx|Situps\.fbx|Push Up\.fbx|Pike Walk\.fbx|Start Plank\.fbx|Side_Plank\.fbx|Glute_Bridge\.fbx|Bicycle Crunch\.fbx|Circle Crunch\.fbx/i.test(rawText.animFile);
      return {
        file: rawText.animFile,
        isHold: false,
        prop: rawText.propRaw || (isFloorFile ? 'mat' : 'none'),
        gear: 'none',
        speed: rawText.speed || (rawText.animFile === 'Neck Stretching.fbx' ? 0.6 : 1),
        altLimit: 0,
        isWarmup: Boolean(rawText.isWarmup),
        hasAnim: true
      };
    }


    const t = String(rawText || '').toLowerCase();
    const isIdle = !t || t.includes('__idle__') || /^(?:отдых|восстановлен|пауз)/.test(t.trim());
    if (isIdle) return { file: 'Idle.fbx', isHold: false, prop: 'none', gear: 'none', speed: 1, hasAnim: true };

    const isDynamicPlank = /гусениц|червяк|выход.*планк|медвеж|проходк/.test(t);
    const isHold = !isDynamicPlank && /планк|удержан|статик|стульчик|вакуум/.test(t);
    const isWall = /отжиман.*стен/.test(t);
    const isFloor = /коврик|планк|пресс|скручиван|велосипед|отжиман|птиц\w*[- ]собак|мостик|подъ[её]м\w*\s+таз|подъ[её]м\w*\s+корпус|подъ[её]м\w*\s+ног|растейр|подсечк/.test(t) && !isWall;
    const prop = isWall ? 'wall' : (isFloor ? 'mat' : 'none');

    let file = null, speed = 1, altLimit = 0;

    // 1. Ноги, ягодицы и выпады
    if (/ягодичн\w*\s+мостик|мостик|подъ[её]м\w*\s+таз/.test(t)) file = 'Glute_Bridge.fbx';
    else if (/боков\w*\s+выпад|казак|эскив|уклон.*присед/.test(t)) file = 'esquiva 1.fbx';
    else if (/глубок\w*\s+выпад/i.test(t)) file = 'esquiva 3.fbx';
    else if (/выпад.*назад|обратн\w*\s+выпад/.test(t)) file = 'ginga backward.fbx';
    else if (/выпад/.test(t)) file = 'Does_lunges.fbx';
    else if (/пистолет|зашагиван/.test(t)) file = 'Pistol Start.fbx';
    else if (/присед.*над\s+голов|оверхед/.test(t)) file = 'Overhead Squat.fbx';
    else if (/присед.*штан/.test(t)) file = 'Back Squat.fbx';
    else if (/присед.*рук/.test(t)) file = 'Air Squat Bent Arms.fbx';
    else if (/присед|стульчик/.test(t)) file = 'Air Squat.fbx';

    // 2. Грудь, руки, плечи и тяжёлая атлетика
    else if (/отжиман.*прыж|хлопк/.test(t)) file = 'Jump Push Up.fbx';
    else if (/отжиман/.test(t)) file = 'Push Up.fbx';
    else if (/бицепс|молотк|сгибан.*рук/.test(t)) file = 'Bicep Curl.fbx';
    else if (/жим.*стоя|армейск|толчок|трастер/.test(t)) file = 'Clean And Jerk.fbx';
    else if (/рывок/.test(t)) file = 'Snatch.fbx';
    else if (/мах.*гир|гир|румынск|наклон.*гантел/.test(t)) file = 'Kettlebell Swing.fbx';
    else if (/тяг.*сумо|сумо|тяг.*штан|тяг.*наклон/.test(t)) file = 'Sumo High Pull.fbx';

    // 3. Пресс, кор и планки
    else if (/кошк.*коров|прогиб.*спин/.test(t)) file = 'Cat_Cow.fbx';
    else if (/боков\w*\s+планк/.test(t)) file = 'Side_Plank.fbx';
    else if (/гусениц|червяк|выход.*планк/.test(t)) file = 'Pike Walk.fbx';
    else if (/медвеж|проходк.*четверен|скалолаз/.test(t)) file = 'Running Crawl.fbx';
    else if (/планк|птиц\w*[- ]собак/.test(t)) file = 'Start Plank.fbx';
    else if (/велосипед/.test(t)) file = 'Bicycle Crunch.fbx';
        else if (/локоть.*колен|скручиван.*локт/i.test(t)) file = 'Start Bicycle Sit Up.fbx';
    else if (/косы|кругов.*скруч|русск.*твист/.test(t)) file = 'Circle Crunch.fbx';
    else if (/скручиван.*стоя|колен.*локт.*стоя/.test(t)) file = 'Standing_Crunch.fbx';
    else if (/пресс.*л[её]жа|пресс|подъ[её]м\w*\s+корпус|скручиван|сит-?ап/.test(t)) file = 'Situps.fbx';


    // 4. Растяжка, махи и мобильность
    else if (/ше[яию]|голов|поворот.*голов|наклон.*голов|вращен.*голов/.test(t)) { file = 'Neck Stretching.fbx'; speed = 0.6; }
    else if (/растяжк.*рук|растяжк.*плеч|вращен.*плеч|размин.*рук|размин.*плеч/.test(t)) file = 'Arm Stretching.fbx';
    else if (/размин.*тал|вращен.*таз|поворот.*корпус/.test(t)) file = 'Cross Jumps Rotation.fbx';
    else if (/боевая\s+стойк/.test(t)) file = 'Warrior Idle.fbx';
    else if (/суставн.*размин|общ.*размин/.test(t)) file = 'Warming Up.fbx';
    else if (/прыж.*ноги\s+вроз/.test(t)) file = 'Jumping Jacks.fbx';
    else if (/размин.*ног/.test(t)) file = 'Jog Strafe Right.fbx';

    else if (/потягиван|растяжк|заминк|дыхательн|рук\w*\s+вверх/.test(t)) file = 'Stretches_arms_above_the_head.fbx';
    else if (/мах\w*\s+ног|мея\s+луа/.test(t)) file = 'meia lua de frente.fbx';
    else if (/кругов.*мах|кешад/.test(t)) file = 'queshada 1.fbx';
    else if (/подсечк|растейр|низк.*выпад/.test(t)) file = 'rasteira 1.fbx';
    else if (/на\s+коленях|стойк\w*\s+на\s+коленях/.test(t)) file = 'kneeling idle.fbx';

        // 5. Кардио, бокс и кикбоксинг
    else if (/подниман\w*\s+колен|высок\w*\s+колен|подниман\w*\s+бедр|захл[её]ст/.test(t)) { file = 'Does_high_knees.fbx'; }

    else if (/бег.*лестниц/.test(t)) file = 'Running Up Stairs.fbx';
    else if (/бурпи|берпи/.test(t)) file = 'Burpee.fbx';
    else if (/джампинг/.test(t)) file = 'Start Jumping Jacks.fbx';
    else if (/разножк.*поворот|скруч.*прыж/.test(t)) file = 'Cross Jumps Rotation.fbx';
    else if (/прыж\w*\s+на\s+носк|прыж.*сторон|крест|разножк/.test(t)) file = 'Cross Jumps.fbx';
    else if (/тумб|ящик|платформ/.test(t)) file = 'Box Jump.fbx';
    else if (/прыж|подъ[её]м\w*\s+на\s+нос|икронож/.test(t)) file = 'Jump.fbx';

    else if (/джинг|капоэйр|челноч/.test(t)) file = 'capoeira.fbx';
    else if (/смен.*стойк|трок/.test(t)) file = 'troca 1.fbx';
    else if (/удар\w*\s+ног.*разворот|армад/.test(t)) file = 'armada.fbx';
    else if (/фронт-?кик|удар\w*\s+ног.*впер[её]д|бенсао/.test(t)) file = 'bencao.fbx';
    else if (/боков\w*\s+удар\s+ног|сайд-?кик|чапа/.test(t)) file = 'chapa 2.fbx';
    else if (/понтер|хл[её]стк.*удар/.test(t)) file = 'pontera.fbx';
    else if (/хук|боков.*удар/.test(t)) file = 'Hook.fbx';
    else if (/лок/.test(t)) file = 'Illegal Elbow Punch.fbx';
    else if (/стойк.*бокс/.test(t)) file = 'box idle.fbx';
    else if (/бокс|бой\s+с\s+тень|удар/.test(t)) file = 'Combo Punch.fbx';
    else if (/защитн.*стойк|челноч.*вбок/.test(t)) file = 'goalkeeper sidestep.fbx';
    else if (/приставн\w*\s+шаг\w*\s+в\s+сторон|быстр\w*\s+шаг|част\w*\s+шаг|quick.?steps|баскетбол/i.test(t)) file = 'Quick Steps.fbx';
    else if (/приставн.*шаг.*влев|шаг.*влев|перекр[её]стн\w*\s+шаг|скрестн\w*\s+шаг/i.test(t)) file = 'jog strafe left.fbx';
    else if (/приставн.*шаг|шаг.*вправо|шаг.*вбок|шаг.*сторон/.test(t)) file = 'jog strafe right.fbx';
    else if (/вставан|подъ[её]м\w*\s+с\s+пола/.test(t)) file = 'standing up.fbx';

    else if (/ходьб.*назад|бег.*назад/.test(t)) file = 'Jog Backward.fbx';
    else if (/ходьб|марш/.test(t)) file = 'Walking.fbx';
    else if (/спринт|ускорен|быстр.*бег/.test(t)) file = 'Jog Forward Diagonal.fbx';
    else if (/семенящ/.test(t)) { file = 'Jog Forward.fbx'; speed = 1.85; }
    else if (/бег/.test(t)) file = 'Jog Forward.fbx';
    else if (/танц|размин/.test(t)) file = 'Breakdance Uprock Var 2.fbx';

    // Подбор 3D-инвентаря в руки
    // Подбор 3D-инвентаря в руки (в разминке инвентарь строго отключён)
    const isWarmupActive = document.body && document.body.classList.contains('bt-is-warmup');
    let gear = 'none';
    if (!isWarmupActive) {
      if (file === 'Kettlebell Swing.fbx' || /гир/.test(t)) gear = 'kettlebell';
      else if (file === 'Bicep Curl.fbx' || /гантел|молотк/.test(t)) gear = 'dumbbells';
      else if (['Back Squat.fbx', 'Overhead Squat.fbx', 'Clean And Jerk.fbx', 'Snatch.fbx', 'Sumo High Pull.fbx'].includes(file) || /штан/.test(t)) {
        gear = (lastGender === 'f' && !/штан/.test(t)) ? 'dumbbells' : 'barbell';
      }
    }


    return { file: file || 'Idle.fbx', isHold, prop, gear, speed, altLimit, hasAnim: Boolean(file) };
  }

  let lastSpec = { file: 'Idle.fbx', isHold: false, prop: 'none', gear: 'none', speed: 1 };

  function updateGymGearTransform(gearType) {
    const p = w._btProps3D;
    if (!p || !p.barbell) return;
    p.barbell.visible = gearType === 'barbell';
    p.dbLeft.visible = gearType === 'dumbbells';
    p.dbRight.visible = gearType === 'dumbbells';
    p.kettlebell.visible = gearType === 'kettlebell';

    if (gearType === 'none' || !leftHandBone || !rightHandBone) return;

    const pL = new THREE.Vector3(0, 0.10, 0.02);
    const pR = new THREE.Vector3(0, 0.10, 0.02);
    leftHandBone.localToWorld(pL);
    rightHandBone.localToWorld(pR);

    if (gearType === 'barbell') {
      p.barbell.position.copy(pL).add(pR).multiplyScalar(0.5);
      const dir = new THREE.Vector3().subVectors(pR, pL);
      if (dir.lengthSq() > 0.0001) {
        dir.normalize();
        p.barbell.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir);
      }
    } else if (gearType === 'dumbbells') {
      const qL = new THREE.Quaternion();
      const qR = new THREE.Quaternion();
      const rotFix = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2);
      leftHandBone.getWorldQuaternion(qL);
      rightHandBone.getWorldQuaternion(qR);
      const dbScale = lastGender === 'f' ? 0.72 : 1.0;
      p.dbLeft.scale.setScalar(dbScale);
      p.dbRight.scale.setScalar(dbScale);
      p.dbLeft.position.copy(pL);
      p.dbLeft.quaternion.copy(qL).multiply(rotFix);
      p.dbRight.position.copy(pR);
      p.dbRight.quaternion.copy(qR).multiply(rotFix);
    } else if (gearType === 'kettlebell') {
      p.kettlebell.position.copy(pL).add(pR).multiplyScalar(0.5);
    }

  }

  async function applyPose(isFemale, spec) {
    const seq = ++loadSeq;
    const modelUrl = isFemale ? '/models/female.glb' : '/models/male.glb';
    const { model, boneMap, boneObjs } = await loadGltf(modelUrl, isFemale);
    if (seq !== loadSeq) return;

        leftHandBone = boneObjs.get('LeftHand') || null;
    rightHandBone = boneObjs.get('RightHand') || null;
    w._btNeckBone = boneObjs.get('Neck') || null;
    w._btHeadBone = boneObjs.get('Head') || null;

     if (currentModel !== model) {
      if (currentModel) scene.remove(currentModel);
      currentModel = model;
      scene.add(currentModel);
      mixer = new THREE.AnimationMixer(currentModel);
      currentAction = null;
    }
    if (w._btProps3D) {
      w._btProps3D.mat.visible = spec.prop === 'mat';
      if (w._btProps3D.wall) w._btProps3D.wall.visible = spec.prop === 'wall';
    }
    if (currentModel) {
      if (spec.prop === 'wall') {
        currentModel.rotation.x = -1.03;
        currentModel.position.set(0, 0.69, 0.32);
      } else {
        currentModel.rotation.x = 0;
        currentModel.position.set(0, spec.prop === 'mat' ? 0.045 : 0, 0);
      }
    }

    const clip = await loadFbxAnim(spec.file, boneMap);
    if (seq !== loadSeq || !clip || !mixer) return;

      if (mixer._btAltHandler) {
      mixer.removeEventListener('finished', mixer._btAltHandler);
      mixer._btAltHandler = null;
    }
const isSingleSide = /kneeing soccerball|jog strafe|Does_lunges|Start Bicycle Sit Up|esquiva 3|goalkeeper sidestep/i.test(spec.file);

    let mirrorClip = null;
    if (isSingleSide) {
      const mTracks = clip.tracks.map(tr => {
        const c = tr.clone();
        c.name = c.name.replace(/Left/g, '__TMP__').replace(/Right/g, 'Left').replace(/__TMP__/g, 'Right');
        if (c.name.endsWith('.quaternion')) {
          for (let i = 0; i < c.values.length; i += 4) { c.values[i + 1] *= -1; c.values[i + 2] *= -1; }
        }
        return c;
      });
      mirrorClip = new THREE.AnimationClip(clip.name + '_mirror', clip.duration, mTracks);
    }

    const nextAction = mixer.clipAction(clip);
    nextAction.reset().setEffectiveTimeScale(spec.speed || 1).setEffectiveWeight(1);

    if (w.BtWarmupPreset && typeof w.BtWarmupPreset.syncUi === 'function') {
      w.BtWarmupPreset.syncUi(Boolean(spec.isWarmup));
    }

    const isBicycleSitUp = /Start Bicycle Sit Up/i.test(spec.file);

            if (spec.isHold) {
      nextAction.setLoop(THREE.LoopOnce, 1);
      nextAction.clampWhenFinished = true;
      nextAction.play();
      nextAction.time = Math.max(0, clip.duration - 0.05);
      mixer.update(0);
       } else if (/Start Bicycle Sit Up/i.test(spec.file) && mirrorClip) {
      const FPS = 30;
      const spd = spec.speed || 0.9;
      // В Mixamo Start Bicycle Sit Up: 0.0-1.6с ложится, 1.6-2.4с скручивание лёжа, 2.4с-конец встаёт
      const lieClip = THREE.AnimationUtils.subclip(clip, 'BicyLie', 0, Math.round(1.60 * FPS), FPS);
      const crunchR = THREE.AnimationUtils.subclip(clip, 'BicyCrunchR', Math.round(1.60 * FPS), Math.round(2.40 * FPS), FPS);
      const crunchL = THREE.AnimationUtils.subclip(mirrorClip, 'BicyCrunchL', Math.round(1.60 * FPS), Math.round(2.40 * FPS), FPS);

      const actLie = mixer.clipAction(lieClip);
      const actR = mixer.clipAction(crunchR);
      const actL = mixer.clipAction(crunchL);
      [actLie, actR, actL].forEach((a) => {
        a.setLoop(THREE.LoopOnce, 1);
        a.clampWhenFinished = true;
      });

      let step = -1; // -1: ложится, 0: право вперёд, 1: право назад, 2: лево вперёд, 3: лево назад
      actLie.reset().setEffectiveTimeScale(1.1).setEffectiveWeight(1).play();
      currentAction = actLie;

      mixer._btAltHandler = (e) => {
        if (e.action !== actLie && e.action !== actR && e.action !== actL) return;
        step = (step + 1) % 4;
        if (step === 0) {
          actLie.stop();
          actL.stop();
          actR.reset().setEffectiveTimeScale(spd).setEffectiveWeight(1).play();
          mixer.update(0);
          currentAction = actR;
        } else if (step === 1) {
          actR.paused = false;
          actR.time = crunchR.duration;
          actR.setEffectiveTimeScale(-spd).play();
          currentAction = actR;
        } else if (step === 2) {
          actR.stop();
          actL.reset().setEffectiveTimeScale(spd).setEffectiveWeight(1).play();
          mixer.update(0);
          currentAction = actL;
        } else {
          actL.paused = false;
          actL.time = crunchL.duration;
          actL.setEffectiveTimeScale(-spd).play();
          currentAction = actL;
        }
      };
      mixer.addEventListener('finished', mixer._btAltHandler);

    } else if (mirrorClip) {

      const mirrorAction = mixer.clipAction(mirrorClip);
      const spd = spec.speed || 1;
      nextAction.setEffectiveTimeScale(spd).setEffectiveWeight(1);
      mirrorAction.setEffectiveTimeScale(spd).setEffectiveWeight(1);
      nextAction.setLoop(THREE.LoopOnce, 1);
      mirrorAction.setLoop(THREE.LoopOnce, 1);
      nextAction.clampWhenFinished = true;
      mirrorAction.clampWhenFinished = true;
      nextAction.play();

      let altCount = 0;
      const altLimit = spec.altLimit || 0;
      mixer._btAltHandler = (e) => {
        if (e.action !== nextAction && e.action !== mirrorAction) return;
        altCount++;
        if (altLimit && altCount >= altLimit) return;
        if (e.action === nextAction) {
          mirrorAction.reset().setEffectiveTimeScale(spd).setEffectiveWeight(1).play();
          mirrorAction.crossFadeFrom(nextAction, 0.14, false);
          currentAction = mirrorAction;
        } else {
          nextAction.reset().setEffectiveTimeScale(spd).setEffectiveWeight(1).play();
          nextAction.crossFadeFrom(mirrorAction, 0.14, false);
          currentAction = nextAction;
        }
      };
      mixer.addEventListener('finished', mixer._btAltHandler);
    } else {


      nextAction.setLoop(THREE.LoopRepeat, Infinity);
      nextAction.clampWhenFinished = false;
      nextAction.play();
    }

    if (currentAction && currentAction !== nextAction) {
      nextAction.crossFadeFrom(currentAction, 0.25, false);
    }
    currentAction = nextAction;
  }
  let forcedTestFile = '';
  w.testAnim = function (fileName, speed) {
    forcedTestFile = fileName || '';
    if (!forcedTestFile) { lastAnimFile = ''; return 'Авторежим'; }
    const spec = { file: forcedTestFile, isHold: false, prop: 'none', gear: 'none', speed: speed || 1 };
    lastAnimFile = 'TEST|' + forcedTestFile;
    lastSpec = spec;
    if (ready) applyPose(lastGender === 'f', spec);
    return 'Тест: ' + forcedTestFile;
  };

  w.scanBicycle = async function () {
    if (!ready || !currentModel || !mixer) return 'Сначала открой сцену с манекеном';
    forcedTestFile = 'Start Bicycle Sit Up.fbx';
    const url = (lastGender === 'f') ? '/models/female.glb' : '/models/male.glb';
    const { boneMap, boneObjs } = await loadGltf(url, lastGender === 'f');
    const obj = await tryLoadSingleFbx('/models/anims/Start Bicycle Sit Up.fbx');
    const rawClip = obj.animations[0];

    const tracks = [];
    rawClip.tracks.forEach(tr => {
      const dot = tr.name.lastIndexOf('.');
      const suffix = cleanBone(dot >= 0 ? tr.name.slice(0, dot) : tr.name);
      const targetName = boneMap.get(suffix);
      if (!targetName) return;
      const prop = dot >= 0 ? tr.name.slice(dot) : '';
      if (prop === '.position' && suffix !== 'Hips') return;
      const c = tr.clone();
      c.name = targetName + prop;
      tracks.push(c);
    });

    const fullClip = new THREE.AnimationClip('FullScan', rawClip.duration, tracks);
    mixer.stopAllAction();
    const act = mixer.clipAction(fullClip);
    act.play();

    const lElbow = boneObjs.get('LeftForeArm');
    const rElbow = boneObjs.get('RightForeArm');
    const lKnee = boneObjs.get('LeftLeg');
    const rKnee = boneObjs.get('RightLeg');
    const head = boneObjs.get('Head');

    const pLE = new THREE.Vector3(), pRE = new THREE.Vector3();
    const pLK = new THREE.Vector3(), pRK = new THREE.Vector3(), pH = new THREE.Vector3();

    const rows = [];
    for (let t = 0; t <= fullClip.duration; t += 0.1) {
      act.time = t;
      mixer.update(0);
      currentModel.updateMatrixWorld(true);
      lElbow.getWorldPosition(pLE);
      rElbow.getWorldPosition(pRE);
      lKnee.getWorldPosition(pLK);
      rKnee.getWorldPosition(pRK);
      head.getWorldPosition(pH);
      rows.push({
        sec: Number(t.toFixed(1)),
        headY: Number(pH.y.toFixed(3)),
        L_elbow_to_R_knee: Number(pLE.distanceTo(pRK).toFixed(3)),
        R_elbow_to_L_knee: Number(pRE.distanceTo(pLK).toFixed(3))
      });
    }
    console.table(rows);
    return 'Готово! Вся раскладка по кадрам выведена в таблицу выше (всего ' + fullClip.duration.toFixed(2) + ' сек)';
  };



  w.BtMannequin3D = {

    hasAnimation(rawText) {
      return analyzeExercise(rawText).hasAnim;
    },
        resetView() {
      camYaw = 0;
      camPitch = 0.16;
      camDist = 2.65;
      if (currentAction) currentAction.time = 0;
    },
    mount(host, isFemale) {
      if (!host) return false;
      hostEl = host;
      ensureLibs().then(() => {
        initScene(host);
        lastGender = isFemale ? 'f' : 'm';
        lastSpec = { file: 'Idle.fbx', isHold: false, prop: 'none', gear: 'none', speed: 1 };
        lastAnimFile = 'Idle.fbx';
        ready = true;
        applyPose(isFemale, lastSpec);
      }).catch(err => console.warn('[BtMannequin3D]', err));
      return true;
    },
    update(title, factor, alpha, ms, isPaused) {
      if (!ready || !renderer || !scene || !camera) return;
      if (hostEl && hostEl.clientWidth > 0 && hostEl.clientHeight > 0) {
        const wNow = hostEl.clientWidth;
        const hNow = hostEl.clientHeight;
        const curSize = renderer.getSize(new THREE.Vector2());
        if (Math.abs(curSize.x - wNow) > 2 || Math.abs(curSize.y - hNow) > 2) {
          camera.aspect = wNow / hNow;
          camera.updateProjectionMatrix();
          renderer.setSize(wNow, hNow);
        }
      }
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!forcedTestFile) {
        const spec = analyzeExercise(title);
        const key = spec.file + '|' + spec.isHold + '|' + spec.prop + '|' + spec.gear + '|' + (spec.speed || 1) + '|' + Boolean(spec.isWarmup);

        if (key !== lastAnimFile) {

          lastAnimFile = key;
          lastSpec = spec;
          camYaw = 0;
          camPitch = 0.16;
          applyPose(lastGender === 'f', spec);
        }
      }
      if (mixer && !isPaused) mixer.update(dt);
      if (lastSpec.file === 'Neck Stretching.fbx' && (w._btNeckBone || w._btHeadBone)) {
        const t = performance.now() * 0.0014;
        // Плавные повороты влево-вправо (Y) + наклоны (Z) + кивки (X)
        const yaw = Math.sin(t) * 0.55;
        const roll = Math.sin(t * 0.5) * 0.35;
        const pitch = Math.cos(t) * 0.25;
        if (w._btNeckBone) {
          w._btNeckBone.rotation.y += yaw * 0.5;
          w._btNeckBone.rotation.z += roll * 0.5;
          w._btNeckBone.rotation.x += pitch * 0.4;
        }
        if (w._btHeadBone) {
          w._btHeadBone.rotation.y += yaw * 0.6;
          w._btHeadBone.rotation.z += roll * 0.5;
          w._btHeadBone.rotation.x += pitch * 0.5;
        }
      }
      if (currentModel) currentModel.updateMatrixWorld(true);


       updateGymGearTransform(lastSpec.gear);

      camera.position.set(
        Math.sin(camYaw) * Math.cos(camPitch) * camDist,
        camTargetY + Math.sin(camPitch) * camDist,
        Math.cos(camYaw) * Math.cos(camPitch) * camDist
      );
      camera.lookAt(0, camTargetY, 0);
      renderer.render(scene, camera);
    }
  };
})(window);

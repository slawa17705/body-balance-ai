/* Real 3D GLB + FBX Motion Capture Engine for Body Balance AI */
(function (w) {
  'use strict';

  let scene, camera, renderer, mixer, currentModel, currentAction;
  let camYaw = 0.55, camPitch = 0.22, camDist = 2.6, camTargetY = 0.9;
  let dragging = false, lastX = 0, lastY = 0, ready = false;
  let lastGender = '', lastAnimFile = '', loadSeq = 0, lastTime = performance.now();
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
      dom.setPointerCapture(e.pointerId);
    });
    dom.addEventListener('pointermove', e => {
      if (!dragging) return;
      camYaw -= (e.clientX - lastX) * 0.008;
      camPitch = Math.max(0.05, Math.min(1.2, camPitch + (e.clientY - lastY) * 0.006));
      lastX = e.clientX;
      lastY = e.clientY;
    });
    dom.addEventListener('pointerup', () => { dragging = false; });
    dom.addEventListener('wheel', e => {
      e.preventDefault();
      camDist = Math.max(1.4, Math.min(4.8, camDist + e.deltaY * 0.0015));
    }, { passive: false });
  }

  function initScene(host) {
    host.innerHTML = '';
    const W = host.clientWidth || 640, H = host.clientHeight || 420;
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1220);

    camera = new THREE.PerspectiveCamera(38, W / H, 0.1, 50);
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(W, H);
    renderer.setPixelRatio(Math.min(w.devicePixelRatio || 1, 2));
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
        model.traverse(o => {
          if (o.isBone) boneMap.set(cleanBone(o.name), o.name);
          if (o.isMesh && o.material) {
            const mats = Array.isArray(o.material) ? o.material : [o.material];
            mats.forEach(m => {
              if (o.isSkinnedMesh) m.skinning = true;
              if (!m.map) m.color.setHex(isFemale ? 0xe2e8f0 : 0x94a3b8);
              m.roughness = 0.55;
              m.metalness = 0.05;
              m.needsUpdate = true;
            });
          }

        });
        resolve({ model, boneMap });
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
        } catch (e) {}
      }
      if (!obj || !obj.animations || !obj.animations.length) return null;
      const srcClip = obj.animations[0];
      const tracks = [];
      (srcClip.tracks || []).forEach(tr => {
        const dot = tr.name.lastIndexOf('.');
        const rawBone = dot >= 0 ? tr.name.slice(0, dot) : tr.name;
        const prop = dot >= 0 ? tr.name.slice(dot) : '';
        const suffix = cleanBone(rawBone);
        const targetName = boneMap.get(suffix);
        if (!targetName) return;
        if (prop === '.position' && suffix !== 'Hips') return;
        const cloned = tr.clone();
        cloned.name = targetName + prop;
        tracks.push(cloned);
      });
      console.log('[BtMannequin3D] Loaded:', animFile, 'tracks:', tracks.length);
      return new THREE.AnimationClip(srcClip.name || animFile, srcClip.duration, tracks);
    })();
    fbxCache.set(key, p);
    return p;
  }

  const ANIM_RULES = [
    [/отдых|восстановлен|дыхан|пауз/, 'Idle.fbx'],
    [/обратн\w*\s+отжиман|отжиман.{0,15}(?:стул|скамь)/, 'Push Up.fbx'],
    [/отжиман.*прыж/, 'Jump Push Up.fbx'],
    [/отжиман/, 'Push Up.fbx'],
    [/боков\w*\s+планк|планк/, 'Start Plank.fbx'],
    [/пистолет/, 'Pistol Start.fbx'],
    [/присед.*штан|присед.*спин/, 'Back Squat.fbx'],
    [/присед.*рук/, 'Air Squat Bent Arms.fbx'],
    [/присед|стульчик/, 'Air Squat.fbx'],
    [/выпад|зашагиван/, 'Air Squat.fbx'],
    [/бурпи|берпи/, 'Burpee.fbx'],
    [/велосипед|скручиван|пресс|колен.*груд/, 'Bicycle Crunch.fbx'],
    [/джампинг|разведен.*рук.*прыж/, 'Start Jumping Jacks.fbx'],
    [/прыж.*в стороны|крест/, 'Cross Jumps.fbx'],
    [/запрыгиван|прыж/, 'Box Jump.fbx'],
    [/бег.*лестниц|высок\w*\s+колен/, 'Running Up Stairs.fbx'],
    [/ходьб.*назад/, 'Jog Backward.fbx'],
    [/ходьб|бег|марш/, 'Jog Forward.fbx'],
    [/бицепс|сгибан.*рук/, 'Bicep Curl.fbx'],
    [/тяг|сумо/, 'Sumo High Pull.fbx'],
    [/рывок/, 'Snatch.fbx']
  ];

  function pickAnimFile(title) {
    const t = String(title || '').toLowerCase();
    for (const [re, file] of ANIM_RULES) {
      if (re.test(t)) return file;
    }
    return 'Idle.fbx';
  }

  async function applyPose(isFemale, animFile) {
    const seq = ++loadSeq;
    const modelUrl = isFemale ? '/models/female.glb' : '/models/male.glb';
    const { model, boneMap } = await loadGltf(modelUrl, isFemale);
    if (seq !== loadSeq) return;

    if (currentModel !== model) {
      if (currentModel) scene.remove(currentModel);
      currentModel = model;
      scene.add(currentModel);
      mixer = new THREE.AnimationMixer(currentModel);
      currentAction = null;
    }

    const clip = await loadFbxAnim(animFile, boneMap);
    if (seq !== loadSeq || !clip || !mixer) return;

    const nextAction = mixer.clipAction(clip);
    nextAction.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).setLoop(THREE.LoopRepeat, Infinity).play();
    if (currentAction && currentAction !== nextAction) {
      nextAction.crossFadeFrom(currentAction, 0.25, false);
    }
    currentAction = nextAction;

  }

  w.BtMannequin3D = {
    mount(host, isFemale) {
      if (!host) return false;
      ensureLibs().then(() => {
        initScene(host);
        lastGender = isFemale ? 'f' : 'm';
        lastAnimFile = 'Idle.fbx';
        ready = true;
        applyPose(isFemale, 'Idle.fbx');
      }).catch(err => console.warn('[BtMannequin3D]', err));
      return true;
    },
    update(title) {
      if (!ready || !renderer || !scene || !camera) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const file = pickAnimFile(title);
      if (file !== lastAnimFile) {
        lastAnimFile = file;
        applyPose(lastGender === 'f', file);
      }
      if (mixer) mixer.update(dt);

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

// ==================== ЧАСТЬ 1: СТИЛИ, THREE.JS, ШЕЙДЕР И РАСПОЗНАВАНИЕ ====================
(function () {
    'use strict';

    const STYLE_ID = 'bt-hologram-3d-styles';
    function injectStyles() {
        if (document.getElementById(STYLE_ID)) return;
        const st = document.createElement('style');
        st.id = STYLE_ID;
        st.textContent =
            '.bt-holo-card {' +
            '  position: relative;' +
            '  margin: 10px 0 12px 0;' +
            '  border-radius: 14px;' +
            '  overflow: hidden;' +
            '  background: radial-gradient(circle at 50% 45%, rgba(14, 165, 233, 0.22) 0%, rgba(2, 8, 23, 0.96) 82%);' +
            '  border: 1px solid rgba(56, 189, 248, 0.45);' +
            '  box-shadow: inset 0 0 28px rgba(14, 165, 233, 0.22), 0 6px 18px rgba(0, 0, 0, 0.48);' +
            '}' +
            'body.theme-royal-gold .bt-holo-card {' +
            '  background: radial-gradient(circle at 50% 45%, rgba(245, 158, 11, 0.22) 0%, rgba(28, 10, 4, 0.96) 82%);' +
            '  border: 1px solid rgba(253, 230, 138, 0.5);' +
            '  box-shadow: inset 0 0 28px rgba(245, 158, 11, 0.24), 0 6px 18px rgba(0, 0, 0, 0.48);' +
            '}' +
            '.bt-holo-tv-btn {' +
            '  background: rgba(255, 255, 255, 0.14) !important;' +
            '  border: 1px solid rgba(255, 255, 255, 0.38) !important;' +
            '  color: #ffffff !important;' +
            '  border-radius: 7px;' +
            '  padding: 4px 9px;' +
            '  font-size: 11px;' +
            '  font-weight: 700;' +
            '  cursor: pointer;' +
            '  white-space: nowrap;' +
            '}' +
            '.bt-holo-canvas {' +
            '  display: block;' +
            '  width: 100%;' +
            '  height: 210px;' +
            '}' +
            '.bt-holo-phase {' +
            '  padding: 5px 10px 7px;' +
            '  text-align: center;' +
            '  font-size: 11.5px;' +
            '  font-weight: 700;' +
            '  letter-spacing: 0.3px;' +
            '  color: rgba(255, 255, 255, 0.92);' +
            '  background: rgba(0, 0, 0, 0.24);' +
            '  border-top: 1px solid rgba(255, 255, 255, 0.09);' +
            '}' +
            '#bt-holo-tv-overlay {' +
            '  position: fixed;' +
            '  inset: 0;' +
            '  z-index: 10080;' +
            '  background: #020817;' +
            '  color: #ffffff;' +
            '  display: flex;' +
            '  flex-direction: column;' +
            '  padding: 14px;' +
            '  box-sizing: border-box;' +
            '}' +
            'body.theme-royal-gold #bt-holo-tv-overlay {' +
            '  background: #1c0802;' +
            '}';
        document.head.appendChild(st);
    }

    let threePromise = null;
    function ensureThreeLoaded() {
        if (window.THREE && window.THREE.GLTFLoader) return Promise.resolve(window.THREE);
        if (threePromise) return threePromise;

        const loadScript = (src) => new Promise((resolve, reject) => {
            const s = document.createElement('script');
            s.src = src;
            s.onload = resolve;
            s.onerror = reject;
            document.head.appendChild(s);
        });

        threePromise = loadScript('/vendor/three.min.js')
            .then(() => loadScript('/vendor/GLTFLoader.js'))
            .then(() => window.THREE);
        return threePromise;
    }

    function createHologramMaterial(THREE, isGold) {
        const rimColor = isGold ? new THREE.Color(0xffe082) : new THREE.Color(0x38bdf8);
        const coreColor = isGold ? new THREE.Color(0x3b1d04) : new THREE.Color(0x041e3a);
        const hotColor = new THREE.Color(0xff1e38);

        const vertexShader =
            '#include <common>\n' +
            '#include <skinning_pars_vertex>\n' +
            'varying vec3 vNormalW;\n' +
            'varying vec3 vViewDirW;\n' +
            'varying vec3 vNormPos;\n' +
            'void main() {\n' +
            '  #include <beginnormal_vertex>\n' +
            '  #include <skinbase_vertex>\n' +
            '  #include <skinnormal_vertex>\n' +
            '  #include <begin_vertex>\n' +
            '  #include <skinning_vertex>\n' +
            '  vec4 worldPos = modelMatrix * vec4(transformed, 1.0);\n' +
            '  vNormPos = worldPos.xyz;\n' +
            '  vNormalW = normalize(mat3(modelMatrix) * objectNormal);\n' +
            '  vViewDirW = normalize(cameraPosition - worldPos.xyz);\n' +
            '  gl_Position = projectionMatrix * viewMatrix * worldPos;\n' +
            '}';

        const fragmentShader =
            'uniform vec3 uRimColor;\n' +
            'uniform vec3 uCoreColor;\n' +
            'uniform vec3 uHotColor;\n' +
            'uniform vec3 uHotCenter;\n' +
            'uniform float uHotRadius;\n' +
            'uniform float uPulse;\n' +
            'varying vec3 vNormalW;\n' +
            'varying vec3 vViewDirW;\n' +
            'varying vec3 vNormPos;\n' +
            'void main() {\n' +
            '  float ndotv = abs(dot(normalize(vNormalW), normalize(vViewDirW)));\n' +
            '  float fresnel = pow(1.0 - ndotv, 2.2);\n' +
            '  vec3 baseCol = mix(uCoreColor, uRimColor, fresnel * 1.3);\n' +
            '  float dist = distance(vNormPos, uHotCenter);\n' +
            '  float heat = smoothstep(uHotRadius, 0.0, dist) * (0.55 + 0.45 * uPulse);\n' +
            '  vec3 finalCol = mix(baseCol, uHotColor, clamp(heat, 0.0, 0.92));\n' +
            '  float alpha = clamp(0.26 + fresnel * 0.72 + heat * 0.45, 0.24, 0.96);\n' +
            '  gl_FragColor = vec4(finalCol, alpha);\n' +
            '}';

        return new THREE.ShaderMaterial({
            uniforms: {
                uRimColor: { value: rimColor },
                uCoreColor: { value: coreColor },
                uHotColor: { value: hotColor },
                uHotCenter: { value: new THREE.Vector3(0, 0.85, 0) },
                uHotRadius: { value: 0.36 },
                uPulse: { value: 0.5 }
            },
            vertexShader: vertexShader,
            fragmentShader: fragmentShader,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });
    }

    function getExerciseConfig(THREE, titleText) {
        const t = String(titleText || '').toLowerCase();
        if (/мостик|ягодичн.*мост/i.test(t)) return { clip: 'bridge', hot: new THREE.Vector3(0, 0.88, -0.08), cam: [1.55, 0.75, 2.25] };
        if (/выпад|зашагиван/i.test(t)) return { clip: 'lunge', hot: new THREE.Vector3(0.08, 0.65, 0.05), cam: [1.45, 0.95, 2.45] };
        if (/планк/i.test(t)) return { clip: 'plank', hot: new THREE.Vector3(0, 0.42, 0.08), cam: [1.65, 0.65, 2.35] };
        if (/отжиман/i.test(t)) return { clip: 'pushup', hot: new THREE.Vector3(0, 0.48, 0.1), cam: [1.65, 0.65, 2.35] };
        if (/полуприсед|присед.*стул|присед.*опор/i.test(t)) return { clip: 'chair_squat', hot: new THREE.Vector3(0, 0.68, 0.04), cam: [1.45, 0.95, 2.45] };
        if (/присед/i.test(t)) return { clip: 'squat', hot: new THREE.Vector3(0, 0.62, 0.04), cam: [1.45, 0.95, 2.45] };
        if (/наклон|румынск|станов|доброе утро/i.test(t)) return { clip: 'hinge', hot: new THREE.Vector3(0, 0.86, -0.08), cam: [1.55, 0.95, 2.45] };
        if (/скручиван|пресс|подъ[её]м.*ног|велосипед/i.test(t)) return { clip: 'crunch', hot: new THREE.Vector3(0, 0.45, 0.1), cam: [1.55, 0.75, 2.25] };
        if (/кошк|коров|супермен|лодочк/i.test(t)) return { clip: 'cat_cow', hot: new THREE.Vector3(0, 0.55, -0.06), cam: [1.65, 0.75, 2.35] };
        if (/бицепс|сгибан.*рук|молотк/i.test(t)) return { clip: 'biceps', hot: new THREE.Vector3(0.24, 1.18, 0.06), cam: [1.25, 1.05, 2.35] };
        if (/разведен.*наклон|обратн.*мах|задн.*дельт/i.test(t)) return { clip: 'bent_fly', hot: new THREE.Vector3(0, 1.15, -0.08), cam: [1.35, 1.0, 2.45] };
        if (/тяг|подтягиван|сведен.*лопат|полотенц/i.test(t)) return { clip: 'row', hot: new THREE.Vector3(0, 1.15, -0.08), cam: [1.45, 1.0, 2.45] };
        if (/махи|разведен|плеч|дельт|подъ[её]м.*рук/i.test(t)) return { clip: 'lateral', hot: new THREE.Vector3(0.24, 1.32, 0), cam: [0.35, 1.05, 2.55] };
        if (/жим|трицепс|французск/i.test(t)) return { clip: 'press', hot: new THREE.Vector3(0.22, 1.35, 0), cam: [0.45, 1.05, 2.55] };
        if (/носк|икр/i.test(t)) return { clip: 'calf', hot: new THREE.Vector3(0, 0.28, -0.04), cam: [1.35, 0.85, 2.45] };
        return { clip: 'idle', hot: new THREE.Vector3(0, 0.72, 0), cam: [1.15, 1.0, 2.55] };
    }
// ==================== ЧАСТЬ 2: ЗАГРУЗКА GLB И 3D-АНИМАТОР СКЕЛЕТА ====================
    const gltfCache = {};

    function loadGltfOnce(THREE, url) {
        if (gltfCache[url]) return gltfCache[url];
        gltfCache[url] = new Promise((resolve, reject) => {
            new THREE.GLTFLoader().load(url, resolve, undefined, (err) => {
                delete gltfCache[url];
                reject(err);
            });
        });
        return gltfCache[url];
    }

    function cloneSkinned(THREE, source) {
        const clone = source.clone(true);
        const srcMeshes = [];
        const dstMeshes = [];
        const dstBones = {};
        source.traverse((n) => { if (n.isSkinnedMesh) srcMeshes.push(n); });
        clone.traverse((n) => {
            if (n.isSkinnedMesh) dstMeshes.push(n);
            if (n.isBone) dstBones[n.name] = n;
        });
        for (let i = 0; i < srcMeshes.length; i++) {
            const sm = srcMeshes[i];
            const dm = dstMeshes[i];
            if (!dm || !sm.skeleton) continue;
            const bones = sm.skeleton.bones.map((b) => dstBones[b.name] || b);
            dm.bind(new THREE.Skeleton(bones, sm.skeleton.boneInverses), dm.matrixWorld);
        }
        return clone;
    }

    function buildRigAnimator(model) {
        const bones = {};
        const baseRot = {};
        const basePos = {};
        model.traverse((o) => {
            const key = String(o.name || '').replace(/^mixamorig[:_]?/i, '');
            if (key) {
                bones[key] = o;
                baseRot[key] = o.rotation.clone();
                basePos[key] = o.position.clone();
            }
        });

        const setR = (name, x, y, z) => {
            const b = bones[name];
            const r = baseRot[name];
            if (!b || !r) return;
            b.rotation.set(r.x + (x || 0), r.y + (y || 0), r.z + (z || 0));
        };

        return (clipName, p, sw) => {
            Object.keys(bones).forEach((k) => {
                bones[k].rotation.copy(baseRot[k]);
                bones[k].position.copy(basePos[k]);
            });

            if (clipName === 'squat' || clipName === 'chair_squat') {
                const k = clipName === 'chair_squat' ? p * 0.55 : p;
                if (bones.Hips) bones.Hips.position.y = basePos.Hips.y - k * 42;
                setR('Spine', k * 0.35, 0, 0);
                setR('LeftUpLeg', -k * 1.15, 0, 0);
                setR('RightUpLeg', -k * 1.15, 0, 0);
                setR('LeftLeg', k * 1.35, 0, 0);
                setR('RightLeg', k * 1.35, 0, 0);
                setR('LeftArm', -k * 1.1, 0, -1.15 + k * 0.8);
                setR('RightArm', -k * 1.1, 0, 1.15 - k * 0.8);
            } else if (clipName === 'hinge') {
                setR('Spine', p * 0.65, 0, 0);
                setR('Spine1', p * 0.35, 0, 0);
                setR('LeftUpLeg', -p * 0.25, 0, 0);
                setR('RightUpLeg', -p * 0.25, 0, 0);
                setR('LeftLeg', p * 0.25, 0, 0);
                setR('RightLeg', p * 0.25, 0, 0);
                setR('LeftArm', -p * 0.85, 0, -1.25);
                setR('RightArm', -p * 0.85, 0, 1.25);
            } else if (clipName === 'pushup' || clipName === 'plank') {
                const bend = clipName === 'pushup' ? p : 0;
                if (bones.Hips) {
                    bones.Hips.rotation.x = baseRot.Hips.x + 1.48;
                    bones.Hips.position.y = basePos.Hips.y - 68 - bend * 22;
                }
                setR('Head', -0.65, 0, 0);
                setR('LeftArm', -1.25 + bend * 0.55, 0, -0.35 - bend * 0.55);
                setR('RightArm', -1.25 + bend * 0.55, 0, 0.35 + bend * 0.55);
                setR('LeftForeArm', 0, 0, -0.25 - bend * 1.15);
                setR('RightForeArm', 0, 0, 0.25 + bend * 1.15);
            } else if (clipName === 'lunge') {
                if (bones.Hips) bones.Hips.position.y = basePos.Hips.y - p * 34;
                setR('LeftUpLeg', -p * 1.05, 0, 0);
                setR('LeftLeg', p * 1.15, 0, 0);
                setR('RightUpLeg', p * 0.72, 0, 0);
                setR('RightLeg', p * 1.1, 0, 0);
                setR('LeftArm', 0, 0, -1.1);
                setR('RightArm', 0, 0, 1.1);
            } else if (clipName === 'bridge' || clipName === 'crunch') {
                const lift = clipName === 'bridge' ? p * 0.55 : 0;
                const curl = clipName === 'crunch' ? p * 0.75 : 0;
                if (bones.Hips) {
                    bones.Hips.rotation.x = baseRot.Hips.x - 1.52 - lift;
                    bones.Hips.position.y = basePos.Hips.y - 78 + lift * 28;
                }
                setR('Spine', curl, 0, 0);
                setR('Spine1', curl * 0.8, 0, 0);
                setR('LeftUpLeg', -1.2 + lift, 0, 0);
                setR('RightUpLeg', -1.2 + lift, 0, 0);
                setR('LeftLeg', 1.55, 0, 0);
                setR('RightLeg', 1.55, 0, 0);
                setR('LeftArm', -0.4, 0, -1.25);
                setR('RightArm', -0.4, 0, 1.25);
            } else if (clipName === 'cat_cow') {
                if (bones.Hips) {
                    bones.Hips.rotation.x = baseRot.Hips.x + 1.48;
                    bones.Hips.position.y = basePos.Hips.y - 46;
                }
                setR('Spine', (p - 0.5) * 0.7, 0, 0);
                setR('Spine1', (p - 0.5) * 0.7, 0, 0);
                setR('LeftUpLeg', -1.45, 0, 0);
                setR('RightUpLeg', -1.45, 0, 0);
                setR('LeftLeg', 1.5, 0, 0);
                setR('RightLeg', 1.5, 0, 0);
                setR('LeftArm', -1.45, 0, -1.35);
                setR('RightArm', -1.45, 0, 1.35);
            } else if (clipName === 'row' || clipName === 'bent_fly') {
                setR('Spine', 0.55, 0, 0);
                setR('LeftUpLeg', -0.25, 0, 0);
                setR('RightUpLeg', -0.25, 0, 0);
                setR('LeftLeg', 0.35, 0, 0);
                setR('RightLeg', 0.35, 0, 0);
                if (clipName === 'bent_fly') {
                    setR('LeftArm', -0.55, 0, -1.25 + p * 1.15);
                    setR('RightArm', -0.55, 0, 1.25 - p * 1.15);
                } else {
                    setR('LeftArm', -0.9 + p * 1.35, 0, -1.05);
                    setR('RightArm', -0.9 + p * 1.35, 0, 1.05);
                    setR('LeftForeArm', 0, 0, -p * 1.2);
                    setR('RightForeArm', 0, 0, p * 1.2);
                }
            } else if (clipName === 'biceps') {
                setR('LeftArm', 0, 0, -1.32);
                setR('RightArm', 0, 0, 1.32);
                setR('LeftForeArm', 0, 0, -0.15 - p * 1.85);
                setR('RightForeArm', 0, 0, 0.15 + p * 1.85);
            } else if (clipName === 'lateral') {
                setR('LeftArm', 0, 0, -1.32 + p * 1.25);
                setR('RightArm', 0, 0, 1.32 - p * 1.25);
            } else if (clipName === 'press') {
                setR('LeftArm', -0.2, 0, -0.35 - p * 1.95);
                setR('RightArm', -0.2, 0, 0.35 + p * 1.95);
                setR('LeftForeArm', 0, 0, -1.35 + p * 1.15);
                setR('RightForeArm', 0, 0, 1.35 - p * 1.15);
            } else if (clipName === 'calf') {
                if (bones.Hips) bones.Hips.position.y = basePos.Hips.y + p * 9;
                setR('LeftFoot', p * 0.45, 0, 0);
                setR('RightFoot', p * 0.45, 0, 0);
                setR('LeftArm', 0, 0, -1.15);
                setR('RightArm', 0, 0, 1.15);
            } else {
                setR('Spine', 0.04 * p, 0.08 * sw, 0);
                setR('LeftArm', 0.12 * sw, 0, -1.15);
                setR('RightArm', -0.12 * sw, 0, 1.15);
            }
        };
    }

// ==================== ЧАСТЬ 3А: ОБЩИЙ 3D-РЕНДЕРЕР И ЦИКЛ ОТРИСОВКИ ====================
    let sharedEngine = null;
    let activeCards = [];
    let loopRunning = false;

    function getPhaseLabel(clip, isEffort) {
        if (clip === 'plank') return 'Удержание корпуса · Ровное глубокое дыхание';
        if (clip === 'cat_cow') return isEffort ? 'Выдох · Округление спины вверх' : 'Вдох · Прогиб и раскрытие груди';
        if (clip === 'idle') return isEffort ? 'Выдох · Активная фаза движения' : 'Вдох · Возврат в исходное положение';
        return isEffort ? 'Выдох · Рабочее усилие мышц' : 'Вдох · Плавный подконтрольный возврат';
    }

    async function ensureSharedEngine(THREE, isGold) {
        const modelUrl = isGold ? '/models/female.glb' : '/models/male.glb';
        if (sharedEngine && sharedEngine.modelUrl === modelUrl) return sharedEngine;

        if (!sharedEngine) {
            const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
            renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
            renderer.setSize(420, 280, false);

            const scene = new THREE.Scene();
            const camera = new THREE.PerspectiveCamera(36, 420 / 280, 0.05, 50);
            sharedEngine = { renderer, scene, camera, modelUrl: '', model: null, holoMat: null, stepRig: null };
        }

        const gltf = await loadGltfOnce(THREE, modelUrl);
        if (sharedEngine.model) sharedEngine.scene.remove(sharedEngine.model);

        const model = cloneSkinned(THREE, gltf.scene);
        const box = new THREE.Box3().setFromObject(model);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);
        if (size.y > 0) {
            const scale = 1.75 / size.y;
            model.scale.setScalar(scale);
            model.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
        }

        const holoMat = createHologramMaterial(THREE, isGold);
        model.traverse((child) => {
            if (child.isMesh) {
                child.material = holoMat;
                child.frustumCulled = false;
            }
        });

        sharedEngine.scene.add(model);
        sharedEngine.model = model;
        sharedEngine.holoMat = holoMat;
        sharedEngine.stepRig = buildRigAnimator(model);
        sharedEngine.modelUrl = modelUrl;
        return sharedEngine;
    }

    function isElementVisible(el) {
        const rect = el.getBoundingClientRect();
        return rect.bottom > -80 && rect.top < (window.innerHeight || 800) + 80;
    }

    function startRenderLoop() {
        if (loopRunning) return;
        loopRunning = true;
        const startTs = performance.now();

        async function tick(now) {
            activeCards = activeCards.filter((c) => c.canvas && document.body.contains(c.canvas));
            if (activeCards.length === 0) {
                loopRunning = false;
                return;
            }

            try {
                const THREE = await ensureThreeLoaded();
                const isGold = document.body.classList.contains('theme-royal-gold');
                const eng = await ensureSharedEngine(THREE, isGold);
                const t = (now - startTs) * 0.001;
                const cycle = (t * 0.42) % 1;
                const isEffort = cycle < 0.5;
                const p = 0.5 - 0.5 * Math.cos(t * 2.64);
                const sw = Math.sin(t * 2.64);

                for (let i = 0; i < activeCards.length; i++) {
                    const card = activeCards[i];
                    if (card.phaseEl) {
                        const lbl = getPhaseLabel(card.cfg.clip, isEffort);
                        if (card.phaseEl.textContent !== lbl) card.phaseEl.textContent = lbl;
                    }
                    if (!card.isTv && !isElementVisible(card.canvas)) continue;

                    const cw = card.canvas.width;
                    const ch = card.canvas.height;
                    if (eng.renderer.domElement.width !== cw || eng.renderer.domElement.height !== ch) {
                        eng.renderer.setSize(cw, ch, false);
                        eng.camera.aspect = cw / ch;
                        eng.camera.updateProjectionMatrix();
                    }

                    eng.stepRig(card.cfg.clip, p, sw);
                    eng.holoMat.uniforms.uHotCenter.value.copy(card.cfg.hot);
                    eng.holoMat.uniforms.uPulse.value = p;

                    const cam = card.cfg.cam || [1.25, 1.0, 2.55];
                    eng.camera.position.set(cam[0], cam[1], cam[2]);
                    eng.camera.lookAt(0, 0.78, 0);

                    eng.renderer.render(eng.scene, eng.camera);
                    const ctx2d = card.canvas.getContext('2d');
                    if (ctx2d) {
                        ctx2d.clearRect(0, 0, cw, ch);
                        ctx2d.drawImage(eng.renderer.domElement, 0, 0, cw, ch);
                    }
                }
            } catch (err) {
                // Ожидание загрузки ассетов
            }

            requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
    }
// ==================== ЧАСТЬ 3Б: ТВ-РЕЖИМ, АВТО-ПОИСК И ИНИЦИАЛИЗАЦИЯ ====================
    async function openTvFullscreen(exTitle, exDetails) {
        const old = document.getElementById('bt-holo-tv-overlay');
        if (old) old.remove();

        const THREE = await ensureThreeLoaded();
        const cfg = getExerciseConfig(THREE, exTitle);

        const overlay = document.createElement('div');
        overlay.id = 'bt-holo-tv-overlay';

        const topRow = document.createElement('div');
        topRow.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:10px;padding-bottom:10px;border-bottom:1px solid rgba(255,255,255,0.2);';

        const titleDiv = document.createElement('div');
        titleDiv.style.cssText = 'font-size:16px;font-weight:800;';
        titleDiv.textContent = '📺 ' + exTitle;

        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'bt-holo-tv-btn';
        closeBtn.style.cssText = 'padding:8px 14px;font-size:13px;';
        closeBtn.textContent = '✕ Закрыть';
        closeBtn.addEventListener('click', () => overlay.remove());

        topRow.appendChild(titleDiv);
        topRow.appendChild(closeBtn);

        const bodyBox = document.createElement('div');
        bodyBox.style.cssText = 'flex:1;display:flex;flex-direction:column;justify-content:center;gap:14px;padding-top:10px;';

        const tvCanvas = document.createElement('canvas');
        tvCanvas.width = 640;
        tvCanvas.height = 440;
        tvCanvas.style.cssText = 'width:100%;max-height:52vh;border-radius:16px;border:1px solid rgba(255,255,255,0.25);background:rgba(0,0,0,0.35);';

        const tvPhase = document.createElement('div');
        tvPhase.className = 'bt-holo-phase';
        tvPhase.style.cssText = 'border-radius:10px;font-size:14px;';

        const detailsBox = document.createElement('div');
        detailsBox.style.cssText = 'font-size:15px;line-height:1.5;padding:12px;border-radius:12px;background:rgba(255,255,255,0.08);';
        detailsBox.textContent = exDetails;

        bodyBox.appendChild(tvCanvas);
        bodyBox.appendChild(tvPhase);
        bodyBox.appendChild(detailsBox);

        overlay.appendChild(topRow);
        overlay.appendChild(bodyBox);
        document.body.appendChild(overlay);

        activeCards.push({ canvas: tvCanvas, phaseEl: tvPhase, cfg: cfg, isTv: true });
        startRenderLoop();
    }

    async function attachHologramsToContainer(containerEl) {
        const root = containerEl || document.body;
        if (!root) return;
        injectStyles();

        let THREE;
        try {
            THREE = await ensureThreeLoaded();
        } catch (e) {
            return;
        }

        const blocks = Array.from(root.querySelectorAll('p, li, div'));
        blocks.forEach((el) => {
            if (el.closest('.bt-holo-card') || el.closest('#bt-holo-tv-overlay')) return;
            if (el.children.length > 3) return;

            const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
            const match = txt.match(/^(?:(\d+)[\.\)]|[•\-\*])\s*\**\s*([^—–\-:\*]+?)\**\s*(?:[—–\-:]\s*(.+))?$/);
            if (!match) return;

            const rawTitle = match[2].trim();
            const rest = (match[3] || '').trim();
            if (rawTitle.length < 3 || rawTitle.length > 80) return;
            if (!rest && !/подход|повтор|раз|сек|мин|отдых/i.test(txt)) return;

            if (el.dataset.btHoloAttached === '1') return;
            if (el.nextElementSibling && el.nextElementSibling.classList.contains('bt-holo-card')) return;
            el.dataset.btHoloAttached = '1';

            const cfg = getExerciseConfig(THREE, rawTitle);
            const nextEl = el.nextElementSibling;
            const techText = (nextEl && /техника|дыхание|совет|акцент/i.test(nextEl.textContent || ''))
                ? nextEl.textContent.trim()
                : txt;

            const card = document.createElement('div');
            card.className = 'bt-holo-card';

            const tvBtn = document.createElement('button');
            tvBtn.type = 'button';
            tvBtn.className = 'bt-holo-tv-btn';
            tvBtn.style.cssText = 'position:absolute;top:8px;right:8px;z-index:2;';
            tvBtn.textContent = '📺 На весь экран (ТВ)';
            tvBtn.addEventListener('click', () => openTvFullscreen(rawTitle, techText));

            const canvas = document.createElement('canvas');
            canvas.className = 'bt-holo-canvas';
            canvas.width = 420;
            canvas.height = 280;

            const phaseBar = document.createElement('div');
            phaseBar.className = 'bt-holo-phase';

            card.appendChild(tvBtn);
            card.appendChild(canvas);
            card.appendChild(phaseBar);

            el.insertAdjacentElement('afterend', card);
            activeCards.push({ canvas: canvas, phaseEl: phaseBar, cfg: cfg, isTv: false });
        });

        if (activeCards.length > 0) startRenderLoop();
    }

    window.btAttachExerciseHolograms = attachHologramsToContainer;

    let autoTimer = null;
    function scheduleAutoAttach() {
        if (autoTimer) clearTimeout(autoTimer);
        autoTimer = setTimeout(() => attachHologramsToContainer(document.body), 180);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', scheduleAutoAttach);
    } else {
        scheduleAutoAttach();
    }

    const observer = new MutationObserver(() => scheduleAutoAttach());
    if (document.body) {
        observer.observe(document.body, { childList: true, subtree: true });
    } else {
        document.addEventListener('DOMContentLoaded', () => {
            observer.observe(document.body, { childList: true, subtree: true });
        });
    }
})();

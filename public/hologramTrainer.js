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
            '.bt-holo-stage {' +
            '  width: 100%;' +
            '  height: 210px;' +
            '  display: flex;' +
            '  align-items: center;' +
            '  justify-content: center;' +
            '  color: rgba(255, 255, 255, 0.72);' +
            '  font-size: 12px;' +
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

     function createHologramMaterial(THREE, isGold, hotZoneVec) {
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
                uHotCenter: { value: hotZoneVec },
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
        if (/подъ[её]м.*ног|ножниц|велосипед/i.test(t)) return { clip: 'legraise', hot: new THREE.Vector3(0, 0.88, 0.08) };
        if (/бег|прыж|джампинг|берпи|скакалк|шаг/i.test(t)) return { clip: 'run', hot: new THREE.Vector3(0, 0.55, 0) };
        if (/наклон|румынск|становая|гиперэкстенз|доброе утро/i.test(t)) return { clip: 'hinge', hot: new THREE.Vector3(0, 0.92, -0.1) };
        if (/мостик|ягодичн.*мост/i.test(t)) return { clip: 'bridge', hot: new THREE.Vector3(0, 0.88, -0.08) };
        if (/выпад|зашагиван/i.test(t)) return { clip: 'lunge', hot: new THREE.Vector3(0.08, 0.65, 0.05) };
        if (/планк/i.test(t)) return { clip: 'plank', hot: new THREE.Vector3(0, 1.08, 0.08) };
        if (/отжиман/i.test(t)) return { clip: 'pushup', hot: new THREE.Vector3(0, 1.28, 0.1) };
        if (/присед/i.test(t)) return { clip: 'squat', hot: new THREE.Vector3(0, 0.62, 0.04) };
        if (/скручиван|пресс/i.test(t)) return { clip: 'crunch', hot: new THREE.Vector3(0, 1.05, 0.1) };
        if (/тяг|подтягиван|сведен.*лопат|супермен/i.test(t)) return { clip: 'row', hot: new THREE.Vector3(0, 1.25, -0.08) };
        if (/жим|разведен|махи|бицепс|трицепс|рук|плеч/i.test(t)) return { clip: 'press', hot: new THREE.Vector3(0.22, 1.32, 0) };
        if (/носк|икр/i.test(t)) return { clip: 'calf', hot: new THREE.Vector3(0, 0.28, -0.04) };
        return { clip: 'idle', hot: new THREE.Vector3(0, 0.72, 0) };
    }

    let activeRenderers = [];
    const gltfCache = {};

    function clear3DScenes() {
        activeRenderers.forEach((item) => {
            if (item.rafId) cancelAnimationFrame(item.rafId);
            if (item.renderer) {
                try { item.renderer.dispose(); } catch (e) {}
            }
        });
        activeRenderers = [];
    }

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

    function buildRigAnimator(model, clipName) {
        const allBones = [];
        model.traverse((o) => {
            if (o.isBone) {
                allBones.push({
                    obj: o,
                    name: String(o.name || ''),
                    rot: o.rotation.clone(),
                    pos: o.position.clone()
                });
            }
        });

        const findB = (suffix) => {
            const rx = new RegExp(suffix + '$', 'i');
            return allBones.find((b) => rx.test(b.name)) || null;
        };

        const B = {
            Hips: findB('Hips'),
            Spine: findB('Spine'),
            Spine1: findB('Spine1'),
            Head: findB('Head'),
            LeftUpLeg: findB('LeftUpLeg'),
            RightUpLeg: findB('RightUpLeg'),
            LeftLeg: findB('LeftLeg'),
            RightLeg: findB('RightLeg'),
            LeftFoot: findB('LeftFoot'),
            RightFoot: findB('RightFoot'),
            LeftArm: findB('LeftArm'),
            RightArm: findB('RightArm'),
            LeftForeArm: findB('LeftForeArm'),
            RightForeArm: findB('RightForeArm')
        };

        const setR = (key, x, y, z) => {
            const item = B[key];
            if (!item) return;
            item.obj.rotation.set(item.rot.x + (x || 0), item.rot.y + (y || 0), item.rot.z + (z || 0));
        };

        return (t) => {
            const p = 0.5 - 0.5 * Math.cos(t * 2.4);
            const sw = Math.sin(t * 2.4);

            allBones.forEach((b) => {
                b.obj.rotation.copy(b.rot);
                b.obj.position.copy(b.pos);
            });

            if (clipName === 'squat') {
                if (B.Hips) B.Hips.obj.position.y = B.Hips.pos.y - p * 68;
                setR('Spine', p * 0.44, 0, 0);
                setR('LeftUpLeg', -p * 1.52, 0, 0);
                setR('RightUpLeg', -p * 1.52, 0, 0);
                setR('LeftLeg', -p * 1.75, 0, 0);
                setR('RightLeg', -p * 1.75, 0, 0);
                setR('LeftFoot', -p * 0.24, 0, 0);
                setR('RightFoot', -p * 0.24, 0, 0);
                setR('LeftArm', -p * 1.48, 0, 1.22 - p * 1.1);
                setR('RightArm', -p * 1.48, 0, -1.22 + p * 1.1);
            } else if (clipName === 'legraise') {
                if (B.Hips) {
                    B.Hips.obj.rotation.x = B.Hips.rot.x - 1.54;
                    B.Hips.obj.position.y = B.Hips.pos.y - 82;
                }
                setR('LeftUpLeg', -p * 1.42, 0, 0);
                setR('RightUpLeg', -p * 1.42, 0, 0);
                setR('LeftLeg', -0.12, 0, 0);
                setR('RightLeg', -0.12, 0, 0);
                setR('LeftArm', 0, 0, 1.28);
                setR('RightArm', 0, 0, -1.28);
            } else if (clipName === 'run') {
                const f = Math.sin(t * 7.5);
                const lift = Math.abs(f);
                if (B.Hips) B.Hips.obj.position.y = B.Hips.pos.y + lift * 8;
                setR('Spine', 0.14, -f * 0.15, 0);
                setR('LeftUpLeg', -Math.max(0, f) * 1.15 + Math.max(0, -f) * 0.45, 0, 0);
                setR('RightUpLeg', -Math.max(0, -f) * 1.15 + Math.max(0, f) * 0.45, 0, 0);
                setR('LeftLeg', -Math.max(0, f) * 1.35 - 0.25, 0, 0);
                setR('RightLeg', -Math.max(0, -f) * 1.35 - 0.25, 0, 0);
                setR('LeftArm', f * 0.85, 0, 1.15);
                setR('RightArm', -f * 0.85, 0, -1.15);
                setR('LeftForeArm', 0, 0, 1.1);
                setR('RightForeArm', 0, 0, -1.1);
            } else if (clipName === 'hinge') {
                if (B.Hips) B.Hips.obj.position.z = B.Hips.pos.z - p * 18;
                setR('Spine', p * 1.15, 0, 0);
                setR('Spine1', p * 0.35, 0, 0);
                setR('LeftUpLeg', -p * 0.32, 0, 0);
                setR('RightUpLeg', -p * 0.32, 0, 0);
                setR('LeftLeg', -p * 0.35, 0, 0);
                setR('RightLeg', -p * 0.35, 0, 0);
                setR('LeftArm', -p * 1.25, 0, 1.2);
                setR('RightArm', -p * 1.25, 0, -1.2);
            } else if (clipName === 'pushup' || clipName === 'plank') {


                const bend = clipName === 'pushup' ? p : 0;
                if (B.Hips) {
                    B.Hips.obj.rotation.x = B.Hips.rot.x + 1.48;
                    B.Hips.obj.position.y = B.Hips.pos.y - 68 - bend * 22;
                }
                setR('Head', -0.65, 0, 0);
                setR('LeftArm', -1.25 + bend * 0.55, 0, -0.35 - bend * 0.55);
                setR('RightArm', -1.25 + bend * 0.55, 0, 0.35 + bend * 0.55);
                setR('LeftForeArm', 0, 0, -0.25 - bend * 1.15);
                setR('RightForeArm', 0, 0, 0.25 + bend * 1.15);
            } else if (clipName === 'lunge') {
                if (B.Hips) B.Hips.obj.position.y = B.Hips.pos.y - p * 34;
                setR('LeftUpLeg', -p * 1.05, 0, 0);
                setR('LeftLeg', -p * 1.15, 0, 0);
                setR('RightUpLeg', p * 0.72, 0, 0);
                setR('RightLeg', -p * 1.1, 0, 0);
                setR('LeftArm', 0, 0, -1.1);
                setR('RightArm', 0, 0, 1.1);
            } else if (clipName === 'bridge' || clipName === 'crunch') {
                const lift = clipName === 'bridge' ? p * 0.55 : 0;
                const curl = clipName === 'crunch' ? p * 0.75 : 0;
                if (B.Hips) {
                    B.Hips.obj.rotation.x = B.Hips.rot.x - 1.52 - lift;
                    B.Hips.obj.position.y = B.Hips.pos.y - 78 + lift * 28;
                }
                setR('Spine', curl, 0, 0);
                setR('Spine1', curl * 0.8, 0, 0);
                setR('LeftUpLeg', -1.2 + lift, 0, 0);
                setR('RightUpLeg', -1.2 + lift, 0, 0);
                setR('LeftLeg', -1.55, 0, 0);
                setR('RightLeg', -1.55, 0, 0);
                setR('LeftArm', -0.4, 0, -1.25);
                setR('RightArm', -0.4, 0, 1.25);
            } else if (clipName === 'row') {
                setR('Spine', 0.55, 0, 0);
                setR('LeftUpLeg', -0.25, 0, 0);
                setR('RightUpLeg', -0.25, 0, 0);
                setR('LeftLeg', -0.35, 0, 0);
                setR('RightLeg', -0.35, 0, 0);

                setR('LeftArm', -0.9 + p * 1.35, 0, -1.05);
                setR('RightArm', -0.9 + p * 1.35, 0, 1.05);
                setR('LeftForeArm', 0, 0, -p * 1.2);
                setR('RightForeArm', 0, 0, p * 1.2);
            } else if (clipName === 'press') {
                setR('LeftArm', -0.2, 0, -0.35 - p * 1.95);
                setR('RightArm', -0.2, 0, 0.35 + p * 1.95);
                setR('LeftForeArm', 0, 0, -1.35 + p * 1.15);
                setR('RightForeArm', 0, 0, 1.35 - p * 1.15);
            } else if (clipName === 'calf') {
                if (B.Hips) B.Hips.obj.position.y = B.Hips.pos.y + p * 9;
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


    async function mount3DHologram(stageEl, titleOnly) {
        let THREE;
        try {
            THREE = await ensureThreeLoaded();
        } catch (err) {
            stageEl.textContent = 'Ошибка загрузки 3D-движка';
            return;
        }

        const isGold = document.body.classList.contains('theme-royal-gold');
        const modelUrl = isGold ? '/models/female.glb' : '/models/male.glb';
        const cfg = getExerciseConfig(THREE, titleOnly);

        const width = stageEl.clientWidth || 300;
        const height = stageEl.clientHeight || 210;

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(36, width / height, 0.05, 50);
        camera.position.set(1.25, 1.0, 2.7);
        camera.lookAt(0, 0.78, 0);

        const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true });
        renderer.setPixelRatio(1);
        renderer.setSize(width, height);

        stageEl.innerHTML = '';
        stageEl.appendChild(renderer.domElement);

        const holoMat = createHologramMaterial(THREE, isGold, cfg.hot);
        const state = { renderer: renderer, rafId: null };
        activeRenderers.push(state);

        try {
            const gltf = await loadGltfOnce(THREE, modelUrl);
            if (!document.body.contains(stageEl)) return;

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

            model.traverse((child) => {
                if (child.isMesh) {
                    child.material = holoMat;
                    child.frustumCulled = false;
                }
            });
            scene.add(model);

            const stepRig = buildRigAnimator(model, cfg.clip);
            const startTime = performance.now();

            function animate() {
                if (!document.body.contains(stageEl)) return;
                const t = (performance.now() - startTime) * 0.001;
                stepRig(t);
                holoMat.uniforms.uPulse.value = 0.5 + 0.5 * Math.sin(t * 4.5);
                renderer.render(scene, camera);
                state.rafId = requestAnimationFrame(animate);
            }
            animate();
        } catch (err) {
            stageEl.textContent = 'Не удалось открыть ' + modelUrl;
        }
    }


    function openTvFullscreen(exTitle, exDetails) {
        const old = document.getElementById('bt-holo-tv-overlay');
        if (old) old.remove();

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

        const tvStage = document.createElement('div');
        tvStage.className = 'bt-holo-stage';
        tvStage.style.cssText = 'width:100%;height:54vh;border-radius:16px;border:1px solid rgba(255,255,255,0.25);background:rgba(0,0,0,0.35);';

        const detailsBox = document.createElement('div');
        detailsBox.style.cssText = 'font-size:15px;line-height:1.5;padding:12px;border-radius:12px;background:rgba(255,255,255,0.08);';
        detailsBox.textContent = exDetails;

        bodyBox.appendChild(tvStage);
        bodyBox.appendChild(detailsBox);

        overlay.appendChild(topRow);
        overlay.appendChild(bodyBox);
        document.body.appendChild(overlay);

        mount3DHologram(tvStage, exTitle);
    }

    function attachHologramsToContainer(containerEl) {
        if (!containerEl) return;
        injectStyles();
        clear3DScenes();

        const paragraphs = Array.from(containerEl.querySelectorAll('p'));
        paragraphs.forEach((pEl) => {
            const txt = (pEl.textContent || '').trim();
            if (!/^\d+\.\s+.+—/.test(txt)) return;
            if (pEl.nextElementSibling && pEl.nextElementSibling.classList.contains('bt-holo-card')) return;

            const parts = txt.split('—');
            const titleOnly = String(parts.shift() || '').replace(/^\d+\.\s+/, '').trim();

            const nextP = pEl.nextElementSibling;
            const techText = (nextP && /техника и дыхание/i.test(nextP.textContent || ''))
                ? nextP.textContent.trim()
                : txt;

            const card = document.createElement('div');
            card.className = 'bt-holo-card';

            const tvBtn = document.createElement('button');
            tvBtn.type = 'button';
            tvBtn.className = 'bt-holo-tv-btn';
            tvBtn.style.cssText = 'position:absolute;top:8px;right:8px;z-index:2;';
            tvBtn.textContent = '📺 На весь экран (ТВ)';
            tvBtn.addEventListener('click', () => openTvFullscreen(titleOnly, techText));

            const stage = document.createElement('div');
            stage.className = 'bt-holo-stage';
            stage.textContent = 'Загрузка 3D-голограммы...';

            card.appendChild(tvBtn);
            card.appendChild(stage);

            pEl.insertAdjacentElement('afterend', card);
            mount3DHologram(stage, titleOnly);
        });
    }

    window.btAttachExerciseHolograms = attachHologramsToContainer;
})();

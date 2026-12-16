// ==================== ЧАСТЬ 1: THREE.JS, СТИЛИ, ШЕЙДЕР И РАСПОЗНАВАНИЕ ====================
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
            'varying vec3 vNormalW;\n' +
            'varying vec3 vViewDirW;\n' +
            'varying vec3 vNormPos;\n' +
            'void main() {\n' +
            '  vec4 worldPos = modelMatrix * vec4(position, 1.0);\n' +
            '  vNormPos = worldPos.xyz;\n' +
            '  vNormalW = normalize(mat3(modelMatrix) * normal);\n' +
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
        if (/мостик|ягодичн.*мост/i.test(t)) {
            return { clip: 'bridge', hot: new THREE.Vector3(0, 0.88, -0.08) };
        }
        if (/выпад|зашагиван/i.test(t)) {
            return { clip: 'lunge', hot: new THREE.Vector3(0.08, 0.65, 0.05) };
        }
        if (/планк/i.test(t)) {
            return { clip: 'plank', hot: new THREE.Vector3(0, 1.08, 0.08) };
        }
        if (/отжиман/i.test(t)) {
            return { clip: 'pushup', hot: new THREE.Vector3(0, 1.28, 0.1) };
        }
        if (/присед/i.test(t)) {
            return { clip: 'squat', hot: new THREE.Vector3(0, 0.62, 0.04) };
        }
        if (/скручиван|пресс|подъём ног|подъем ног/i.test(t)) {
            return { clip: 'crunch', hot: new THREE.Vector3(0, 1.05, 0.1) };
        }
        if (/тяг|подтягиван|сведен.*лопат|супермен/i.test(t)) {
            return { clip: 'row', hot: new THREE.Vector3(0, 1.25, -0.08) };
        }
        if (/жим|разведен|махи.*сторон|бицепс|трицепс|рук/i.test(t)) {
            return { clip: 'press', hot: new THREE.Vector3(0.22, 1.32, 0) };
        }
        if (/носк|икр/i.test(t)) {
            return { clip: 'calf', hot: new THREE.Vector3(0, 0.28, -0.04) };
        }
        return { clip: 'idle', hot: new THREE.Vector3(0, 0.72, 0) };
    }
// ==================== ЧАСТЬ 2.1: СБОР КОСТЕЙ И СТОЙКА ====================
    let activeRenderers = [];
    function clear3DScenes() {
        activeRenderers.forEach((item) => {
            if (item.rafId) cancelAnimationFrame(item.rafId);
            if (item.renderer) {
                try { item.renderer.dispose(); } catch (e) {}
            }
        });
        activeRenderers = [];
    }

    function collectMixamoBones(model) {
        const map = {};
        const seen = new Set();
        const addBone = (obj) => {
            if (!obj || !obj.isBone || seen.has(obj)) return;
            seen.add(obj);
            obj.matrixAutoUpdate = true;
            const clean = String(obj.name || '').replace(/^mixamorig\d*/i, '').replace(/_\d+$/, '');
            if (!clean) return;
            if (!map[clean]) map[clean] = [];
            map[clean].push({
                bone: obj,
                bx: obj.rotation.x,
                by: obj.rotation.y,
                bz: obj.rotation.z
            });
        };
        model.traverse((obj) => {
            addBone(obj);
            if (obj.isSkinnedMesh && obj.skeleton && Array.isArray(obj.skeleton.bones)) {
                obj.skeleton.bones.forEach(addBone);
            }
        });
        return map;
    }

    function animateMixamoSkeleton(model, bones, clipName, tSec) {
        const s = 0.5 - 0.5 * Math.cos(tSec * 2.1);
        const addRot = (name, dx, dy, dz) => {
            const list = bones[name];
            if (!list) return;
            for (let i = 0; i < list.length; i++) {
                const it = list[i];
                it.bone.rotation.set(it.bx + dx, it.by + dy, it.bz + dz);
                it.bone.updateMatrix();
            }
        };

        // Сброс всех костей в исходную позу + опускаем руки из Т-стойки вниз (ось X в локальных координатах Mixamo)
        Object.keys(bones).forEach((k) => addRot(k, 0, 0, 0));
        model.position.y = 0;
        model.rotation.set(0, 0, 0);
        addRot('LeftArm', 1.15, 0, 0.25);
        addRot('RightArm', 1.15, 0, -0.25);
        addRot('LeftForeArm', 0.2, 0, 0);
        addRot('RightForeArm', 0.2, 0, 0);

// ==================== ЧАСТЬ 2.2: ДВИЖЕНИЯ УПРАЖНЕНИЙ ====================
        if (clipName === 'squat') {
            model.position.y = -0.42 * s;
            addRot('Hips', 0.22 * s, 0, 0);
            addRot('Spine', 0.22 * s, 0, 0);
            addRot('LeftUpLeg', -1.25 * s, 0, -0.06 * s);
            addRot('RightUpLeg', -1.25 * s, 0, 0.06 * s);
            addRot('LeftLeg', 2.05 * s, 0, 0);
            addRot('RightLeg', 2.05 * s, 0, 0);
            addRot('LeftArm', -1.15 * s, 0, 1.25 - 0.85 * s);
            addRot('RightArm', -1.15 * s, 0, -1.25 + 0.85 * s);
            return;
        }
        if (clipName === 'lunge') {
            model.position.y = -0.34 * s;
            addRot('LeftUpLeg', -1.15 * s, 0, 0);
            addRot('LeftLeg', 1.65 * s, 0, 0);
            addRot('RightUpLeg', 0.85 * s, 0, 0);
            addRot('RightLeg', 1.55 * s, 0, 0);
            addRot('LeftArm', 0.35 * s, 0, 1.25);
            addRot('RightArm', -0.45 * s, 0, -1.25);
            return;
        }
        if (clipName === 'plank') {
            model.rotation.x = Math.PI * 0.46;
            model.position.y = 0.24 + 0.015 * s;
            addRot('LeftArm', -1.35, 0, 0.2);
            addRot('RightArm', -1.35, 0, -0.2);
            addRot('LeftForeArm', -1.35, 0, 0);
            addRot('RightForeArm', -1.35, 0, 0);
            return;
        }
        if (clipName === 'pushup') {
            model.rotation.x = Math.PI * 0.44 - 0.14 * s;
            model.position.y = 0.34 - 0.16 * s;
            addRot('LeftArm', -1.25, 0.3 + 0.55 * s, 0.35);
            addRot('RightArm', -1.25, -0.3 - 0.55 * s, -0.35);
            addRot('LeftForeArm', -0.2 - 1.15 * s, 0, 0);
            addRot('RightForeArm', -0.2 - 1.15 * s, 0, 0);
            return;
        }
        if (clipName === 'bridge') {
            model.rotation.x = -Math.PI * 0.48;
            model.position.y = 0.14 + 0.18 * s;
            addRot('Hips', -0.38 * s, 0, 0);
            addRot('LeftUpLeg', -1.35 + 0.38 * s, 0, 0);
            addRot('RightUpLeg', -1.35 + 0.38 * s, 0, 0);
            addRot('LeftLeg', 2.05, 0, 0);
            addRot('RightLeg', 2.05, 0, 0);
            return;
        }
        if (clipName === 'crunch') {
            model.rotation.x = -Math.PI * 0.48;
            model.position.y = 0.16;
            addRot('Spine', 0.38 * s, 0, 0);
            addRot('Spine1', 0.42 * s, 0, 0);
            addRot('LeftUpLeg', -1.25, 0, 0);
            addRot('RightUpLeg', -1.25, 0, 0);
            addRot('LeftLeg', 1.85, 0, 0);
            addRot('RightLeg', 1.85, 0, 0);
            addRot('LeftArm', -1.6, 0, 0.6);
            addRot('RightArm', -1.6, 0, -0.6);
            return;
        }
        if (clipName === 'row') {
            addRot('Spine', 0.55, 0, 0);
            addRot('Spine1', 0.25, 0, 0);
            addRot('LeftUpLeg', -0.25, 0, 0);
            addRot('RightUpLeg', -0.25, 0, 0);
            addRot('LeftLeg', 0.42, 0, 0);
            addRot('RightLeg', 0.42, 0, 0);
            addRot('LeftArm', -0.5 + 1.05 * s, 0, 1.15);
            addRot('RightArm', -0.5 + 1.05 * s, 0, -1.15);
            addRot('LeftForeArm', -0.25 - 1.15 * s, 0, 0);
            addRot('RightForeArm', -0.25 - 1.15 * s, 0, 0);
            return;
        }
        if (clipName === 'press') {
            addRot('LeftArm', -0.35 - 1.85 * s, 0, 0.85 - 0.65 * s);
            addRot('RightArm', -0.35 - 1.85 * s, 0, -0.85 + 0.65 * s);
            addRot('LeftForeArm', -1.35 + 1.1 * s, 0, 0);
            addRot('RightForeArm', -1.35 + 1.1 * s, 0, 0);
            return;
        }
        if (clipName === 'calf') {
            model.position.y = 0.08 * s;
            addRot('LeftFoot', 0.45 * s, 0, 0);
            addRot('RightFoot', 0.45 * s, 0, 0);
            return;
        }

        const walk = Math.sin(tSec * 4.2);
        model.position.y = Math.abs(walk) * 0.04;
        addRot('LeftUpLeg', -0.55 * Math.max(0, walk), 0, 0);
        addRot('RightUpLeg', -0.55 * Math.max(0, -walk), 0, 0);
        addRot('LeftLeg', 0.95 * Math.max(0, walk), 0, 0);
        addRot('RightLeg', 0.95 * Math.max(0, -walk), 0, 0);
        addRot('LeftArm', 0.55 * walk, 0, 1.2);
        addRot('RightArm', -0.55 * walk, 0, -1.2);
        addRot('LeftForeArm', -0.65, 0, 0);
        addRot('RightForeArm', -0.65, 0, 0);
    }

// ==================== ЧАСТЬ 2В: РЕНДЕР 3D-СЦЕНЫ, ТВ И ВСТРОЙКА ====================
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
        const camera = new THREE.PerspectiveCamera(34, width / height, 0.05, 50);
        camera.position.set(1.15, 1.05, 2.55);
        camera.lookAt(0, 0.85, 0);

        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(width, height);

        stageEl.innerHTML = '';
        stageEl.appendChild(renderer.domElement);

        const holoMat = createHologramMaterial(THREE, isGold, cfg.hot);
        const state = { renderer: renderer, rafId: null };
        activeRenderers.push(state);

        const loader = new THREE.GLTFLoader();
        loader.load(
            modelUrl,
            (gltf) => {
                if (!document.body.contains(stageEl)) return;
                const root = new THREE.Group();
                const model = gltf.scene;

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
                root.add(model);
                scene.add(root);

                let mixer = null;
                if (Array.isArray(gltf.animations) && gltf.animations.length > 0) {
                    mixer = new THREE.AnimationMixer(model);
                    const matched = gltf.animations.find((a) =>
                        String(a.name || '').toLowerCase().includes(cfg.clip)
                    ) || gltf.animations[0];
                    mixer.clipAction(matched).play();
                }

                const clock = new THREE.Clock();
                function animate() {
                    if (!document.body.contains(stageEl)) return;
                    const dt = clock.getDelta();
                    if (mixer) mixer.update(dt);
                    holoMat.uniforms.uPulse.value = 0.5 + 0.5 * Math.sin(performance.now() * 0.0045);
                    renderer.render(scene, camera);
                    state.rafId = requestAnimationFrame(animate);
                }
                animate();

            },
            undefined,
            () => {
                stageEl.textContent = 'Не удалось открыть ' + modelUrl;
            }
        );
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

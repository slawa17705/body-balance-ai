// ==================== ЧАСТЬ 1 из 4: СТИЛИ, ЗАГРУЗЧИК И КАРТА 26 КЛИПОВ ====================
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
            '.bt-holo-top {' +
            '  position: absolute;' +
            '  top: 8px;' +
            '  left: 8px;' +
            '  right: 8px;' +
            '  z-index: 2;' +
            '  display: flex;' +
            '  align-items: center;' +
            '  justify-content: space-between;' +
            '  gap: 6px;' +
            '  pointer-events: none;' +
            '}' +
            '.bt-holo-badge {' +
            '  background: rgba(239, 68, 68, 0.32);' +
            '  border: 1px solid rgba(248, 113, 113, 0.6);' +
            '  color: #fecaca;' +
            '  border-radius: 7px;' +
            '  padding: 4px 8px;' +
            '  font-size: 10.5px;' +
            '  font-weight: 700;' +
            '  overflow: hidden;' +
            '  text-overflow: ellipsis;' +
            '  white-space: nowrap;' +
            '}' +
            '.bt-holo-tv-btn {' +
            '  pointer-events: auto;' +
            '  flex-shrink: 0;' +
            '  background: rgba(255, 255, 255, 0.16) !important;' +
            '  border: 1px solid rgba(255, 255, 255, 0.38) !important;' +
            '  color: #ffffff !important;' +
            '  border-radius: 7px;' +
            '  padding: 4px 8px;' +
            '  font-size: 11px;' +
            '  font-weight: 700;' +
            '  cursor: pointer;' +
            '  white-space: nowrap;' +
            '}' +
            '.bt-holo-canvas {' +
            '  display: block;' +
            '  width: 100%;' +
            '  height: 220px;' +
            '}' +
            '.bt-holo-phase {' +
            '  padding: 5px 10px 7px;' +
            '  text-align: center;' +
            '  font-size: 11.5px;' +
            '  font-weight: 700;' +
            '  letter-spacing: 0.3px;' +
            '  color: rgba(255, 255, 255, 0.92);' +
            '  background: rgba(0, 0, 0, 0.28);' +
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
        if (window.THREE && window.THREE.GLTFLoader && window.THREE.FBXLoader) {
            return Promise.resolve(window.THREE);
        }
        if (threePromise) return threePromise;

        const loadScript = (src) => new Promise((resolve, reject) => {
            const s = document.createElement('script');
            s.src = src;
            s.onload = resolve;
            s.onerror = reject;
            document.head.appendChild(s);
        });

        threePromise = loadScript('/vendor/three.min.js')
            .then(() => loadScript('/vendor/fflate.min.js'))
            .then(() => Promise.all([
                loadScript('/vendor/GLTFLoader.js'),
                loadScript('/vendor/FBXLoader.js')
            ]))
            .then(() => window.THREE);
        return threePromise;
    }

    function getExerciseConfig(THREE, titleText) {
        const t = String(titleText || '').toLowerCase();

        // 1. Приседания (разделяем без веса, ЛФК, со штангой и пистолетик)
        if (/пистолет|одной ног/i.test(t)) {
            return { file: 'Pistol To Idle.fbx', label: 'Квадрицепс и баланс', cam: [1.35, 1.0, 2.75], prop: null };
        }
        if (/присед.*штанг|присед.*спин|присед.*отягощ|присед.*гриф/i.test(t)) {
            return { file: 'Back Squat.fbx', label: 'Квадрицепс и ягодицы (штанга)', cam: [1.55, 1.0, 2.85], prop: 'barbell' };
        }
        if (/полуприсед|присед.*стул|присед.*опор|лфк.*присед/i.test(t)) {
            return { file: 'Air Squat Bent Arms.fbx', label: 'Квадрицепс и ягодицы (ЛФК)', cam: [1.45, 1.0, 2.75], prop: null };
        }
        if (/присед/i.test(t)) {
            return { file: 'Air Squat.fbx', label: 'Квадрицепс и ягодицы', cam: [1.45, 1.0, 2.75], prop: null };
        }

        // 2. Упражнения с гантелями
        if (/бицепс|сгибан.*рук|молотк/i.test(t)) {
            return { file: 'Bicep Curl.fbx', label: 'Бицепс и предплечья', cam: [1.35, 1.08, 2.65], prop: 'dumbbells' };
        }
        if (/жим|махи|разведен|плеч|дельт|подъ[её]м.*рук/i.test(t)) {
            return { file: 'Snatch.fbx', label: 'Дельты и плечевой пояс', cam: [1.25, 1.12, 2.95], prop: 'dumbbells' };
        }

        // 3. Упражнения со штангой
        if (/рывок|толчок/i.test(t)) {
            return { file: 'Snatch.fbx', label: 'Взрывная сила и спина (штанга)', cam: [1.35, 1.12, 2.95], prop: 'barbell' };
        }
        if (/тяг|подбородк|протяжк|сумо|наклон|румынск|станов/i.test(t)) {
            return { file: 'Sumo High Pull.fbx', label: 'Спина, трапеции и задняя цепь', cam: [1.45, 1.08, 2.85], prop: 'barbell' };
        }

        // 4. С собственным весом, пресс и кардио
        if (/лопат|полотенц/i.test(t)) {
            return { file: 'Sumo High Pull.fbx', label: 'Верх спины и осанка', cam: [1.35, 1.08, 2.75], prop: null };
        }
        if (/отжиман.*прыж|плиометр/i.test(t)) {
            return { file: 'Jump Push Up.fbx', label: 'Грудные мышцы и трицепс', cam: [1.75, 0.75, 2.65], prop: null };
        }
        if (/отжиман/i.test(t)) {
            return { file: 'Push Up.fbx', label: 'Грудные мышцы и трицепс', cam: [1.75, 0.75, 2.65], prop: null };
        }
        if (/велосипед|скручиван|пресс|подъ[её]м.*ног|мостик/i.test(t)) {
            return { file: 'Bicycle Crunch.fbx', label: 'Прямая и косые мышцы пресса', cam: [1.65, 0.85, 2.55], prop: null };
        }
        if (/планк/i.test(t)) {
            return { file: 'Start Plank.fbx', label: 'Мышцы кора и спины', cam: [1.75, 0.75, 2.65], prop: null };
        }
        if (/б[её]рпи|берпи/i.test(t)) {
            return { file: 'Burpee.fbx', label: 'Всё тело и выносливость', cam: [1.65, 1.05, 2.95], prop: null };
        }
        if (/запрыгиван|тумб|ящик/i.test(t)) {
            return { file: 'Box Jump.fbx', label: 'Взрывная сила ног и ягодиц', cam: [1.55, 1.05, 2.85], prop: null };
        }
        if (/джампинг|зв[её]здочк|разминк/i.test(t)) {
            return { file: 'Start Jumping Jacks.fbx', label: 'Кардио и плечевой пояс', cam: [0.55, 1.12, 2.95], prop: null };
        }
        if (/прыж|скакалк|носк|икр/i.test(t)) {
            return { file: 'Cross Jumps.fbx', label: 'Икроножные мышцы и голеностоп', cam: [1.35, 1.05, 2.85], prop: null };
        }
        if (/лестниц|ступен|выпад|зашагиван/i.test(t)) {
            return { file: 'Running Up Stairs.fbx', label: 'Ягодицы и квадрицепс', cam: [1.55, 1.05, 2.85], prop: null };
        }
        if (/бег.*назад/i.test(t)) {
            return { file: 'Jog Backward.fbx', label: 'Задняя поверхность бедра', cam: [1.55, 1.05, 2.85], prop: null };
        }
        if (/бег|ходьб|шаг|кардио/i.test(t)) {
            return { file: 'Jog Forward.fbx', label: 'Кардио и мышцы ног', cam: [1.55, 1.05, 2.85], prop: null };
        }

        return { file: 'Idle.fbx', label: 'Контроль осанки и дыхание', cam: [0.85, 1.05, 2.75], prop: null };
    }


// ==================== ЧАСТЬ 2 из 4: ЗАГРУЗКА GLB/FBX И РЕТАРГЕТИНГ КОСТЕЙ ====================
    const gltfCache = {};
    const fbxClipCache = {};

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

    function loadFbxClipOnce(THREE, fileName, targetBoneNames) {
        const key = fileName + '::' + targetBoneNames.size;
        if (fbxClipCache[key]) return fbxClipCache[key];

        const url = '/models/anims/' + encodeURIComponent(fileName);
        fbxClipCache[key] = new Promise((resolve, reject) => {
            new THREE.FBXLoader().load(url, (fbx) => {
                const rawClip = (fbx.animations && fbx.animations[0]) || null;
                if (!rawClip) {
                    reject(new Error('No animations in ' + fileName));
                    return;
                }
                const clip = rawClip.clone();
                const retargetedTracks = [];

                clip.tracks.forEach((tr) => {
                    const dotIdx = tr.name.indexOf('.');
                    if (dotIdx === -1) return;
                    const rawBone = tr.name.slice(0, dotIdx);
                    const prop = tr.name.slice(dotIdx);
                    const cleanKey = rawBone.replace(/^mixamorig\d*[:_]?/i, '');

                    let matchedBone = null;
                    targetBoneNames.forEach((bName) => {
                        if (!matchedBone && bName.replace(/^mixamorig\d*[:_]?/i, '') === cleanKey) {
                            matchedBone = bName;
                        }
                    });

                    if (matchedBone) {
                        if (cleanKey === 'Hips' && prop === '.position') return;
                        tr.name = matchedBone + prop;
                        retargetedTracks.push(tr);
                    }
                });

                clip.tracks = retargetedTracks;
                resolve(clip);
            }, undefined, (err) => {
                delete fbxClipCache[key];
                reject(err);
            });
        });
        return fbxClipCache[key];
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
// ==================== ЧАСТЬ 3 из 4: НАТУРАЛЬНЫЕ ТЕКСТУРЫ, 3D-ГАНТЕЛИ/ШТАНГА И МИКШЕРЫ ====================
    let sharedEngine = null;
    let activeCards = [];
    let loopRunning = false;

    function getPhaseLabel(file, isEffort) {
        if (/Plank/i.test(file)) return 'Удержание корпуса · Ровное глубокое дыхание';
        if (/Idle/i.test(file)) return 'Контроль осанки · Ровный ритм дыхания';
        return isEffort ? 'Выдох · Рабочая фаза движения' : 'Вдох · Подконтрольный возврат';
    }

    function createGymProps(THREE) {
        const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.25 });
        const plateMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.4, roughness: 0.55 });
        const accentMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.5, roughness: 0.35 });

        const makeDumbbell = () => {
            const g = new THREE.Group();
            const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.24, 12), chromeMat);
            g.add(handle);
            [-0.085, 0.085].forEach((yPos) => {
                const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.024, 16), plateMat);
                outer.position.y = yPos;
                const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.070, 0.070, 0.006, 16), accentMat);
                ring.position.y = yPos;
                g.add(outer, ring);
            });
            return g;
        };

        const makeBarbell = () => {
            const g = new THREE.Group();
            const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.45, 14), chromeMat);
            g.add(bar);
            [-0.56, 0.56].forEach((yPos) => {
                const bigPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.028, 20), plateMat);
                bigPlate.position.y = yPos;
                const trim = new THREE.Mesh(new THREE.CylinderGeometry(0.163, 0.163, 0.007, 20), accentMat);
                trim.position.y = yPos;
                const smallPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.024, 20), plateMat);
                smallPlate.position.y = yPos + (yPos > 0 ? 0.032 : -0.032);
                g.add(bigPlate, trim, smallPlate);
            });
            return g;
        };

        return {
            leftDumbbell: makeDumbbell(),
            rightDumbbell: makeDumbbell(),
            barbell: makeBarbell()
        };
    }

    async function ensureSharedEngine(THREE, isGold) {
        const modelUrl = isGold ? '/models/female.glb' : '/models/male.glb';
        if (sharedEngine && sharedEngine.modelUrl === modelUrl) return sharedEngine;

        if (!sharedEngine) {
            const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
            renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
            renderer.setSize(420, 280, false);
            renderer.outputEncoding = THREE.sRGBEncoding;

            const scene = new THREE.Scene();

            const hemiLight = new THREE.HemisphereLight(0xffffff, 0x1e293b, 1.25);
            hemiLight.position.set(0, 3, 0);
            scene.add(hemiLight);

            const keyLight = new THREE.DirectionalLight(0xffffff, 1.35);
            keyLight.position.set(2.2, 3.5, 2.8);
            scene.add(keyLight);

            const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.65);
            rimLight.position.set(-2.5, 2.0, -2.2);
            scene.add(rimLight);

            const props = createGymProps(THREE);
            scene.add(props.leftDumbbell, props.rightDumbbell, props.barbell);

            const camera = new THREE.PerspectiveCamera(36, 420 / 280, 0.05, 50);
            sharedEngine = {
                renderer, scene, camera, props,
                modelUrl: '', model: null, leftHand: null, rightHand: null,
                boneNames: new Set(), fallbackClip: null
            };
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

        const boneNames = new Set();
        let leftHand = null;
        let rightHand = null;
        model.traverse((child) => {
            if (child.isBone && !/_\d+$/.test(child.name)) {
                boneNames.add(child.name);
                const clean = child.name.replace(/^mixamorig\d*[:_]?/i, '');
                if (clean === 'LeftHand') leftHand = child;
                if (clean === 'RightHand') rightHand = child;
            }
            if (child.isMesh) {
                child.frustumCulled = false;
                if (child.material && child.material.map) {
                    child.material.map.encoding = THREE.sRGBEncoding;
                    child.material.needsUpdate = true;
                }
            }
        });

        sharedEngine.scene.add(model);
        sharedEngine.model = model;
        sharedEngine.leftHand = leftHand;
        sharedEngine.rightHand = rightHand;
        sharedEngine.boneNames = boneNames;
        sharedEngine.fallbackClip = (gltf.animations && gltf.animations[0]) || null;
        sharedEngine.modelUrl = modelUrl;
        return sharedEngine;
    }

    function ensureCardClip(THREE, eng, card) {
        if (card.clipReady && card.boundModelUrl === eng.modelUrl) return;
        if (card.loadingClip) return;
        card.loadingClip = true;

        loadFbxClipOnce(THREE, card.cfg.file, eng.boneNames)
            .then((clip) => {
                card.clip = clip;
                card.mixer = new THREE.AnimationMixer(eng.model);
                const act = card.mixer.clipAction(clip);
                act.reset().play();
                card.boundModelUrl = eng.modelUrl;
                card.clipReady = true;
                card.loadingClip = false;
            })
            .catch(() => {
                if (eng.fallbackClip) {
                    card.clip = eng.fallbackClip;
                    card.mixer = new THREE.AnimationMixer(eng.model);
                    card.mixer.clipAction(eng.fallbackClip).reset().play();
                }
                card.boundModelUrl = eng.modelUrl;
                card.clipReady = true;
                card.loadingClip = false;
            });
    }

    function isElementVisible(el) {
        const rect = el.getBoundingClientRect();
        return rect.bottom > -80 && rect.top < (window.innerHeight || 800) + 80;
    }

    function updatePropsTransform(THREE, eng, propType) {
        const { leftDumbbell, rightDumbbell, barbell } = eng.props;
        leftDumbbell.visible = false;
        rightDumbbell.visible = false;
        barbell.visible = false;

        if (!propType || !eng.leftHand || !eng.rightHand) return;

        const pLeft = new THREE.Vector3();
        const pRight = new THREE.Vector3();
        eng.leftHand.getWorldPosition(pLeft);
        eng.rightHand.getWorldPosition(pRight);

        if (propType === 'dumbbells') {
            const qHand = new THREE.Quaternion();
            leftDumbbell.visible = true;
            rightDumbbell.visible = true;

            eng.leftHand.getWorldQuaternion(qHand);
            leftDumbbell.position.copy(pLeft);
            leftDumbbell.quaternion.copy(qHand);
            leftDumbbell.rotateZ(Math.PI / 2);

            eng.rightHand.getWorldQuaternion(qHand);
            rightDumbbell.position.copy(pRight);
            rightDumbbell.quaternion.copy(qHand);
            rightDumbbell.rotateZ(Math.PI / 2);
        } else if (propType === 'barbell') {
            barbell.visible = true;
            barbell.position.copy(pLeft).add(pRight).multiplyScalar(0.5);
            const vDir = new THREE.Vector3().subVectors(pRight, pLeft);
            if (vDir.lengthSq() > 0.0001) {
                vDir.normalize();
                barbell.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vDir);
            }
        }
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
                const isEffort = ((t * 0.45) % 1) < 0.5;

                for (let i = 0; i < activeCards.length; i++) {
                    const card = activeCards[i];
                    if (card.phaseEl) {
                        const lbl = getPhaseLabel(card.cfg.file, isEffort);
                        if (card.phaseEl.textContent !== lbl) card.phaseEl.textContent = lbl;
                    }
                    if (!card.isTv && !isElementVisible(card.canvas)) continue;

                    ensureCardClip(THREE, eng, card);
                    if (card.mixer && card.clip) {
                        const dur = card.clip.duration || 2;
                        card.mixer.setTime(t % dur);
                        eng.model.updateMatrixWorld(true);
                    }

                                        updatePropsTransform(THREE, eng, card.cfg.prop);

                    const cw = card.canvas.width;
                    const ch = card.canvas.height;
                    if (eng.renderer.domElement.width !== cw || eng.renderer.domElement.height !== ch) {
                        eng.renderer.setSize(cw, ch, false);
                        eng.camera.aspect = cw / ch;
                        eng.camera.updateProjectionMatrix();
                    }

                    const cam = card.cfg.cam || [1.35, 1.05, 2.75];
                    eng.camera.position.set(cam[0], cam[1], cam[2]);
                    eng.camera.lookAt(0, 0.92, 0);

                    eng.renderer.render(eng.scene, eng.camera);
                    const ctx2d = card.canvas.getContext('2d');
                    if (ctx2d) {
                        ctx2d.clearRect(0, 0, cw, ch);
                        ctx2d.drawImage(eng.renderer.domElement, 0, 0, cw, ch);
                    }
                }
            } catch (err) {
                // Ожидание загрузки ресурсов
            }

            requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
    }



// ==================== ЧАСТЬ 4 из 4: ТВ-РЕЖИМ, АВТО-ПОИСК И ИНИЦИАЛИЗАЦИЯ ====================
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

            const topBar = document.createElement('div');
            topBar.className = 'bt-holo-top';

            const badge = document.createElement('div');
            badge.className = 'bt-holo-badge';
            badge.textContent = '🔥 ' + cfg.label;

            const tvBtn = document.createElement('button');
            tvBtn.type = 'button';
            tvBtn.className = 'bt-holo-tv-btn';
            tvBtn.textContent = '📺 ТВ';
            tvBtn.addEventListener('click', () => openTvFullscreen(rawTitle, techText));

            topBar.appendChild(badge);
            topBar.appendChild(tvBtn);

            const canvas = document.createElement('canvas');
            canvas.className = 'bt-holo-canvas';
            canvas.width = 420;
            canvas.height = 280;

            const phaseBar = document.createElement('div');
            phaseBar.className = 'bt-holo-phase';

            card.appendChild(topBar);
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

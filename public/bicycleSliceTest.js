/* Отдельный конфиг и перехватчик нарезки «Скручивания локоть к колену» (Start Bicycle Sit Up.fbx) */
(function (w) {
  'use strict';

  const qs = new URLSearchParams(w.location ? w.location.search : '');

  // Подгонка секунд на лету: откройте сайт с ?bs=4.8&be=7.9&st=3.2
  w.BtBikeSlice = {
    file: 'Start Bicycle Sit Up.fbx',
    startSec: parseFloat(qs.get('bs')) || 5.0,   // момент, когда лёг и тянет локоть к колену
    endSec: parseFloat(qs.get('be')) || 8.0,     // момент возврата в исходное положение лёжа
    standSec: parseFloat(qs.get('st')) || 3.5,   // за сколько секунд до конца подхода встаёт на ноги
    speed: parseFloat(qs.get('bspd')) || 1.0
  };

  // Хук для hologramTrainer.js: формирует 3 фазы (вход -> зеркальный цикл -> подъём)
  w.BtBikeSlice.attach = function (THREE, mixer, clip, mirrorClip, onActionChange) {
    const cfg = w.BtBikeSlice;
    const spd = cfg.speed || 1.0;
    const totalDur = clip.duration || 12.0;
    const cStart = Math.max(0.5, Math.min(cfg.startSec, totalDur - 1.5));
    const cEnd = Math.max(cStart + 0.5, Math.min(cfg.endSec, totalDur - 0.5));

    const introAction = mixer.clipAction(clip);
    const cycleAction = mixer.clipAction(clip);
    const mirrorAction = mirrorClip ? mixer.clipAction(mirrorClip) : null;
    const outroAction = mixer.clipAction(clip);

    let phase = 'intro'; // 'intro' | 'cycle_r' | 'cycle_l' | 'outro'
    let stopped = false;

    const playIntro = () => {
      phase = 'intro';
      mixer.stopAllAction();
      introAction.reset();
      introAction.time = 0;
      introAction.setEffectiveTimeScale(spd).setEffectiveWeight(1).play();
      if (onActionChange) onActionChange(introAction);
    };

    const playCycleRight = () => {
      phase = 'cycle_r';
      if (mirrorAction) mirrorAction.stop();
      cycleAction.reset();
      cycleAction.time = cStart;
      cycleAction.setEffectiveTimeScale(spd).setEffectiveWeight(1).play();
      if (onActionChange) onActionChange(cycleAction);
    };

    const playCycleLeft = () => {
      if (!mirrorAction) return playCycleRight();
      phase = 'cycle_l';
      cycleAction.stop();
      mirrorAction.reset();
      mirrorAction.time = cStart;
      mirrorAction.setEffectiveTimeScale(spd).setEffectiveWeight(1).play();
      if (onActionChange) onActionChange(mirrorAction);
    };

    const playOutro = () => {
      if (phase === 'outro') return;
      phase = 'outro';
      if (mirrorAction) mirrorAction.stop();
      cycleAction.stop();
      outroAction.reset();
      outroAction.time = cEnd;
      outroAction.setLoop(THREE.LoopOnce, 1);
      outroAction.clampWhenFinished = true;
      outroAction.setEffectiveTimeScale(spd).setEffectiveWeight(1).play();
      if (onActionChange) onActionChange(outroAction);
    };

    playIntro();

    return {
      tick(remainingSec) {
        if (stopped) return;
        if (remainingSec > 0 && remainingSec <= cfg.standSec && phase !== 'outro') {
          playOutro();
          return;
        }
        if (phase === 'intro' && introAction.time >= cStart) {
          playCycleRight();
        } else if (phase === 'cycle_r' && cycleAction.time >= cEnd) {
          playCycleLeft();
        } else if (phase === 'cycle_l' && mirrorAction && mirrorAction.time >= cEnd) {
          playCycleRight();
        }
      },
      dispose() {
        stopped = true;
      }
    };
  };
})(window);

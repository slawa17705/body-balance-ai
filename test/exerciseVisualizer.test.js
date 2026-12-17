'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../public/exerciseVisualizer.js'), 'utf8');
const sandbox = { window: {} };
vm.runInNewContext(source, sandbox);
const visualizer = sandbox.window.ExerciseVisualizer;

test('recognizes the exercises used by the initial workout cycle', () => {
  const cases = [
    ['Ходьба на месте с высокими коленями', 'march'],
    ['Приседания у стены', 'squat'],
    ['Планка на предплечьях (модифицированная)', 'forearm_plank'],
    ['Отжимания от стены', 'wall_pushup'],
    ['Тяга эспандера к животу', 'row'],
    ['Боковая планка на коленях', 'knee_plank'],
    ['Выпады на месте с опорой', 'lunge'],
    ['Подъём таза лёжа (мост)', 'bridge'],
    ['Ходьба с разведением рук', 'arm_raise'],
    ['Кошачья растяжка', 'cat_cow'],
    ['Подтягивание колен к груди сидя', 'seated_knee'],
    ['Ходьба на пятках и носках', 'calf_raise'],
    ['Мини-бурпи без прыжка', 'burpee'],
    ['Боковые наклоны стоя', 'lateral_bend'],
    ['Статическое удержание приседа у стены', 'squat']
  ];

  for (const [title, expected] of cases) {
    const result = visualizer.normalize({ title });
    assert.equal(result.family, expected, title);
    assert.equal(result.supported, true, title);
  }
});

test('does not confuse a modified forearm plank with a knee plank', () => {
  assert.equal(visualizer.normalize({ title: 'Планка на предплечьях (модифицированная)' }).family, 'forearm_plank');
});

test('does not invent a standing animation for an unknown movement', () => {
  const result = visualizer.normalize({ title: 'Неизвестное новое движение' });
  assert.equal(result.supported, false);
  assert.equal(result.family, null);
  assert.equal(result.confidence, 0);
});

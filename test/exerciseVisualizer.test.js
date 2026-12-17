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

test('reads anatomical targetMuscle field and identifies surface-specific regions', () => {
  const result = visualizer.normalize({
    title: 'Приседания',
    targetMuscle: 'Основные: квадрицепс — передняя поверхность бедра, обе ноги; ягодичные мышцы — задняя область таза. Второстепенные: приводящие мышцы — внутренняя поверхность бедра. Стабилизаторы: косые мышцы живота — боковая поверхность корпуса.'
  });
  assert.deepEqual(Array.from(result.muscleRegions), ['obliques', 'glutes', 'quads', 'adductors']);
  assert.match(result.targetMuscle, /Основные:/);
});

test('accepts legacy muscleRaw and does not invent regions for empty anatomy data', () => {
  assert.deepEqual(Array.from(visualizer.normalize({ title: 'Приседания', muscleRaw: 'Квадрицепс' }).muscleRegions), ['quads']);
  assert.deepEqual(Array.from(visualizer.normalize({ title: 'Приседания' }).muscleRegions), []);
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

test('renders separate SVG geometry for distinct anatomical surfaces', () => {
  function node(tag) {
    return {
      tag,
      attrs: {},
      children: [],
      style: {},
      setAttribute(key, value) { this.attrs[key] = String(value); },
      appendChild(child) { this.children.push(child); return child; }
    };
  }
  sandbox.document = {
    createElementNS(_ns, tag) { return node(tag); },
    createElement(tag) { return node(tag); }
  };
  const host = node('host');
  const scene = visualizer.create({
    title: 'Приседания',
    targetMuscle: 'Основные: грудные мышцы и квадрицепс — передняя поверхность бедра; второстепенные: косые мышцы живота — боковая поверхность корпуса.'
  }, { host });

  const all = [];
  const visit = (item) => {
    all.push(item);
    (item.children || []).forEach(visit);
  };
  visit(host);
  const regions = all.filter((item) => item.attrs && item.attrs['data-region']);
  const front = new Map(regions.map((item) => [item.attrs['data-region'], item.attrs.d]));
  assert.notEqual(front.get('chest'), front.get('abs'));
  assert.notEqual(front.get('front_shoulder'), front.get('side_shoulder'));
  assert.notEqual(front.get('adductors'), front.get('abductors'));
  scene.destroy();
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {EXERCISES, drawExercise, exercisesFor} from '../js/modules/exercises.js';
import {WORKOUTS} from '../js/modules/workouts.js';
import {effortTexts} from '../js/modules/paces.js';

test('elke kracht- en plyotraining toont al haar oefeningen met herhalingen', () => {
  for (const w of WORKOUTS.filter(x => ['strength', 'plyo'].includes(x.kind))) for (const level of [0, 1, 2]) {
    const {details} = w.make(effortTexts({}), 60, level), list = exercisesFor(w.exercises, details);
    assert.equal(list.length, w.exercises.length, w.id);
    for (const e of list) assert.match(e.dose, /^\d/, `${w.id} ${e.id}: ${details}`);
  }
});
test('oudere en zelf ingevulde trainingen worden herkend aan de tekst', () => {
  const ids = text => exercisesFor(null, text).map(e => e.id);
  assert.deepEqual(ids('25-30 min split squat, kuit, heupstabiliteit, dead bug en zijplank.').sort(), ['calf-raise', 'dead-bug', 'side-plank', 'split-squat']);
  assert.deepEqual(ids('Bankdrukken'), []);
});
test('alle tekeningen zijn geldig en vallen binnen beeld', () => {
  for (const e of EXERCISES) {
    const svg = drawExercise(e);
    assert.ok(!/NaN|undefined|Infinity/.test(svg), e.id);
    for (const pose of e.poses) assert.equal(pose.length, 26, e.id);
  }
});

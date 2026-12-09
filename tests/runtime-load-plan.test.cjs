'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { entries } = require('../scripts/js-manifest.js');
const {
  PHASES,
  createRuntimeLoadPlan,
  simulateStartup,
  validateSourceFiles
} = require('../scripts/runtime-load-plan.js');

test('all manifest modules are assigned to exactly one startup phase', () => {
  const plan = createRuntimeLoadPlan();
  assert.equal(plan.modules.length, entries.length);
  assert.equal(plan.phases.reduce((count, phase) => count + phase.modules.length, 0), entries.length);
  assert.equal(new Set(plan.modules.map(module => module.id)).size, entries.length);
  assert.equal(new Set(plan.modules.map(module => module.path)).size, entries.length);
});

test('startup phases follow the declared dependency order', () => {
  const plan = createRuntimeLoadPlan();
  const positions = new Map(plan.phases.map((phase, index) => [phase.id, index]));
  for (const phase of plan.phases) {
    for (const dependency of phase.dependsOn) {
      assert.ok(positions.has(dependency), 'dependency exists: ' + dependency);
      assert.ok(positions.get(dependency) < positions.get(phase.id),
        dependency + ' must precede ' + phase.id);
    }
  }
  assert.deepEqual(plan.phases.map(phase => phase.id), ['bootstrap', 'editor', 'workspace', 'optional']);
  assert.equal(PHASES.length, plan.phases.length);
});

test('module order inside each phase preserves the source manifest order', () => {
  const plan = createRuntimeLoadPlan();
  for (const phase of plan.phases) {
    const indexes = phase.modules.map(module => module.sourceIndex);
    assert.deepEqual(indexes, [...indexes].sort((a, b) => a - b));
  }
});

test('a module failure is isolated and does not stop later phases', () => {
  const plan = createRuntimeLoadPlan();
  const failedId = plan.phases.find(phase => phase.modules.length > 1).modules[0].id;
  const trace = simulateStartup(plan, { failedModules: [failedId] });
  assert.equal(trace.find(item => item.id === failedId).status, 'failed');
  assert.ok(trace.some(item => item.status === 'loaded' && item.id !== failedId));
  assert.ok(trace.some(item => item.phase === 'optional'));
});

test('duplicate module IDs and paths are rejected', () => {
  const sample = entries.slice(0, 2);
  assert.throws(() => createRuntimeLoadPlan([sample[0], { ...sample[1], id: sample[0].id }]), /Duplicate module ID/);
  assert.throws(() => createRuntimeLoadPlan([sample[0], { ...sample[1], path: sample[0].path }]), /Duplicate module path/);
});

test('every current source file exists in the checkout', () => {
  const result = validateSourceFiles();
  assert.equal(result.modules, entries.length);
  assert.equal(result.phases, PHASES.length);
});

test('unknown domains fail instead of silently entering the wrong phase', () => {
  assert.throws(() => createRuntimeLoadPlan([{ id: 'src/example.js', path: 'src/example.js', domain: 'unknown' }]), /Unknown module domain/);
});

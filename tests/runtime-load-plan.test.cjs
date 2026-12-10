'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { entries } = require('../scripts/js-manifest.js');
const { PHASES, validatePhaseDefinitions, createRuntimeLoadPlan, simulateStartup, validateSourceFiles } = require('../scripts/runtime-load-plan.js');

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
  for (const phase of plan.phases) for (const dependency of phase.dependsOn) {
    assert.ok(positions.has(dependency), 'dependency exists: ' + dependency);
    assert.ok(positions.get(dependency) < positions.get(phase.id), dependency + ' must precede ' + phase.id);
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

test('isolated module failures do not block phases; total phase failure blocks dependents only', () => {
  const plan = createRuntimeLoadPlan();
  const bootstrapModule = plan.phases.find(phase => phase.id === 'bootstrap').modules[0];
  const partialFailure = simulateStartup(plan, { failedModules: [bootstrapModule.id] });
  assert.equal(partialFailure.find(item => item.id === bootstrapModule.id).status, 'failed');
  assert.ok(partialFailure.filter(item => item.phase === 'editor').every(item => item.status === 'loaded'));
  assert.ok(partialFailure.filter(item => item.phase === 'optional').every(item => item.status === 'loaded'));
  const editorModules = plan.phases.find(phase => phase.id === 'editor').modules;
  const fullFailure = simulateStartup(plan, { failedModules: editorModules.map(module => module.id) });
  assert.ok(fullFailure.filter(item => item.phase === 'workspace').every(item => item.status === 'blocked'));
  assert.ok(fullFailure.filter(item => item.phase === 'optional').every(item => item.status === 'loaded'));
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

test('phase definitions reject unknown domains, missing domains and duplicate assignments', () => {
  assert.throws(() => validatePhaseDefinitions([{ id: 'a', domains: ['unknown'], dependsOn: [], activation: 'eager' }], ['core']), /Unknown domain/);
  assert.throws(() => validatePhaseDefinitions([{ id: 'a', domains: [], dependsOn: [], activation: 'eager' }], ['core']), /no startup phase/);
  assert.throws(() => validatePhaseDefinitions([
    { id: 'a', domains: ['core'], dependsOn: [], activation: 'eager' },
    { id: 'b', domains: ['core'], dependsOn: [], activation: 'eager' }
  ], ['core']), /multiple phases/);
});

test('phase definitions reject invalid dependencies and cycles', () => {
  assert.throws(() => validatePhaseDefinitions([{ id: 'a', domains: ['core'], dependsOn: ['missing'], activation: 'eager' }], ['core']), /Unknown phase dependency/);
  assert.throws(() => validatePhaseDefinitions([
    { id: 'a', domains: ['core'], dependsOn: ['b'], activation: 'eager' },
    { id: 'b', domains: [], dependsOn: ['a'], activation: 'eager' }
  ], ['core']), /must precede/);
  assert.throws(() => validatePhaseDefinitions([{ id: 'a', domains: ['core'], dependsOn: ['a'], activation: 'eager' }], ['core']), /itself/);
});


test('workspace registrations wait for layout readiness and are unload-safe', () => {
  const fs = require('node:fs');
  const suffix = fs.readFileSync(require.resolve('../scripts/templates/legacy-runtime-suffix.js.in'), 'utf8');
  const onloadStart = suffix.indexOf('async onload(){');
  const unloadStart = suffix.indexOf('async onunload(){', onloadStart);
  assert.ok(onloadStart >= 0 && unloadStart > onloadStart);
  assert.match(onload, /this\._writerStartupCancelled=false/);
  assert.match(onload, /const stored=await this\.loadData\(\);\s*if\(this\._writerStartupCancelled\)return/);
  assert.match(onload, /if\(migrating\)await this\.saveSettings\(\);\s*if\(this\._writerStartupCancelled\)return/);
  const onload = suffix.slice(onloadStart, unloadStart);
  const phaseStart = onload.indexOf('const registerWorkspaceFeatures=()=>{');
  const phaseEnd = onload.indexOf("startupMark('workspace-registrations');", phaseStart);
  assert.ok(phaseStart >= 0 && phaseEnd > phaseStart);
  const phase = onload.slice(phaseStart, phaseEnd);
  assert.match(phase, /if\(this\._writerStartupCancelled\)return/);
  assert.match(onload, /workspace\.layoutReady===true\)registerWorkspaceFeatures\(\)/);
  assert.match(onload, /workspace\.onLayoutReady\(registerWorkspaceFeatures\)/);
  assert.match(onload, /else registerWorkspaceFeatures\(\)/);
  const order = ['home','calendar','study','toolbar','explorer','spaces','space-dock','lock','soundscapes','click-clack','explorer-flex','virtual-content','explorer-v92','pretty-properties','flow','pomodoro','mobile-status','blocks','research','session-drafts','bookshelf','toolbox','space-history','enhancements','calendar-exchange','images','alignment'];
  const positions = order.map(id => phase.indexOf("['" + id + "',"));
  assert.ok(positions.every(position => position >= 0));
  assert.deepEqual(positions, [...positions].sort((a,b) => a-b));
  const unload = suffix.slice(unloadStart);
  assert.match(unload, /this\._writerStartupCancelled=true/);
});

'use strict';

const { entries, domains } = require('./js-manifest.js');

const PHASES = Object.freeze([
  Object.freeze({ id: 'bootstrap', label: 'Bootstrap e estado', domains: Object.freeze(['core', 'platform', 'settings', 'persistence', 'compat']), dependsOn: Object.freeze([]), activation: 'eager' }),
  Object.freeze({ id: 'editor', label: 'Editor e processamento', domains: Object.freeze(['editor', 'writing', 'blocks']), dependsOn: Object.freeze(['bootstrap']), activation: 'eager' }),
  Object.freeze({ id: 'workspace', label: 'Workspace e projetos', domains: Object.freeze(['workspace', 'projects']), dependsOn: Object.freeze(['editor']), activation: 'after-layout' }),
  Object.freeze({ id: 'optional', label: 'Integrações opcionais', domains: Object.freeze(['integrations']), dependsOn: Object.freeze(['bootstrap']), activation: 'on-demand' })
]);

function validatePhaseDefinitions(phaseDefinitions = PHASES, knownDomainNames = domains) {
  if (!Array.isArray(phaseDefinitions) || !phaseDefinitions.length) throw new Error('Startup phases must be a non-empty array');
  const known = new Set(knownDomainNames), ids = new Set(), assignedDomains = new Set(), positions = new Map();
  const allowedActivations = new Set(['eager', 'after-layout', 'on-demand']);
  phaseDefinitions.forEach((phase, index) => {
    if (!phase || typeof phase.id !== 'string' || !phase.id.trim()) throw new Error('Invalid startup phase at index ' + index);
    if (ids.has(phase.id)) throw new Error('Duplicate startup phase ID: ' + phase.id);
    if (!Array.isArray(phase.domains) || !Array.isArray(phase.dependsOn)) throw new Error('Invalid phase collections: ' + phase.id);
    if (!allowedActivations.has(phase.activation)) throw new Error('Invalid activation policy: ' + phase.id);
    ids.add(phase.id); positions.set(phase.id, index);
    for (const domain of phase.domains) {
      if (!known.has(domain)) throw new Error('Unknown domain in phase: ' + domain);
      if (assignedDomains.has(domain)) throw new Error('Domain assigned to multiple phases: ' + domain);
      assignedDomains.add(domain);
    }
  });
  for (const domain of known) if (!assignedDomains.has(domain)) throw new Error('Domain has no startup phase: ' + domain);
  for (const phase of phaseDefinitions) {
    const dependencies = new Set();
    for (const dependency of phase.dependsOn) {
      if (!ids.has(dependency)) throw new Error('Unknown phase dependency: ' + dependency);
      if (dependency === phase.id) throw new Error('Phase cannot depend on itself: ' + phase.id);
      if (dependencies.has(dependency)) throw new Error('Duplicate phase dependency: ' + dependency);
      dependencies.add(dependency);
      if (positions.get(dependency) >= positions.get(phase.id)) throw new Error('Phase dependency must precede dependent phase: ' + dependency + ' -> ' + phase.id);
    }
  }
  const byId = new Map(phaseDefinitions.map(phase => [phase.id, phase]));
  const visiting = new Set(), visited = new Set();
  function visit(id) {
    if (visiting.has(id)) throw new Error('Cyclic startup phase dependency: ' + id);
    if (visited.has(id)) return;
    visiting.add(id);
    for (const dependency of byId.get(id).dependsOn) visit(dependency);
    visiting.delete(id); visited.add(id);
  }
  for (const phase of phaseDefinitions) visit(phase.id);
  return Object.freeze({ phaseIds: Object.freeze([...ids]), domains: Object.freeze([...assignedDomains]) });
}

function createRuntimeLoadPlan(sourceEntries = entries, phaseDefinitions = PHASES) {
  if (!Array.isArray(sourceEntries)) throw new TypeError('Module entries must be an array');
  validatePhaseDefinitions(phaseDefinitions, domains);
  const ids = new Set(), paths = new Set(), phaseByDomain = new Map();
  for (const phase of phaseDefinitions) for (const domain of phase.domains) phaseByDomain.set(domain, phase.id);
  const modules = sourceEntries.map((entry, sourceIndex) => {
    if (!entry || typeof entry.id !== 'string' || typeof entry.path !== 'string') throw new Error('Invalid module entry at index ' + sourceIndex);
    if (!domains.includes(entry.domain)) throw new Error('Unknown module domain: ' + entry.domain);
    if (ids.has(entry.id)) throw new Error('Duplicate module ID: ' + entry.id);
    if (paths.has(entry.path)) throw new Error('Duplicate module path: ' + entry.path);
    const phase = phaseByDomain.get(entry.domain);
    if (!phase) throw new Error('Domain has no startup phase: ' + entry.domain);
    ids.add(entry.id); paths.add(entry.path);
    return Object.freeze({ id: entry.id, path: entry.path, domain: entry.domain, phase, sourceIndex });
  });
  const phases = phaseDefinitions.map(definition => Object.freeze({
    ...definition,
    modules: Object.freeze(modules.filter(module => module.phase === definition.id))
  }));
  if (phases.reduce((total, phase) => total + phase.modules.length, 0) !== modules.length) throw new Error('Some modules were not assigned to a startup phase');
  return Object.freeze({ phases: Object.freeze(phases), modules: Object.freeze(modules) });
}

function simulateStartup(plan = createRuntimeLoadPlan(), options = {}) {
  const failures = new Set(options.failedModules || []), trace = [], failedPhases = new Set();
  for (const phase of plan.phases) {
    const blocked = phase.dependsOn.some(dependency => failedPhases.has(dependency));
    let failedCount = 0;
    for (const module of phase.modules) {
      const failed = failures.has(module.id) || failures.has(module.path);
      if (failed) failedCount++;
      trace.push(Object.freeze({
        phase: phase.id, id: module.id, path: module.path,
        status: blocked ? 'blocked' : failed ? 'failed' : 'loaded'
      }));
    }
    if (blocked || (phase.modules.length > 0 && failedCount === phase.modules.length)) failedPhases.add(phase.id);
  }
  return Object.freeze(trace);
}

function validateSourceFiles(plan = createRuntimeLoadPlan(), exists = require('node:fs').existsSync) {
  const missing = plan.modules.filter(module => !exists(module.path)).map(module => module.path);
  if (missing.length) throw new Error('Missing source files:\n' + missing.join('\n'));
  return { modules: plan.modules.length, phases: plan.phases.length };
}

function runCheck() {
  const plan = createRuntimeLoadPlan(), result = validateSourceFiles(plan);
  process.stdout.write('Runtime load plan: ' + result.modules + ' modules / ' + result.phases + ' phases; IDs, paths, dependencies and source files validated.\n');
  for (const phase of plan.phases) process.stdout.write('  ' + phase.id + ': ' + phase.modules.length + ' modules (' + phase.activation + ')\n');
}

if (require.main === module && process.argv.includes('--check')) runCheck();
module.exports = { PHASES, validatePhaseDefinitions, createRuntimeLoadPlan, simulateStartup, validateSourceFiles };

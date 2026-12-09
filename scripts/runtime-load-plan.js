'use strict';

const { entries, domains } = require('./js-manifest.js');

const PHASES = Object.freeze([
  Object.freeze({ id: 'bootstrap', label: 'Bootstrap e estado', domains: Object.freeze(['core', 'platform', 'settings', 'persistence', 'compat']), dependsOn: Object.freeze([]), activation: 'eager' }),
  Object.freeze({ id: 'editor', label: 'Editor e processamento', domains: Object.freeze(['editor', 'writing', 'blocks']), dependsOn: Object.freeze(['bootstrap']), activation: 'eager' }),
  Object.freeze({ id: 'workspace', label: 'Workspace e projetos', domains: Object.freeze(['workspace', 'projects']), dependsOn: Object.freeze(['editor']), activation: 'after-layout' }),
  Object.freeze({ id: 'optional', label: 'Integrações opcionais', domains: Object.freeze(['integrations']), dependsOn: Object.freeze(['bootstrap']), activation: 'on-demand' })
]);

function createRuntimeLoadPlan(sourceEntries = entries) {
  if (!Array.isArray(sourceEntries)) throw new TypeError('Module entries must be an array');
  const ids = new Set(), paths = new Set(), knownDomains = new Set(domains), phaseByDomain = new Map();
  for (const phase of PHASES) for (const domain of phase.domains) {
    if (!knownDomains.has(domain)) throw new Error('Unknown domain in phase: ' + domain);
    if (phaseByDomain.has(domain)) throw new Error('Domain assigned to multiple phases: ' + domain);
    phaseByDomain.set(domain, phase.id);
  }
  const modules = sourceEntries.map((entry, sourceIndex) => {
    if (!entry || typeof entry.id !== 'string' || typeof entry.path !== 'string') throw new Error('Invalid module entry at index ' + sourceIndex);
    if (!knownDomains.has(entry.domain)) throw new Error('Unknown module domain: ' + entry.domain);
    if (ids.has(entry.id)) throw new Error('Duplicate module ID: ' + entry.id);
    if (paths.has(entry.path)) throw new Error('Duplicate module path: ' + entry.path);
    const phase = phaseByDomain.get(entry.domain);
    if (!phase) throw new Error('Domain has no startup phase: ' + entry.domain);
    ids.add(entry.id); paths.add(entry.path);
    return Object.freeze({ id: entry.id, path: entry.path, domain: entry.domain, phase, sourceIndex });
  });
  const phases = PHASES.map(definition => Object.freeze({
    ...definition,
    modules: Object.freeze(modules.filter(module => module.phase === definition.id))
  }));
  const assigned = phases.reduce((total, phase) => total + phase.modules.length, 0);
  if (assigned !== modules.length) throw new Error('Some modules were not assigned to a startup phase');
  return Object.freeze({ phases: Object.freeze(phases), modules: Object.freeze(modules) });
}

function simulateStartup(plan = createRuntimeLoadPlan(), options = {}) {
  const failures = new Set(options.failedModules || []), trace = [];
  for (const phase of plan.phases) {
    for (const module of phase.modules) {
      const failed = failures.has(module.id) || failures.has(module.path);
      trace.push(Object.freeze({
        phase: phase.id,
        id: module.id,
        path: module.path,
        status: failed ? 'failed' : 'loaded'
      }));
    }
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
  process.stdout.write('Runtime load plan: ' + result.modules + ' modules / ' + result.phases + ' phases; IDs, paths and source files validated.\n');
  for (const phase of plan.phases) process.stdout.write('  ' + phase.id + ': ' + phase.modules.length + ' modules (' + phase.activation + ')\n');
}

if (require.main === module && process.argv.includes('--check')) runCheck();

module.exports = { PHASES, createRuntimeLoadPlan, simulateStartup, validateSourceFiles };

import test from 'node:test';
import assert from 'node:assert/strict';
import { PROJECTS } from '../data/projects';
import { pickShowcaseArchetype } from './showcaseArchetypes';

test('maps specialized AI, coding, medical, engineering, research, and art projects to distinct bespoke archetypes', () => {
  const byId = new Map(PROJECTS.map((p) => [p.id, p]));

  assert.equal(pickShowcaseArchetype(byId.get('brain-mri-ct-analyzer')!), 'ai-brain-scan');
  assert.equal(pickShowcaseArchetype(byId.get('persian-voice-podcast')!), 'ai-audio-wave');
  assert.equal(pickShowcaseArchetype(byId.get('b2-book-translator')!), 'ai-translator-book');
  assert.equal(pickShowcaseArchetype(byId.get('smart-periodic-table')!), 'periodic-crystal');
  assert.equal(pickShowcaseArchetype(byId.get('mitrax')!), 'ai-core');

  assert.equal(pickShowcaseArchetype(byId.get('ocupilot-pro')!), 'eye-tracker');
  assert.equal(pickShowcaseArchetype(byId.get('cipherlab-pro')!), 'cipher-lock');
  assert.equal(pickShowcaseArchetype(byId.get('citadel-of-magic-knowledge')!), 'magic-citadel');
  assert.equal(pickShowcaseArchetype(byId.get('alefbatec-school-platform')!), 'code-cube');

  assert.equal(pickShowcaseArchetype(byId.get('nuclear-reactor-model')!), 'nuclear-reactor');
  assert.equal(pickShowcaseArchetype(byId.get('nasa-asteroid-search')!), 'asteroid-probe');
  assert.equal(pickShowcaseArchetype(byId.get('solar-system-kids')!), 'solar-orrery');
  assert.equal(pickShowcaseArchetype(byId.get('fiery-rocket')!), 'rocket');
  assert.equal(pickShowcaseArchetype(byId.get('liquid-density')!), 'chemistry-flask');

  assert.equal(pickShowcaseArchetype(byId.get('pneumatic-crane-kids')!), 'crane-elevator');
  assert.equal(pickShowcaseArchetype(byId.get('motorboat-craft-ali')!), 'propeller-boat');
  assert.equal(pickShowcaseArchetype(byId.get('smart-home-energy')!), 'smart-home');

  assert.equal(pickShowcaseArchetype(byId.get('eagle-characteristics')!), 'bird-wing');
  assert.equal(pickShowcaseArchetype(byId.get('microbial-resistance')!), 'microscope-cell');
  assert.equal(pickShowcaseArchetype(byId.get('fantasy-crochet-crafts')!), 'artisan-craft');
});

test('all 50 exhibition projects receive valid archetypes with rich visual diversity across halls', () => {
  const unique = new Set(PROJECTS.map((p) => pickShowcaseArchetype(p)));
  assert.ok(unique.size >= 16, `Expected >= 16 distinct archetypes across 50 projects, got ${unique.size}`);
});

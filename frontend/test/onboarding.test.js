import test from 'node:test';
import assert from 'node:assert/strict';
import { TOUR_STEPS } from '../src/utils/tourSteps.js';

test('onboarding tour defines 10 unique module steps with valid targets', () => {
  assert.equal(TOUR_STEPS.length, 10);

  const ids = new Set();
  const routes = new Set();
  for (const step of TOUR_STEPS) {
    assert.ok(step.id);
    assert.ok(step.route.startsWith('/'));
    assert.ok(step.target.startsWith('[data-tour='));
    assert.ok(step.fallbackTarget.startsWith('[data-tour='));
    assert.ok(step.title.length > 0);
    assert.ok(step.description.length > 0);
    ids.add(step.id);
    routes.add(step.route);
  }

  assert.equal(ids.size, 10);
  assert.equal(routes.size, 10);
});

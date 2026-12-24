import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatAdminGreeting,
  formatTimeGreeting,
  formatWelcomeBack,
  getFirstName,
  getTimeGreeting
} from '../src/utils/greeting.js';

test('getFirstName extracts first name and handles missing or blank names', () => {
  assert.equal(getFirstName({ name: 'Krish Garg' }), 'Krish');
  assert.equal(getFirstName({ name: '  Alex  ' }), 'Alex');
  assert.equal(getFirstName({ name: '' }), '');
  assert.equal(getFirstName(null), '');
});

test('getTimeGreeting returns morning, afternoon, or evening based on hour', () => {
  assert.equal(getTimeGreeting(new Date('2026-12-24T08:30:00')), 'Good morning');
  assert.equal(getTimeGreeting(new Date('2026-12-24T13:15:00')), 'Good afternoon');
  assert.equal(getTimeGreeting(new Date('2026-12-24T19:45:00')), 'Good evening');
});

test('personalized greeting formatters include first name and fall back cleanly', () => {
  assert.equal(
    formatTimeGreeting({ name: 'Krish Garg' }, new Date('2026-12-24T09:00:00')),
    'Good morning, Krish!'
  );
  assert.equal(formatTimeGreeting({}, new Date('2026-12-24T09:00:00')), 'Good morning!');
  assert.equal(formatAdminGreeting({ name: 'Root Admin' }), 'Welcome to Admin Panel, Root!');
  assert.equal(formatAdminGreeting({}), 'Welcome to Admin Panel!');
  assert.equal(formatWelcomeBack({ name: 'Alex' }), 'Welcome back, Alex!');
  assert.equal(formatWelcomeBack(undefined), 'Welcome back!');
});

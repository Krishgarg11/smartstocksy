import test from 'node:test';
import assert from 'node:assert/strict';
import { formatCurrency } from '../src/utils/currency.js';

test('formatCurrency formats INR amounts with en-IN grouping', () => {
  assert.equal(formatCurrency(1000), '₹1,000.00');
  assert.equal(formatCurrency(25000), '₹25,000.00');
  assert.equal(formatCurrency(125000), '₹1,25,000.00');
});

test('formatCurrency handles zero, negative, string, and invalid values cleanly', () => {
  assert.equal(formatCurrency(0), '₹0.00');
  assert.equal(formatCurrency(-1500.5), '-₹1,500.50');
  assert.equal(formatCurrency('2500'), '₹2,500.00');
  assert.equal(formatCurrency(null), '₹0.00');
  assert.equal(formatCurrency(undefined), '₹0.00');
  assert.equal(formatCurrency(Number.NaN), '₹0.00');
});

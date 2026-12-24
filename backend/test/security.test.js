import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';
import { createRateLimiter, securityHeaders } from '../src/middleware/security.js';

test('securityHeaders sets baseline hardening headers', async () => {
  const app = express();
  app.disable('x-powered-by');
  app.use(securityHeaders);
  app.get('/ping', (req, res) => res.json({ ok: true }));

  const res = await request(app).get('/ping');
  assert.equal(res.status, 200);
  assert.equal(res.headers['x-content-type-options'], 'nosniff');
  assert.equal(res.headers['x-frame-options'], 'DENY');
  assert.equal(res.headers['referrer-policy'], 'strict-origin-when-cross-origin');
  assert.equal(res.headers['x-powered-by'], undefined);
});

test('createRateLimiter blocks requests exceeding max within window', async () => {
  const app = express();
  app.use(createRateLimiter({ windowMs: 60_000, max: 2 }));
  app.get('/limited', (req, res) => res.json({ ok: true }));

  const r1 = await request(app).get('/limited');
  const r2 = await request(app).get('/limited');
  const r3 = await request(app).get('/limited');

  assert.equal(r1.status, 200);
  assert.equal(r2.status, 200);
  assert.equal(r3.status, 429);
  assert.equal(r3.body.success, false);
  assert.ok(r3.headers['retry-after']);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';
import { errorHandler, notFound } from '../src/middleware/errorHandler.js';

function createTestApp() {
  const app = express();
  app.use(express.json());
  app.post('/json', (req, res) => res.json({ ok: true }));
  app.get('/cast', (req, res, next) => {
    const err = new Error('Cast failed');
    err.name = 'CastError';
    err.path = 'id';
    next(err);
  });
  app.get('/custom', (req, res, next) => {
    const err = new Error('Product not found');
    err.statusCode = 404;
    next(err);
  });
  app.use(notFound);
  app.use(errorHandler);
  return app;
}

test('returns 400 for malformed JSON payloads', async () => {
  const app = createTestApp();
  const res = await request(app)
    .post('/json')
    .set('Content-Type', 'application/json')
    .send('{"broken":');
  assert.equal(res.status, 400);
  assert.equal(res.body.success, false);
  assert.equal(res.body.message, 'Malformed JSON request body');
});

test('returns 400 for Mongoose CastError and preserves custom statusCode messages', async () => {
  const app = createTestApp();
  const cast = await request(app).get('/cast');
  assert.equal(cast.status, 400);
  assert.match(cast.body.message, /Invalid id format/);

  const custom = await request(app).get('/custom');
  assert.equal(custom.status, 404);
  assert.equal(custom.body.message, 'Product not found');
});

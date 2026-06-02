'use strict';

const request = require('supertest');
const app = require('../server');

describe('GET /api/health', () => {
  it('returns 200 with success flag and airport name', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual(
      expect.objectContaining({
        success: true,
        airport: expect.any(String),
      })
    );
  });
});

describe('GET /api/unknown', () => {
  it('returns 404 with structured error envelope', async () => {
    const res = await request(app).get('/api/this-route-does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ success: false, error: 'Not found' });
  });
});

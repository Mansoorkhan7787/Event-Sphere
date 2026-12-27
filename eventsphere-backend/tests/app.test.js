import { describe, expect, it } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app.js'

describe('EventSphere API', () => {
  const app = createApp()
  it('reports a healthy process without requiring the database', async () => {
    const response = await request(app).get('/health')
    expect(response.status).toBe(200)
    expect(response.body.success).toBe(true)
  })
  it('reports not ready while MongoDB is disconnected', async () => {
    const response = await request(app).get('/ready')
    expect(response.status).toBe(503)
    expect(response.body.data.database).toBe('disconnected')
  })
  it('returns the standard error envelope for unknown routes', async () => {
    const response = await request(app).get('/api/v1/does-not-exist')
    expect(response.status).toBe(404)
    expect(response.body).toMatchObject({ success: false, code: 'ROUTE_NOT_FOUND' })
  })
  it('validates login input before database access', async () => {
    const response = await request(app).post('/api/v1/auth/login').send({ email: 'not-an-email' })
    expect(response.status).toBe(422)
    expect(response.body.success).toBe(false)
  })
  it('rejects cross-site state-changing requests from an untrusted origin', async () => {
    const response = await request(app)
      .post('/api/v1/auth/login')
      .set('Origin', 'https://untrusted.example')
      .send({ email: 'not-an-email' })
    expect(response.status).toBe(403)
  })
  it('rejects cross-site writes without an origin when fetch metadata is present', async () => {
    const response = await request(app)
      .post('/api/v1/auth/login')
      .set('Sec-Fetch-Site', 'cross-site')
      .send({ email: 'not-an-email' })
    expect(response.status).toBe(403)
  })
})

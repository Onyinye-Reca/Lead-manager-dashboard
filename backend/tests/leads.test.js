import 'dotenv/config';
import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { Lead } from '../src/models/Lead.js';

const TEST_URI =
  process.env.MONGODB_URI_TEST || 'mongodb://127.0.0.1:27017/lead_manager_test';

const app = createApp();

describe('Leads API', () => {
  before(async () => {
    await connectDatabase(TEST_URI);
    // Ensure the unique index on email exists before the duplicate-email test.
    await Lead.syncIndexes();
  });

  beforeEach(async () => {
    await Lead.deleteMany({});
  });

  after(async () => {
    await Lead.deleteMany({});
    await disconnectDatabase();
  });

  it('creates a lead and defaults its status to "New"', async () => {
    const res = await request(app)
      .post('/leads')
      .send({ name: 'Ada Lovelace', email: 'ada@example.com' })
      .expect(201);

    assert.equal(res.body.data.name, 'Ada Lovelace');
    assert.equal(res.body.data.email, 'ada@example.com');
    assert.equal(res.body.data.status, 'New');
    assert.ok(res.body.data.createdAt, 'createdAt should be set');
    assert.ok(res.body.data.id, 'id should be exposed instead of _id');
  });

  it('stores the status when one is supplied', async () => {
    const res = await request(app)
      .post('/leads')
      .send({ name: 'Grace Hopper', email: 'grace@example.com', status: 'Proposal Sent' })
      .expect(201);

    assert.equal(res.body.data.status, 'Proposal Sent');
  });

  it('rejects a missing name with 400', async () => {
    const res = await request(app).post('/leads').send({ email: 'nobody@example.com' }).expect(400);

    assert.equal(res.body.error, 'Validation failed');
    assert.match(res.body.details.name, /required/i);
  });

  it('rejects an invalid email with 400', async () => {
    const res = await request(app)
      .post('/leads')
      .send({ name: 'Bad Email', email: 'not-an-email' })
      .expect(400);

    assert.match(res.body.details.email, /valid email/i);
  });

  it('rejects a status outside the enum with 400', async () => {
    const res = await request(app)
      .post('/leads')
      .send({ name: 'Wrong Status', email: 'wrong@example.com', status: 'Cold' })
      .expect(400);

    assert.match(res.body.details.status, /Status must be one of/);
  });

  it('rejects a duplicate email with 409', async () => {
    const lead = { name: 'Alan Turing', email: 'alan@example.com' };
    await request(app).post('/leads').send(lead).expect(201);

    const res = await request(app)
      .post('/leads')
      .send({ ...lead, name: 'Alan T.' })
      .expect(409);

    assert.match(res.body.error, /already exists/i);
  });

  it('treats emails as case-insensitive when enforcing uniqueness', async () => {
    await request(app).post('/leads').send({ name: 'Case', email: 'case@example.com' }).expect(201);

    await request(app)
      .post('/leads')
      .send({ name: 'Case Upper', email: 'CASE@example.com' })
      .expect(409);
  });

  it('lists leads newest first', async () => {
    await request(app).post('/leads').send({ name: 'First', email: 'first@example.com' });
    await request(app).post('/leads').send({ name: 'Second', email: 'second@example.com' });

    const res = await request(app).get('/leads').expect(200);

    assert.equal(res.body.data.length, 2);
    assert.equal(res.body.data[0].name, 'Second');
    assert.equal(res.body.data[1].name, 'First');
  });

  it('returns an empty array when there are no leads', async () => {
    const res = await request(app).get('/leads').expect(200);
    assert.deepEqual(res.body.data, []);
  });

  it('ignores client-supplied createdAt', async () => {
    const res = await request(app)
      .post('/leads')
      .send({
        name: 'Spoofer',
        email: 'spoof@example.com',
        createdAt: '1999-01-01T00:00:00.000Z',
      })
      .expect(201);

    assert.notEqual(new Date(res.body.data.createdAt).getFullYear(), 1999);
  });
});

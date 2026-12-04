process.env.JWT_SECRET = 'test-only-signing-secret-at-least-32-bytes';
const request = require('supertest');
const app = require('../../src/app');

// Mock the database module so integration tests don't need a real DB
jest.mock('../../src/config/database', () => ({
  query: jest.fn(),
  pool: { end: jest.fn() },
}));

const db = require('../../src/config/database');

const mockAdmin = {
  id: 1,
  email: 'admin@example.com',
  name: 'Admin User',
  role: 'admin',
  password_hash: '$2a$10$fakehashedpassword',
};

const mockTech = {
  id: 2,
  email: 'tech@example.com',
  name: 'Tech User',
  role: 'technician',
  password_hash: '$2a$10$fakehashedpassword',
};

// Generate a real JWT for testing
const jwt = require('jsonwebtoken');

const adminToken = jwt.sign(
  { id: mockAdmin.id, email: mockAdmin.email, role: mockAdmin.role, name: mockAdmin.name },
  process.env.JWT_SECRET,
  { expiresIn: '1h' }
);

const techToken = jwt.sign(
  { id: mockTech.id, email: mockTech.email, role: mockTech.role, name: mockTech.name },
  process.env.JWT_SECRET,
  { expiresIn: '1h' }
);

describe('GET /health', () => {
  it('returns 200 ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });
});

describe('POST /api/auth/login', () => {
  it('returns 400 for invalid body', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'bad' });
    expect(res.status).toBe(400);
  });

  it('returns 401 for unknown user', async () => {
    db.query.mockResolvedValueOnce({ rows: [] });
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'password123' });
    expect(res.status).toBe(401);
  });
});

describe('POST /api/auth/register', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('rejects public role selection before touching the database', async () => {
    for (const role of ['admin', 'technician', null]) {
      const res = await request(app).post('/api/auth/register').send({
        email: 'new@example.com',
        password: 'password123',
        name: 'New User',
        role,
      });
      expect(res.status).toBe(400);
    }
    expect(db.query).not.toHaveBeenCalled();
  });

  it('creates a technician when no role is supplied', async () => {
    db.query.mockResolvedValueOnce({ rows: [] }).mockResolvedValueOnce({
      rows: [
        {
          id: 3,
          email: 'new@example.com',
          name: 'New User',
          role: 'technician',
        },
      ],
    });
    const res = await request(app).post('/api/auth/register').send({
      email: 'new@example.com',
      password: 'password123',
      name: 'New User',
    });
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('technician');
    const insert = db.query.mock.calls.find(([sql]) => sql.includes('INSERT INTO users'));
    expect(insert[1][3]).toBe('technician');
    expect(jwt.verify(res.body.token, process.env.JWT_SECRET).role).toBe('technician');
  });

  it('returns 400 when password is too short', async () => {
    const res = await request(app).post('/api/auth/register').send({
      email: 'new@example.com',
      password: 'short',
      name: 'New User',
    });
    expect(res.status).toBe(400);
  });

  it('returns 409 when email already exists', async () => {
    db.query.mockResolvedValueOnce({ rows: [mockAdmin] });
    const res = await request(app).post('/api/auth/register').send({
      email: 'admin@example.com',
      password: 'password123',
      name: 'Dup User',
    });
    expect(res.status).toBe(409);
  });
});

describe('GET /api/work-orders', () => {
  it('returns 401 without token', async () => {
    const res = await request(app).get('/api/work-orders');
    expect(res.status).toBe(401);
  });

  it('returns paginated work orders for admin', async () => {
    db.query
      .mockResolvedValueOnce({ rows: [{ count: '2' }] })
      .mockResolvedValueOnce({ rows: [{ id: 1 }, { id: 2 }] });

    const res = await request(app)
      .get('/api/work-orders')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('data');
    expect(res.body).toHaveProperty('total');
    expect(res.body.data).toHaveLength(2);
  });

  it('filters by assigned_to for technician role', async () => {
    db.query.mockResolvedValueOnce({ rows: [{ count: '0' }] }).mockResolvedValueOnce({ rows: [] });

    const res = await request(app)
      .get('/api/work-orders')
      .set('Authorization', `Bearer ${techToken}`);

    expect(res.status).toBe(200);
    // Technicians always get their own orders — the query should include their id
    expect(db.query).toHaveBeenCalledWith(
      expect.stringContaining('wo.assigned_to = $'),
      expect.arrayContaining([mockTech.id])
    );
  });
});

describe('POST /api/work-orders', () => {
  it('returns 403 for technician', async () => {
    const res = await request(app)
      .post('/api/work-orders')
      .set('Authorization', `Bearer ${techToken}`)
      .send({ title: 'Fix it', description: 'Desc', priority: 'low' });
    expect(res.status).toBe(403);
  });

  it('creates a work order as admin', async () => {
    const created = { id: 1, title: 'Fix it', status: 'open' };
    db.query.mockResolvedValueOnce({ rows: [created] });

    const res = await request(app)
      .post('/api/work-orders')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ title: 'Fix it', description: 'Detailed description', priority: 'high' });

    expect(res.status).toBe(201);
    expect(res.body.title).toBe('Fix it');
  });
});

describe('DELETE /api/work-orders/:id', () => {
  it('returns 403 for technician', async () => {
    const res = await request(app)
      .delete('/api/work-orders/1')
      .set('Authorization', `Bearer ${techToken}`);
    expect(res.status).toBe(403);
  });

  it('returns 404 when order does not exist', async () => {
    db.query.mockResolvedValueOnce({ rowCount: 0 });
    const res = await request(app)
      .delete('/api/work-orders/999')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(404);
  });
});

describe('404 handler', () => {
  it('returns 404 for unknown routes', async () => {
    const res = await request(app).get('/api/unknown-route');
    expect(res.status).toBe(404);
  });
});

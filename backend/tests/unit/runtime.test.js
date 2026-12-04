describe('Required runtime configuration', () => {
  const originalSecret = process.env.JWT_SECRET;
  const originalHost = process.env.HOST;

  afterEach(() => {
    if (originalSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = originalSecret;
    }
    if (originalHost === undefined) {
      delete process.env.HOST;
    } else {
      process.env.HOST = originalHost;
    }
    jest.resetModules();
  });

  it('rejects a missing JWT secret without using local .env', () => {
    delete process.env.JWT_SECRET;
    expect(() => require('../../src/config/runtime')).toThrow('JWT_SECRET');
  });

  it('rejects short or whitespace-only JWT secrets', () => {
    for (const secret of ['short', ' '.repeat(40)]) {
      jest.resetModules();
      process.env.JWT_SECRET = secret;
      expect(() => require('../../src/config/runtime')).toThrow('JWT_SECRET');
    }
  });

  it('accepts an explicit secret and defaults to loopback', () => {
    process.env.JWT_SECRET = 'test-only-signing-secret-at-least-32-bytes';
    delete process.env.HOST;
    const config = require('../../src/config/runtime');
    expect(config.jwtSecret).toBe(process.env.JWT_SECRET);
    expect(config.host).toBe('127.0.0.1');
  });

  it('supports an explicitly configured bind address', () => {
    process.env.JWT_SECRET = 'test-only-signing-secret-at-least-32-bytes';
    process.env.HOST = '0.0.0.0';
    expect(require('../../src/config/runtime').host).toBe('0.0.0.0');
  });
});

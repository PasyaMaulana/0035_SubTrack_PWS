const jwt = require('jsonwebtoken');
const { signAccessToken, signRefreshToken, verifyAccessToken, verifyRefreshToken, hashToken } = require('../../src/utils/token');

const user = { id: 7, role: 'USER' };

describe('Unit: utils/token', () => {
  it('access token menyimpan id dan role, serta punya masa berlaku', () => {
    const payload = verifyAccessToken(signAccessToken(user));
    expect(payload).toMatchObject({ sub: '7', role: 'USER' });
    expect(payload.exp).toBeGreaterThan(payload.iat);
  });

  it('access token dan refresh token tidak bisa saling menggantikan', () => {
    expect(() => verifyAccessToken(signRefreshToken(user))).toThrow('invalid signature');
    expect(() => verifyRefreshToken(signAccessToken(user))).toThrow('invalid signature');
  });

  it('token palsu dan kedaluwarsa ditolak', () => {
    const forged = jwt.sign({ sub: '1', role: 'ADMIN' }, 'secret-tebakan');
    expect(() => verifyAccessToken(forged)).toThrow('invalid signature');

    const expired = jwt.sign({ sub: '7' }, process.env.JWT_ACCESS_SECRET, { expiresIn: -1 });
    expect(() => verifyAccessToken(expired)).toThrow('jwt expired');
  });

  it('hashToken konsisten dan tidak menyimpan token asli', () => {
    expect(hashToken('abc')).toBe(hashToken('abc'));
    expect(hashToken('abc')).not.toContain('abc');
  });
});

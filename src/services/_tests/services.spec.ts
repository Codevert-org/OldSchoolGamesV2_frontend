import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchAuth } from '../auth.service';
import { checkPseudoAvailable, fetchStats, fetchUpdateUser } from '../users.service';

const fetchMock = vi.fn();
const respond = (status: number, body: unknown) =>
  fetchMock.mockResolvedValue(new Response(JSON.stringify(body), { status }));

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('VITE_BACKEND_URL', 'http://backend.test');
  localStorage.setItem('accessToken', 'token');
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  fetchMock.mockReset();
  localStorage.clear();
});

describe('fetchAuth', () => {
  it('should log in with JSON', async () => {
    respond(200, { accessToken: 'new' });
    await expect(fetchAuth('login', '{}')).resolves.toEqual({ accessToken: 'new' });
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe('http://backend.test/auth/login');
    expect(options).toMatchObject({ method: 'POST', body: '{}', headers: { 'Content-Type': 'application/json' } });
  });

  it('should register with a form, letting the browser set the headers', async () => {
    respond(201, {});
    const form = new FormData();
    await fetchAuth('register', form);
    expect(fetchMock).toHaveBeenCalledWith(
      'http://backend.test/auth/register',
      { method: 'POST', headers: undefined, body: form },
    );
  });

  it('should refuse a body of the wrong type', async () => {
    await expect(fetchAuth('login', new FormData())).rejects.toThrow('invalid body type');
    await expect(fetchAuth('register', '{}')).rejects.toThrow('invalid body type');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('should pass on the error of the server', async () => {
    respond(401, { message: 'Identifiants invalides' });
    await expect(fetchAuth('login', '{}')).rejects.toMatchObject({ status: 401, message: 'Identifiants invalides' });
  });
});

describe('users service', () => {
  it.each([
    { status: 200, body: { available: true }, expected: true },
    { status: 200, body: { available: false }, expected: false },
    { status: 500, body: {}, expected: false },
  ])('should tell if a pseudo is available: $status $body', async ({ status, body, expected }) => {
    respond(status, body);
    await expect(checkPseudoAvailable('a&b')).resolves.toBe(expected);
    expect(fetchMock).toHaveBeenCalledWith('http://backend.test/users/check-pseudo?pseudo=a%26b');
  });

  it('should read the statistics with the token', async () => {
    respond(200, { global: {} });
    await expect(fetchStats('month')).resolves.toEqual({ global: {} });
    expect(fetchMock).toHaveBeenCalledWith(
      'http://backend.test/users/me/stats?period=month',
      { headers: { Authorization: 'Bearer token' } },
    );
  });

  it('should update the profile with the token', async () => {
    respond(200, { pseudo: 'Alicia' });
    const form = new FormData();
    await expect(fetchUpdateUser(form)).resolves.toEqual({ pseudo: 'Alicia' });
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe('http://backend.test/users/me');
    expect(options).toMatchObject({ method: 'PUT', body: form, headers: { Authorization: 'Bearer token' } });
  });
});

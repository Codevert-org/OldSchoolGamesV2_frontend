import { useContext } from 'react';
import { act, render, screen } from '@testing-library/react';
import socketIOClient from 'socket.io-client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppContext, WsContext } from '../../contexts';
import AppProvider from '../AppProvider';
import WsProvider from '../WsProvider';

const close = vi.hoisted(() => vi.fn());
vi.mock('socket.io-client', () => ({ default: vi.fn(() => ({ close })) }));

const fetchMock = vi.fn();
const ALICE = { id: 1, pseudo: 'Alice', avatarUrl: null };

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.clearAllMocks();
  localStorage.clear();
});

describe('AppProvider', () => {
  const User = () => <p>{useContext(AppContext).appState.user?.pseudo ?? 'nobody'}</p>;
  const renderProvider = () => act(async () => { render(<AppProvider><User /></AppProvider>); });

  it('should not ask for the user without a token', async () => {
    await renderProvider();
    expect(screen.getByText('nobody')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('should restore the session from the saved token', async () => {
    localStorage.setItem('accessToken', 'token');
    fetchMock.mockResolvedValue(new Response(JSON.stringify(ALICE)));
    await renderProvider();
    expect(screen.getByText('Alice')).toBeInTheDocument();
    expect(fetchMock.mock.calls[0][1]).toEqual({ headers: { Authorization: 'Bearer token' } });
    expect(JSON.parse(localStorage.getItem('userInfos')!)).toEqual(ALICE);
  });

  it('should stay logged out when the token is refused', async () => {
    localStorage.setItem('accessToken', 'expired');
    fetchMock.mockResolvedValue(new Response('{}', { status: 401 }));
    await renderProvider();
    expect(screen.getByText('nobody')).toBeInTheDocument();
  });
});

describe('WsProvider', () => {
  const Close = () => <button onClick={useContext(WsContext)?.ioClose}>close</button>;

  it.each([
    { backend: 'http://backend.test', url: 'http://backend.test/events' },
    { backend: '', url: '' },
  ])('should connect to "$url" with the token, then close', ({ backend, url }) => {
    vi.stubEnv('VITE_BACKEND_URL', backend);
    localStorage.setItem('accessToken', 'token');
    render(<WsProvider><Close /></WsProvider>);
    expect(socketIOClient).toHaveBeenCalledWith(url, { transports: ['websocket'], auth: { token: 'token' } });
    act(() => screen.getByRole('button').click());
    expect(close).toHaveBeenCalledOnce();
  });
});

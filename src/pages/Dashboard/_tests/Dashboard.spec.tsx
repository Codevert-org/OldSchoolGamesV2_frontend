import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import type { Socket } from 'socket.io-client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppContext, WsContext } from '../../../contexts';
import { fetchStats } from '../../../services/users.service';
import { Dashboard } from '../Dashboard';

vi.mock('../../../services/users.service', () => ({ fetchStats: vi.fn() }));

const ALICE = { id: 1, pseudo: 'Alice', avatarUrl: null };
const BOB = { id: 2, pseudo: 'Bob', avatarUrl: null };
const EVE = { id: 3, pseudo: 'Eve', avatarUrl: null };
const game = (total: number) => ({ total, wins: total, losses: 0, draws: 0, ratio: 100 });
const STATS = { global: game(3), byGame: { morpion: game(2) } };

const handlers: Record<string, (data?: unknown) => void> = {};
const socket = {
  emit: vi.fn(),
  on: vi.fn((event: string, handler: (data?: unknown) => void) => { handlers[event] = handler; }),
  off: vi.fn(),
};
const receive = (event: string, data?: unknown) => act(() => handlers[event](data));
const players = () => [...document.querySelectorAll('.userItem-pseudo')].map((e) => e.textContent);
const Room = () => <p>{useLocation().state.roomName}</p>;

async function renderDashboard(isConnected = true) {
  const ws = isConnected ? { Socket: socket as unknown as Socket, ioClose: vi.fn() } : null;
  let view!: ReturnType<typeof render>;
  await act(async () => {
    view = render(
      <AppContext.Provider value={{ appState: { accessToken: 'token', user: ALICE }, setAppState: vi.fn() }}>
        <WsContext.Provider value={ws}>
          <MemoryRouter>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/morpion" element={<Room />} />
            </Routes>
          </MemoryRouter>
        </WsContext.Provider>
      </AppContext.Provider>,
    );
  });
  return view;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.mocked(fetchStats).mockResolvedValue(STATS);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('Dashboard — statistics', () => {
  it('should show the statistics by game', async () => {
    await renderDashboard();
    expect(screen.getByText(/^3 parties/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Morpion' }));
    expect(screen.getByText(/^2 parties/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Reversi' }));
    expect(screen.queryByText(/parties/)).not.toBeInTheDocument();
  });

  it('should load the chosen period and hide the statistics on error', async () => {
    await renderDashboard();
    expect(fetchStats).toHaveBeenCalledWith('week');
    vi.mocked(fetchStats).mockRejectedValue(new Error('down'));
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Mois' })); });
    expect(fetchStats).toHaveBeenLastCalledWith('month');
    expect(screen.queryByText(/parties/)).not.toBeInTheDocument();
  });
});

describe('Dashboard — players', () => {
  it('should work without a connection', async () => {
    await renderDashboard(false);
    expect(screen.getByText('Welcome, Alice')).toBeInTheDocument();
  });

  it('should ask for the players once and leave out the user', async () => {
    await renderDashboard();
    receive('userList', [ALICE, BOB]);
    expect(players()).toEqual(['Bob']);
    expect(socket.emit.mock.calls).toEqual([['userList']]);
  });

  it('should follow connections and notify for five seconds', async () => {
    await renderDashboard();
    receive('userList', [BOB]);
    receive('users', { eventType: 'connected', user: EVE });
    expect(players()).toEqual(['Bob', 'Eve']);
    expect(screen.getByText('Eve vient de se connecter')).toBeInTheDocument();

    receive('users', { eventType: 'registered', user: EVE });
    expect(screen.getByText('Eve vient de rejoindre OldSchoolGames !')).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(5000));
    expect(screen.queryByText(/^Eve vient/)).not.toBeInTheDocument();
  });

  it('should remove a disconnected player and tell it', async () => {
    await renderDashboard();
    receive('userList', [BOB, EVE]);
    receive('users', { eventType: 'disconnected', user: 2 });
    expect(players()).toEqual(['Eve']);
    expect(screen.getByText('Bob vient de se déconnecter')).toBeInTheDocument();
    receive('users', { eventType: 'disconnected', user: 99 });
    expect(players()).toEqual(['Eve']);
  });

  it('should stop listening when leaving', async () => {
    const { unmount } = await renderDashboard();
    unmount();
    const listened = new Set(socket.on.mock.calls.map(([event]) => event));
    expect(new Set(socket.off.mock.calls.map(([event]) => event))).toEqual(listened);
  });
});

describe('Dashboard — invitations', () => {
  it.each([
    { eventType: 'created', from: { toId: 2 }, mark: '.invite-sent' },
    { eventType: 'received', from: { fromId: 2 }, mark: '.invite-received' },
  ])('should show an invitation $eventType until it is canceled', async ({ eventType, from, mark }) => {
    await renderDashboard();
    receive('userList', [BOB, EVE]);
    receive('invitation', { eventType, invitationId: 5, ...from });
    expect(document.querySelectorAll(mark)).toHaveLength(1);
    receive('invitation', { eventType: 'canceled', invitationId: 5 });
    expect(document.querySelectorAll(mark)).toHaveLength(0);
    expect(players()).toHaveLength(2);
  });

  it('should open the game once accepted', async () => {
    await renderDashboard();
    receive('invitation', { eventType: 'accepted', game: 'morpion', invitationId: 5 });
    expect(screen.getByText('morpion_5')).toBeInTheDocument();
  });

  it('should stay on the page on errors', async () => {
    await renderDashboard();
    receive('connect');
    receive('disconnect', 'transport close');
    receive('error', 'refused');
    receive('invitation', { eventType: 'error', message: 'refused' });
    expect(screen.getByText('Welcome, Alice')).toBeInTheDocument();
  });
});

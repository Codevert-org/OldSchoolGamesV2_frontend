import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import type { Socket } from 'socket.io-client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppContext, WsContext } from '../../../contexts';
import { Morpion } from '../Morpion/Morpion';
import { Puissance4 } from '../Puissance4/Puissance4';
import { Reversi } from '../Reversi/Reversi';

const ROOM = 'room_1';

function mockSocket() {
  const handlers: Record<string, (data: unknown) => void> = {};
  return {
    emit: vi.fn(),
    on: vi.fn((event: string, handler: (data: unknown) => void) => {
      handlers[event] = handler;
    }),
    off: vi.fn((event: string) => {
      delete handlers[event];
    }),
    receive: (eventType: string, result?: object) =>
      act(() => handlers.game({ eventType, result })),
  };
}

let socket: ReturnType<typeof mockSocket>;

function renderGame(Game: () => React.ReactNode, roomName: string | null = ROOM, isConnected = true) {
  const ws = isConnected ? { Socket: socket as unknown as Socket, ioClose: vi.fn() } : null;
  const user = { id: 1, pseudo: 'Alice', avatarUrl: null };
  return render(
    <AppContext.Provider value={{ appState: { accessToken: '', user }, setAppState: vi.fn() }}>
      <WsContext.Provider value={ws}>
        <MemoryRouter initialEntries={[{ pathname: '/game', state: { roomName } }]}>
          <Routes>
            <Route path="/" element={<p>Dashboard</p>} />
            <Route path="/game" element={<Game />} />
          </Routes>
        </MemoryRouter>
      </WsContext.Provider>
    </AppContext.Provider>,
  );
}

const cell = (id: string) => document.getElementById(id)!;
const turn = () => document.getElementById('game-turn-data')!.textContent;
const isReloadOpen = () => document.querySelector('.reload-handler--open') !== null;
const sent = (eventType: string) =>
  socket.emit.mock.calls.filter(([, data]) => data.eventType === eventType);

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(console, 'log').mockImplementation(() => {});
  socket = mockSocket();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe.each([
  { name: 'Morpion', Game: Morpion, cells: 9, move: { cellName: 'c21' } },
  { name: 'Puissance4', Game: Puissance4, cells: 42, move: { col: '2' } },
  { name: 'Reversi', Game: Reversi, cells: 64, move: { cellName: 'c21' } },
])('$name', ({ Game, cells, move }) => {
  it('should go back to the dashboard without a room', () => {
    renderGame(Game, null);
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(socket.emit).not.toHaveBeenCalled();
  });

  it('should ask for the game and show whose turn it is', () => {
    renderGame(Game);
    expect(document.querySelectorAll('.cells')).toHaveLength(cells);
    expect(socket.emit).toHaveBeenCalledWith('game', { eventType: 'getGameData', roomName: ROOM });

    socket.receive('getGameData', { opponent: 'Bob', turn: 'Bob' });
    expect(turn()).toBe('À Bob de jouer');
    expect(screen.getByText(/Alice.*Bob/)).toBeInTheDocument();
  });

  it('should send the move of the clicked cell', () => {
    renderGame(Game);
    fireEvent.click(cell('c21'));
    expect(socket.emit).toHaveBeenCalledWith('game', { eventType: 'play', roomName: ROOM, ...move });
  });

  it('should show an empty board without a connection', () => {
    renderGame(Game, ROOM, false);
    fireEvent.click(cell('c21'));
    expect(turn()).toBe('');
    expect(socket.emit).not.toHaveBeenCalled();
  });

  it('should keep the current state when the server sends less than expected', () => {
    renderGame(Game);
    socket.receive('getGameData', { turn: 'Bob', cells: {} });
    socket.receive('play', {});
    socket.receive('reload', {});
    expect(turn()).toBe('À Bob de jouer');
    expect(isReloadOpen()).toBe(false);
    expect(screen.getByRole('button', { name: /rejouer/i })).toBeInTheDocument();
  });

  it('should show the error sent by the server', () => {
    renderGame(Game);
    socket.receive('play', { error: 'Pas ton tour' });
    expect(turn()).toBe('Erreur : Pas ton tour');
  });

  it('should show the next turn after a move', () => {
    renderGame(Game);
    socket.receive('play', { cellToDraw: 'c11', token: 'white', turn: 'Alice' });
    expect(cell('c11')).not.toBeEmptyDOMElement();
    expect(turn()).toBe('À Alice de jouer');
    expect(isReloadOpen()).toBe(false);
  });

  it.each([
    { result: { winner: 'Bob' }, message: /^Bob a gagné !$/ },
    { result: { draw: true }, message: /^match nul !$/i },
  ])('should end the game on $result', ({ result, message }) => {
    renderGame(Game);
    socket.receive('play', { result });
    expect(turn()).toMatch(message);
    expect(isReloadOpen()).toBe(true);

    fireEvent.click(cell('c21'));
    expect(sent('play')).toHaveLength(0);
  });

  it('should start again once both players asked for it', () => {
    renderGame(Game);
    socket.receive('getGameData', { opponent: 'Bob', turn: 'Bob' });
    socket.receive('play', { cellToDraw: 'c11', token: 'white', result: { winner: 'Bob' } });

    fireEvent.click(screen.getByRole('button', { name: /rejouer/i }));
    expect(sent('reload')).toEqual([['game', { eventType: 'reload', roomName: ROOM }]]);

    socket.receive('reload', { requestedBy: ['Bob'] });
    expect(screen.getByText(/✅ Bob/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /rejouer/i })).toBeInTheDocument();

    socket.receive('reload', { requestedBy: ['Bob', 'Alice'] });
    expect(screen.queryByRole('button', { name: /rejouer/i })).not.toBeInTheDocument();

    socket.receive('reload', { ready: true, turn: 'Alice' });
    expect(turn()).toBe('À Alice de jouer');
    expect(cell('c11')).toBeEmptyDOMElement();
    expect(isReloadOpen()).toBe(false);

    fireEvent.click(cell('c21'));
    expect(sent('play')).toHaveLength(1);
  });

  it('should go back to the dashboard when the opponent leaves', () => {
    renderGame(Game);
    socket.receive('leave');
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
  });

  it('should leave the game with the quit button', () => {
    renderGame(Game);
    fireEvent.click(screen.getByRole('button', { name: /quitter la partie/i }));
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(sent('leave')).toEqual([['game', { eventType: 'leave', roomName: ROOM }]]);
    expect(socket.off).toHaveBeenCalledWith('game');
  });

  // Unmounting the page forfeits the game: a move must never cause it
  it('should join only once and never leave while playing', () => {
    renderGame(Game);
    socket.receive('getGameData', { opponent: 'Bob', turn: 'Bob' });
    socket.receive('play', { cellToDraw: 'c11', token: 'white', turn: 'Alice' });
    socket.receive('play', { result: { winner: 'Bob' } });
    socket.receive('reload', { ready: true, turn: 'Alice' });
    expect(sent('getGameData')).toHaveLength(1);
    expect(sent('leave')).toHaveLength(0);
  });
});

describe('tokens', () => {
  const color = (id: string) => cell(id).querySelector('circle')?.getAttribute('fill');

  it('should write the Morpion token in the cell', () => {
    renderGame(Morpion);
    socket.receive('play', { cellToDraw: 'c22', token: 'X', turn: 'Bob' });
    expect(cell('c22')).toHaveTextContent('X');
  });

  it('should drop the Puissance4 token down to its cell', () => {
    renderGame(Puissance4);
    socket.receive('play', { cellToDraw: 'c13', token: 'red', turn: 'Bob' });
    const svg = cell('c13').querySelector('svg')!;
    expect(color('c13')).toBe('red');
    expect(svg.style.transform).toBe('translate3d(0, -350px, 0)');

    act(() => vi.advanceTimersByTime(1000));
    expect(svg.style.transform).toMatch(/^translate3d\(0(px)?, 0px, 0(px)?\)$/);
  });

  it('should show the Reversi tokens already on the board', () => {
    renderGame(Reversi);
    socket.receive('getGameData', {
      opponent: 'Bob',
      turn: 'Bob',
      cells: { c44: 'white', c45: 'black', c11: false },
    });
    expect(color('c44')).toBe('white');
    expect(color('c45')).toBe('black');
    expect(cell('c11')).toBeEmptyDOMElement();
  });

  it('should flip the captured Reversi tokens', () => {
    renderGame(Reversi);
    socket.receive('getGameData', { opponent: 'Bob', turn: 'Bob', cells: { c44: 'white' } });
    socket.receive('play', { cellToDraw: 'c43', token: 'black', flippedCells: ['c44', 'c46'], turn: 'Alice' });
    expect(color('c43')).toBe('black');
    expect(color('c46')).toBe('black');
    expect(cell('c44').querySelector('ellipse')).toHaveAttribute('fill', 'white');

    act(() => vi.advanceTimersByTime(600));
    expect(color('c44')).toBe('black');
  });

  it('should flip a Reversi token back', () => {
    renderGame(Reversi);
    socket.receive('play', { cellToDraw: 'c43', token: 'black', turn: 'Bob' });
    socket.receive('play', { cellToDraw: 'c42', token: 'white', flippedCells: ['c43'], turn: 'Alice' });
    expect(cell('c43').querySelector('ellipse')).toHaveAttribute('fill', 'black');
    act(() => vi.advanceTimersByTime(600));
    expect(color('c43')).toBe('white');
  });

  it('should tell when a Reversi player cannot play', () => {
    renderGame(Reversi);
    socket.receive('play', { pass: 'Bob', turn: 'Alice' });
    expect(turn()).toBe('Bob ne peut pas jouer — Alice rejoue');
  });
});

import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppContext } from '../../../contexts';
import type { Appstate } from '../../../contexts/appContext';
import { Header } from '../Header';

const setAppState = vi.fn();

function renderHeader(user: Appstate['user'], ioClose?: () => void) {
  return render(
    <MemoryRouter>
      <AppContext.Provider value={{ appState: { accessToken: 'token', user }, setAppState }}>
        <Header ioClose={ioClose} />
      </AppContext.Provider>
    </MemoryRouter>,
  );
}

const ALICE = { id: 1, pseudo: 'Alice', avatarUrl: 'alice.png' };
const menu = () => document.querySelector('.logthumb')!;
const openMenu = () => fireEvent.click(document.querySelector('.logLabel')!);

describe('Header', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should only show the title when logged out', () => {
    renderHeader(null);
    expect(screen.getByRole('link', { name: 'OldSchoolGames' })).toBeInTheDocument();
    expect(menu()).toBeNull();
  });

  it('should show the avatar only when there is one', () => {
    const { unmount } = renderHeader(ALICE);
    expect(document.querySelector('.logAvatar')).toHaveAttribute('src', expect.stringContaining('alice.png'));
    unmount();
    renderHeader({ ...ALICE, avatarUrl: null });
    expect(document.querySelector('.logAvatar')).toBeNull();
  });

  it('should close the menu from its button, a link or a click outside', () => {
    renderHeader(ALICE);
    openMenu();
    expect(menu()).toHaveClass('expanded');
    openMenu();
    expect(menu()).not.toHaveClass('expanded');

    openMenu();
    fireEvent.click(screen.getByRole('link', { name: 'Profile' }));
    expect(menu()).not.toHaveClass('expanded');

    openMenu();
    fireEvent.click(document.querySelector('.logMenu')!);
    expect(menu()).toHaveClass('expanded');
    fireEvent.click(document.body);
    expect(menu()).not.toHaveClass('expanded');
  });

  it('should stop listening to clicks once removed', () => {
    const added = vi.spyOn(document, 'addEventListener');
    const removed = vi.spyOn(document, 'removeEventListener');
    const clicks = (spy: { mock: { calls: unknown[][] } }) =>
      spy.mock.calls.filter(([type, listener]) => type === 'click' && (listener as () => void).name === 'closeOnOutsideClick');
    const { unmount } = renderHeader(ALICE);
    unmount();
    expect(clicks(added)).toHaveLength(1);
    expect(clicks(removed)).toEqual(clicks(added));
  });

  it.each([true, false])('should log out (connected in real time: %s)', (isConnected) => {
    const ioClose = vi.fn();
    localStorage.setItem('accessToken', 'token');
    renderHeader(ALICE, isConnected ? ioClose : undefined);
    fireEvent.click(screen.getByRole('button', { name: 'Déconnexion' }));
    expect(localStorage.getItem('accessToken')).toBeNull();
    expect(setAppState).toHaveBeenCalledWith({ accessToken: '', user: null });
    expect(ioClose).toHaveBeenCalledTimes(isConnected ? 1 : 0);
  });
});

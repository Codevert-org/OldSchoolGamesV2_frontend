import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { Socket } from 'socket.io-client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { WsContext } from '../../../contexts';
import type { IUser } from '../../../interfaces/events/IUsers';
import { UserItem } from '../UserItem';

const emit = vi.fn();
const BOB: IUser = { id: 2, pseudo: 'Bob', avatarUrl: null };

function openMenu(user: IUser, isConnected = true) {
  const value = isConnected ? { Socket: { emit } as unknown as Socket, ioClose: vi.fn() } : null;
  render(
    <WsContext.Provider value={value}>
      <UserItem user={user} />
    </WsContext.Provider>,
  );
  fireEvent.click(screen.getByRole('button', { name: /bob/i }));
}

const choose = (name: string) => fireEvent.click(screen.getByRole('menuitem', { name }));
const expectClosed = () => waitFor(() => expect(screen.queryByRole('menuitem')).not.toBeInTheDocument());

describe('UserItem', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  it.each([
    { avatarUrl: null, src: '/defaultavatar.webp' },
    { avatarUrl: 'bob.png', src: '/assets/user_avatars/bob.png' },
  ])('should show the avatar $src', ({ avatarUrl, src }) => {
    openMenu({ ...BOB, avatarUrl });
    expect(document.querySelector('.userItem-avatar')).toHaveAttribute('src', expect.stringContaining(src));
  });

  it.each([
    { label: 'Morpion', game: 'morpion' },
    { label: 'Puissance 4', game: 'puissance4' },
    { label: 'Reversi', game: 'reversi' },
  ])('should invite to play $label', async ({ label, game }) => {
    openMenu(BOB);
    choose(label);
    expect(emit).toHaveBeenCalledWith('invitation', { eventType: 'sent', toId: 2, game });
    await expectClosed();
  });

  it.each([
    { invite: 'to' as const, label: '❌ Annuler', eventType: 'canceled' },
    { invite: 'from' as const, label: '❌ Refuser', eventType: 'canceled' },
    { invite: 'from' as const, label: '✅ Accepter', eventType: 'accepted' },
  ])('should send $eventType with "$label"', async ({ invite, label, eventType }) => {
    openMenu({ ...BOB, invite, invitationId: 5 });
    choose(label);
    expect(emit).toHaveBeenCalledWith('invitation', { eventType, invitationId: 5 });
    await expectClosed();
  });

  it.each([
    { invite: undefined, label: 'Morpion' },
    { invite: 'to' as const, label: '❌ Annuler' },
    { invite: 'from' as const, label: '✅ Accepter' },
  ])('should send nothing while disconnected ($label)', async ({ invite, label }) => {
    openMenu({ ...BOB, invite, invitationId: 5 }, false);
    choose(label);
    expect(emit).not.toHaveBeenCalled();
    await expectClosed();
  });

  it.each([undefined, 'to' as const, 'from' as const])('should close the menu without choosing (%s)', async (invite) => {
    openMenu({ ...BOB, invite, invitationId: 5 });
    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' });
    await expectClosed();
    expect(emit).not.toHaveBeenCalled();
  });
});

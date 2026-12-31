import { useMemo, useState } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppContext } from '../../../contexts';
import type { Appstate } from '../../../contexts/appContext';
import { checkPseudoAvailable, fetchUpdateUser } from '../../../services/users.service';
import { Profile } from '../Profile';

vi.mock('../../../services/users.service', () => ({
  checkPseudoAvailable: vi.fn(),
  fetchUpdateUser: vi.fn(),
}));

vi.mock('../../../components/CropperModal/CropperModal', () => ({
  CropperModal: ({ showModal, setImage }: { showModal: boolean; setImage: (image: string) => void }) =>
    showModal && <button onClick={() => setImage('data:image/png;base64,AAAA')}>crop</button>,
}));

const PASSWORD = 'Abcdef1!';

function ProfileWithUser() {
  const [appState, setAppState] = useState<Appstate>({
    accessToken: 'token',
    user: { id: 1, pseudo: 'Alice', avatarUrl: 'old.png' },
  });
  const value = useMemo(() => ({ appState, setAppState }), [appState]);
  return (
    <AppContext.Provider value={value}>
      <Profile />
    </AppContext.Provider>
  );
}

const submitButton = () => screen.getByRole('button', { name: /valider/i });
const wrapperOf = (label: RegExp) => screen.getByLabelText(label).closest('.field-wrapper');
const sentForm = () => Object.fromEntries(vi.mocked(fetchUpdateUser).mock.calls[0][0]);
const type = (label: RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

const passwordCheckbox = () => screen.getByLabelText(/changement de mot de passe/i);
const openPasswordSection = () => fireEvent.click(passwordCheckbox());
function fillPasswords() {
  type(/mot de passe actuel/i, 'Old1234!');
  type(/nouveau mot de passe/i, PASSWORD);
  type(/confirmez/i, PASSWORD);
}

describe('Profile', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(checkPseudoAvailable).mockResolvedValue(true);
    vi.mocked(fetchUpdateUser).mockResolvedValue({ id: 1, pseudo: 'Alicia', avatarUrl: 'new.png' });
    render(<ProfileWithUser />);
  });

  it('should show the current pseudo and avatar', () => {
    expect(screen.getByLabelText(/pseudo/i)).toHaveValue('Alice');
    expect(screen.getByAltText('actual avatar')).toHaveAttribute('src', expect.stringContaining('old.png'));
    expect(submitButton()).toBeEnabled();
  });

  it('should save an available pseudo without sending the passwords', async () => {
    type(/pseudo/i, 'Alicia');
    expect(submitButton()).toBeDisabled();
    await waitFor(() => expect(submitButton()).toBeEnabled(), { timeout: 3000 });
    expect(wrapperOf(/pseudo/i)).toHaveClass('field-valid');

    fireEvent.click(submitButton());
    await waitFor(() =>
      expect(screen.getByAltText('actual avatar')).toHaveAttribute('src', expect.stringContaining('new.png')),
    );
    expect(sentForm()).toEqual({ pseudo: 'Alicia' });
    expect(wrapperOf(/pseudo/i)).not.toHaveClass('field-valid');
  });

  it('should refuse a pseudo already taken, but not the current one', async () => {
    vi.mocked(checkPseudoAvailable).mockResolvedValue(false);
    type(/pseudo/i, 'Bob');
    expect(await screen.findByText('Pseudo déjà utilisé', {}, { timeout: 3000 })).toBeInTheDocument();
    expect(wrapperOf(/pseudo/i)).toHaveClass('field-error');
    expect(submitButton()).toBeDisabled();

    type(/pseudo/i, 'Alice');
    expect(wrapperOf(/pseudo/i)).not.toHaveClass('field-error');
    expect(submitButton()).toBeEnabled();
  });

  it('should refuse a one-letter pseudo without asking the server', () => {
    type(/pseudo/i, 'A');
    expect(submitButton()).toBeDisabled();
    expect(checkPseudoAvailable).not.toHaveBeenCalled();
  });

  it('should send the new password once it is valid and confirmed', async () => {
    fireEvent.click(screen.getByLabelText(/changement de mot de passe/i));
    type(/mot de passe actuel/i, 'Old1234!');
    type(/nouveau mot de passe/i, 'abc');
    fireEvent.blur(screen.getByLabelText(/nouveau mot de passe/i));
    expect(wrapperOf(/nouveau mot de passe/i)).toHaveClass('field-error');
    expect(screen.getByText(/Lowercase/)).toHaveClass('criterion-ok');
    expect(screen.getByText(/Uppercase/)).toHaveClass('criterion-ko');

    type(/nouveau mot de passe/i, PASSWORD);
    type(/confirmez/i, 'other');
    expect(screen.getByText(/ne correspondent pas/)).toBeInTheDocument();
    expect(submitButton()).toBeDisabled();
    type(/confirmez/i, PASSWORD);
    expect(screen.getByText(/✓ Les mots de passe correspondent/)).toBeInTheDocument();

    fireEvent.click(submitButton());
    await waitFor(() => expect(screen.getByLabelText(/nouveau mot de passe/i)).toHaveValue(''));
    expect(sentForm()).toEqual({
      pseudo: 'Alice',
      oldPassword: 'Old1234!',
      newPassword: PASSWORD,
      newPasswordConfirm: PASSWORD,
    });
  });

  it('should send the cropped avatar', async () => {
    fireEvent.click(screen.getByRole('button', { name: /avatar/i }));
    fireEvent.click(screen.getByRole('button', { name: 'crop' }));
    expect(screen.getByAltText('new avatar')).toBeInTheDocument();

    fireEvent.click(submitButton());
    await waitFor(() => expect(screen.queryByAltText('new avatar')).not.toBeInTheDocument());
    const avatar = sentForm().avatar as File;
    expect(avatar.name).toBe('avatar.png');
    expect(avatar.type).toBe('image/png');
  });

  it('should close the password section once saved', async () => {
    vi.mocked(fetchUpdateUser).mockResolvedValue({ id: 1, pseudo: 'Alice', avatarUrl: 'old.png' });
    openPasswordSection();
    fillPasswords();
    fireEvent.click(submitButton());
    await waitFor(() => expect(passwordCheckbox()).not.toBeChecked());
    expect(document.querySelector('form')).not.toHaveClass('expanded');
    expect(screen.getByLabelText(/mot de passe actuel/i)).toHaveValue('');

    fireEvent.click(submitButton());
    await waitFor(() => expect(fetchUpdateUser).toHaveBeenCalledTimes(2));
    expect(Object.fromEntries(vi.mocked(fetchUpdateUser).mock.calls[1][0])).not.toHaveProperty('oldPassword');
  });

  it('should show why the server refused and keep the changes', async () => {
    vi.mocked(fetchUpdateUser).mockRejectedValueOnce({ message: "L'ancien mot de passe est incorrect" });
    fireEvent.click(screen.getByRole('button', { name: /avatar/i }));
    fireEvent.click(screen.getByRole('button', { name: 'crop' }));
    openPasswordSection();
    fillPasswords();
    fireEvent.click(submitButton());

    expect(await screen.findByText("L'ancien mot de passe est incorrect")).toBeInTheDocument();
    expect(screen.getByAltText('new avatar')).toBeInTheDocument();
    expect(screen.getByAltText('actual avatar')).toHaveAttribute('src', expect.stringContaining('old.png'));
    expect(passwordCheckbox()).toBeChecked();
    expect(screen.getByLabelText(/nouveau mot de passe/i)).toHaveValue(PASSWORD);

    fireEvent.click(submitButton());
    await waitFor(() => expect(screen.queryByText("L'ancien mot de passe est incorrect")).not.toBeInTheDocument());
  });
});

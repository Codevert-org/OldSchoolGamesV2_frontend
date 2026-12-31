import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LoginForm } from '../LoginForm';
import { AppContext } from '../../../contexts';
import type { Appstate } from '../../../contexts/appContext';
import type { Dispatch, SetStateAction } from 'react';
import { fetchAuth } from '../../../services/auth.service';
import { checkPseudoAvailable } from '../../../services/users.service';

vi.mock('../../../services/users.service', () => ({
  checkPseudoAvailable: vi.fn().mockResolvedValue(true),
}));

vi.mock('../../../services/auth.service', () => ({
  fetchAuth: vi.fn(),
}));

vi.mock('../../CropperModal/CropperModal', () => ({
  CropperModal: ({ showModal, setImage }: { showModal: boolean; setImage: (image: string) => void }) =>
    showModal && <button onClick={() => setImage('data:image/jpeg;base64,AAAA')}>crop</button>,
}));

const mockSetAppState = vi.fn();
const appContextValue = {
  appState: { accessToken: '', user: null } as Appstate,
  setAppState: mockSetAppState as Dispatch<SetStateAction<Appstate>>,
};

function renderLoginForm() {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <AppContext.Provider value={appContextValue}>
        <Routes>
          <Route path="/" element={<p>Dashboard</p>} />
          <Route path="/login" element={<LoginForm />} />
        </Routes>
      </AppContext.Provider>
    </MemoryRouter>
  );
}

function switchToRegister() {
  const switchBtn = screen.getByRole('button', { name: /register/i });
  fireEvent.click(switchBtn);
}

describe('LoginForm — login mode', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('submit button is disabled when email is empty', () => {
    renderLoginForm();
    const submitBtn = screen.getByRole('button', { name: /submit/i });
    expect(submitBtn).toBeDisabled();
  });

  it('submit button is disabled when email is invalid', async () => {
    renderLoginForm();
    const emailInput = screen.getByLabelText(/email/i);
    fireEvent.change(emailInput, { target: { value: 'notanemail' } });
    fireEvent.blur(emailInput);
    await waitFor(() => {
      const submitBtn = screen.getByRole('button', { name: /submit/i });
      expect(submitBtn).toBeDisabled();
    });
  });

  it('submit button is enabled when email is valid', async () => {
    renderLoginForm();
    const emailInput = screen.getByLabelText(/email/i);
    fireEvent.change(emailInput, { target: { value: 'user@example.com' } });
    fireEvent.blur(emailInput);
    await waitFor(() => {
      const submitBtn = screen.getByRole('button', { name: /submit/i });
      expect(submitBtn).not.toBeDisabled();
    });
  });

  it('shows error message on email blur when format invalid', async () => {
    renderLoginForm();
    const emailInput = screen.getByLabelText(/email/i);
    fireEvent.change(emailInput, { target: { value: 'bad-email' } });
    fireEvent.blur(emailInput);
    await waitFor(() => {
      expect(screen.getByText(/format email invalide/i)).toBeTruthy();
    });
  });

  it('email state resets when switching modes', async () => {
    renderLoginForm();
    const emailInput = screen.getByLabelText(/email/i);
    fireEvent.change(emailInput, { target: { value: 'bad-email' } });
    fireEvent.blur(emailInput);
    await waitFor(() => {
      expect(screen.getByText(/format email invalide/i)).toBeTruthy();
    });
    const switchBtn = screen.getByRole('button', { name: /register/i });
    fireEvent.click(switchBtn);
    await waitFor(() => {
      expect(screen.queryByText(/format email invalide/i)).toBeNull();
    });
  });
});

describe('LoginForm — register mode', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('form has noValidate attribute', () => {
    renderLoginForm();
    const form = document.querySelector('form');
    expect(form).not.toBeNull();
    expect(form!.hasAttribute('novalidate')).toBe(true);
  });

  it('submit button is disabled when register form is empty', () => {
    renderLoginForm();
    switchToRegister();
    const submitBtn = screen.getByRole('button', { name: /submit/i });
    expect(submitBtn).toBeDisabled();
  });

  it('password criteria checklist appears when typing in password field', async () => {
    renderLoginForm();
    switchToRegister();
    const passwordInput = screen.getByLabelText(/password/i);
    fireEvent.change(passwordInput, { target: { value: 'Ab1!' } });
    await waitFor(() => {
      expect(screen.getByText(/8.16 characters/i)).toBeTruthy();
    });
  });

  it('satisfied password criterion shows [x]', async () => {
    renderLoginForm();
    switchToRegister();
    const passwordInput = screen.getByLabelText(/password/i);
    fireEvent.change(passwordInput, { target: { value: 'Abcdef1!' } });
    await waitFor(() => {
      const items = screen.getAllByText(/\[x\]/);
      expect(items.length).toBeGreaterThan(0);
    });
  });

  it('shows error message on passwordConfirm blur when mismatch', async () => {
    renderLoginForm();
    switchToRegister();
    const passwordInput = screen.getByLabelText(/password/i);
    fireEvent.change(passwordInput, { target: { value: 'Abcdef1!' } });
    const confirmInput = screen.getByLabelText(/confirm/i);
    fireEvent.change(confirmInput, { target: { value: 'different' } });
    fireEvent.blur(confirmInput);
    await waitFor(() => {
      expect(screen.getByText(/les mots de passe ne correspondent pas/i)).toBeTruthy();
    });
  });
});

const PASSWORD = 'Abcdef1!';
const AUTH = { accessToken: 'token', user: { id: 1, pseudo: 'Alice', avatarUrl: null } };
const submitButton = () => screen.getByRole('button', { name: /submit/i });
const wrapperOf = (label: RegExp) => screen.getByLabelText(label).closest('.field-wrapper');

function fill(label: RegExp, value: string) {
  const input = screen.getByLabelText(label);
  fireEvent.change(input, { target: { value } });
  fireEvent.blur(input);
}

describe('LoginForm — submit', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    vi.mocked(checkPseudoAvailable).mockResolvedValue(true);
    vi.mocked(fetchAuth).mockResolvedValue(AUTH);
  });

  async function fillRegisterForm() {
    renderLoginForm();
    switchToRegister();
    fill(/pseudo/i, 'Alice');
    fill(/email/i, 'alice@example.com');
    fill(/password/i, PASSWORD);
    fill(/confirm/i, PASSWORD);
    await waitFor(() => expect(submitButton()).toBeEnabled(), { timeout: 3000 });
  }

  it('should log in, keep the session and open the dashboard', async () => {
    renderLoginForm();
    fill(/email/i, 'alice@example.com');
    fireEvent.change(screen.getByLabelText(/password/i), { target: { value: PASSWORD } });
    fireEvent.click(submitButton());

    expect(await screen.findByText('Dashboard')).toBeInTheDocument();
    const body = JSON.stringify({ email: 'alice@example.com', password: PASSWORD });
    expect(fetchAuth).toHaveBeenCalledWith('login', body);
    expect(localStorage.getItem('accessToken')).toBe('token');
    expect(mockSetAppState).toHaveBeenCalledWith(AUTH);
  });

  it('should show the error sent by the server', async () => {
    vi.mocked(fetchAuth).mockRejectedValue({ message: 'Identifiants invalides' });
    renderLoginForm();
    fill(/email/i, 'alice@example.com');
    fireEvent.click(submitButton());
    expect(await screen.findByText('Identifiants invalides')).toBeInTheDocument();
    expect(localStorage.getItem('accessToken')).toBeNull();
  });

  it('should register without an avatar', async () => {
    await fillRegisterForm();
    for (const label of [/pseudo/i, /email/i, /password/i, /confirm/i]) {
      expect(wrapperOf(label)).toHaveClass('field-valid');
    }
    fireEvent.click(submitButton());

    expect(await screen.findByText('Dashboard')).toBeInTheDocument();
    const [endpoint, body] = vi.mocked(fetchAuth).mock.calls[0];
    expect(endpoint).toBe('register');
    expect(Object.fromEntries(body as FormData)).toEqual({
      pseudo: 'Alice',
      email: 'alice@example.com',
      password: PASSWORD,
      passwordConfirm: PASSWORD,
    });
  });

  it('should send the cropped avatar and show the warning of the server', async () => {
    vi.mocked(fetchAuth).mockResolvedValue({ ...AUTH, avatarMessage: 'Avatar refusé' });
    await fillRegisterForm();
    fireEvent.click(screen.getByRole('button', { name: /avatar/i }));
    fireEvent.click(screen.getByRole('button', { name: 'crop' }));
    expect(screen.getByAltText('Cropped profile')).toBeInTheDocument();
    fireEvent.click(submitButton());

    expect(await screen.findByText('Avatar refusé')).toBeInTheDocument();
    const avatar = (vi.mocked(fetchAuth).mock.calls[0][1] as FormData).get('avatar') as File;
    expect(avatar.name).toBe('avatar.jpg');
    expect(avatar.type).toBe('image/jpeg');

    fireEvent.click(screen.getByRole('button', { name: /continue/i }));
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
  });
});

describe('LoginForm — field feedback', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    renderLoginForm();
    switchToRegister();
  });

  it('should report a pseudo already taken until it changes', async () => {
    vi.mocked(checkPseudoAvailable).mockResolvedValue(false);
    fill(/pseudo/i, 'Bob');
    const message = await screen.findByText('Pseudo déjà utilisé', {}, { timeout: 3000 });
    expect(wrapperOf(/pseudo/i)).toHaveClass('field-error');
    fireEvent(message, new Event('webkitAnimationEnd', { bubbles: true }));
    expect(message).toHaveTextContent('Pseudo déjà utilisé');

    fill(/pseudo/i, '');
    expect(wrapperOf(/pseudo/i)).not.toHaveClass('field-error');
    expect(message).toHaveClass('error-message--exit');
    // jsdom has no AnimationEvent: React then listens to the prefixed event
    fireEvent(message, new Event('webkitAnimationEnd', { bubbles: true }));
    expect(screen.queryByText('Pseudo déjà utilisé')).not.toBeInTheDocument();
  });

  it('should accept the email once corrected', () => {
    fill(/email/i, 'bad');
    expect(wrapperOf(/email/i)).toHaveClass('field-error');
    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'still bad' } });
    expect(wrapperOf(/email/i)).not.toHaveClass('field-error');
    fill(/email/i, 'alice@example.com');
    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'bob@example.com' } });
    expect(wrapperOf(/email/i)).toHaveClass('field-valid');
  });

  it('should mark the unmet password criteria once the field is left', () => {
    fireEvent.change(screen.getByLabelText(/password/i), { target: { value: 'abc' } });
    expect(screen.getByText(/Lowercase/)).toHaveClass('criterion-ok');
    expect(screen.getByText(/Uppercase/)).toHaveClass('criterion-neutral');
    fireEvent.blur(screen.getByLabelText(/password/i));
    expect(screen.getByText(/Uppercase/)).toHaveClass('criterion-ko');
    expect(wrapperOf(/password/i)).toHaveClass('field-error');
  });

  it('should clear the confirmation error when typing again', () => {
    fill(/password/i, PASSWORD);
    fill(/confirm/i, 'other');
    expect(wrapperOf(/confirm/i)).toHaveClass('field-error');
    fireEvent.change(screen.getByLabelText(/confirm/i), { target: { value: PASSWORD } });
    expect(wrapperOf(/confirm/i)).not.toHaveClass('field-error');
  });
});

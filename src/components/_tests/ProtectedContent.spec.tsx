import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AppContext } from '../../contexts';
import { ProtectedContent } from '../ProtectedContent';

describe('ProtectedContent', () => {
  it.each([
    { accessToken: 'token', shown: 'Secret' },
    { accessToken: '', shown: 'Login' },
  ])('should show $shown with the token "$accessToken"', ({ accessToken, shown }) => {
    render(
      <MemoryRouter>
        <AppContext.Provider value={{ appState: { accessToken, user: null }, setAppState: vi.fn() }}>
          <Routes>
            <Route path="/" element={<ProtectedContent>Secret</ProtectedContent>} />
            <Route path="/login" element="Login" />
          </Routes>
        </AppContext.Provider>
      </MemoryRouter>,
    );
    expect(screen.getByText(shown)).toBeInTheDocument();
  });
});

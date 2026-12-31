import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import type { Socket } from 'socket.io-client';
import { describe, expect, it, vi } from 'vitest';
import { WsContext } from '../../../contexts';
import { Login } from '../../Login/Login';
import { Home } from '../Home';

describe('Home', () => {
  it('should show the page and close the connection when leaving', () => {
    const ioClose = vi.fn();
    const { unmount } = render(
      <WsContext.Provider value={{ Socket: {} as Socket, ioClose }}>
        <MemoryRouter>
          <Routes>
            <Route path="/" element={<Home />}>
              <Route index element="Page" />
            </Route>
          </Routes>
        </MemoryRouter>
      </WsContext.Provider>,
    );
    expect(screen.getByText('Page')).toBeInTheDocument();
    expect(ioClose).not.toHaveBeenCalled();
    unmount();
    expect(ioClose).toHaveBeenCalledOnce();
  });
});

describe('Login', () => {
  it('should show the title and the form', () => {
    render(<MemoryRouter><Login /></MemoryRouter>);
    expect(screen.getByRole('heading', { name: 'OldSchoolGames' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Submit' })).toBeInTheDocument();
  });
});

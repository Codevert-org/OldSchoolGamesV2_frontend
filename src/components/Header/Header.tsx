import { useContext, useEffect, useRef } from 'react';
import './Header.css'
import { Link } from "react-router-dom";
import { AppContext } from '../../contexts';
import { Box } from '../Box/Box';

type HeaderProps = Readonly<{ ioClose?: () => void }>;

export function Header({ ioClose }: HeaderProps) {
  const menu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const closeOnOutsideClick = (e: MouseEvent) => {
      if (!menu.current?.contains(e.target as Node)) menu.current?.classList.remove('expanded');
    };
    document.addEventListener('click', closeOnOutsideClick);
    return () => document.removeEventListener('click', closeOnOutsideClick);
  }, []);

  const appContext = useContext(AppContext);
  const logOut = () => {
    localStorage.clear();
    appContext.setAppState({accessToken: '', user: null});
    if(ioClose) {
      ioClose();
    }
  }

  const collapseMenu = () => menu.current?.classList.remove('expanded');
  const toggleMenu = () => menu.current?.classList.toggle('expanded');

  return (
    <header>
      <h1><Link to='/'>OldSchoolGames</Link></h1>
      {appContext.appState.user &&
        <div className='logthumb' ref={menu}>
          <div className="logbar">
            <button type="button" className="logLabel" onClick={toggleMenu}>
              {appContext.appState.user.avatarUrl &&
                <img className="logAvatar" alt="" src={`${import.meta.env.VITE_BACKEND_URL}/assets/user_avatars/${appContext.appState.user.avatarUrl}`} />
              }
              <span>{appContext.appState.user.pseudo}</span>
            </button>
            <button type="button" className="logout-btn" onClick={logOut}>
              <img src="/turn-off.png" alt="logout" />
            </button>
          </div>
          <Box className="logMenu">
            <div className="menuItem logMenu-mobile-only">
              <span>{appContext.appState.user.pseudo}</span>
            </div>
            <div className="menuItem">
              <Link to='/profile' onClick={collapseMenu}>
                Profile
              </Link>
            </div>
            <button type="button" className="menuItem" onClick={logOut}>
              Déconnexion
            </button>
          </Box>
        </div>
      }
      
    </header>
  )
}
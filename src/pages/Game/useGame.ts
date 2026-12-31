import { useContext, useEffect, useEffectEvent, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { WsContext } from '../../contexts';
import type { IGameEventData } from '../../interfaces/events/IGame';

type GameEventResult = IGameEventData['result'];
type Move = { cellName: string } | { col: string };
type BoardHandlers = {
  onMove: (cellId: string, token: string, flippedCells: string[]) => void;
  onReset: () => void;
  // Partie en cours retrouvée après reconnexion
  onLoad?: (cells: Record<string, string | false>) => void;
};

function getStatus({ pass, turn, result }: GameEventResult) {
  if (pass) return `${pass} ne peut pas jouer — ${turn} rejoue`;
  if (turn) return `À ${turn} de jouer`;
  if (result?.winner) return `${result.winner} a gagné !`;
  if (result?.draw) return 'Match nul !';
  return null;
}

/** Échanges d'une partie avec le serveur, communs à tous les jeux. */
export function useGame({ onMove, onReset, onLoad }: BoardHandlers) {
  const socket = useContext(WsContext)?.Socket;
  const navigate = useNavigate();
  const roomName: string | null = useLocation().state?.roomName;
  const [opponent, setOpponent] = useState<string | null>(null);
  const [gameEnded, setGameEnded] = useState(false);
  const [reloadRequestedBy, setReloadRequestedBy] = useState<string[]>([]);
  const [status, setStatus] = useState('');

  const showStatus = (result: GameEventResult) =>
    setStatus((previous) => getStatus(result) ?? previous);

  const handleGameData = (result: GameEventResult) => {
    setOpponent(result.opponent ?? null);
    showStatus(result);
    if (result.cells) onLoad?.(result.cells);
  };

  const handlePlay = (result: GameEventResult) => {
    if (result.cellToDraw && result.token) {
      onMove(result.cellToDraw, result.token, result.flippedCells ?? []);
    }
    showStatus(result);
    if (result.result?.winner || result.result?.draw) setGameEnded(true);
  };

  const handleReload = (result: GameEventResult) => {
    if (!result.ready) {
      setReloadRequestedBy(result.requestedBy ?? []);
      return;
    }
    onReset();
    showStatus(result);
    setReloadRequestedBy([]);
    setGameEnded(false);
  };

  // useEffectEvent : relancer l'effet ci-dessous vaudrait abandon de la partie
  const handleGameEvent = useEffectEvent(({ eventType, result }: IGameEventData) => {
    if (result?.error) {
      setStatus(`Erreur : ${result.error}`);
      return;
    }
    if (eventType === 'getGameData') handleGameData(result);
    if (eventType === 'play') handlePlay(result);
    if (eventType === 'reload') handleReload(result);
    if (eventType === 'leave') navigate('/');
  });

  useEffect(() => {
    if (!roomName) {
      navigate('/');
      return;
    }
    if (!socket) return;
    socket.emit('game', { eventType: 'getGameData', roomName });
    socket.on('game', (data: IGameEventData) => handleGameEvent(data));
    return () => {
      socket.emit('game', { eventType: 'leave', roomName });
      socket.off('game');
    };
  }, [socket, roomName, navigate]);

  return {
    status,
    opponent,
    gameEnded,
    reloadRequestedBy,
    play: (move: Move) => {
      if (!gameEnded) socket?.emit('game', { eventType: 'play', roomName, ...move });
    },
    requestReload: () => socket?.emit('game', { eventType: 'reload', roomName }),
    quit: () => navigate('/'),
  };
}

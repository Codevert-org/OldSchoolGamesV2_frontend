import { useRef, useState } from 'react';
import { GameRoom } from '../GameRoom';
import { drawToken, flipToken } from '../tokens';
import { useGame } from '../useGame';

import './Reversi.scss';

function renderToken(color: string, fromColor?: string) {
  return (
    <span
      ref={(el) => {
        if (!el) return;
        if (fromColor) flipToken(el, fromColor, color);
        else drawToken(el, color);
      }}
    />
  );
}

export function Reversi() {
  const [cells, setCells] = useState<Record<string, React.ReactNode>>({});
  // Couleurs actuelles des cellules, pour l'animation de retournement
  const cellColorsRef = useRef<Record<string, string>>({});

  const game = useGame({
    onMove: (cellId, token, flippedCells) => {
      const changes: Record<string, React.ReactNode> = { [cellId]: renderToken(token) };
      for (const flipped of flippedCells) {
        changes[flipped] = renderToken(token, cellColorsRef.current[flipped]);
      }
      for (const changed of Object.keys(changes)) cellColorsRef.current[changed] = token;
      setCells((prev) => ({ ...prev, ...changes }));
    },
    onReset: () => {
      cellColorsRef.current = {};
      setCells({});
    },
    onLoad: (board) => {
      const loaded: Record<string, React.ReactNode> = {};
      for (const [cellId, color] of Object.entries(board)) {
        if (!color) continue;
        cellColorsRef.current[cellId] = color;
        loaded[cellId] = renderToken(color);
      }
      setCells(loaded);
    },
  });

  return (
    <GameRoom
      className="Reversi"
      gameName="Reversi"
      cols="8"
      rows="8"
      game={game}
      cells={cells}
      onCellClick={(cellName) => game.play({ cellName })}
    />
  );
}

import { useState } from 'react';
import { GameRoom } from '../GameRoom';
import { useGame } from '../useGame';

import './Morpion.scss';

export function Morpion() {
  const [cells, setCells] = useState<Record<string, string>>({});
  const game = useGame({
    onMove: (cellId, token) => setCells((prev) => ({ ...prev, [cellId]: token })),
    onReset: () => setCells({}),
  });

  return (
    <GameRoom
      className="Morpion"
      gameName="Morpion"
      cols="3"
      rows="3"
      game={game}
      cells={cells}
      onCellClick={(cellName) => game.play({ cellName })}
    />
  );
}

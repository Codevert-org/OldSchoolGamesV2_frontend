import { useState } from 'react';
import { GameRoom } from '../GameRoom';
import { dropToken } from '../tokens';
import { useGame } from '../useGame';

import './Puissance4.scss';

export function Puissance4() {
  const [cells, setCells] = useState<Record<string, React.ReactNode>>({});
  const game = useGame({
    onMove: (cellId, token) => {
      const rowIndex = Number(cellId.substring(2));
      // La ref déclenche l'animation dès le montage du pion
      const content = <span ref={(el) => { if (el) dropToken(el, token, rowIndex); }} />;
      setCells((prev) => ({ ...prev, [cellId]: content }));
    },
    onReset: () => setCells({}),
  });

  return (
    <GameRoom
      className="Puissance4"
      gameName="Puissance 4"
      cols="7"
      rows="6"
      game={game}
      cells={cells}
      // Puissance4 envoie la colonne, pas la cellule exacte (le serveur trouve la ligne)
      onCellClick={(cellId) => game.play({ col: cellId.substring(1, 2) })}
    />
  );
}

import { useContext } from 'react';
import { Button } from '../../components';
import { AppContext } from '../../contexts';
import { GameBoard } from './GameBoard';
import type { useGame } from './useGame';

type GameRoomProps = Readonly<{
  className: string;
  gameName: string;
  cols: string;
  rows: string;
  game: ReturnType<typeof useGame>;
  cells: Record<string, React.ReactNode>;
  onCellClick: (cellId: string) => void;
}>;

export function GameRoom({ className, gameName, cols, rows, game, cells, onCellClick }: GameRoomProps) {
  const pseudo = useContext(AppContext).appState.user?.pseudo ?? '';
  const isReady = (player: string) => game.reloadRequestedBy.includes(player);
  const opponent = game.opponent ?? '';

  return (
    <div className={className}>
      <div id="game-turn-data">{game.status}</div>
      <div className="game-area">
        <GameBoard
          cols={cols}
          rows={rows}
          gameName={gameName}
          handleCellClick={(event) => onCellClick(event.currentTarget.id)}
          cellsContent={cells}
        />
      </div>
      <div className={`reload-handler${game.gameEnded ? ' reload-handler--open' : ''}`}>
        <div className="reload-handler__inner">
          {!isReady(pseudo) && (
            <div className="reload-buttons">
              <Button type="button" callback={game.quit} label="❌ Quitter la partie" />
              <Button type="button" callback={game.requestReload} label="✅ Rejouer" />
            </div>
          )}
          <p>
            {pseudo} {isReady(pseudo) ? '✅' : ''} | {isReady(opponent) ? '✅' : ''} {opponent}
          </p>
        </div>
      </div>
    </div>
  );
}

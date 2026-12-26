import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { apiJoinGame, apiFinishGame } from '../api/games';
import { apiGetPlayerQuestions } from '../api/questions';
import { Question } from '../types';
import { GameStage } from './GameStage';
import { useKeepAlive } from '../hooks';
import { useTranslation } from 'react-i18next';

export function PlayerGamePage() {
  const { t } = useTranslation();
  const { code, pin } = useParams<{ code: string; pin: string }>();
  useKeepAlive();

  const [gameId, setGameId] = useState<string | null>(null);
  const [gameName, setGameName] = useState<string | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  function handleGameEnd() {
    if (gameId) {
      apiFinishGame(gameId);
    }
  }

  useEffect(() => {
    if (!code || !pin) {
      return;
    }
    apiJoinGame(code, pin)
      .then(game => {
        setGameId(game.id);
        setGameName(game.name);
        return apiGetPlayerQuestions(game.id, pin);
      })
      .then(setQuestions)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, [code, pin]);

  return (
    <GameStage
      gameName={gameName}
      questions={questions}
      loading={loading}
      error={error}
      storageKey={gameId ? `game-progress:player:${gameId}` : undefined}
      onGameEnd={handleGameEnd}
      exitPath="/"
      exitLabel={t('play.toHome')}
    />
  );
}

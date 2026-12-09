import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getToken } from '../api/auth';
import { apiGetGame } from '../api/games';
import { apiGetQuestions } from '../api/questions';
import { Question } from '../types';
import { GameStage } from './GameStage';

export function GameView() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const token = getToken();

  const [gameName, setGameName] = useState<string | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) {
      return;
    }
    Promise.all([apiGetGame(token, id), apiGetQuestions(token, id)])
      .then(([game, qs]) => {
        setGameName(game.name);
        setQuestions(qs);
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, [id, token]);

  return (
    <GameStage gameName={gameName} questions={questions} loading={loading} error={error} storageKey={`game-progress:host:${id}`}>
      <button className="game-close-btn" onClick={() => navigate('/games')}>← Назад</button>
    </GameStage>
  );
}

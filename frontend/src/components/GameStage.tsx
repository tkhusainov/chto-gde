import { useCallback, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, HelpCircle, Maximize, Minimize, Play, RotateCcw, RefreshCw } from 'react-feather';
import { Question } from '../types';
import { Game, GameHandle } from './Game';
import { MusicButton } from './MusicButton';
import { HotkeysHelp } from './HotkeysHelp';
import { Button, useConfirm } from './ui';
import { useDocumentTitle, useFullscreen, useHotkeys } from '../hooks';

type Props = {
  gameName: string | null;
  questions: Question[];
  loading: boolean;
  error: string | null;
  storageKey?: string;
  onGameEnd?: () => void;
  // Where "exit" leads: the games list for the host, the landing page for players
  exitPath: string;
  exitLabel: string;
};

type Result = 'win' | 'lose' | null;

export function GameStage({ gameName, questions, loading, error, storageKey, onGameEnd, exitPath, exitLabel }: Props) {
  const navigate = useNavigate();
  const confirm = useConfirm();
  const fullscreen = useFullscreen();
  useDocumentTitle(gameName);

  const [startBannerOpen, setStartBannerOpen] = useState(true);
  const [result, setResult] = useState<Result>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  // Changing the key remounts the game, which starts it over with empty progress
  const [round, setRound] = useState(0);
  const gameRef = useRef<GameHandle>(null);

  const noQuestions = !loading && !error && !questions.length;
  const failed = !!error || noQuestions;
  const bannerOpen = startBannerOpen || isPaused || !!result || failed;

  const exit = useCallback(async () => {
    // Nothing to lose before the game starts or after it ends
    if (!startBannerOpen && !result && !failed) {
      const ok = await confirm({
        title: 'Выйти из игры?',
        message: 'Счёт сохранится в этой вкладке: если вернуться в игру, она продолжится с того же места.',
        confirmLabel: 'Выйти',
      });
      if (!ok) {
        return;
      }
    }
    navigate(exitPath);
  }, [confirm, navigate, exitPath, startBannerOpen, result, failed]);

  // Count a play once per round, even if the last answer is undone and the game ends again
  const endReported = useRef(false);
  const finish = useCallback((outcome: Result) => {
    if (!endReported.current) {
      endReported.current = true;
      onGameEnd?.();
    }
    setResult(outcome);
  }, [onGameEnd]);

  const handleWin = useCallback(() => finish('win'), [finish]);
  const handleLose = useCallback(() => finish('lose'), [finish]);

  const handlePause = useCallback(() => setIsPaused(true), []);

  const undoResult = useCallback(() => {
    gameRef.current?.undo();
    setResult(null);
  }, []);

  const playAgain = useCallback(() => {
    setResult(null);
    endReported.current = false;
    setRound((r) => r + 1);
    setStartBannerOpen(true);
  }, []);

  // Keys that work everywhere in the game
  useHotkeys({
    KeyF: fullscreen.supported && fullscreen.toggle,
    Slash: () => setHelpOpen(true),
  }, { priority: 100 });

  // Each full-screen banner hides the keys of the game under it
  useHotkeys({ Enter: () => setStartBannerOpen(false), Space: () => setStartBannerOpen(false) },
    { priority: 50, exclusive: true, enabled: startBannerOpen && !failed });
  useHotkeys({ KeyP: () => setIsPaused(false), Enter: () => setIsPaused(false), Escape: () => setIsPaused(false) },
    { priority: 50, exclusive: true, enabled: isPaused });
  useHotkeys({ KeyU: undoResult }, { priority: 50, exclusive: true, enabled: !!result });
  useHotkeys({}, { priority: 50, exclusive: true, enabled: failed });

  if (loading) {
    return (
      <header className="App-header">
        <p className="page-placeholder">Загрузка...</p>
      </header>
    );
  }

  return (
    <header className="App-header">
      <div className="game-toolbar">
        <Button variant="ghost" size="md" icon={HelpCircle} onClick={() => setHelpOpen(true)} title="Горячие клавиши (?)" aria-label="Горячие клавиши" />
        {fullscreen.supported &&
          <Button
            variant="ghost"
            size="md"
            icon={fullscreen.isFullscreen ? Minimize : Maximize}
            onClick={fullscreen.toggle}
            title={fullscreen.isFullscreen ? 'Выйти из полноэкранного режима (F)' : 'На весь экран (F)'}
            aria-label={fullscreen.isFullscreen ? 'Выйти из полноэкранного режима' : 'На весь экран'}
          />}
        <Button variant="ghost" size="md" icon={ArrowLeft} onClick={exit}>
          {exitLabel}
        </Button>
      </div>

      {helpOpen && <HotkeysHelp onClose={() => setHelpOpen(false)} />}

      {startBannerOpen && !failed &&
        <div className='banner start-banner flex-center'>
          <div className="flex-center flex-column">
            {gameName && <h2>{gameName}</h2>}
            <MusicButton src="/meeting.mp3" />
            <div>
              {fullscreen.supported && !fullscreen.isFullscreen &&
                <Button variant="game" icon={Maximize} onClick={fullscreen.toggle}>
                  На весь экран
                  <kbd>F</kbd>
                </Button>}
              <Button variant="game-start" icon={Play} onClick={() => setStartBannerOpen(false)}>
                Начать
                <kbd>Enter</kbd>
              </Button>
            </div>
          </div>
        </div>}

      {isPaused &&
        <div className='banner pause-banner flex-center'>
          <div className='content flex-center flex-column'>
            <h1>{'Музыкальная пауза'}</h1>
            <MusicButton src="/pause4.mp3" autoPlay />
            <Button variant="game" icon={Play} onClick={() => setIsPaused(false)}>
              Продолжить
              <kbd>Enter</kbd>
            </Button>
          </div>
        </div>}

      {result &&
        <div className={`banner ${result === 'win' ? 'win-banner' : 'lose-banner'} flex-center`}>
          <div className="flex-center flex-column">
            <h1>{result === 'win' ? 'Знатоки победили!!!' : 'Знатоки проиграли!!!'}</h1>
            <audio autoPlay={true}>
              <source src={result === 'win' ? '/chgk2_end.mp3' : '/chgk2_no1.mp3'} type="audio/mp3"></source>
            </audio>
            <div className="result-actions">
              <Button variant="game" icon={RotateCcw} onClick={undoResult}>
                Отменить последний ответ
                <kbd>U</kbd>
              </Button>
              <Button variant="game" icon={RefreshCw} onClick={playAgain}>
                Сыграть заново
              </Button>
              <Button variant="game" icon={ArrowLeft} onClick={() => navigate(exitPath)}>
                {exitLabel}
              </Button>
            </div>
          </div>
        </div>}

      {failed &&
        <div className='banner error-banner flex-center'>
          <div className="flex-center flex-column">
            <h1>{'Ошибка'}</h1>
            <p>{error ?? 'В этой игре пока нет вопросов'}</p>
            <Button variant="game" icon={ArrowLeft} onClick={() => navigate(exitPath)}>
              {exitLabel}
            </Button>
          </div>
        </div>}

      {!!questions.length &&
        <Game
          key={round}
          ref={gameRef}
          questions={questions}
          storageKey={storageKey}
          hotkeysEnabled={!bannerOpen}
          onWin={handleWin}
          onPause={handlePause}
          onLose={handleLose}
        />}
    </header>
  );
}

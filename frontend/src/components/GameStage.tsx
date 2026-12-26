import { useCallback, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, HelpCircle, Loader, Maximize, Minimize, Play, RotateCcw, RefreshCw, Volume2, VolumeX } from 'react-feather';
import { Question } from '../types';
import { Game, GameHandle } from './Game';
import { MusicButton } from './MusicButton';
import { HotkeysHelp } from './HotkeysHelp';
import { Button, useConfirm } from './ui';
import { useDocumentTitle, useFullscreen, useHotkeys } from '../hooks';
import { useTranslation } from 'react-i18next';
import { useMuted } from '../sound/soundSettings';
import { Confetti } from './Confetti';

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
  const { t } = useTranslation();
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

  // Leaving with the button ends the game: its progress is dropped. A reload or the browser's Back keeps it
  const exit = useCallback(async () => {
    // Nothing to lose before anything was played or after the game ends (its progress is already cleared then)
    if (gameRef.current?.hasProgress && !result && !failed) {
      const ok = await confirm({
        title: t('game.exitConfirm.title'),
        message: t('game.exitConfirm.message'),
        confirmLabel: t('game.exitConfirm.confirm'),
      });
      if (!ok) {
        return;
      }
    }
    gameRef.current?.resetProgress();
    navigate(exitPath);
  }, [confirm, navigate, exitPath, result, failed, t]);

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
  const [muted, toggleMuted] = useMuted();

  useHotkeys({
    KeyF: fullscreen.supported && fullscreen.toggle,
    KeyM: toggleMuted,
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
      <header className="App-header game-stage">
        {/* The whole game comes at once, pictures and videos included, so this can take a while */}
        <div className="game-loading" role="status" aria-live="polite">
          <Loader className="spin" size={56} aria-hidden="true" />
          <div className="game-loading-title">{t('game.loadingQuestions')}</div>
          <div className="game-loading-hint">{t('game.loadingHint')}</div>
        </div>
      </header>
    );
  }

  return (
    <header className="App-header game-stage">
      <div className="game-toolbar">
        <Button variant="ghost" size="md" icon={HelpCircle} onClick={() => setHelpOpen(true)} title={t('game.hotkeysHint')} aria-label={t('game.hotkeys')} />
        <Button
          variant="ghost"
          size="md"
          icon={muted ? VolumeX : Volume2}
          onClick={toggleMuted}
          title={muted ? t('game.soundOnHint') : t('game.soundOffHint')}
          aria-label={muted ? t('game.soundOn') : t('game.soundOff')}
          aria-pressed={muted}
        />
        {fullscreen.supported &&
          <Button
            variant="ghost"
            size="md"
            icon={fullscreen.isFullscreen ? Minimize : Maximize}
            onClick={fullscreen.toggle}
            title={fullscreen.isFullscreen ? t('game.exitFullscreenHint') : t('game.fullscreenHint')}
            aria-label={fullscreen.isFullscreen ? t('game.exitFullscreen') : t('game.fullscreen')}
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
            {/* On by default; a page opened directly (not from the app) may get it blocked until the first click */}
            <MusicButton src="/meeting.mp3" autoPlay />
            <div>
              {fullscreen.supported && !fullscreen.isFullscreen &&
                <Button variant="game" icon={Maximize} onClick={fullscreen.toggle}>
                  {t('game.fullscreen')}
                  <kbd>F</kbd>
                </Button>}
              <Button variant="game-start" icon={Play} onClick={() => setStartBannerOpen(false)}>
                {t('common.start')}
                <kbd>Enter</kbd>
              </Button>
            </div>
          </div>
        </div>}

      {isPaused &&
        <div className='banner pause-banner flex-center'>
          <div className='content flex-center flex-column'>
            <h1 className="banner-title">{t('game.musicPause')}</h1>
            <MusicButton src="/pause4.mp3" autoPlay />
            <Button variant="game" icon={Play} onClick={() => setIsPaused(false)}>
              {t('common.continue')}
              <kbd>Enter</kbd>
            </Button>
          </div>
        </div>}

      {result &&
        <div className={`banner ${result === 'win' ? 'win-banner' : 'lose-banner'} flex-center`}>
          {result === 'win' && <Confetti />}
          <div className="flex-center flex-column">
            <h1 className="banner-title">{result === 'win' ? t('game.win') : t('game.lose')}</h1>
            <div className="result-actions">
              {/* Plays on its own as before; the button turns it off */}
              <MusicButton src={result === 'win' ? '/chgk2_end.mp3' : '/chgk2_no1.mp3'} autoPlay />
              <Button variant="game" icon={RotateCcw} onClick={undoResult}>
                {t('game.undoLast')}
                <kbd>U</kbd>
              </Button>
              <Button variant="game" icon={RefreshCw} onClick={playAgain}>
                {t('game.playAgain')}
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
            <h1>{t('common.error')}</h1>
            <p>{error ?? t('game.noQuestions')}</p>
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

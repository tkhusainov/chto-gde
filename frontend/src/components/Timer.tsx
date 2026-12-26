import { Pause, Play, RotateCcw } from 'react-feather';
import { timerClassName } from '../utils/timerClassName';
import { Button } from './ui';
import { useTranslation } from 'react-i18next';
import { useEffect, useRef, useState } from 'react';
import { playTick, playWarning } from '../sound/effects';

// As on TV: a signal when ten seconds are left, then a tick each second
const WARNING_SECONDS = 10;

type Props = {
  seconds: number;
  totalSeconds: number;
  isRunning: boolean;
  onToggle: () => void;
  onReset: () => void;
};

// Countdown with a progress bar that is readable from the back of the room
export function Timer({ seconds, totalSeconds, isRunning, onToggle, onReset }: Props) {
  const { t } = useTranslation();
  const state = timerClassName(isRunning, seconds);
  const fraction = totalSeconds > 0 ? seconds / totalSeconds : 0;
  const expired = seconds <= 0;

  // Sounds only as the countdown goes down: not on a reset, a pause or a resume
  const previous = useRef(seconds);
  // A red flash around the screen when the time is up, played again on each expiry
  const [flash, setFlash] = useState(0);
  useEffect(() => {
    const before = previous.current;
    previous.current = seconds;
    if (seconds >= before) {
      return;
    }
    if (seconds === 0) {
      setFlash((n) => n + 1);
    } else if (seconds === WARNING_SECONDS) {
      playWarning();
    } else if (seconds < WARNING_SECONDS) {
      playTick();
    }
  }, [seconds]);

  return (
    <div className="timer">
      {flash > 0 && <div key={flash} className="time-up-flash" data-testid="time-up-flash" aria-hidden="true" />}
      <div className={`flex-center timer-display ${state}`}>{t('timer.seconds', { seconds })}</div>
      <div className="timer-bar" role="progressbar" aria-valuemin={0} aria-valuemax={totalSeconds} aria-valuenow={seconds}>
        <div className={`timer-bar-fill ${state}`} style={{ width: `${fraction * 100}%` }} />
      </div>
      <div className="timer-controls">
        <Button variant="game" icon={isRunning ? Pause : Play} onClick={onToggle} disabled={expired}>
          {isRunning ? t('timer.pause') : seconds === totalSeconds ? t('timer.start') : t('timer.resume')}
          <kbd>{t('timer.space')}</kbd>
        </Button>
        <Button variant="game" icon={RotateCcw} onClick={onReset} disabled={seconds === totalSeconds && !isRunning}>
          {t('timer.reset')}
          <kbd>R</kbd>
        </Button>
      </div>
    </div>
  );
}

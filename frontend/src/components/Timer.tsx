import { Pause, Play, RotateCcw } from 'react-feather';
import { timerClassName } from '../utils/timerClassName';
import { Button } from './ui';
import { useTranslation } from 'react-i18next';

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

  return (
    <div className="timer">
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

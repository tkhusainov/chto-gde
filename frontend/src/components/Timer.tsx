import { Pause, Play, RotateCcw } from 'react-feather';
import { timerClassName } from '../utils/timerClassName';
import { Button } from './ui';

type Props = {
  seconds: number;
  totalSeconds: number;
  isRunning: boolean;
  onToggle: () => void;
  onReset: () => void;
};

// Countdown with a progress bar that is readable from the back of the room
export function Timer({ seconds, totalSeconds, isRunning, onToggle, onReset }: Props) {
  const state = timerClassName(isRunning, seconds);
  const fraction = totalSeconds > 0 ? seconds / totalSeconds : 0;
  const expired = seconds <= 0;

  return (
    <div className="timer">
      <div className={`flex-center timer-display ${state}`}>{`${seconds} сек`}</div>
      <div className="timer-bar" role="progressbar" aria-valuemin={0} aria-valuemax={totalSeconds} aria-valuenow={seconds}>
        <div className={`timer-bar-fill ${state}`} style={{ width: `${fraction * 100}%` }} />
      </div>
      <div className="timer-controls">
        <Button variant="game" icon={isRunning ? Pause : Play} onClick={onToggle} disabled={expired}>
          {isRunning ? 'Пауза' : seconds === totalSeconds ? 'Старт' : 'Продолжить'}
          <kbd>Пробел</kbd>
        </Button>
        <Button variant="game" icon={RotateCcw} onClick={onReset} disabled={seconds === totalSeconds && !isRunning}>
          Сбросить
          <kbd>R</kbd>
        </Button>
      </div>
    </div>
  );
}

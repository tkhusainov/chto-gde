import { fireEvent, render, screen } from '@testing-library/react';
import { Timer } from './Timer';
import { playTick, playWarning } from '../sound/effects';

jest.mock('../sound/effects', () => ({ playTick: jest.fn(), playWarning: jest.fn() }));

function renderTimer(seconds: number, isRunning: boolean, totalSeconds = 20) {
  const onToggle = jest.fn();
  const onReset = jest.fn();
  render(<Timer seconds={seconds} totalSeconds={totalSeconds} isRunning={isRunning} onToggle={onToggle} onReset={onReset} />);
  return { onToggle, onReset };
}

describe('Timer', () => {
  beforeEach(() => jest.clearAllMocks());

  it('offers to start a fresh timer and has nothing to reset', () => {
    const { onToggle } = renderTimer(20, false);
    expect(screen.getByText('20 сек')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Старт/ }));
    expect(onToggle).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /Сбросить/ })).toBeDisabled();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '20');
  });

  it('turns urgent in the last ten seconds and can be reset', () => {
    const { onReset } = renderTimer(10, true);
    expect(screen.getByText('10 сек')).toHaveClass('timer-urgent');
    fireEvent.click(screen.getByRole('button', { name: /Сбросить/ }));
    expect(onReset).toHaveBeenCalled();
  });

  it('signals ten seconds left, then ticks each second, only while counting down', () => {
    const props = { totalSeconds: 20, isRunning: true, onToggle: jest.fn(), onReset: jest.fn() };
    const { rerender } = render(<Timer seconds={11} {...props} />);
    rerender(<Timer seconds={10} {...props} />);
    expect(playWarning).toHaveBeenCalledTimes(1);
    expect(playTick).not.toHaveBeenCalled();

    rerender(<Timer seconds={9} {...props} />);
    rerender(<Timer seconds={8} {...props} />);
    expect(playTick).toHaveBeenCalledTimes(2);

    // A reset goes up: no sound
    rerender(<Timer seconds={20} {...props} isRunning={false} />);
    expect(playWarning).toHaveBeenCalledTimes(1);
    expect(playTick).toHaveBeenCalledTimes(2);
  });

  it('flashes red when the time runs out, not before', () => {
    const props = { totalSeconds: 20, onToggle: jest.fn(), onReset: jest.fn() };
    const { rerender } = render(<Timer seconds={1} isRunning {...props} />);
    expect(screen.queryByTestId('time-up-flash')).not.toBeInTheDocument();
    rerender(<Timer seconds={0} isRunning={false} {...props} />);
    expect(screen.getByTestId('time-up-flash')).toBeInTheDocument();
  });

  it('cannot be started once the time is up', () => {
    renderTimer(0, false);
    expect(screen.getByText('0 сек')).toHaveClass('timer-expired');
    expect(screen.getAllByRole('button')[0]).toBeDisabled();
  });
});

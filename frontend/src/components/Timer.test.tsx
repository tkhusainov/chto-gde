import { fireEvent, render, screen } from '@testing-library/react';
import { Timer } from './Timer';

function renderTimer(seconds: number, isRunning: boolean, totalSeconds = 20) {
  const onToggle = jest.fn();
  const onReset = jest.fn();
  render(<Timer seconds={seconds} totalSeconds={totalSeconds} isRunning={isRunning} onToggle={onToggle} onReset={onReset} />);
  return { onToggle, onReset };
}

describe('Timer', () => {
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
    expect(document.querySelector('.timer-display')).toHaveClass('timer-urgent');
    fireEvent.click(screen.getByRole('button', { name: /Сбросить/ }));
    expect(onReset).toHaveBeenCalled();
  });

  it('cannot be started once the time is up', () => {
    renderTimer(0, false);
    expect(document.querySelector('.timer-display')).toHaveClass('timer-expired');
    expect(screen.getAllByRole('button')[0]).toBeDisabled();
  });
});

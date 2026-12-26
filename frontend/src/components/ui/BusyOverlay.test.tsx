import { fireEvent, render, screen } from '@testing-library/react';
import { BusyOverlay } from './BusyOverlay';
import { Button } from './Button';
import { Upload } from 'react-feather';
import { useHotkeys } from '../../hooks';

function PageWithHotkey({ onKey, busy }: { onKey: () => void; busy: boolean }) {
  useHotkeys({ KeyS: onKey });
  return busy ? <BusyOverlay message="Импортируем игру…" /> : null;
}

describe('BusyOverlay', () => {
  it('tells what is going on, for screen readers too', () => {
    render(<BusyOverlay message="Импортируем игру…" />);
    expect(screen.getByRole('status')).toHaveTextContent('Импортируем игру…');
  });

  it('pauses the page hotkeys while it is shown', () => {
    const onKey = jest.fn();
    const { rerender } = render(<PageWithHotkey onKey={onKey} busy />);
    fireEvent.keyDown(window, { code: 'KeyS' });
    expect(onKey).not.toHaveBeenCalled();

    rerender(<PageWithHotkey onKey={onKey} busy={false} />);
    fireEvent.keyDown(window, { code: 'KeyS' });
    expect(onKey).toHaveBeenCalledTimes(1);
  });
});

describe('Button loading', () => {
  it('shows it is busy and cannot be clicked while loading', () => {
    const onClick = jest.fn();
    const { rerender } = render(<Button icon={Upload} onClick={onClick} loading>Импорт</Button>);
    const button = screen.getByRole('button', { name: /Импорт/ });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();

    rerender(<Button icon={Upload} onClick={onClick}>Импорт</Button>);
    expect(button).toBeEnabled();
    expect(button).not.toHaveAttribute('aria-busy');
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

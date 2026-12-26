import { fireEvent, render, screen } from '@testing-library/react';
import { BusyOverlay } from './BusyOverlay';
import { Button } from './Button';
import { Upload } from 'react-feather';

describe('BusyOverlay', () => {
  it('tells what is going on, for screen readers too', () => {
    render(<BusyOverlay message="Импортируем игру…" />);
    expect(screen.getByRole('status')).toHaveTextContent('Импортируем игру…');
    // modal-overlay pauses the page hotkeys while it is shown
    expect(document.querySelector('.modal-overlay')).not.toBeNull();
  });
});

describe('Button loading', () => {
  it('shows a spinner and cannot be clicked while loading', () => {
    const onClick = jest.fn();
    const { rerender } = render(<Button icon={Upload} onClick={onClick} loading>Импорт</Button>);
    const button = screen.getByRole('button', { name: /Импорт/ });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(button.querySelector('.spin')).not.toBeNull();
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();

    rerender(<Button icon={Upload} onClick={onClick}>Импорт</Button>);
    expect(button).toBeEnabled();
    expect(button.querySelector('.spin')).toBeNull();
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

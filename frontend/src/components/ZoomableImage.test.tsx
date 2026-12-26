import { fireEvent, render, screen } from '@testing-library/react';
import { ZoomableImage } from './ZoomableImage';

const lightbox = () => screen.queryByRole('dialog');

describe('ZoomableImage', () => {
  it('opens the picture full screen with the button in its corner and closes it with Escape', () => {
    render(<ZoomableImage src="/cat.png" alt="Ребус" />);
    expect(lightbox()).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Увеличить' }));
    expect(lightbox()).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape', code: 'Escape' });
    expect(lightbox()).not.toBeInTheDocument();
  });

  it('opens with a click on the picture or the Z key, and closes with the close button', () => {
    render(<ZoomableImage src="/cat.png" alt="Ребус" />);
    fireEvent.click(screen.getByAltText('Ребус'));
    expect(lightbox()).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Закрыть' }));
    expect(lightbox()).not.toBeInTheDocument();

    fireEvent.keyDown(window, { code: 'KeyZ' });
    expect(lightbox()).toBeInTheDocument();
  });
});

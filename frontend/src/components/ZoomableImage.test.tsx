import { fireEvent, render, screen } from '@testing-library/react';
import { ZoomableImage } from './ZoomableImage';

const lightbox = () => document.querySelector('.lightbox');

describe('ZoomableImage', () => {
  it('opens the picture full screen with the button in its corner and closes it with Escape', () => {
    render(<ZoomableImage src="/cat.png" alt="Ребус" />);
    expect(lightbox()).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Увеличить' }));
    expect(lightbox()).not.toBeNull();

    fireEvent.keyDown(window, { key: 'Escape', code: 'Escape' });
    expect(lightbox()).toBeNull();
  });

  it('opens with a click on the picture or the Z key, and closes with the close button', () => {
    render(<ZoomableImage src="/cat.png" alt="Ребус" />);
    fireEvent.click(screen.getByAltText('Ребус'));
    expect(lightbox()).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Закрыть' }));
    expect(lightbox()).toBeNull();

    fireEvent.keyDown(window, { code: 'KeyZ' });
    expect(lightbox()).not.toBeNull();
  });
});

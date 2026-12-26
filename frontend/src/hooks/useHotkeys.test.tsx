import { fireEvent, render } from '@testing-library/react';
import { HotkeyMap, useHotkeys } from './useHotkeys';

function Layer({ map, priority, exclusive, enabled }: { map: HotkeyMap; priority?: number; exclusive?: boolean; enabled?: boolean }) {
  useHotkeys(map, { priority, exclusive, enabled });
  return null;
}

const press = (code: string, init: KeyboardEventInit = {}) => fireEvent.keyDown(window, { code, ...init });

describe('useHotkeys', () => {
  it('gives a key to the layer with the highest priority that handles it', () => {
    const low = jest.fn();
    const high = jest.fn();
    const other = jest.fn();
    render(<>
      <Layer map={{ Space: low, KeyR: other }} priority={1} />
      <Layer map={{ Space: high }} priority={3} />
    </>);
    press('Space');
    expect(high).toHaveBeenCalledTimes(1);
    expect(low).not.toHaveBeenCalled();
    // A key the top layer doesn't handle falls through
    press('KeyR');
    expect(other).toHaveBeenCalledTimes(1);
  });

  it('hides the keys below an exclusive layer', () => {
    const below = jest.fn();
    render(<>
      <Layer map={{ KeyS: below }} />
      <Layer map={{ Enter: jest.fn() }} priority={50} exclusive />
    </>);
    press('KeyS');
    expect(below).not.toHaveBeenCalled();
  });

  it('skips false handlers and disabled layers', () => {
    const below = jest.fn();
    render(<>
      <Layer map={{ KeyU: below }} />
      <Layer map={{ KeyU: false }} priority={5} />
      <Layer map={{ KeyU: jest.fn() }} priority={9} enabled={false} />
    </>);
    press('KeyU');
    expect(below).toHaveBeenCalledTimes(1);
  });

  it('ignores typing, held keys, shortcuts with modifiers and keys while a dialog is open', () => {
    const handler = jest.fn();
    render(<>
      <Layer map={{ KeyA: handler }} />
      <input data-testid="field" />
    </>);
    const input = document.querySelector('input')!;
    fireEvent.keyDown(input, { code: 'KeyA' });
    press('KeyA', { repeat: true });
    press('KeyA', { metaKey: true });

    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    document.body.appendChild(overlay);
    press('KeyA');
    overlay.remove();

    expect(handler).not.toHaveBeenCalled();
    press('KeyA');
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('stops listening once the component is gone', () => {
    const handler = jest.fn();
    const { unmount } = render(<Layer map={{ KeyP: handler }} />);
    unmount();
    press('KeyP');
    expect(handler).not.toHaveBeenCalled();
  });
});

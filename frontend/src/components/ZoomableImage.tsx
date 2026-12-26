import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Maximize2, X } from 'react-feather';
import { useHotkeys } from '../hooks';
import { Button } from './ui';
import { useTranslation } from 'react-i18next';

type Props = {
  src: string;
  alt: string;
  className?: string;
  // Higher wins when several images are on screen, e.g. the answer picture over the question picture
  hotkeyPriority?: number;
};

// An image with a zoom button that opens it over the whole screen
export function ZoomableImage({ src, alt, className, hotkeyPriority = 5 }: Props) {
  const { t } = useTranslation();
  const [zoomed, setZoomed] = useState(false);

  useHotkeys({ KeyZ: () => setZoomed(true) }, { priority: hotkeyPriority, enabled: !zoomed });

  useEffect(() => {
    if (!zoomed) {
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.code === 'KeyZ') {
        e.stopPropagation();
        e.preventDefault();
        setZoomed(false);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [zoomed]);

  return (
    <div className="zoomable-image">
      {/* The frame hugs the picture, so the zoom button sits in its top right corner */}
      <div className="zoomable-image-frame">
        <img src={src} alt={alt} className={className} onClick={() => setZoomed(true)} />
        <Button
          variant="game"
          icon={Maximize2}
          className="zoomable-image-button"
          onClick={() => setZoomed(true)}
          aria-label={t('game.zoom')}
          title={t('game.zoom')}
        >
          <kbd>Z</kbd>
        </Button>
      </div>
      {zoomed && createPortal(
        // modal-overlay pauses the game hotkeys while the picture is open
        <div className="modal-overlay lightbox" onClick={() => setZoomed(false)} role="dialog" aria-modal="true">
          <img src={src} alt={alt} className="lightbox-image" />
          <button className="lightbox-close" onClick={() => setZoomed(false)} aria-label={t('common.close')} autoFocus>
            <X size={28} />
          </button>
        </div>,
        document.body,
      )}
    </div>
  );
}

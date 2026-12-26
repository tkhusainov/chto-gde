import { useEffect, useRef, useState } from 'react';
import { Music, VolumeX } from 'react-feather';
import { Button } from './ui';
import { useTranslation } from 'react-i18next';

type Props = {
  src: string;
  autoPlay?: boolean;
  label?: string;
};

// One play/stop button instead of the browser's audio player
export function MusicButton({ src, autoPlay = false, label }: Props) {
  const { t } = useTranslation();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const audio = new Audio(src);
    audioRef.current = audio;
    const onPlay = () => setPlaying(true);
    const onStop = () => setPlaying(false);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onStop);
    audio.addEventListener('ended', onStop);
    if (autoPlay) {
      // The browser may refuse autoplay before the first click; the button still works then
      audio.play().catch(() => {});
    }
    return () => {
      audio.pause();
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onStop);
      audio.removeEventListener('ended', onStop);
    };
  }, [src, autoPlay]);

  const toggle = () => {
    const audio = audioRef.current;
    if (!audio) {
      return;
    }
    if (audio.paused) {
      audio.play().catch(() => {});
    } else {
      audio.pause();
    }
  };

  return (
    <Button variant="game" icon={playing ? VolumeX : Music} onClick={toggle} aria-pressed={playing}>
      {playing ? t('game.musicOff') : label ?? t('game.music')}
    </Button>
  );
}

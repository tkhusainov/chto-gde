import { useEffect, useRef, useState } from 'react';
import { Music, VolumeX } from 'react-feather';
import { Button } from './ui';
import { useTranslation } from 'react-i18next';
import { isMuted, useMuted } from '../sound/soundSettings';

type Props = {
  src: string;
  autoPlay?: boolean;
  label?: string;
};

// One play/stop button instead of the browser's audio player
export function MusicButton({ src, autoPlay = false, label }: Props) {
  const { t } = useTranslation();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const userToggledRef = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [muted] = useMuted();

  useEffect(() => {
    const audio = new Audio(src);
    audio.muted = isMuted();
    audioRef.current = audio;
    const onPlay = () => setPlaying(true);
    const onStop = () => setPlaying(false);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onStop);
    audio.addEventListener('ended', onStop);
    const gestureEvents = ['pointerdown', 'keydown'] as const;
    const startOnGesture = (e: Event) => {
      // A press on the music button itself is left to its click: playing here would stop it there
      if (buttonRef.current && e.target instanceof Node && buttonRef.current.contains(e.target)) {
        return;
      }
      removeGestureListeners();
      // The music button handles its own click first; don't play over its choice
      if (!userToggledRef.current && audio.paused) {
        audio.play().catch(() => {});
      }
    };
    const removeGestureListeners = () => {
      gestureEvents.forEach(e => document.removeEventListener(e, startOnGesture));
    };
    userToggledRef.current = false;
    if (autoPlay) {
      // A page opened straight from a link has had no click yet, so the browser refuses autoplay.
      // Then the music starts on the first click, tap or key press anywhere on the page.
      audio.play().catch(() => {
        gestureEvents.forEach(e => document.addEventListener(e, startOnGesture));
      });
    }
    return () => {
      removeGestureListeners();
      audio.pause();
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onStop);
      audio.removeEventListener('ended', onStop);
    };
  }, [src, autoPlay]);

  // The sound switch in the toolbar silences the music without stopping it
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.muted = muted;
    }
  }, [muted, src]);

  const toggle = () => {
    const audio = audioRef.current;
    if (!audio) {
      return;
    }
    userToggledRef.current = true;
    if (audio.paused) {
      audio.play().catch(() => {});
    } else {
      audio.pause();
    }
  };

  return (
    <Button ref={buttonRef} variant="game" icon={playing ? VolumeX : Music} onClick={toggle} aria-pressed={playing}>
      {playing ? t('game.musicOff') : label ?? t('game.music')}
    </Button>
  );
}

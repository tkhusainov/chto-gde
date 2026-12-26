import { useTranslation } from 'react-i18next';
import { Modal } from './ui';

// Key labels in the first column; a null label is taken from the translation (a key whose name differs by language)
const KEYS = [
  ['S', 'hotkeys.spin'],
  ['Enter', 'hotkeys.openEnvelope'],
  [null, 'hotkeys.timer'],
  ['R', 'hotkeys.resetTimer'],
  ['A', 'hotkeys.toggleAnswer'],
  ['1', 'hotkeys.correct'],
  ['2', 'hotkeys.wrong'],
  ['Z', 'hotkeys.zoom'],
  ['U', 'hotkeys.undo'],
  ['P', 'hotkeys.musicPause'],
  ['F', 'hotkeys.fullscreen'],
  ['M', 'hotkeys.mute'],
  ['↑ / ↓', 'hotkeys.selectQuestion'],
  ['?', 'hotkeys.help'],
  ['Esc', 'hotkeys.closeWindow'],
] as const;

export function HotkeysHelp({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  return (
    <Modal title={t('game.hotkeys')} onClose={onClose}>
      <table className="hotkeys-table">
        <tbody>
          {KEYS.map(([key, action]) => (
            <tr key={action}>
              <td><kbd>{key ?? t('hotkeys.keySpace')}</kbd></td>
              <td>{t(action)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Modal>
  );
}

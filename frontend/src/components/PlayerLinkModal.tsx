import { QRCodeSVG } from 'qrcode.react';
import { Copy } from 'react-feather';
import { GameItem } from '../types';
import { Button, Modal, useToast } from './ui';
import { Trans, useTranslation } from 'react-i18next';

export function playerLink(game: Pick<GameItem, 'code' | 'pin'>): string {
  return `${window.location.origin}/play/${game.code}/${game.pin}`;
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function PlayerLinkModal({ game, onClose }: { game: GameItem; onClose: () => void }) {
  const toast = useToast();
  const { t } = useTranslation();
  const link = playerLink(game);

  async function copy() {
    if (await copyText(link)) {
      toast.success(t('playerLink.copied'));
    } else {
      toast.error(t('playerLink.copyFailed'));
    }
  }

  return (
    <Modal
      title={t('playerLink.title', { name: game.name })}
      onClose={onClose}
      footer={<Button variant="primary" size="md" icon={Copy} onClick={copy}>{t('playerLink.copy')}</Button>}
    >
      <div className="player-link">
        <div className="player-link-qr">
          <QRCodeSVG value={link} size={220} marginSize={2} title={t('playerLink.qrTitle')} />
        </div>
        <input className="users-input player-link-input" value={link} readOnly onFocus={e => e.currentTarget.select()} />
        <div className="player-link-codes">
          <Trans i18nKey="playerLink.codeAndPin" values={{ code: game.code, pin: game.pin }} components={{ strong: <strong /> }} />
        </div>
      </div>
    </Modal>
  );
}

import { QRCodeSVG } from 'qrcode.react';
import { Copy } from 'react-feather';
import { GameItem } from '../types';
import { Button, Modal, useToast } from './ui';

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
  const link = playerLink(game);

  async function copy() {
    if (await copyText(link)) {
      toast.success('Ссылка скопирована');
    } else {
      toast.error('Не удалось скопировать, выделите ссылку вручную');
    }
  }

  return (
    <Modal
      title={`Ссылка для игроков — ${game.name}`}
      onClose={onClose}
      footer={<Button variant="primary" size="md" icon={Copy} onClick={copy}>Скопировать ссылку</Button>}
    >
      <div className="player-link">
        <div className="player-link-qr">
          <QRCodeSVG value={link} size={220} marginSize={2} title="QR-код для входа в игру" />
        </div>
        <input className="users-input player-link-input" value={link} readOnly onFocus={e => e.currentTarget.select()} />
        <div className="player-link-codes">
          Код <strong>{game.code}</strong> · PIN <strong>{game.pin}</strong>
        </div>
      </div>
    </Modal>
  );
}

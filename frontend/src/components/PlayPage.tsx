import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiJoinGame } from '../api/games';
import { ArrowLeft, LogIn } from 'react-feather';
import { Button } from './ui';
import { useDocumentTitle } from '../hooks';

// Accepts "1234 5678", "1234-5678" or a whole player link ending in /play/1234/5678
function parseCodeAndPin(text: string): { code: string; pin: string } | null {
  const groups = text.match(/\d{4}/g);
  return groups && groups.length >= 2 ? { code: groups[groups.length - 2], pin: groups[groups.length - 1] } : null;
}

export function PlayPage() {
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const pinRef = useRef<HTMLInputElement>(null);
  useDocumentTitle('Войти в игру');

  function handlePaste(e: React.ClipboardEvent<HTMLInputElement>) {
    const parsed = parseCodeAndPin(e.clipboardData.getData('text'));
    if (parsed) {
      e.preventDefault();
      setCode(parsed.code);
      setPin(parsed.pin);
      pinRef.current?.focus();
    }
  }

  function handleCodeChange(value: string) {
    const digits = value.replace(/\D/g, '');
    setCode(digits);
    // The code is always 4 digits, so move on to the PIN by itself
    if (digits.length === 4) {
      pinRef.current?.focus();
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await apiJoinGame(code, pin);
      navigate(`/play/${code}/${pin}`);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="play-page">
      <div className="auth-back-wrapper">
        <Button variant="ghost" size="md" icon={ArrowLeft} onClick={() => navigate('/')}>Назад</Button>
      </div>
      <div className="auth-card">
        <h2 className="auth-title">Войти в игру</h2>
        <form onSubmit={handleSubmit} className="auth-form">
          <div className="auth-field">
            <label>Код игры</label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={4}
              placeholder="0000"
              value={code}
              onChange={e => handleCodeChange(e.target.value)}
              onPaste={handlePaste}
              required
              autoFocus
              autoComplete="off"
              className="play-code-input"
            />
          </div>
          <div className="auth-field">
            <label>PIN</label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={4}
              placeholder="0000"
              value={pin}
              ref={pinRef}
              onChange={e => setPin(e.target.value.replace(/\D/g, ''))}
              onPaste={handlePaste}
              onKeyDown={e => {
                // Backspace in an empty PIN goes back to the code
                if (e.key === 'Backspace' && !pin) {
                  e.currentTarget.form?.querySelector<HTMLInputElement>('input')?.focus();
                }
              }}
              required
              autoComplete="off"
              className="play-code-input"
            />
          </div>
          {error && <p className="auth-error">{error}</p>}
          <Button
            type="submit"
            variant="game-start"
            icon={LogIn}
            disabled={loading || code.length !== 4 || pin.length !== 4}
          >
            {loading ? 'Поиск...' : 'Войти в игру'}
          </Button>
          <p className="auth-hint">Код и PIN игры можно вставить одной строкой или ссылкой.</p>
        </form>
      </div>
    </div>
  );
}

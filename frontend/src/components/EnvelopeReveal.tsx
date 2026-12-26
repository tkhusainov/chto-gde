import { useEffect, useState } from 'react';

const DURATION_MS = 1100;

// An envelope that opens over the question for a moment when the host opens it.
// Only a picture: it doesn't block the question or its keys
export function EnvelopeReveal() {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const id = setTimeout(() => setVisible(false), DURATION_MS);
    return () => clearTimeout(id);
  }, []);

  if (!visible) {
    return null;
  }
  return (
    <div className="envelope-reveal" aria-hidden="true">
      <div className="envelope">
        <div className="envelope-letter" />
        <div className="envelope-body" />
        <div className="envelope-flap" />
      </div>
    </div>
  );
}

import { useState, useEffect } from 'react';
import './CityChangeModal.css';

type Props = {
  open: boolean;
  initialCity?: string;
  onSave: (city: string) => void;
  onClose: () => void;
  busy?: boolean;
  error?: string;
};

export default function CityChangeModal({ open, initialCity = '', onSave, onClose, busy = false, error = '' }: Props) {
  const [value, setValue] = useState(initialCity || '');

  useEffect(() => setValue(initialCity || ''), [initialCity]);

  if (!open) return null;

  return (
    <div className="city-modal-overlay">
      <div className="city-modal" role="dialog" aria-modal="true" aria-label="Byt stad">
        <h3>Byt stad</h3>
        <input
          className="user-setup-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Ange stad eller ort"
          autoFocus
          aria-label="Hemstad"
        />
        {error && <p className="sport-error" role="alert">{error}</p>}

        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
          <button
            className="user-setup-button"
            disabled={busy || !value.trim()}
            onClick={() => {
              const v = value.trim();
              if (!v) return;
              onSave(v);
            }}
          >
            {busy ? 'Sparar…' : 'Spara'}
          </button>
          <button className="add-area-button" disabled={busy} onClick={onClose}>Avbryt</button>
        </div>
      </div>
    </div>
  );
}

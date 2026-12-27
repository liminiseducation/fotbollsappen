import type { InputHTMLAttributes } from 'react';
type Props = InputHTMLAttributes<HTMLInputElement> & { id: string; label: string; help?: string; onValue: (value: string) => void };
export default function Field({ id, label, help, onValue, ...input }: Props) {
  return <div className="form-group"><label htmlFor={id}>{label}</label>
    <input id={id} onChange={event => onValue(event.target.value)} aria-describedby={help ? id + '-help' : undefined} {...input}/>
    {help && <p id={id + '-help'} className="sport-muted sport-small">{help}</p>}
  </div>;
}

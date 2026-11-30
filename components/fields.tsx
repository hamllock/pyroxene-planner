"use client";

import type { ReactNode } from "react";

function toNumber(value: string): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function NumberField({
  label,
  value,
  onChange,
  icon,
  min,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  icon?: ReactNode;
  min?: number;
}) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      <span className="input-group">
        {icon}
        <input
          type="number"
          inputMode="numeric"
          min={min}
          value={value === 0 ? "" : value}
          placeholder="0"
          onChange={(e) => onChange(toNumber(e.target.value))}
        />
      </span>
    </label>
  );
}

export function SelectField({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Hint({ label, children }: { label: string; children: ReactNode }) {
  return (
    <span className="hint" tabIndex={0} aria-label={label}>
      ?
      <span className="hint-tip" role="tooltip">
        {children}
      </span>
    </span>
  );
}

export function SwitchRow({
  label,
  value,
  checked,
  onChange,
  hint,
}: {
  label: string;
  value?: string;
  checked: boolean;
  onChange: (value: boolean) => void;
  hint?: ReactNode;
}) {
  const row = (
    <button type="button" role="switch" aria-checked={checked} className={`switch-row${checked ? " on" : ""}`} onClick={() => onChange(!checked)}>
      <span className="switch" aria-hidden="true" />
      <span className="switch-label">{label}</span>
      {value && <span className="switch-value">{value}</span>}
    </button>
  );
  if (!hint) return row;
  return (
    <div className="switch-row-wrap">
      {row}
      <Hint label={`About ${label.toLowerCase()}`}>{hint}</Hint>
    </div>
  );
}

export function SwitchList({ children }: { children: ReactNode }) {
  return <div className="switch-list">{children}</div>;
}

export function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="card">
      <h2 className="card-title">{title}</h2>
      <div className="card-body">{children}</div>
    </section>
  );
}

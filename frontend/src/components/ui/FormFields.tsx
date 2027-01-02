import React, { useEffect, useId, useRef, useState } from 'react';
import { Calendar, Eye, EyeOff } from 'lucide-react';
import {
  converterBrParaIso,
  formatarIsoParaBr,
  formatarMascaraDataBr,
} from '../../utils/formatters';

interface BaseFieldProps {
  label: string;
  error?: string;
  hint?: string;
}

export interface TextFieldProps
  extends BaseFieldProps,
    React.InputHTMLAttributes<HTMLInputElement> {}

export function TextField({ label, error, hint, id, className = '', ...rest }: TextFieldProps) {
  const autoId = useId();
  const inputId = id ?? autoId;

  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={inputId}
        className="text-sm font-semibold text-[var(--color-text)]"
      >
        {label}
      </label>
      <input
        id={inputId}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${inputId}-err` : hint ? `${inputId}-hint` : undefined}
        className={`ebd-input min-h-[44px] w-full rounded-[var(--radius-sm)] border bg-[var(--color-surface)] px-3 py-2 text-base text-[var(--color-text)] placeholder:text-[var(--color-text-muted)] ${
          error ? 'border-[var(--color-error)]' : 'border-[var(--color-border-input)]'
        } ${className}`}
        {...rest}
      />
      {error ? (
        <p id={`${inputId}-err`} className="text-xs font-medium text-[var(--color-error)]">
          {error}
        </p>
      ) : hint ? (
        <p id={`${inputId}-hint`} className="text-xs text-[var(--color-text-muted)]">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export interface PasswordFieldProps
  extends BaseFieldProps,
    Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {}

export function PasswordField({ label, error, hint, id, className = '', ...rest }: PasswordFieldProps) {
  const [visivel, setVisivel] = useState(false);
  const autoId = useId();
  const inputId = id ?? autoId;

  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={inputId}
        className="text-sm font-semibold text-[var(--color-text)]"
      >
        {label}
      </label>
      <div className="relative flex items-center">
        <input
          id={inputId}
          type={visivel ? 'text' : 'password'}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${inputId}-err` : hint ? `${inputId}-hint` : undefined}
          className={`ebd-input min-h-[44px] w-full rounded-[var(--radius-sm)] border bg-[var(--color-surface)] pl-3 pr-12 py-2 text-base text-[var(--color-text)] placeholder:text-[var(--color-text-muted)] ${
            error ? 'border-[var(--color-error)]' : 'border-[var(--color-border-input)]'
          } ${className}`}
          {...rest}
        />
        <button
          type="button"
          onClick={() => setVisivel((v) => !v)}
          aria-label={visivel ? 'Ocultar senha' : 'Mostrar senha'}
          className="absolute right-1 min-h-[40px] min-w-[40px] flex items-center justify-center rounded text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
        >
          {visivel ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
        </button>
      </div>
      {error ? (
        <p id={`${inputId}-err`} className="text-xs font-medium text-[var(--color-error)]">
          {error}
        </p>
      ) : hint ? (
        <p id={`${inputId}-hint`} className="text-xs text-[var(--color-text-muted)]">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export interface TextAreaProps
  extends BaseFieldProps,
    React.TextareaHTMLAttributes<HTMLTextAreaElement> {}

export function TextArea({ label, error, hint, id, className = '', ...rest }: TextAreaProps) {
  const autoId = useId();
  const inputId = id ?? autoId;

  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={inputId}
        className="text-sm font-semibold text-[var(--color-text)]"
      >
        {label}
      </label>
      <textarea
        id={inputId}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${inputId}-err` : hint ? `${inputId}-hint` : undefined}
        className={`ebd-input min-h-[96px] w-full rounded-[var(--radius-sm)] border bg-[var(--color-surface)] px-3 py-2 text-base text-[var(--color-text)] placeholder:text-[var(--color-text-muted)] ${
          error ? 'border-[var(--color-error)]' : 'border-[var(--color-border-input)]'
        } ${className}`}
        {...rest}
      />
      {error ? (
        <p id={`${inputId}-err`} className="text-xs font-medium text-[var(--color-error)]">
          {error}
        </p>
      ) : hint ? (
        <p id={`${inputId}-hint`} className="text-xs text-[var(--color-text-muted)]">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export interface SelectProps
  extends BaseFieldProps,
    React.SelectHTMLAttributes<HTMLSelectElement> {
  options: { value: string; label: string }[];
}

export function Select({ label, error, hint, id, options, className = '', ...rest }: SelectProps) {
  const autoId = useId();
  const inputId = id ?? autoId;

  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={inputId}
        className="text-sm font-semibold text-[var(--color-text)]"
      >
        {label}
      </label>
      <select
        id={inputId}
        aria-invalid={Boolean(error)}
        className={`ebd-input min-h-[44px] w-full rounded-[var(--radius-sm)] border bg-[var(--color-surface)] px-3 py-2 text-base text-[var(--color-text)] ${
          error ? 'border-[var(--color-error)]' : 'border-[var(--color-border-input)]'
        } ${className}`}
        {...rest}
      >
        {options.map((op) => (
          <option key={op.value} value={op.value}>
            {op.label}
          </option>
        ))}
      </select>
      {error ? (
        <p id={`${inputId}-err`} className="text-xs font-medium text-[var(--color-error)]">
          {error}
        </p>
      ) : hint ? (
        <p id={`${inputId}-hint`} className="text-xs text-[var(--color-text-muted)]">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export interface DateFieldBRProps extends BaseFieldProps {
  value: string;
  onChange: (isoDate: string) => void;
  id?: string;
  name?: string;
  required?: boolean;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
}

/**
 * Campo de data sempre exibido em dd/mm/aaaa (independente do idioma do navegador),
 * mantendo o valor controlado e enviado à API no formato ISO AAAA-MM-DD.
 */
export function DateFieldBR({
  label,
  value,
  onChange,
  error,
  hint,
  id,
  name,
  required,
  disabled,
  placeholder = 'dd/mm/aaaa',
  className = '',
}: DateFieldBRProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const nativePickerRef = useRef<HTMLInputElement>(null);
  const [texto, setTexto] = useState(() => formatarIsoParaBr(value));
  const [tocado, setTocado] = useState(false);

  useEffect(() => {
    const isoDoTexto = converterBrParaIso(texto);
    if (value) {
      if (isoDoTexto !== value) {
        setTexto(formatarIsoParaBr(value));
        setTocado(false);
      }
    } else if (isoDoTexto !== null) {
      setTexto('');
      setTocado(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const erroFormato =
    tocado && texto.length > 0 && converterBrParaIso(texto) === null
      ? 'Use o formato dd/mm/aaaa com uma data válida.'
      : undefined;
  const erroFinal = error ?? erroFormato;

  function handleChangeTexto(e: React.ChangeEvent<HTMLInputElement>) {
    const mascarado = formatarMascaraDataBr(e.target.value);
    setTexto(mascarado);
    const iso = converterBrParaIso(mascarado);
    onChange(iso ?? '');
  }

  function handleBlur() {
    setTocado(true);
  }

  function handleAbrirCalendario() {
    const el = nativePickerRef.current;
    if (!el || disabled) return;
    if (typeof el.showPicker === 'function') {
      try {
        el.showPicker();
        return;
      } catch {
        // Fallback para focus/click em navegadores sem permissão
      }
    }
    el.focus();
    el.click();
  }

  function handleChangeNativo(e: React.ChangeEvent<HTMLInputElement>) {
    const iso = e.target.value;
    setTexto(formatarIsoParaBr(iso));
    setTocado(false);
    onChange(iso);
  }

  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={inputId}
        className="text-sm font-semibold text-[var(--color-text)]"
      >
        {label}
      </label>
      <div className="relative flex items-center">
        <input
          id={inputId}
          name={name}
          type="text"
          inputMode="numeric"
          autoComplete="bday"
          maxLength={10}
          placeholder={placeholder}
          value={texto}
          onChange={handleChangeTexto}
          onBlur={handleBlur}
          required={required}
          disabled={disabled}
          aria-invalid={Boolean(erroFinal)}
          aria-describedby={erroFinal ? `${inputId}-err` : hint ? `${inputId}-hint` : undefined}
          className={`ebd-input min-h-[44px] w-full rounded-[var(--radius-sm)] border bg-[var(--color-surface)] pl-3 pr-12 py-2 text-base text-[var(--color-text)] placeholder:text-[var(--color-text-muted)] tabular-nums ${
            erroFinal ? 'border-[var(--color-error)]' : 'border-[var(--color-border-input)]'
          } ${className}`}
        />
        <input
          ref={nativePickerRef}
          type="date"
          tabIndex={-1}
          aria-hidden="true"
          value={value}
          onChange={handleChangeNativo}
          disabled={disabled}
          className="sr-only"
        />
        <button
          type="button"
          onClick={handleAbrirCalendario}
          disabled={disabled}
          aria-label={`Abrir calendário para ${label}`}
          title="Selecionar no calendário"
          className="absolute right-1 min-h-[40px] min-w-[40px] flex items-center justify-center rounded text-[var(--color-text-muted)] hover:text-[var(--color-text)] disabled:opacity-50 cursor-pointer"
        >
          <Calendar className="w-5 h-5" />
        </button>
      </div>
      {erroFinal ? (
        <p id={`${inputId}-err`} className="text-xs font-medium text-[var(--color-error)]">
          {erroFinal}
        </p>
      ) : hint ? (
        <p id={`${inputId}-hint`} className="text-xs text-[var(--color-text-muted)]">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

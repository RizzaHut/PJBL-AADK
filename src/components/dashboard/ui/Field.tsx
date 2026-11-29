interface FieldProps {
  id: string;
  label: string;
  hint?: string;
  /** Galat validasi (dari ActionResult.kolom). */
  galat?: string;
  children: React.ReactNode;
}

/**
 * Pembungkus kolom form: label, hint, dan galat inline. `children` harus berupa
 * input/select/textarea dengan `id` yang sama; beri `aria-describedby` lewat
 * `idDeskripsi(id)` supaya hint dan galat dibacakan.
 */
export function Field({ id, label, hint, galat, children }: FieldProps) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {hint ? (
        <div className="hint" id={`${id}-hint`}>
          {hint}
        </div>
      ) : null}
      {galat ? (
        <div className="err" id={`${id}-err`} role="alert">
          {galat}
        </div>
      ) : null}
    </div>
  );
}

/** Nilai aria-describedby untuk input di dalam <Field>. */
export function idDeskripsi(id: string, ada: { hint?: boolean; galat?: boolean }): string | undefined {
  const ids = [ada.hint ? `${id}-hint` : "", ada.galat ? `${id}-err` : ""].filter(Boolean);
  return ids.length ? ids.join(" ") : undefined;
}

type InputProps = React.InputHTMLAttributes<HTMLInputElement> & { galat?: boolean };

export function Input({ galat, className, ...sisa }: InputProps) {
  return (
    <input
      {...sisa}
      className={className ? `inp ${className}` : "inp"}
      aria-invalid={galat ? true : undefined}
    />
  );
}

type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement> & { galat?: boolean };

export function Select({ galat, className, children, ...sisa }: SelectProps) {
  return (
    <select
      {...sisa}
      className={className ? `inp sel ${className}` : "inp sel"}
      aria-invalid={galat ? true : undefined}
    >
      {children}
    </select>
  );
}

type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement> & { galat?: boolean };

export function Textarea({ galat, className, ...sisa }: TextareaProps) {
  return (
    <textarea
      {...sisa}
      className={className ? `inp ${className}` : "inp"}
      aria-invalid={galat ? true : undefined}
    />
  );
}

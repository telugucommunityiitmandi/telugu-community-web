import {
  createContext,
  useContext,
  useId,
  type ComponentProps,
  type AriaAttributes,
  type ReactNode,
} from "react";

interface FieldContextValue {
  id: string;
  describedBy?: string;
  invalid: boolean;
}

const FieldContext = createContext<FieldContextValue | null>(null);

interface FieldProps {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}

export function Field({ label, htmlFor, hint, error, children }: FieldProps) {
  const generatedId = useId();
  const id = htmlFor ?? `field-${generatedId}`;
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <FieldContext.Provider value={{ id, describedBy, invalid: Boolean(error) }}>
      <div className="grid gap-1.5">
        <label className="text-sm font-semibold text-text" htmlFor={id}>{label}</label>
        {children}
        {hint && <p className="text-sm text-muted" id={hintId}>{hint}</p>}
        {error && <p className="text-sm text-accent" id={errorId} role="alert">{error}</p>}
      </div>
    </FieldContext.Provider>
  );
}

function useFieldControl(
  id?: string,
  describedBy?: string,
  invalid?: AriaAttributes["aria-invalid"],
) {
  const field = useContext(FieldContext);
  return {
    id: id ?? field?.id,
    "aria-describedby": describedBy ?? field?.describedBy,
    "aria-invalid": invalid ?? (field?.invalid || undefined),
  };
}

const controlClasses =
  "min-h-11 w-full border border-border-strong bg-bg px-3 py-2 text-text";

export function Input({ className = "", id, "aria-describedby": describedBy, "aria-invalid": invalid, ...props }: ComponentProps<"input">) {
  return (
    <input
      {...props}
      {...useFieldControl(id, describedBy, invalid)}
      className={`${controlClasses} ${className}`.trim()}
    />
  );
}

export function Select({ className = "", id, "aria-describedby": describedBy, "aria-invalid": invalid, ...props }: ComponentProps<"select">) {
  return (
    <select
      {...props}
      {...useFieldControl(id, describedBy, invalid)}
      className={`${controlClasses} ${className}`.trim()}
    />
  );
}

export function Textarea({ className = "", id, "aria-describedby": describedBy, "aria-invalid": invalid, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      {...props}
      {...useFieldControl(id, describedBy, invalid)}
      className={`${controlClasses} min-h-28 ${className}`.trim()}
    />
  );
}

export function Checkbox({ className = "", id, "aria-describedby": describedBy, "aria-invalid": invalid, ...props }: ComponentProps<"input">) {
  return (
    <input
      {...props}
      type="checkbox"
      {...useFieldControl(id, describedBy, invalid)}
      className={`size-5 shrink-0 border border-border-strong accent-accent ${className}`.trim()}
    />
  );
}

interface FieldErrorProps {
  id: string;
  message: string | undefined;
}

/** Error text shown right under its field. The field points at it with aria-describedby. */
export function FieldError({ id, message }: FieldErrorProps) {
  if (message === undefined) return null;
  return (
    <p id={id} className="field-error">
      {message}
    </p>
  );
}


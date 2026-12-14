// Red message under a field.
// role="alert" makes screen readers read it out as soon as it appears.
type FieldErrorProps = {
  id: string;
  message: string | null;
};

export default function FieldError({ id, message }: FieldErrorProps) {
  if (!message) return null;

  return (
    <p id={id} role="alert" className="mt-3 text-sm text-error">
      {message}
    </p>
  );
}

import type { FieldErrorState } from '../../hooks/useFieldError';

type FieldErrorProps = Readonly<{ error: FieldErrorState; onClear: () => void }>;

export function FieldError({ error, onClear }: FieldErrorProps) {
  return (
    <div className={`collapsible${error ? ' collapsible--open' : ''}`}>
      <div
        className={`error-message${error?.phase === 'exiting' ? ' error-message--exit' : ''}`}
        onAnimationEnd={() => { if (error?.phase === 'exiting') onClear(); }}
      >
        {error?.text}
      </div>
    </div>
  );
}

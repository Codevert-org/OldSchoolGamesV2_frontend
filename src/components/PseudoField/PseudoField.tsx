import InvalidIcon from '../../assets/icons/InvalidIcon';
import ValidIcon from '../../assets/icons/ValidIcon';
import type { usePseudoField } from '../../hooks/usePseudoField';
import { FieldError } from '../FieldError/FieldError';
import { FormLine } from '../FormLine/FormLine';

type PseudoFieldProps = Readonly<{
  field: ReturnType<typeof usePseudoField>;
  required?: boolean;
}>;

const STATUS_CLASSES = { idle: '', checking: '', available: ' field-valid', taken: ' field-error' };

export function PseudoField({ field, required }: PseudoFieldProps) {
  return (
    <>
      <div className={`field-wrapper${STATUS_CLASSES[field.status]}`}>
        <FormLine name="pseudo" required={required} value={field.pseudo} onChange={field.handleChange} />
        {field.status === 'available' && <ValidIcon className="field-icon field-icon--valid" size={14} />}
        {field.status === 'taken' && <InvalidIcon className="field-icon field-icon--invalid" size={14} />}
      </div>
      <FieldError error={field.error} onClear={field.clearError} />
    </>
  );
}

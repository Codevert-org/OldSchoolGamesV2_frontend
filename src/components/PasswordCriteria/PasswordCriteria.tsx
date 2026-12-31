import { validatePassword } from '../../utils/validation';

const PASSWORD_CRITERIA = [
  { key: 'length',    label: '8–16 characters' },
  { key: 'uppercase', label: 'Uppercase' },
  { key: 'lowercase', label: 'Lowercase' },
  { key: 'digit',     label: 'Number' },
  { key: 'special',   label: 'Special character' },
] as const;

function criterionClass(met: boolean, touched: boolean): string {
  if (met) return 'criterion-ok';
  if (touched) return 'criterion-ko';
  return 'criterion-neutral';
}

type PasswordCriteriaProps = Readonly<{ password: string; touched: boolean; open: boolean }>;

export function PasswordCriteria({ password, touched, open }: PasswordCriteriaProps) {
  const result = validatePassword(password);

  return (
    <div className={`collapsible${open ? ' collapsible--open' : ''}`}>
      <ul className="password-criteria">
        {PASSWORD_CRITERIA.map(({ key, label }) => (
          <li key={key} className={criterionClass(result[key], touched)}>
            {result[key] ? '[x]' : '[ ]'} {label}
          </li>
        ))}
      </ul>
    </div>
  );
}

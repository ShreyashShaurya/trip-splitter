import { formatPercent, formatRupees, parseHundredths } from '../lib/money';
import { sumShareInputs } from '../lib/validation';
import type { ExpenseFormErrors, ExpenseFormValues } from '../lib/validation';
import type { Member, SplitType } from '../types';
import type { SetField } from './ExpenseForm';
import { errorProps } from './errorProps';
import { FieldError } from './FieldError';

const SPLIT_OPTIONS: { type: SplitType; label: string }[] = [
  { type: 'equal', label: 'Equally' },
  { type: 'exact', label: 'Exact amounts' },
  { type: 'percent', label: 'Percentages' },
];

interface SplitFieldsProps {
  values: ExpenseFormValues;
  errors: ExpenseFormErrors;
  members: readonly Member[];
  setField: SetField;
}

export function SplitFields({ values, errors, members, setField }: SplitFieldsProps) {
  const splitErrorId = 'split-error';

  const toggleMember = (memberId: string, checked: boolean) => {
    setField(
      'equalMemberIds',
      checked
        ? [...values.equalMemberIds, memberId]
        : values.equalMemberIds.filter((id) => id !== memberId),
    );
  };

  const isExact = values.splitType === 'exact';
  const shareInputs = isExact ? values.exactShares : values.percentShares;

  const setShare = (memberId: string, text: string) => {
    if (isExact) setField('exactShares', { ...values.exactShares, [memberId]: text });
    else setField('percentShares', { ...values.percentShares, [memberId]: text });
  };

  return (
    <fieldset className="split">
      <legend>Split</legend>

      <div className="split__types" role="radiogroup" aria-label="Split type">
        {SPLIT_OPTIONS.map((option) => (
          <label key={option.type} className="choice">
            <input
              type="radio"
              name="splitType"
              value={option.type}
              checked={values.splitType === option.type}
              onChange={() => {
                setField('splitType', option.type);
              }}
            />
            {option.label}
          </label>
        ))}
      </div>

      {values.splitType === 'equal' ? (
        <div className="split__members">
          {members.map((member) => (
            <label key={member.id} className="choice">
              <input
                type="checkbox"
                checked={values.equalMemberIds.includes(member.id)}
                onChange={(event) => {
                  toggleMember(member.id, event.target.checked);
                }}
                {...errorProps(splitErrorId, errors.split)}
              />
              {member.name}
            </label>
          ))}
        </div>
      ) : (
        <div className="split__shares">
          {members.map((member) => {
            const inputId = `share-${member.id}`;
            const errorId = `${inputId}-error`;
            const ownError = errors.shares?.[member.id];
            return (
              <div key={member.id} className="share-row">
                <label htmlFor={inputId}>{member.name}</label>
                <div className="input-affix">
                  <span aria-hidden="true">{isExact ? '₹' : '%'}</span>
                  <input
                    id={inputId}
                    type="text"
                    inputMode="decimal"
                    placeholder="0"
                    value={shareInputs[member.id] ?? ''}
                    onChange={(event) => {
                      setShare(member.id, event.target.value);
                    }}
                    {...(ownError === undefined
                      ? errorProps(splitErrorId, errors.split)
                      : errorProps(errorId, ownError))}
                  />
                </div>
                <FieldError id={errorId} message={ownError} />
              </div>
            );
          })}
          <SplitTotal values={values} members={members} />
        </div>
      )}

      <FieldError id={splitErrorId} message={errors.split} />
    </fieldset>
  );
}

/** Live running total, so the user can see how much is still to assign while typing. */
function SplitTotal({ values, members }: { values: ExpenseFormValues; members: readonly Member[] }) {
  if (values.splitType === 'exact') {
    const assigned = sumShareInputs(values.exactShares, members);
    const amount = parseHundredths(values.amount);
    if (assigned === null) return null;
    return (
      <p className="field-hint" aria-live="polite">
        Assigned {formatRupees(assigned)}
        {amount.ok ? ` of ${formatRupees(amount.value)}` : ''}
      </p>
    );
  }
  const assigned = sumShareInputs(values.percentShares, members);
  if (assigned === null) return null;
  return (
    <p className="field-hint" aria-live="polite">
      Assigned {formatPercent(assigned)}% of 100%
    </p>
  );
}

import { describeBalance } from '../lib/balances';
import { useAppSelector } from '../store/hooks';
import { selectBalances, selectMemberNames } from '../store/selectors';

function balanceClass(amount: number): string {
  if (amount > 0) return 'balance balance--positive';
  if (amount < 0) return 'balance balance--negative';
  return 'balance';
}

export function BalanceList() {
  const balances = useAppSelector(selectBalances);
  const names = useAppSelector(selectMemberNames);

  return (
    <section aria-labelledby="balances-heading">
      <h2 id="balances-heading">Balances</h2>
      <ul className="balances">
        {balances.map((balance) => (
          <li key={balance.memberId} className={balanceClass(balance.amount)}>
            <span className="balance__name">{names.get(balance.memberId) ?? balance.memberId}</span>
            <span className="balance__status">{describeBalance(balance.amount)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

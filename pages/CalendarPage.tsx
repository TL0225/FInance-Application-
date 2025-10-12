import { BankingCalendar } from "../components/banking-calendar";
import { useFinanceStore } from "../store/useFinanceStore";

export function CalendarPage() {
  const { accounts, transactions } = useFinanceStore();

  return (
    <BankingCalendar
      accounts={accounts}
      transactions={transactions}
    />
  );
}
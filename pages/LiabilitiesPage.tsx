import { Liabilities } from "../components/liabilities";
import { useFinanceStore } from "../store/useFinanceStore";

interface LiabilitiesPageProps {
  setCurrentView: (view: string) => void;
}

export function LiabilitiesPage({ setCurrentView }: LiabilitiesPageProps) {
  const {
    accounts,
    transactions,
    dues,
  } = useFinanceStore();

  return (
    <Liabilities
      accounts={accounts}
      transactions={transactions}
      dues={dues}
      setCurrentView={setCurrentView}
    />
  );
}
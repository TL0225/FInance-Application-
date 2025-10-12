import { SimplifiedDashboard } from "../components/simplified-dashboard";
import { useFinanceStore } from "../store/useFinanceStore";

interface DashboardPageProps {
  onNavigate?: (view: string) => void;
}

export function DashboardPage({ onNavigate }: DashboardPageProps) {
  const { 
    accounts, 
    transactions, 
    totalBalance, 
    user,
    stockAssets,
    realEstateAssets,
    cryptoAssets,
    dynamicAssets,
    receipts,
    goals,
    inventoryItems
  } = useFinanceStore();

  return (
    <SimplifiedDashboard
      accounts={accounts}
      transactions={transactions}
      totalBalance={totalBalance}
      user={user}
      stockAssets={stockAssets}
      realEstateAssets={realEstateAssets}
      cryptoAssets={cryptoAssets}
      dynamicAssets={dynamicAssets}
      receipts={receipts}
      goals={goals}
      inventoryItems={inventoryItems}
      onNavigate={onNavigate}
    />
  );
}
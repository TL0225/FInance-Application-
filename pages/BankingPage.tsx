import { Banking } from "../components/banking-improved";
import { useFinanceStore } from "../store/useFinanceStore";
import { useEffect, useState } from "react";

export function BankingPage() {
  const store = useFinanceStore();
  const [forceUpdate, setForceUpdate] = useState(0);

  // Force re-render when accounts change
  useEffect(() => {
    setForceUpdate(prev => prev + 1);
  }, [store.accounts]);

  const {
    accounts,
    transactions,
    dues,
    dueFiles,
    addAccount,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    updateAccount,
    deleteAccount,
    addDue,
    updateDue,
    deleteDue,
    addDueFile,
    deleteDueFile,
  } = store;

  return (
    <Banking
      accounts={accounts}
      transactions={transactions}
      dues={dues}
      dueFiles={dueFiles}
      addAccount={addAccount}
      addTransaction={addTransaction}
      updateTransaction={updateTransaction}
      deleteTransaction={deleteTransaction}
      updateAccount={updateAccount}
      deleteAccount={deleteAccount}
      addDue={addDue}
      updateDue={updateDue}
      deleteDue={deleteDue}
      addDueFile={addDueFile}
      deleteDueFile={deleteDueFile}
    />
  );
}
import { Goals } from "../components/goals";
import { useFinanceStore } from "../store/useFinanceStore";

export function GoalsPage() {
  const {
    goals,
    goalContributions,
    goalMilestones,
    goalFiles,
    accounts,
    addGoal,
    updateGoal,
    updateGoalPriorities,
    deleteGoal,
    addGoalContribution,
    updateGoalContribution,
    deleteGoalContribution,
    addGoalMilestone,
    updateGoalMilestone,
    deleteGoalMilestone,
    addGoalFile,
    updateGoalFile,
    deleteGoalFile,
  } = useFinanceStore();

  return (
    <Goals
      goals={goals}
      goalContributions={goalContributions}
      goalMilestones={goalMilestones}
      goalFiles={goalFiles}
      accounts={accounts}
      addGoal={addGoal}
      updateGoal={updateGoal}
      updateGoalPriorities={updateGoalPriorities}
      deleteGoal={deleteGoal}
      addGoalContribution={addGoalContribution}
      updateGoalContribution={updateGoalContribution}
      deleteGoalContribution={deleteGoalContribution}
      addGoalMilestone={addGoalMilestone}
      updateGoalMilestone={updateGoalMilestone}
      deleteGoalMilestone={deleteGoalMilestone}
      addGoalFile={addGoalFile}
      updateGoalFile={updateGoalFile}
      deleteGoalFile={deleteGoalFile}
    />
  );
}
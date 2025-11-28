import DashboardClient from "./DashboardClient";
import { loadDashboardData } from "@/lib/server/dashboard/loadDashboardData";

const DashboardPage = async () => {
  const {
    dashboard,
    insights,
    userSettings,
    customizations,
    quickStart,
    onboarding,
  } = await loadDashboardData();

  return (
    <DashboardClient
      initialDashboardData={dashboard}
      initialStudyInsights={insights}
      initialUserSettings={userSettings}
      initialCustomizations={customizations}
      initialQuickStart={quickStart}
      initialOnboarding={onboarding}
    />
  );
};

export default DashboardPage;

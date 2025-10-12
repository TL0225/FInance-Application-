import React, { useState, lazy, Suspense } from "react";
import { Settings } from "../components/settings";
import { useFinanceStore } from "../store/useFinanceStore";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { LoadingScreen } from "../components/LoadingScreen";
import { MemoryStatusIndicator } from "../components/MemoryStatusIndicator";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";

// Lazy load performance dashboard to reduce initial memory usage
const PerformanceDashboard = lazy(() => 
  import("../components/PerformanceDashboard").then(module => ({
    default: module.PerformanceDashboard
  }))
);

export function SettingsPage() {
  const [activeTab, setActiveTab] = useState("settings");
  const {
    user,
    setUser,
    updateUser,
    clearUser,
    updatePassword,
    logoutUser,
    customStockPrices,
    addCustomStockPrice,
    updateCustomStockPrice,
    deleteCustomStockPrice,
    loginSessions,
    addLoginSession,
    revokeLoginSession,
    exportDataAsJSON,
    exportDataAsCSV,
    exportDataAsTextSummary,
    exportDataAsEncryptedJSON,
    importDataFromJSON,
    importDataFromEncryptedJSON,
  } = useFinanceStore();

  return (
    <div className="container mx-auto p-6 space-y-6">
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="settings">App Settings</TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
          <TabsTrigger value="memory">Memory</TabsTrigger>
        </TabsList>

        <TabsContent value="settings" className="space-y-4">
          <Settings
            user={user}
            setUser={setUser}
            updateUser={updateUser}
            clearUser={clearUser}
            updatePassword={updatePassword}
            logoutUser={logoutUser}
            customStockPrices={customStockPrices}
            addCustomStockPrice={addCustomStockPrice}
            updateCustomStockPrice={updateCustomStockPrice}
            deleteCustomStockPrice={deleteCustomStockPrice}
            loginSessions={loginSessions}
            addLoginSession={addLoginSession}
            revokeLoginSession={revokeLoginSession}
            exportDataAsJSON={exportDataAsJSON}
            exportDataAsCSV={exportDataAsCSV}
            exportDataAsTextSummary={exportDataAsTextSummary}
            exportDataAsEncryptedJSON={exportDataAsEncryptedJSON}
            importDataFromJSON={importDataFromJSON}
            importDataFromEncryptedJSON={importDataFromEncryptedJSON}
          />
        </TabsContent>

        <TabsContent value="performance" className="space-y-4">
          {/* Only load performance dashboard when tab is active */}
          {activeTab === "performance" && (
            <Suspense fallback={<LoadingScreen />}>
              <PerformanceDashboard />
            </Suspense>
          )}
        </TabsContent>

        <TabsContent value="memory" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Memory Management</CardTitle>
            </CardHeader>
            <CardContent>
              <MemoryStatusIndicator />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
// Debug utility to check profiles and reset authentication
// Open browser console and run: window.debugAuth()

import { loadFromIndexedDB, clearIndexedDB } from './indexedDBUtils';

export const setupAuthDebug = () => {
  if (typeof window !== 'undefined') {
    (window as any).debugAuth = async () => {
      try {
        const data = await loadFromIndexedDB();
        if (!data) {
          console.log("No data found in IndexedDB");
          return;
        }

        console.log("=== AUTHENTICATION DEBUG (IndexedDB) ===");
        console.log("Profiles:", data.authState?.profiles?.length || 0);
        
        if (data.authState?.profiles) {
          data.authState.profiles.forEach((profile: any, index: number) => {
            console.log(`\n--- Profile ${index + 1} ---`);
            console.log("Name:", profile.name);
            console.log("Username:", profile.username);
            console.log("Password:", profile.password); // Shows actual password
            console.log("ID:", profile.id);
            console.log("Created:", new Date(profile.createdDate).toLocaleString());
          });
        }

        console.log("\n=== COMMANDS ===");
        console.log("To reset all profiles: window.clearAllProfiles()");
        console.log("To logout: window.forceLogout()");
      } catch (error) {
        console.error("Error loading auth data from IndexedDB:", error);
      }
    };

    (window as any).clearAllProfiles = async () => {
      if (confirm("This will delete ALL profiles and data from IndexedDB. Are you sure?")) {
        try {
          await clearIndexedDB();
          window.location.reload();
          console.log("All IndexedDB data cleared. Page will reload.");
        } catch (error) {
          console.error("Error clearing IndexedDB:", error);
        }
      }
    };

    (window as any).forceLogout = async () => {
      try {
        const data = await loadFromIndexedDB();
        if (data) {
          // For force logout, we'll just clear all data and reload
          // This ensures a clean logout state
          await clearIndexedDB();
          window.location.reload();
          console.log("Logged out and IndexedDB cleared. Page will reload.");
        }
      } catch (error) {
        console.error("Error during force logout:", error);
      }
    };

    console.log("🔧 Auth debug tools loaded (IndexedDB only)!");
    console.log("Run window.debugAuth() to see profile info");
  }
};

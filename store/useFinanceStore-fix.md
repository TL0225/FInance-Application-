# Fix Plan for useFinanceStore.ts

## Key Changes Needed:

1. **Add helper function** (DONE):
```typescript
const updateProfileData = (
  prev: AppState,
  profileId: string,
  updates: Partial<ProfileData>
): AppState => {
  const currentProfile = prev.profileData[profileId];
  if (!currentProfile) return prev;
  
  return {
    ...prev,
    profileData: {
      ...prev.profileData,
      [profileId]: {
        ...currentProfile,
        ...updates
      } as ProfileData
    }
  };
};
```

2. **Pattern to replace throughout**:

FROM:
```typescript
setState(prev => ({
  ...prev,
  profileData: {
    ...prev.profileData,
    [prev.authState.currentProfileId!]: {
      ...prev.profileData[prev.authState.currentProfileId!],
      someField: newValue
    }
  }
}));
```

TO:
```typescript
const profileId = state.authState.currentProfileId;
if (!profileId) return;

const profile = state.profileData[profileId];
if (!profile) return;

setState(prev => updateProfileData(prev, profileId, {
  someField: newValue
}));
```

3. **Fix export functions** - They currently pass ProfileData but should pass the entire export data structure

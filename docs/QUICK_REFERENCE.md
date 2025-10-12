# Quick Reference Guide

## 📁 Where Are Files Stored?

**Answer**: All files are stored as **base64-encoded strings in browser localStorage**.

### File Storage Locations:

1. **Receipts** → `profileData[profileId].receipts[].upload`
2. **Inventory Pictures** → `profileData[profileId].inventoryItems[].picture`
3. **Goal Files** → `profileData[profileId].goalFiles[].content`
4. **Due Files** → `profileData[profileId].dueFiles[].content`
5. **Transaction Receipts** → `profileData[profileId].transactions[].receipt`

### Storage Limits:
- **Maximum**: ~5-10MB total (browser dependent)
- **Per File Recommendation**: Keep under 1MB
- **Format**: Base64 text (33% larger than original file)

## 🐛 Bug Status

### ✅ All Major Bugs Fixed:
1. ✅ Authentication auto-login working
2. ✅ Profile data isolation complete
3. ✅ Inventory page fills entire screen
4. ✅ No authentication dialogs appear
5. ✅ Performance optimized (debounced saves, memoization)
6. ✅ useEffect dependencies corrected

### No Known Blocking Bugs 🎉

## 🔧 Useful Console Commands

```javascript
// View all profiles and their passwords
window.debugAuth()

// Force logout
window.forceLogout()

// Clear all data (WARNING: Cannot undo!)
window.clearAllProfiles()

// Check localStorage usage
const data = localStorage.getItem('finance-app-data');
console.log(`Storage used: ${(data.length / 1024 / 1024).toFixed(2)} MB`);

// Get current profile's data
const appData = JSON.parse(localStorage.getItem('finance-app-data'));
const profileId = appData.authState.currentProfileId;
console.log(appData.profileData[profileId]);
```

## 📊 Data Structure

```
localStorage['finance-app-data']
└── {
    authState: {
      isAuthenticated: true,
      currentProfileId: "123",
      profiles: [...],
      sessionConfig: {...}
    },
    profileData: {
      "123": {  // ← Each profile is isolated
        user: {...},
        accounts: [...],
        transactions: [...],
        receipts: [{ upload: "base64..." }],  // ← Files here
        inventoryItems: [{ picture: "base64..." }],  // ← Files here
        goals: [...],
        goalFiles: [{ content: "base64..." }],  // ← Files here
        dues: [...],
        dueFiles: [{ content: "base64..." }],  // ← Files here
        stockAssets: [...],
        realEstateAssets: [...]
      }
    }
}
```

## 🎯 Key Features

### Authentication
- ✅ **Auto-login**: Creates default profile automatically
- ✅ **Multi-profile**: Each profile has isolated data
- ✅ **Session persistence**: Stays logged in by default
- ✅ **No UI**: No login screens (works in background)

### Data Management
- ✅ **Profile isolation**: Data never leaks between profiles
- ✅ **Auto-save**: Saves to localStorage automatically (100ms debounce)
- ✅ **Export options**: JSON, CSV, Text Summary
- ✅ **File compression**: Images are compressed before storage

### Security Settings (Optional)
- Location: **Settings → Security**
- Can enable re-authentication on close
- Can set session duration (1-90 days)
- Can see active sessions

## 🚨 Important Notes

### Data Backup
⚠️ **Always export your data regularly!**
- Go to **Settings → Export → Export as JSON**
- Save the file somewhere safe
- Browser data can be lost if cleared

### File Size Management
⚠️ **Keep files small to avoid quota issues**
- Compress images before uploading
- Use JPEG instead of PNG for photos
- Avoid large PDF files
- Delete old receipts/files you don't need

### Browser Compatibility
✅ Works in all modern browsers:
- Chrome/Edge ✅
- Firefox ✅
- Safari ✅
- Mobile browsers ✅

### What Happens If...

**Q: I clear my browser data?**
A: All your app data will be lost (unless you exported it first)

**Q: I hit the storage limit?**
A: You'll see an error in the console. Delete old files or export and clear data.

**Q: I want to switch profiles?**
A: Settings → User Profile → Logout, then create/login to another profile

**Q: I forget my password?**
A: Run `window.debugAuth()` in console to see all passwords

**Q: I want to start fresh?**
A: Run `window.clearAllProfiles()` in console (WARNING: Deletes everything!)

## 📱 Mobile Usage

All features work on mobile:
- ✅ Responsive layout
- ✅ Touch-friendly buttons
- ✅ Mobile sidebar
- ✅ File uploads work
- ✅ Dark mode

## 🎨 Customization

### Theme
- Light/Dark mode toggle in top-right corner
- Automatically follows system preference
- Preference saved in localStorage

### Sidebar
- Desktop: Resizable (drag the edge)
- Range: 180px - 400px
- Collapsed mode when < 200px

### Layout
- All pages fill entire screen
- Consistent padding and spacing
- Smooth transitions

## 📞 Need Help?

### Debug Mode
Enable by opening browser console (F12) and checking for:
- Error messages (red text)
- Warning messages (yellow text)
- Storage quota warnings

### Common Issues

**Issue**: "Can't upload files"
→ Check file size (keep under 1MB)
→ Check console for quota errors

**Issue**: "Data not saving"
→ Check if private/incognito mode (localStorage disabled)
→ Check console for errors

**Issue**: "Performance slow"
→ Too much data in localStorage
→ Export and clear old data

**Issue**: "Can't see my data"
→ Check if logged in with correct profile
→ Run `window.debugAuth()` to see current profile

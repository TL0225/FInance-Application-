# Windows Hybrid App Deployment Guide

## Current State vs. Required State

### ❌ Current Implementation (Browser-Based)
**Storage**: Browser localStorage
- ✅ Works in web browsers
- ❌ Files are NOT hidden from system searches
- ❌ Data is accessible via browser DevTools
- ❌ Can be cleared by browser settings
- ❌ Limited to ~5-10MB storage
- ❌ Plain text storage (base64, not encrypted)

### ✅ Required for Windows Hybrid App

**Storage**: Native File System with Encryption
- ✅ Files stored in app-specific directory
- ✅ Hidden from normal file searches
- ✅ Encrypted at rest
- ✅ Only accessible through the app
- ✅ No storage size limits
- ✅ Persistent across system operations

## Recommended Technologies for Windows Hybrid App

### Option 1: Electron (Recommended)
**Pros**:
- Full Node.js access
- Native file system APIs
- Built-in encryption libraries
- Cross-platform (Windows, Mac, Linux)
- Large ecosystem

**Implementation**:
```javascript
// Use Electron's IPC for secure file operations
const { ipcRenderer } = require('electron');

// Save encrypted data
ipcRenderer.invoke('save-data', encryptedData);

// Load encrypted data
const data = await ipcRenderer.invoke('load-data');
```

### Option 2: Tauri
**Pros**:
- Smaller bundle size than Electron
- Rust-based backend (more secure)
- Native file system access
- Better performance

**Implementation**:
```javascript
// Use Tauri's invoke API
import { invoke } from '@tauri-apps/api/tauri';

// Save encrypted data
await invoke('save_data', { data: encryptedData });

// Load encrypted data
const data = await invoke('load_data');
```

### Option 3: NW.js
**Pros**:
- Similar to Electron
- Direct access to Node.js APIs
- Chromium-based

## File Storage Architecture for Hybrid App

### 1. Storage Location

**Windows**:
```
C:\Users\{USERNAME}\AppData\Roaming\FinanceApp\
├── data\
│   ├── profiles.encrypted      # Profile data
│   ├── receipts\               # Receipt files
│   ├── inventory\              # Inventory images
│   ├── goals\                  # Goal attachments
│   └── dues\                   # Due files
├── config.json                 # App configuration
└── .lock                       # File lock
```

**Why AppData\Roaming?**
- Hidden from normal file explorers by default
- User-specific (multi-user support)
- Survives app updates
- Standard Windows practice
- Not indexed by Windows Search (configurable)

### 2. Encryption Implementation

**Required Changes**:

1. **Add Encryption Library**:
```bash
npm install crypto-js
# or for Electron/Node.js native crypto
```

2. **Encrypt Before Storage**:
```typescript
import CryptoJS from 'crypto-js';

// Encryption key (derived from user password or system key)
const ENCRYPTION_KEY = 'user-derived-key-here';

// Encrypt data
function encryptData(data: any): string {
  const jsonString = JSON.stringify(data);
  return CryptoJS.AES.encrypt(jsonString, ENCRYPTION_KEY).toString();
}

// Decrypt data
function decryptData(encrypted: string): any {
  const bytes = CryptoJS.AES.decrypt(encrypted, ENCRYPTION_KEY);
  const jsonString = bytes.toString(CryptoJS.enc.Utf8);
  return JSON.parse(jsonString);
}
```

3. **File System Operations** (Electron example):
```typescript
// In Electron main process
const fs = require('fs');
const path = require('path');
const { app } = require('electron');

// Get app data path
const userDataPath = app.getPath('userData');
const dataDir = path.join(userDataPath, 'data');

// Ensure directory exists
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Save encrypted data
function saveEncryptedData(filename, data) {
  const encrypted = encryptData(data);
  const filePath = path.join(dataDir, filename);
  fs.writeFileSync(filePath, encrypted, 'utf8');
}

// Load encrypted data
function loadEncryptedData(filename) {
  const filePath = path.join(dataDir, filename);
  if (!fs.existsSync(filePath)) return null;
  
  const encrypted = fs.readFileSync(filePath, 'utf8');
  return decryptData(encrypted);
}
```

### 3. File Upload Handling

**Current**: Base64 in localStorage
**Hybrid App**: Save as actual files

```typescript
// Save uploaded file to app directory
async function saveUploadedFile(
  file: File, 
  category: 'receipts' | 'inventory' | 'goals' | 'dues'
): Promise<string> {
  const fileId = Date.now().toString();
  const extension = file.name.split('.').pop();
  const filename = `${fileId}.${extension}`;
  
  // In Electron:
  const buffer = await file.arrayBuffer();
  const filePath = path.join(dataDir, category, filename);
  
  // Save file
  fs.writeFileSync(filePath, Buffer.from(buffer));
  
  // Return file reference (not base64)
  return filename;
}

// Load file when needed
async function loadFile(category: string, filename: string): Promise<string> {
  const filePath = path.join(dataDir, category, filename);
  const buffer = fs.readFileSync(filePath);
  
  // Convert to base64 for display
  return `data:image/jpeg;base64,${buffer.toString('base64')}`;
}
```

## Migration Plan

### Step 1: Package as Electron App

**Install Electron**:
```bash
npm install --save-dev electron electron-builder
```

**Create Electron Main Process** (`electron/main.js`):
```javascript
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow;

app.whenReady().then(() => {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    }
  });

  mainWindow.loadURL('http://localhost:3000'); // Your React app
});

// IPC handlers for file operations
ipcMain.handle('save-data', async (event, data) => {
  // Save encrypted data to file system
  const dataPath = path.join(app.getPath('userData'), 'data', 'app-data.encrypted');
  fs.writeFileSync(dataPath, data);
  return { success: true };
});

ipcMain.handle('load-data', async () => {
  const dataPath = path.join(app.getPath('userData'), 'data', 'app-data.encrypted');
  if (fs.existsSync(dataPath)) {
    return fs.readFileSync(dataPath, 'utf8');
  }
  return null;
});
```

**Create Preload Script** (`electron/preload.js`):
```javascript
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  saveData: (data) => ipcRenderer.invoke('save-data', data),
  loadData: () => ipcRenderer.invoke('load-data'),
  saveFile: (category, file) => ipcRenderer.invoke('save-file', category, file),
  loadFile: (category, filename) => ipcRenderer.invoke('load-file', category, filename)
});
```

### Step 2: Update Store to Use Electron APIs

**Modify `useFinanceStore.ts`**:
```typescript
// Check if running in Electron
const isElectron = typeof window !== 'undefined' && 
                   window.electronAPI !== undefined;

// Save function
const saveToStorage = async (data: AppState) => {
  if (isElectron) {
    // Use Electron file system
    const encrypted = encryptData(data);
    await window.electronAPI.saveData(encrypted);
  } else {
    // Fallback to localStorage (web version)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }
};

// Load function
const loadFromStorage = async (): Promise<AppState> => {
  if (isElectron) {
    // Use Electron file system
    const encrypted = await window.electronAPI.loadData();
    if (encrypted) {
      return decryptData(encrypted);
    }
  } else {
    // Fallback to localStorage
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  }
  return getDefaultState();
};
```

### Step 3: Build for Windows

**Add to `package.json`**:
```json
{
  "scripts": {
    "electron": "electron .",
    "electron:build": "electron-builder --win"
  },
  "build": {
    "appId": "com.financeapp.app",
    "productName": "Finance App",
    "directories": {
      "output": "dist"
    },
    "win": {
      "target": ["nsis"],
      "icon": "assets/icon.ico"
    },
    "nsis": {
      "oneClick": false,
      "allowToChangeInstallationDirectory": true
    }
  }
}
```

**Build**:
```bash
npm run electron:build
```

This creates a Windows installer in `dist/` folder.

## Security Features for Hybrid App

### 1. File Permissions
```javascript
// In Electron main process
const dataDir = path.join(app.getPath('userData'), 'data');

// Set directory permissions (Windows)
const { exec } = require('child_process');
exec(`icacls "${dataDir}" /inheritance:r /grant:r "${process.env.USERNAME}:(OI)(CI)F"`);
```

### 2. File Encryption at Rest
- All JSON data encrypted with AES-256
- Files encrypted individually
- Encryption key derived from user password or system key
- Optional: Use Windows DPAPI for key management

### 3. Memory Protection
```javascript
// Clear sensitive data from memory
function clearMemory(obj) {
  if (obj && typeof obj === 'object') {
    Object.keys(obj).forEach(key => {
      obj[key] = null;
    });
  }
}
```

### 4. Audit Logging
```typescript
// Log all file access
function logFileAccess(operation: string, filename: string) {
  const logPath = path.join(app.getPath('userData'), 'audit.log');
  const entry = `${new Date().toISOString()} - ${operation} - ${filename}\n`;
  fs.appendFileSync(logPath, entry);
}
```

## File Hiding from Windows Search

### Method 1: File Attributes
```javascript
// Set hidden attribute on Windows
const { exec } = require('child_process');
exec(`attrib +h "${filePath}"`);
```

### Method 2: Exclude from Search Index
```javascript
// Add to desktop.ini in data folder
const desktopIni = `[.ShellClassInfo]
IconIndex=-1
[{F29F85E0-4FF9-1068-AB91-08002B27B3D9}]
Prop5=31,1`;

fs.writeFileSync(path.join(dataDir, 'desktop.ini'), desktopIni);
exec(`attrib +s +h "${path.join(dataDir, 'desktop.ini')}"`);
```

### Method 3: Custom File Extensions
```javascript
// Use non-standard extensions
.fapp  // Instead of .json
.fimg  // Instead of .jpg
.fpdf  // Instead of .pdf

// Windows Search won't index unknown file types by default
```

## Testing the Hybrid App

### Test Checklist:
- [ ] Data persists after app restart
- [ ] Files are encrypted on disk
- [ ] Files are hidden from Windows Search
- [ ] No data visible in browser DevTools
- [ ] Multi-user support works
- [ ] File uploads save to disk (not base64)
- [ ] Export functions work
- [ ] App works offline
- [ ] Uninstaller removes all data (optional)

## Deployment

### Distribution:
1. **NSIS Installer** (Recommended)
   - Single .exe installer
   - Auto-update support
   - Start menu shortcuts

2. **Portable Version**
   - Unzip and run
   - No installation required
   - Data in app folder

3. **Microsoft Store**
   - Requires UWP packaging
   - Auto-updates
   - Better user trust

## Current Limitations (Browser Version)

**The current app in Figma Make cannot**:
- ❌ Access native file system
- ❌ Encrypt data at rest
- ❌ Hide files from system search
- ❌ Run as a standalone app
- ❌ Store files outside localStorage
- ❌ Exceed browser storage limits

**To deploy as a true Windows hybrid app, you must**:
1. Package with Electron/Tauri/NW.js
2. Implement native file system access
3. Add encryption layer
4. Build Windows installer
5. Distribute as standalone app

## Next Steps

1. **Decide on Framework**: Electron vs Tauri vs NW.js
2. **Set Up Development Environment**: Install chosen framework
3. **Implement File System Bridge**: Connect React app to native APIs
4. **Add Encryption**: Implement AES-256 encryption
5. **Test Thoroughly**: Ensure data security and privacy
6. **Build Installer**: Create Windows distribution package
7. **Document Deployment**: Create user guide for installation

## Resources

- [Electron Documentation](https://www.electronjs.org/docs)
- [Tauri Documentation](https://tauri.app/v1/guides/)
- [Windows App Security Best Practices](https://docs.microsoft.com/en-us/windows/security/)
- [NSIS Installer](https://nsis.sourceforge.io/Main_Page)

---

**Important**: This documentation describes what's NEEDED for Windows deployment. The current browser-based app does NOT have these features and cannot have them within a browser environment. You must package this as an Electron/Tauri app to achieve true file hiding and security.

# File Storage Documentation

## Overview
All uploaded files in this finance app are stored as **base64-encoded strings** directly in the browser's **localStorage**.

## Storage Location
- **Browser**: localStorage
- **Key**: `'finance-app-data'`
- **Format**: JSON object containing all app data

## File Types Stored

### 1. **Receipt Uploads** (`/receipts`)
- **Location in State**: `profileData[profileId].receipts[]`
- **Fields**:
  - `upload`: base64 string of the file
  - `uploadName`: original filename
  - `uploadType`: "pdf" | "png" | "jpg" | "jpeg"
  - `uploadSize`: file size in bytes

### 2. **Inventory Item Pictures** (`/inventory`)
- **Location in State**: `profileData[profileId].inventoryItems[]`
- **Fields**:
  - `picture`: base64 encoded image
  - `pictureName`: original filename
  - `pictureType`: "png" | "jpg" | "jpeg"
  - `pictureSize`: file size in bytes

### 3. **Goal Files** (`/goals`)
- **Location in State**: `profileData[profileId].goalFiles[]`
- **Fields**:
  - `content`: base64 encoded file
  - `name`: filename
  - `type`: "pdf" | "png" | "jpg" | "jpeg"
  - `size`: file size in bytes
  - `description`: optional description

### 4. **Due/Liability Files** (`/liabilities`)
- **Location in State**: `profileData[profileId].dueFiles[]`
- **Fields**:
  - `content`: base64 encoded file
  - `name`: filename
  - `type`: "pdf" | "png" | "jpg" | "jpeg"
  - `size`: file size in bytes

### 5. **Transaction Receipts** (`/banking`)
- **Location in State**: `profileData[profileId].transactions[]`
- **Fields**:
  - `receipt`: base64 encoded file
  - `receiptName`: filename

## Storage Structure

```javascript
{
  authState: {
    profiles: [...],
    isAuthenticated: true,
    currentProfileId: "123",
    sessionConfig: {...}
  },
  profileData: {
    "123": {  // Profile ID
      user: {...},
      receipts: [
        {
          id: "1",
          upload: "data:image/png;base64,iVBORw0KG...", // ← File stored here
          uploadName: "receipt.png",
          uploadType: "png",
          uploadSize: 45678
        }
      ],
      inventoryItems: [
        {
          id: "1",
          picture: "data:image/jpeg;base64,/9j/4AAQ...", // ← File stored here
          pictureName: "item.jpg",
          pictureType: "jpg",
          pictureSize: 123456
        }
      ],
      goalFiles: [...],
      dueFiles: [...],
      transactions: [...]
    }
  }
}
```

## Storage Limits

### Browser localStorage Limits:
- **Chrome/Edge**: ~10MB
- **Firefox**: ~10MB
- **Safari**: ~5MB
- **Mobile browsers**: ~5MB

### Recommendations:
1. **Image Compression**: All images are automatically compressed before storage (see image compression in store operations)
2. **File Size Warning**: The app will show an error if localStorage quota is exceeded
3. **Best Practices**:
   - Keep individual files under 1MB
   - Use JPEG for photos (better compression than PNG)
   - Avoid uploading large PDFs (use links instead)

## Data Isolation

Each **profile** has completely isolated file storage:
- Profile A cannot see Profile B's files
- Deleting a profile deletes all associated files
- Files are tied to `profileData[profileId]`

## Accessing Files

### From Console (Debug):
```javascript
// See all data including files
const data = JSON.parse(localStorage.getItem('finance-app-data'));

// Get current profile's receipts
const profileId = data.authState.currentProfileId;
const receipts = data.profileData[profileId].receipts;

// Get file content
console.log(receipts[0].upload); // base64 string
```

### Clearing All Files:
```javascript
// Clear everything (use with caution!)
localStorage.removeItem('finance-app-data');
window.location.reload();
```

## Export Options

You can export your data (including files) via:
- **Settings → Export → Export as JSON** - Downloads all data including base64 files
- **Settings → Export → Export as CSV** - Exports data tables (files not included)
- **Settings → Export → Export as Text Summary** - Human-readable summary (files not included)

## Technical Details

### Base64 Encoding:
Files are converted from binary to text using base64 encoding:
```
Original Image: 100KB binary
Base64 Encoded: ~133KB text (33% larger)
```

### Why localStorage?
- ✅ No backend required (zero-budget app)
- ✅ Works offline
- ✅ Encrypted by browser (HTTPS)
- ✅ No server costs
- ❌ Limited storage space
- ❌ Not suitable for large files
- ❌ Cleared if browser data is cleared

### Future Improvements:
- IndexedDB for larger storage capacity
- File compression algorithms
- Cloud storage integration (optional)
- External file hosting

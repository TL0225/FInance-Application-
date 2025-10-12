const { app, BrowserWindow } = require('electron');
const path = require('path');

const isDev = process.env.NODE_ENV === 'development';

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
    },
  });

  if (isDev) {
    // During dev, load the React/Vite dev server
    win.loadURL('http://localhost:3000'); // or whatever your dev server port is
    win.webContents.openDevTools();
  } else {
    // In production, load the built static files
    win.loadFile(path.join(__dirname, 'dist', 'index.html')); // or 'build' if CRA
  }
}

app.whenReady().then(createWindow);
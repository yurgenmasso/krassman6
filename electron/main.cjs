const { app, BrowserWindow, dialog } = require('electron');
const path = require('path');

// Flags for Windows 8.1 / Windows 10 compatibility & hardware WebGL acceleration (Electron 22)
app.commandLine.appendSwitch('no-sandbox');
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('enable-webgl');
app.commandLine.appendSwitch('disable-gpu-sandbox');

process.on('uncaughtException', (err) => {
  const msg = err && err.stack ? err.stack : String(err);
  try {
    dialog.showErrorBox('Error en Krassman 3.0.1', msg);
  } catch (_) {
    // Fallback if dialog cannot open before app ready
  }
});

function createMainWindow() {
  const win = new BrowserWindow({
    title: 'Krassman 3.0.1',
    width: 1280,
    height: 760,
    minWidth: 800,
    minHeight: 540,
    backgroundColor: '#0f172a',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      webgl: true,
    },
  });

  win.setMenuBarVisibility(false);

  const indexPath = path.join(__dirname, '..', 'dist', 'index.html');
  win.loadFile(indexPath).catch((err) => {
    dialog.showErrorBox(
      'Error al cargar Krassman 3.0.1',
      `No se pudo cargar ${indexPath}:\n${err && err.message ? err.message : String(err)}`
    );
  });

  win.webContents.on('render-process-gone', (_event, details) => {
    dialog.showErrorBox(
      'Error de renderizado en Krassman 3.0.1',
      `El proceso gráfico se cerró inesperadamente.\nMotivo: ${details && details.reason ? details.reason : 'desconocido'} (código: ${details && details.exitCode !== undefined ? details.exitCode : 'N/A'})`
    );
  });

  win.once('ready-to-show', () => {
    win.maximize();
    win.show();
  });

  // Allow F11 fullscreen toggle
  win.webContents.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') {
      win.setFullScreen(!win.isFullScreen());
      event.preventDefault();
    }
  });
}

app.whenReady().then(() => {
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

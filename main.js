// Charly Stage Maker: ventana de la app y aviso de actualizaciones desde GitHub.
const { app, BrowserWindow, dialog, shell, Menu } = require('electron');
const path = require('path');
const { autoUpdater } = require('electron-updater');

const TITLE = 'Charly Stage Maker';
let win = null;

// Una sola ventana: si se abre otra vez, se trae al frente la que ya está.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (win) { if (win.isMinimized()) win.restore(); win.focus(); }
  });
  app.whenReady().then(() => {
    createWindow();
    setupUpdates();
  });
}

function createWindow() {
  Menu.setApplicationMenu(null);
  win = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    title: `${TITLE} ${app.getVersion()}`,
    icon: path.join(__dirname, 'app', 'icon.png'),
    backgroundColor: '#ffffff',
    show: false,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  win.on('page-title-updated', (e) => e.preventDefault());
  win.once('ready-to-show', () => { win.maximize(); win.show(); });
  // Los links a páginas de internet se abren en el navegador, no dentro de la app.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('file:')) { e.preventDefault(); if (/^https:\/\//.test(url)) shell.openExternal(url); }
  });
  win.loadFile(path.join(__dirname, 'app', 'index.html'));
}

// Actualizaciones: al abrir la app (y cada hora) mira la última versión publicada en GitHub.
function setupUpdates() {
  if (!app.isPackaged) return; // mientras se programa no hay nada que actualizar
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;

  autoUpdater.on('update-available', (info) => {
    dialog.showMessageBox(win, {
      type: 'info',
      title: 'Hay una actualización',
      message: `Hay una versión nueva de ${TITLE}: la ${info.version}.`,
      detail: 'Se está descargando sola. Puedes seguir trabajando: te aviso cuando esté lista.',
      buttons: ['Entendido'],
    });
  });

  autoUpdater.on('update-downloaded', (info) => {
    dialog.showMessageBox(win, {
      type: 'info',
      title: 'Actualización lista',
      message: `La versión ${info.version} está lista para instalar.`,
      detail: 'La app se cierra y se vuelve a abrir sola. Tus proyectos no se pierden.',
      buttons: ['Actualizar ahora', 'Más tarde'],
      defaultId: 0,
      cancelId: 1,
    }).then(({ response }) => {
      if (response === 0) autoUpdater.quitAndInstall();
    });
  });

  autoUpdater.on('error', (err) => console.error('Error buscando actualizaciones:', err));

  const check = () => autoUpdater.checkForUpdates().catch(() => {});
  check();
  setInterval(check, 60 * 60 * 1000);
}

app.on('window-all-closed', () => app.quit());

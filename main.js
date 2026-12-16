// Charly Stage Maker: ventana de la app y aviso de actualizaciones desde GitHub.
const { app, BrowserWindow, dialog, shell, Menu, net } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { execFile, spawn } = require('child_process');
const { autoUpdater } = require('electron-updater');

const TITLE = 'Charly Stage Maker';
// Los instaladores se publican en un repo público aparte: el código es privado.
const DOWNLOADS = 'https://github.com/Esmiunn/charly-stage-maker-releases';
const RELEASES = `${DOWNLOADS}/releases/latest`;
let win = null;
let pageReady = false;

// Archivos .csm: doble clic en un proyecto abre la app con ese proyecto.
const csmArg = (argv) => argv.slice(1).find((a) => /\.csm$/i.test(a) && fs.existsSync(a));
let pendingFile = csmArg(process.argv) || null; // Windows: viene como argumento al abrir
function openFile(file) {
  if (!win || !pageReady) { pendingFile = file; return; }
  fs.readFile(file, 'utf8', (err, txt) => {
    if (err) return;
    win.setTitle(`${TITLE} ${app.getVersion()} — ${path.basename(file)}`);
    win.webContents.executeJavaScript(`window.charlyOpen(${JSON.stringify(txt)})`).catch(() => {});
  });
}
// Mac: el sistema avisa con este evento (puede llegar antes de que la app esté lista).
app.on('open-file', (e, file) => { e.preventDefault(); openFile(file); });

// Una sola ventana: si se abre otra vez (por ejemplo, doble clic en otro .csm), se usa la que ya está.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', (e, argv) => {
    if (win) { if (win.isMinimized()) win.restore(); win.focus(); }
    const f = csmArg(argv);
    if (f) openFile(f);
  });
  app.whenReady().then(() => {
    createWindow();
    macFixQuarantine();
    setupUpdates();
  });
}

function createWindow() {
  // Windows: sin menú nativo (la app tiene su propia barra Archivo/Edición/...).
  // Mac: el menú de la app es obligatorio para Cmd+Q, ocultar, etc.
  Menu.setApplicationMenu(process.platform === 'darwin' ? Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'windowMenu' }]) : null);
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
  win.webContents.on('did-finish-load', () => {
    pageReady = true;
    if (pendingFile) { const f = pendingFile; pendingFile = null; openFile(f); }
  });
  win.loadFile(path.join(__dirname, 'app', 'index.html'), { query: { v: app.getVersion() } });
}

// Actualizaciones: al abrir la app (y cada hora) mira la última versión publicada en GitHub.
function setupUpdates() {
  if (!app.isPackaged) return; // mientras se programa no hay nada que actualizar
  // En Mac el instalador de electron-updater exige la firma paga de Apple: ahí la app
  // se actualiza con su propio método (macSelfUpdate). En Windows usa electron-updater.
  const mac = process.platform === 'darwin';
  autoUpdater.autoDownload = !mac;
  autoUpdater.autoInstallOnAppQuit = true;
  let macAsked = false;

  autoUpdater.on('update-available', (info) => {
    if (mac) {
      if (macAsked) return;
      macAsked = true;
      dialog.showMessageBox(win, {
        type: 'info',
        title: 'Hay una actualización',
        message: `Hay una versión nueva de ${TITLE}: la ${info.version}.`,
        detail: 'Se descarga y se instala sola. La app se cierra y se vuelve a abrir. Tus proyectos no se pierden.',
        buttons: ['Actualizar ahora', 'Más tarde'],
        defaultId: 0,
        cancelId: 1,
      }).then(({ response }) => {
        if (response === 0) macSelfUpdate(info.version);
      });
      return;
    }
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

/* ---------- Mac sin certificado de Apple ----------
   macOS marca con "cuarentena" todo lo que se baja con el navegador, y mientras esa marca
   está, Gatekeeper vuelve a frenar la app. Abierta una vez (Abrir de todos modos), la app
   se saca la marca a sí misma y no vuelve a preguntar. Las actualizaciones las baja la app
   (no el navegador), así que no traen marca nueva. */
const appBundle = () => path.resolve(path.dirname(process.execPath), '..', '..'); // .../Charly Stage Maker.app
const outsideApplications = (b) => b.includes('/AppTranslocation/') || b.startsWith('/Volumes/');
const run = (cmd, args) => new Promise((ok, no) => execFile(cmd, args, (err) => (err ? no(err) : ok())));

function macFixQuarantine() {
  if (process.platform !== 'darwin' || !app.isPackaged) return;
  const b = appBundle();
  if (!b.endsWith('.app')) return;
  if (outsideApplications(b)) {
    dialog.showMessageBox(win, {
      type: 'info',
      title: 'Mueve la app a Aplicaciones',
      message: 'Para que macOS no te pregunte cada vez que la abres:',
      detail: '1. Cierra Charly Stage Maker.\n2. En el Finder, arrastra "Charly Stage Maker" a la carpeta Aplicaciones.\n3. Ábrela desde Aplicaciones.\n\nDesde ahí no te vuelve a preguntar.',
      buttons: ['Entendido'],
    });
    return;
  }
  run('/usr/bin/xattr', ['-dr', 'com.apple.quarantine', b]).catch(() => {});
}

async function macSelfUpdate(version) {
  const arch = process.arch === 'arm64' ? 'arm64' : 'x64';
  const name = `Charly-Stage-Maker-${version}-mac-${arch}.zip`;
  const url = `${DOWNLOADS}/releases/download/v${version}/${name}`;
  const bundle = appBundle();
  try {
    if (!bundle.endsWith('.app') || outsideApplications(bundle)) throw new Error('la app no está en Aplicaciones');
    fs.accessSync(path.dirname(bundle), fs.constants.W_OK);
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'charly-'));
    const zip = path.join(tmp, name);
    win.setProgressBar(2); // barra "trabajando" en el Dock
    const res = await net.fetch(url);
    if (!res.ok) throw new Error(`descarga: ${res.status}`);
    const total = Number(res.headers.get('content-length')) || 0;
    let got = 0;
    const out = fs.createWriteStream(zip);
    const reader = res.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      got += value.length;
      if (!out.write(Buffer.from(value))) await new Promise((r) => out.once('drain', r));
      if (total) win.setProgressBar(got / total);
    }
    await new Promise((ok, no) => out.end((e) => (e ? no(e) : ok())));
    await run('/usr/bin/ditto', ['-x', '-k', zip, tmp]);
    const fresh = path.join(tmp, path.basename(bundle));
    if (!fs.existsSync(fresh)) throw new Error('el zip no trae la app');
    await run('/usr/bin/xattr', ['-dr', 'com.apple.quarantine', fresh]).catch(() => {});
    win.setProgressBar(-1);
    // Cuando la app se cierra, un script cambia la app vieja por la nueva y la vuelve a abrir.
    const script = path.join(tmp, 'cambiar.sh');
    fs.writeFileSync(script, [
      '#!/bin/bash',
      'case "$1" in *.app) ;; *) exit 1 ;; esac',
      `while kill -0 ${process.pid} 2>/dev/null; do sleep 0.5; done`,
      'rm -rf "$1" && mv "$2" "$1" && /usr/bin/xattr -dr com.apple.quarantine "$1"',
      'open "$1"',
      '',
    ].join('\n'));
    spawn('/bin/bash', [script, bundle, fresh], { detached: true, stdio: 'ignore' }).unref();
    app.quit();
  } catch (err) {
    console.error('Actualización en Mac:', err);
    if (win) win.setProgressBar(-1);
    const { response } = await dialog.showMessageBox(win, {
      type: 'warning',
      title: 'No se pudo actualizar sola',
      message: `No se pudo instalar la versión ${version} automáticamente.`,
      detail: 'Toca Descargar para bajarla desde la página: abre el .dmg y arrastra la app a Aplicaciones (reemplaza la vieja).',
      buttons: ['Descargar', 'Más tarde'],
      defaultId: 0,
      cancelId: 1,
    });
    if (response === 0) shell.openExternal(RELEASES);
  }
}

app.on('window-all-closed', () => app.quit());

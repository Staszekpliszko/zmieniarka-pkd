import { app, BrowserWindow, clipboard, ipcMain, Menu, type MenuItemConstructorOptions, nativeTheme, session } from 'electron';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const STRONA = path.join(__dirname, '..', 'dist', 'index.html');
const KATALOG = pathToFileURL(path.dirname(STRONA)).href + '/';
const MAX_SCHOWEK = 100_000;

let okno: BrowserWindow | null = null;

/** Na macOS Cmd+C, Cmd+V, Cmd+A i Cmd+Q działają tylko przez menu. */
const MENU_MAC: MenuItemConstructorOptions[] = [
  {
    label: 'Zmieniarka PKD',
    submenu: [
      { role: 'about', label: 'O programie Zmieniarka PKD' },
      { type: 'separator' },
      { role: 'hide', label: 'Ukryj program Zmieniarka PKD' },
      { role: 'hideOthers', label: 'Ukryj pozostałe' },
      { role: 'unhide', label: 'Pokaż wszystkie' },
      { type: 'separator' },
      { role: 'quit', label: 'Zakończ program Zmieniarka PKD' },
    ],
  },
  {
    label: 'Edycja',
    submenu: [
      { role: 'undo', label: 'Cofnij' },
      { role: 'redo', label: 'Ponów' },
      { type: 'separator' },
      { role: 'cut', label: 'Wytnij' },
      { role: 'copy', label: 'Kopiuj' },
      { role: 'paste', label: 'Wklej' },
      { role: 'selectAll', label: 'Zaznacz wszystko' },
    ],
  },
  {
    role: 'window',
    label: 'Okno',
    submenu: [
      { role: 'minimize', label: 'Minimalizuj' },
      { role: 'close', label: 'Zamknij' },
    ],
  },
];

function utworzOkno(): void {
  okno = new BrowserWindow({
    width: 1120,
    height: 760,
    minWidth: 860,
    minHeight: 600,
    show: false,
    title: 'Zmieniarka PKD',
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#121A16' : '#FFFFFF',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      spellcheck: false,
    },
  });
  okno.once('ready-to-show', () => okno?.show());
  okno.on('closed', () => { okno = null; });
  okno.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  okno.webContents.on('will-navigate', (e) => e.preventDefault());
  void okno.loadFile(STRONA);
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (okno?.isMinimized()) okno.restore();
    okno?.focus();
  });
  app.on('window-all-closed', () => app.quit());

  void app.whenReady().then(() => {
    Menu.setApplicationMenu(process.platform === 'darwin' ? Menu.buildFromTemplate(MENU_MAC) : null);
    // Program działa w całości lokalnie: przepuszczamy tylko własne pliki.
    session.defaultSession.webRequest.onBeforeRequest((r, wynik) => {
      wynik({ cancel: !(r.url.startsWith(KATALOG) || r.url.startsWith('data:')) });
    });
    session.defaultSession.setPermissionRequestHandler((_wc, _prawo, wynik) => wynik(false));
    ipcMain.handle('kopiuj', async (e, tekst: unknown) => {
      if (e.sender !== okno?.webContents || typeof tekst !== 'string' || !tekst || tekst.length > MAX_SCHOWEK) return false;
      try {
        await clipboard.writeText(tekst);
        return true;
      } catch {
        return false; // np. schowek zajęty przez inny program
      }
    });
    utworzOkno();
  });
}

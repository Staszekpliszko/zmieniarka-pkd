import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('pkd', {
  kopiuj: (tekst: string): Promise<boolean> => ipcRenderer.invoke('kopiuj', tekst),
});

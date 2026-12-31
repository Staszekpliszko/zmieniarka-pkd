import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('pkd', {
  mac: process.platform === 'darwin',
  kopiuj: (tekst: string): Promise<boolean> => ipcRenderer.invoke('kopiuj', tekst),
});

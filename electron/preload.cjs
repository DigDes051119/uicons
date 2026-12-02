const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('uicons', {
  initialData: () => ipcRenderer.invoke('uicons:initial-data'),
  svg: (name) => ipcRenderer.invoke('uicons:svg', name),
  copy: (value) => ipcRenderer.invoke('uicons:copy', value),
  mcpConfig: () => ipcRenderer.invoke('uicons:mcp-config'),
  windowControl: (action) => ipcRenderer.send('uicons:window-control', action),
  onWindowState: (callback) => {
    const listener = (_event, state) => callback(state);
    ipcRenderer.on('uicons:window-state', listener);
    return () => ipcRenderer.removeListener('uicons:window-state', listener);
  }
});

const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("electronAPI", {
  minimize: () => ipcRenderer.send("window-minimize"),
  maximize: () => ipcRenderer.send("window-maximize"),
  close: () => ipcRenderer.send("window-close"),
  getHardwareId: () => ipcRenderer.invoke("get-hardware-id"),
  onMaximizedChanged: (callback) => {
    const subscription = (event, isMaximized) => callback(isMaximized);
    ipcRenderer.on("window-maximized", subscription);
    return () => ipcRenderer.removeListener("window-maximized", subscription);
  }
});

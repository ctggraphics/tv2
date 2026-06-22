const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("path");
const { fork } = require("child_process");

let mainWindow;
let serverProcess;
const PORT = process.env.PORT || "3000";

function startLocalServer() {
  const appRoot = app.getAppPath();
  const serverFile = path.join(appRoot, "dist", "server.cjs");
  serverProcess = fork(serverFile, [], {
    env: {
      ...process.env,
      NODE_ENV: "production",
      PORT,
      APP_ROOT: appRoot,
    },
    stdio: "ignore",
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 720,
    minWidth: 1024,
    minHeight: 600,
    title: "AMR TV",
    backgroundColor: "#0d0e12",
    show: false,
    frame: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, "preload.cjs"),
    },
  });

  setTimeout(() => {
    mainWindow.loadURL(`http://127.0.0.1:${PORT}`);
  }, 1200);

  mainWindow.once("ready-to-show", () => mainWindow.show());
  mainWindow.on("maximize", () => mainWindow.webContents.send("window-maximized", true));
  mainWindow.on("unmaximize", () => mainWindow.webContents.send("window-maximized", false));
  mainWindow.on("closed", () => { mainWindow = null; });
}

ipcMain.on("window-minimize", () => mainWindow && mainWindow.minimize());
ipcMain.on("window-maximize", () => {
  if (!mainWindow) return;
  mainWindow.isMaximized() ? mainWindow.unmaximize() : mainWindow.maximize();
});
ipcMain.on("window-close", () => mainWindow && mainWindow.close());

ipcMain.handle("get-hardware-id", async () => {
  const os = require("os");
  const crypto = require("crypto");
  const raw = `${os.hostname()}-${os.platform()}-${os.arch()}-${os.userInfo().username}`;
  return "WIN-" + crypto.createHash("sha256").update(raw).digest("hex").slice(0, 24).toUpperCase();
});

app.whenReady().then(() => {
  startLocalServer();
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("before-quit", () => {
  if (serverProcess) serverProcess.kill();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

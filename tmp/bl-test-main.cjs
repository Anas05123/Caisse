const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("path");
const fs = require("fs");

app.setPath("userData", path.join(__dirname, "..", ".freebuff", "bl-test-userdata"));
app.commandLine.appendSwitch("remote-debugging-port", "9333");
app.disableHardwareAcceleration();

app.whenReady().then(() => {
  ipcMain.handle("desktop:get-runtime", async () => ({
    isDesktop: true,
    apiBaseUrl: "http://localhost:4000",
    platform: process.platform,
    version: "test",
  }));
  ipcMain.handle("desktop:save-api-base-url", async () => ({
    isDesktop: true,
    apiBaseUrl: "http://localhost:4000",
    platform: process.platform,
    version: "test",
  }));
  ipcMain.handle("desktop:ping-server", async () => ({ ok: true, message: "ok" }));
  ipcMain.handle("desktop:open-section-window", async () => {});
  ipcMain.handle("desktop:open-dashboard", async () => {});
  ipcMain.handle("desktop:logout", async () => {});
  ipcMain.handle("desktop:show-login-window", async () => {});
  ipcMain.handle("desktop:print-html", async () => {});
  ipcMain.handle("desktop:export-pdf-html", async () => {});
  const win = new BrowserWindow({
    width: 1400,
    height: 900,
    show: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, "..", "apps", "desktop", "dist", "preload.js"),
    },
  });
  win.once("ready-to-show", () => win.show());
  win.loadURL("http://localhost:5173/?standalone=1&section=documents&view=new&newDocument=1&documentType=DELIVERY_NOTE&mode=edit");
  win.webContents.on("console-message", (_e, _level, message) => {
    console.log("[renderer]", message);
  });
  win.webContents.on("did-finish-load", () => {
    setTimeout(async () => {
      try {
        const img = await win.webContents.capturePage();
        fs.writeFileSync(path.join(__dirname, "bl-desktop-shot.png"), img.toPNG());
        console.log("CAPTURED", JSON.stringify(img.getSize()));
      } catch (err) {
        console.log("CAPTURE-ERR", err.message);
      }
    }, 5000);
  });
  console.log("BL test window opened");
});

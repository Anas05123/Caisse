import { app, BrowserWindow, dialog, ipcMain, shell } from "electron";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

interface DesktopConfig {
  apiBaseUrl: string;
}

const defaultConfig: DesktopConfig = {
  apiBaseUrl: process.env.GROSSISTE_API_URL ?? "http://localhost:4000",
};

let currentConfig = defaultConfig;

function getConfigPath() {
  return path.join(app.getPath("userData"), "desktop-config.json");
}

async function loadConfig(): Promise<DesktopConfig> {
  const configPath = getConfigPath();

  try {
    const raw = await readFile(configPath, "utf8");
    const parsed = JSON.parse(raw) as Partial<DesktopConfig>;

    return {
      apiBaseUrl: parsed.apiBaseUrl ?? defaultConfig.apiBaseUrl,
    };
  } catch {
    await mkdir(path.dirname(configPath), { recursive: true });
    await writeFile(configPath, JSON.stringify(defaultConfig, null, 2), "utf8");
    return defaultConfig;
  }
}

async function saveConfig(nextConfig: DesktopConfig) {
  const configPath = getConfigPath();
  await mkdir(path.dirname(configPath), { recursive: true });
  await writeFile(configPath, JSON.stringify(nextConfig, null, 2), "utf8");
}

function getRuntime() {
  return {
    isDesktop: true,
    apiBaseUrl: currentConfig.apiBaseUrl,
    platform: process.platform,
    version: app.getVersion(),
  };
}

function getRendererEntry() {
  if (!app.isPackaged) {
    return {
      mode: "url" as const,
      value: process.env.ELECTRON_RENDERER_URL ?? "http://localhost:5173",
    };
  }

  return {
    mode: "file" as const,
    value: path.join(process.resourcesPath, "web-dist", "index.html"),
  };
}

async function createAppWindow(section?: string, query?: Record<string, string>) {
  const mainWindow = new BrowserWindow({
    width: 1460,
    height: 920,
    minWidth: 1200,
    minHeight: 760,
    backgroundColor: "#1d1d1f",
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  const rendererEntry = getRendererEntry();

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    void shell.openExternal(url);
    return { action: "deny" };
  });

  if (rendererEntry.mode === "url") {
    const url = new URL(rendererEntry.value);

    if (section) {
      url.searchParams.set("section", section);
    }

    if (query) {
      Object.entries(query).forEach(([key, value]) => {
        url.searchParams.set(key, value);
      });
    }

    await mainWindow.loadURL(url.toString());
  } else {
    await mainWindow.loadFile(rendererEntry.value, { query: { ...(section ? { section } : {}), ...(query ?? {}) } });
  }

  return mainWindow;
}

async function createMainWindow() {
  await createAppWindow();
}

async function createPrintWindow(html: string, title: string) {
  const previewWindow = new BrowserWindow({
    show: false,
    width: 900,
    height: 1200,
    backgroundColor: "#ffffff",
    title,
    webPreferences: {
      sandbox: false,
    },
  });

  await previewWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
  return previewWindow;
}

ipcMain.handle("desktop:get-runtime", async () => getRuntime());

ipcMain.handle("desktop:save-api-base-url", async (_event, apiBaseUrl: string) => {
  const normalizedUrl = apiBaseUrl.trim().replace(/\/$/, "");
  const nextConfig = {
    apiBaseUrl: normalizedUrl,
  };

  new URL(normalizedUrl);
  currentConfig = nextConfig;
  await saveConfig(nextConfig);

  return getRuntime();
});

ipcMain.handle("desktop:ping-server", async (_event, apiBaseUrl: string) => {
  const normalizedUrl = apiBaseUrl.trim().replace(/\/$/, "");

  try {
    new URL(normalizedUrl);
    const response = await fetch(`${normalizedUrl}/health`);

    if (!response.ok) {
      return {
        ok: false,
        message: `Health check failed with status ${response.status}`,
      };
    }

    return {
      ok: true,
      message: "Server is reachable",
    };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unknown connection error",
    };
  }
});

ipcMain.handle("desktop:open-section-window", async (_event, section: string, query?: Record<string, string>) => {
  await createAppWindow(section, query);
});

ipcMain.handle("desktop:print-html", async (_event, payload: { html: string; title: string; landscape?: boolean; copies?: number }) => {
  const previewWindow = await createPrintWindow(payload.html, payload.title);

  try {
    await new Promise<void>((resolve, reject) => {
      previewWindow.webContents.print(
        {
          silent: false,
          printBackground: true,
          landscape: Boolean(payload.landscape),
          copies: Math.max(1, Number(payload.copies ?? 1)),
        },
        (success, failureReason) => {
          if (!success) {
            reject(new Error(failureReason || "Print failed"));
            return;
          }

          resolve();
        },
      );
    });
  } finally {
    previewWindow.close();
  }

  return { ok: true };
});

ipcMain.handle("desktop:export-pdf-html", async (_event, payload: { html: string; title: string; landscape?: boolean }) => {
  const previewWindow = await createPrintWindow(payload.html, payload.title);

  try {
    const pdfBuffer = await previewWindow.webContents.printToPDF({
      landscape: Boolean(payload.landscape),
      printBackground: true,
      pageSize: "A4",
      margins: { top: 12, bottom: 12, left: 10, right: 10 },
    });

    const result = await dialog.showSaveDialog({
      title: "Exporter PDF",
      defaultPath: `${payload.title.replace(/[<>:\"/\\\\|?*]+/g, "-")}.pdf`,
      filters: [{ name: "PDF", extensions: ["pdf"] }],
    });

    if (result.canceled || !result.filePath) {
      return { ok: false, canceled: true };
    }

    await writeFile(result.filePath, pdfBuffer);
    return { ok: true, canceled: false, filePath: result.filePath };
  } finally {
    previewWindow.close();
  }
});

app.whenReady().then(async () => {
  currentConfig = await loadConfig();
  await createMainWindow();

  app.on("activate", async () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      await createMainWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

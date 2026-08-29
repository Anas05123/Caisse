import { app, BrowserWindow, dialog, ipcMain, screen, shell } from "electron";
import { autoUpdater } from "electron-updater";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

interface DesktopConfig {
  apiBaseUrl: string;
}

const defaultConfig: DesktopConfig = {
  apiBaseUrl: process.env.GROSSISTE_API_URL ?? "http://localhost:4000",
};

let currentConfig = defaultConfig;

function setupAutoUpdater(apiBaseUrl: string) {
  try {
    if (!app.isPackaged) {
      return;
    }

    const updatesUrl = `${apiBaseUrl.replace(/\/+$/, "")}/updates`;
    autoUpdater.setFeedURL({
      provider: "generic",
      url: updatesUrl,
    });

    autoUpdater.autoDownload = true;
    autoUpdater.autoInstallOnAppQuit = true;

    autoUpdater.on("update-available", (info) => {
      console.log(`[AutoUpdater] Update v${info.version} is available. Downloading in background...`);
    });

    autoUpdater.on("update-downloaded", (info) => {
      console.log(`[AutoUpdater] Update v${info.version} downloaded. Will install on application quit.`);
    });

    autoUpdater.on("error", (err) => {
      console.error("[AutoUpdater] Error:", err.message);
    });

    setTimeout(() => {
      void autoUpdater.checkForUpdatesAndNotify().catch((err) => {
        console.error("[AutoUpdater] Launch check error:", err);
      });
    }, 10000);

    setInterval(() => {
      void autoUpdater.checkForUpdatesAndNotify().catch((err) => {
        console.error("[AutoUpdater] Periodic check error:", err);
      });
    }, 4 * 60 * 60 * 1000).unref();
  } catch (error) {
    console.error("[AutoUpdater] Initialization failed:", error);
  }
}
let mainWindowRef: BrowserWindow | null = null;
let mainWindowPromise: Promise<BrowserWindow> | null = null;
let loginWindowRef: BrowserWindow | null = null;
let loginWindowDecisionMade = false;

interface WindowSizePreset {
  width: number;
  height: number;
  minWidth: number;
  minHeight: number;
  marginX: number;
  marginY: number;
}

const sectionWindowPresets: Record<string, WindowSizePreset> = {
  accounting: { width: 1480, height: 920, minWidth: 1180, minHeight: 720, marginX: 24, marginY: 36 },
  documents: { width: 1720, height: 980, minWidth: 1320, minHeight: 760, marginX: 12, marginY: 16 },
  sales: { width: 1540, height: 920, minWidth: 1200, minHeight: 720, marginX: 20, marginY: 32 },
  purchases: { width: 1540, height: 920, minWidth: 1200, minHeight: 720, marginX: 20, marginY: 32 },
  products: { width: 1680, height: 980, minWidth: 1280, minHeight: 760, marginX: 16, marginY: 24 },
  clients: { width: 1720, height: 980, minWidth: 1320, minHeight: 760, marginX: 12, marginY: 16 },
  suppliers: { width: 1480, height: 900, minWidth: 1160, minHeight: 700, marginX: 24, marginY: 36 },
  stock: { width: 1540, height: 920, minWidth: 1200, minHeight: 720, marginX: 20, marginY: 32 },
  reports: { width: 1480, height: 920, minWidth: 1180, minHeight: 720, marginX: 24, marginY: 36 },
  payments: { width: 1420, height: 880, minWidth: 1120, minHeight: 680, marginX: 28, marginY: 40 },
  settings: { width: 1360, height: 840, minWidth: 1080, minHeight: 660, marginX: 36, marginY: 48 },
  categories: { width: 1320, height: 820, minWidth: 1040, minHeight: 640, marginX: 40, marginY: 52 },
  warehouses: { width: 1320, height: 820, minWidth: 1040, minHeight: 640, marginX: 40, marginY: 52 },
  roles: { width: 1320, height: 820, minWidth: 1040, minHeight: 640, marginX: 40, marginY: 52 },
  users: { width: 1380, height: 860, minWidth: 1080, minHeight: 660, marginX: 32, marginY: 44 },
  audit: { width: 1680, height: 960, minWidth: 1200, minHeight: 740, marginX: 16, marginY: 24 },
};

const defaultMainWindowPreset: WindowSizePreset = {
  width: 1260,
  height: 840,
  minWidth: 1040,
  minHeight: 700,
  marginX: 48,
  marginY: 64,
};

const defaultStandaloneWindowPreset: WindowSizePreset = {
  width: 1480,
  height: 920,
  minWidth: 1200,
  minHeight: 720,
  marginX: 60,
  marginY: 72,
};

const sectionWindowTitles: Record<string, string> = {
  dashboard: "Tableau de bord",
  accounting: "Comptabilite",
  clients: "Clients",
  suppliers: "Fournisseurs",
  products: "Articles",
  purchases: "Documents Achat",
  sales: "Documents Vente",
  payments: "Reglements",
  stock: "Stock",
  documents: "Documents",
  reports: "Rapports",
  settings: "Parametres",
  categories: "Categories",
  warehouses: "Depots",
  roles: "Roles",
  users: "Utilisateurs",
  audit: "Journal d'Audit",
};

function clampWindowDimension(target: number, workAreaDimension: number, margin: number, minimum: number) {
  const available = Math.max(720, workAreaDimension - margin);
  return Math.max(Math.min(minimum, available), Math.min(target, available));
}

function getAppIconPath() {
  const iconInResources = path.join(__dirname, "..", "resources", "icon.png");
  const iconPackaged = path.join(process.resourcesPath, "icon.png");
  return app.isPackaged ? iconPackaged : iconInResources;
}

function getWindowTitle(section: string | undefined, query: Record<string, string> | undefined) {
  const productName = "EL AWDA EDITIONS";

  if (!section) {
    return `Accueil - ${productName}`;
  }

  if (section === "documents") {
    if (query?.newDocument === "DELIVERY_NOTE" || query?.documentType === "DELIVERY_NOTE") {
      return `Bon de Livraison - ${productName}`;
    }

    if (query?.documentType === "SALES_INVOICE") {
      return `Facture Vente - ${productName}`;
    }

    if (query?.documentType === "PROFORMA") {
      return `Facture Proforma - ${productName}`;
    }

    if (query?.documentType === "CREDIT_NOTE") {
      return `Facture d'avoir - ${productName}`;
    }

    return `Documents commerciaux - ${productName}`;
  }

  const sectionTitle = sectionWindowTitles[section] ?? section;
  return `${sectionTitle} - ${productName}`;
}

function getWindowSize(section: string | undefined, query: Record<string, string> | undefined) {
  const workArea = screen.getPrimaryDisplay().workAreaSize;
  const isStandaloneSectionWindow = Boolean(section);
  const sectionKey = section ?? "dashboard";
  const preset = isStandaloneSectionWindow
    ? sectionWindowPresets[sectionKey] ?? defaultStandaloneWindowPreset
    : defaultMainWindowPreset;

  const isNewDocument = Boolean(query?.newDocument);
  const isDocumentOperation = sectionKey === "documents" && query?.standalone === "1";

  let adjustedPreset = preset;
  if (isDocumentOperation) {
    if (isNewDocument) {
      // Nouveau BL: Moderately enlarged to 1480px x 840px
      adjustedPreset = { ...preset, width: 1480, height: 840, minWidth: 1180, minHeight: 700, marginX: 24, marginY: 32 };
    } else {
      // ALL BL's / Existing documents viewer: Increased spacious size 1720px x 980px
      adjustedPreset = { ...preset, width: 1720, height: 980, minWidth: 1320, minHeight: 760, marginX: 12, marginY: 16 };
    }
  } else if (
    ((sectionKey === "clients" || sectionKey === "suppliers" || sectionKey === "products") && (query?.view === "new" || query?.view === "edit" || query?.view === "view")) ||
    (sectionKey === "stock" && Boolean(query?.movementType))
  ) {
    // Nouveau Client / Fournisseur / Article / Mouvement Stock: Spacious proportional window
    adjustedPreset = { width: 1440, height: 860, minWidth: 1200, minHeight: 740, marginX: 16, marginY: 20 };
  }

  const width = clampWindowDimension(adjustedPreset.width, workArea.width, adjustedPreset.marginX, adjustedPreset.minWidth);
  const height = clampWindowDimension(adjustedPreset.height, workArea.height, adjustedPreset.marginY, adjustedPreset.minHeight);

  return {
    width,
    height,
    minWidth: Math.min(adjustedPreset.minWidth, width),
    minHeight: Math.min(adjustedPreset.minHeight, height),
  };
}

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
  let osUser = "DesktopUser";
  try {
    osUser = os.userInfo().username;
  } catch {
    osUser = process.env.USERNAME || process.env.USER || "DesktopUser";
  }

  return {
    isDesktop: true,
    apiBaseUrl: currentConfig.apiBaseUrl,
    platform: process.platform,
    version: app.getVersion(),
    hostname: os.hostname(),
    osUser,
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

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function createRendererFallbackHtml(title: string, target: string, error: unknown) {
  const message = escapeHtml(error instanceof Error ? error.message : String(error));
  const safeTarget = escapeHtml(target);
  const safeTitle = escapeHtml(title);

  return `
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${safeTitle}</title>
    <style>
      :root {
        color-scheme: dark;
        font-family: "Segoe UI", Arial, sans-serif;
      }

      body {
        align-items: center;
        background: linear-gradient(135deg, #071824, #101820);
        color: #f8fafc;
        display: flex;
        justify-content: center;
        min-height: 100vh;
        margin: 0;
      }

      main {
        background: rgba(15, 23, 42, 0.92);
        border: 1px solid rgba(148, 163, 184, 0.28);
        border-radius: 18px;
        box-shadow: 0 22px 80px rgba(0, 0, 0, 0.36);
        max-width: 760px;
        padding: 30px;
        width: min(86vw, 760px);
      }

      h1 {
        font-size: 24px;
        margin: 0 0 10px;
      }

      p {
        color: #cbd5e1;
        line-height: 1.5;
      }

      code {
        background: rgba(255, 255, 255, 0.08);
        border-radius: 8px;
        color: #93c5fd;
        display: block;
        margin-top: 8px;
        overflow-wrap: anywhere;
        padding: 10px;
      }

      .badge {
        background: #dc2626;
        border-radius: 999px;
        display: inline-block;
        font-size: 12px;
        font-weight: 800;
        letter-spacing: 0.08em;
        margin-bottom: 14px;
        padding: 8px 12px;
        text-transform: uppercase;
      }
    </style>
  </head>
  <body>
    <main>
      <span class="badge">Renderer failed</span>
      <h1>Grossiste ERP could not open the interface</h1>
      <p>The desktop window is running, but the web interface did not load. This prevents the app from staying as an empty dark screen.</p>
      <p><strong>Target loaded:</strong><code>${safeTarget}</code></p>
      <p><strong>Error:</strong><code>${message}</code></p>
      <p>If you are in development, make sure the API and Vite web server are running. If this is the installed app, rebuild and reinstall the latest setup.</p>
    </main>
  </body>
</html>`;
}

async function createAppWindow(section?: string, query?: Record<string, string>) {
  const { width, height, minWidth, minHeight } = getWindowSize(section, query);
  const title = getWindowTitle(section, query);

  const mainWindow = new BrowserWindow({
    title,
    icon: getAppIconPath(),
    width,
    height,
    minWidth,
    minHeight,
    show: false,
    center: true,
    backgroundColor: "#041f4a",
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (!section) {
    mainWindow.maximize();
  }

  mainWindow.once("ready-to-show", () => {
    if (!section) {
      mainWindow.maximize();
    }

    mainWindow.show();
  });

  mainWindow.on("page-title-updated", (event) => {
    event.preventDefault();
  });

  const rendererEntry = getRendererEntry();

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    void shell.openExternal(url);
    return { action: "deny" };
  });

  mainWindow.webContents.on("did-fail-load", (_event, errorCode, errorDescription, validatedURL) => {
    console.error("Renderer failed to load", { errorCode, errorDescription, validatedURL });
  });

  mainWindow.webContents.on("render-process-gone", (_event, details) => {
    console.error("Renderer process gone", details);
  });

  mainWindow.webContents.on("console-message", (_event, level, message, line, sourceId) => {
    if (level >= 2) {
      console.error(`[renderer:${level}] ${message} (${sourceId}:${line})`);
    }
  });

  let target = rendererEntry.value;

  try {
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

      target = url.toString();
      await mainWindow.loadURL(target);
    } else {
      target = rendererEntry.value;
      await mainWindow.loadFile(rendererEntry.value, { query: { ...(section ? { section } : {}), ...(query ?? {}) } });
    }
  } catch (error) {
    console.error("Renderer load failed", error);
    await mainWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(createRendererFallbackHtml(title, target, error))}`);
  }

  return mainWindow;
}

async function createMainWindow() {
  // Only one main dashboard window: reuse and focus it if it already exists.
  if (mainWindowRef && !mainWindowRef.isDestroyed()) {
    if (mainWindowRef.isMinimized()) {
      mainWindowRef.restore();
    }

    mainWindowRef.focus();
    return mainWindowRef;
  }

  // Concurrent calls (e.g. the login renderer bootstrapping twice in dev StrictMode,
  // or a double-click on the login button) must share a single creation promise.
  // The ref is only assigned after loadURL resolves, so without this both calls
  // would see an empty ref and open two dashboards.
  if (!mainWindowPromise) {
    mainWindowPromise = (async () => {
      const mainWindow = await createAppWindow();
      mainWindowRef = mainWindow;
      mainWindow.on("closed", () => {
        if (mainWindowRef === mainWindow) {
          mainWindowRef = null;
        }
      });
      return mainWindow;
    })().finally(() => {
      mainWindowPromise = null;
    });
  }

  return mainWindowPromise;
}

async function createLoginWindow() {
  const title = "Connexion - Grossiste ERP";

  const loginWindow = new BrowserWindow({
    title,
    width: 480,
    height: 720,
    resizable: false,
    maximizable: false,
    fullscreenable: false,
    show: false,
    center: true,
    backgroundColor: "#f8f5ef",
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  loginWindowRef = loginWindow;
  loginWindow.on("closed", () => {
    if (loginWindowRef === loginWindow) {
      loginWindowRef = null;
    }
  });

  loginWindow.on("page-title-updated", (event) => {
    event.preventDefault();
  });

  loginWindow.webContents.setWindowOpenHandler(({ url }) => {
    void shell.openExternal(url);
    return { action: "deny" };
  });

  loginWindow.webContents.on("did-fail-load", (_event, errorCode, errorDescription, validatedURL) => {
    console.error("Login renderer failed to load", { errorCode, errorDescription, validatedURL });

    // If the renderer could not load, show the window so the user is not left with nothing.
    if (!loginWindowDecisionMade && !loginWindow.isDestroyed()) {
      loginWindowDecisionMade = true;
      loginWindow.show();
    }
  });

  loginWindow.webContents.on("render-process-gone", (_event, details) => {
    console.error("Login renderer process gone", details);
  });

  loginWindow.webContents.on("console-message", (_event, level, message, line, sourceId) => {
    if (level >= 2) {
      console.error(`[renderer:${level}] ${message} (${sourceId}:${line})`);
    }
  });

  const rendererEntry = getRendererEntry();
  let target = rendererEntry.value;

  try {
    if (rendererEntry.mode === "url") {
      const url = new URL(rendererEntry.value);
      url.searchParams.set("window", "login");
      target = url.toString();
      await loginWindow.loadURL(target);
    } else {
      target = rendererEntry.value;
      await loginWindow.loadFile(rendererEntry.value, { query: { window: "login" } });
    }
  } catch (error) {
    console.error("Login window load failed", error);
    await loginWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(createRendererFallbackHtml(title, target, error))}`);
  }

  return loginWindow;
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
  setupAutoUpdater(normalizedUrl);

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
        message: `Verification serveur echouee avec le statut ${response.status}`,
      };
    }

    return {
      ok: true,
      message: "Serveur joignable",
    };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Erreur de connexion inconnue",
    };
  }
});

ipcMain.handle("desktop:open-section-window", async (_event, section: string, query?: Record<string, string>) => {
  await createAppWindow(section, query);
});

ipcMain.handle("desktop:open-dashboard", async (event) => {
  loginWindowDecisionMade = true;
  await createMainWindow();

  const senderWindow = BrowserWindow.fromWebContents(event.sender);

  if (senderWindow && !senderWindow.isDestroyed()) {
    senderWindow.close();
  }
});

ipcMain.handle("desktop:logout", async (event) => {
  loginWindowDecisionMade = true;

  const senderWindow = BrowserWindow.fromWebContents(event.sender);

  // Create (and show) the separate login window BEFORE closing the sender window,
  // otherwise window-all-closed would fire and quit the whole app.
  const loginWindow =
    loginWindowRef && !loginWindowRef.isDestroyed() ? loginWindowRef : await createLoginWindow();

  if (loginWindow && !loginWindow.isDestroyed()) {
    loginWindow.show();
    loginWindow.focus();
  }

  if (senderWindow && !senderWindow.isDestroyed()) {
    senderWindow.close();
  }
});

ipcMain.handle("desktop:show-login-window", () => {
  loginWindowDecisionMade = true;

  if (loginWindowRef && !loginWindowRef.isDestroyed()) {
    loginWindowRef.show();
  }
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
            reject(new Error(failureReason || "Impression echouee"));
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
  const previewWindow = new BrowserWindow({
    show: false,
    width: 1000,
    height: 1400,
    backgroundColor: "#ffffff",
    title: payload.title,
    webPreferences: {
      sandbox: false,
    },
  });

  try {
    await previewWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(payload.html)}`);

    const pdfBuffer = await previewWindow.webContents.printToPDF({
      landscape: Boolean(payload.landscape),
      printBackground: true,
      pageSize: "A4",
      margins: { top: 0.4, bottom: 0.4, left: 0.4, right: 0.4 },
    });

    const parentWindow = BrowserWindow.getFocusedWindow() || mainWindowRef || undefined;
    const dialogOptions = {
      title: "Enregistrer le rapport PDF",
      defaultPath: `${payload.title.replace(/[<>:\"/\\\\|?*]+/g, "-")}.pdf`,
      filters: [{ name: "Document PDF (*.pdf)", extensions: ["pdf"] }],
    };

    const result = parentWindow
      ? await dialog.showSaveDialog(parentWindow, dialogOptions)
      : await dialog.showSaveDialog(dialogOptions);

    if (result.canceled || !result.filePath) {
      return { ok: false, canceled: true };
    }

    await writeFile(result.filePath, pdfBuffer);
    return { ok: true, canceled: false, filePath: result.filePath };
  } finally {
    if (!previewWindow.isDestroyed()) {
      previewWindow.close();
    }
  }
});

// Single-instance lock: launching the app while another instance is running must not
// open a second app. Instead, the new launch focuses the already-running instance.
// Without this, every launch (double-click, startup + manual, leftover process) spawns
// its own login window + dashboard, which looks like "the app opens twice".
const gotSingleInstanceLock = app.requestSingleInstanceLock();

if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    const existingWindow =
      mainWindowRef && !mainWindowRef.isDestroyed()
        ? mainWindowRef
        : loginWindowRef && !loginWindowRef.isDestroyed()
          ? loginWindowRef
          : null;

    if (!existingWindow) {
      return;
    }

    if (existingWindow.isMinimized()) {
      existingWindow.restore();
    }

    existingWindow.focus();
  });

  app.whenReady().then(async () => {
    currentConfig = await loadConfig();
    setupAutoUpdater(currentConfig.apiBaseUrl);
    await createLoginWindow();

    // Safety net: if the renderer never decides (valid session -> dashboard, no session -> show login),
    // reveal the login window so the user is never left with nothing.
    setTimeout(() => {
      if (!loginWindowDecisionMade && loginWindowRef && !loginWindowRef.isDestroyed()) {
        loginWindowRef.show();
      }
    }, 8000);

    app.on("activate", async () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        await createLoginWindow();
      }
    });
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") {
      app.quit();
    }
  });
}

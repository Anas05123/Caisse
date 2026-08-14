import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("desktopBridge", {
  getRuntime: () => ipcRenderer.invoke("desktop:get-runtime"),
  saveApiBaseUrl: (apiBaseUrl: string) => ipcRenderer.invoke("desktop:save-api-base-url", apiBaseUrl),
  pingServer: (apiBaseUrl: string) => ipcRenderer.invoke("desktop:ping-server", apiBaseUrl),
  openSectionWindow: (section: string, query?: Record<string, string>) => ipcRenderer.invoke("desktop:open-section-window", section, query),
  openDashboard: () => ipcRenderer.invoke("desktop:open-dashboard"),
  logout: () => ipcRenderer.invoke("desktop:logout"),
  showLoginWindow: () => ipcRenderer.invoke("desktop:show-login-window"),
  printHtml: (payload: { html: string; title: string; landscape?: boolean; copies?: number }) => ipcRenderer.invoke("desktop:print-html", payload),
  exportPdfHtml: (payload: { html: string; title: string; landscape?: boolean }) => ipcRenderer.invoke("desktop:export-pdf-html", payload),
});

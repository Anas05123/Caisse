interface DesktopRuntime {
  isDesktop: boolean;
  apiBaseUrl: string;
  platform: string;
  version: string;
}

interface DesktopHealthCheck {
  ok: boolean;
  message: string;
}

interface DesktopBridge {
  getRuntime(): Promise<DesktopRuntime>;
  saveApiBaseUrl(apiBaseUrl: string): Promise<DesktopRuntime>;
  pingServer(apiBaseUrl: string): Promise<DesktopHealthCheck>;
  openSectionWindow(section: string, query?: Record<string, string>): Promise<void>;
  openDashboard(): Promise<void>;
  logout(): Promise<void>;
  showLoginWindow(): Promise<void>;
  printHtml(payload: { html: string; title: string; landscape?: boolean; copies?: number }): Promise<{ ok: boolean }>;
  exportPdfHtml(payload: { html: string; title: string; landscape?: boolean }): Promise<{ ok: boolean; canceled?: boolean; filePath?: string }>;
}

declare global {
  interface Window {
    desktopBridge?: DesktopBridge;
  }
}

export {};

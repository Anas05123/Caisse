import { useEffect, useState, type ReactNode } from "react";

export interface ShellNavItem {
  key: string;
  label: string;
  icon?: ReactNode;
}

export interface ShellTile {
  key: string;
  title: string;
  subtitle?: string;
  icon?: ReactNode;
}

export interface WorkflowShortcut {
  key: string;
  title: string;
  subtitle?: string;
  shortcut?: string;
  icon?: ReactNode;
}

export interface OperatorHelpItem {
  key: string;
  label: string;
  value: string;
}

export interface ShellUser {
  fullName: string;
  roleName: string;
  email: string;
}

interface SidebarNavProps {
  brand: string;
  eyebrow: string;
  user: ShellUser;
  items: ShellNavItem[];
  adminItems?: ShellNavItem[];
  activeKey: string;
  runtimeLabel: string;
  apiBaseUrl: string;
  collapsed?: boolean;
  onSelect: (key: string) => void;
  onLogout: () => void;
  onToggleCollapsed?: () => void;
}

export function SidebarNav(props: SidebarNavProps) {
  return (
    <aside className={props.collapsed ? "sidebar collapsed" : "sidebar"}>
      <div className="sidebar-brand-row">
        <div className="brand-badge">{props.brand}</div>
        <div className="sidebar-brand-text">
          <strong>Commercial ERP</strong>
          <p className="eyebrow sidebar-eyebrow">{props.eyebrow}</p>
        </div>
      </div>

      <div className="sidebar-user">
        <strong>{props.user.fullName}</strong>
        <span>{props.user.roleName}</span>
        <span>{props.user.email}</span>
      </div>

      <div className="sidebar-nav-shell">
        <nav className="nav-list icon-list">
          {props.items.map((item) => (
            <button
              key={item.key}
              type="button"
              className={item.key === props.activeKey ? "nav-item active" : "nav-item"}
              title={item.label}
              onClick={() => props.onSelect(item.key)}
            >
              {item.icon ? <span className="icon-glyph">{item.icon}</span> : null}
              <span className="icon-text">{item.label}</span>
            </button>
          ))}
          {props.adminItems?.length ? (
            <>
              <div className="nav-group-title" aria-hidden={props.collapsed ? "true" : undefined}>Administration</div>
              {props.adminItems.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  className={item.key === props.activeKey ? "nav-item active" : "nav-item"}
                  title={item.label}
                  onClick={() => props.onSelect(item.key)}
                >
                  {item.icon ? <span className="icon-glyph">{item.icon}</span> : null}
                  <span className="icon-text">{item.label}</span>
                </button>
              ))}
            </>
          ) : null}
        </nav>
      </div>

      <div className="sidebar-footer">
        <button className="button ghost sidebar-button sidebar-collapse-button" type="button" onClick={props.onToggleCollapsed} title={props.collapsed ? "Afficher le menu" : "Reduire le menu"}>
          <span aria-hidden="true">{props.collapsed ? ">" : "<"}</span>
          <span className="sidebar-collapse-text">{props.collapsed ? "Afficher" : "Reduire"}</span>
        </button>
        <button className="button secondary sidebar-button sidebar-logout-button" type="button" onClick={props.onLogout} title="Fermer la session">
          Deconnexion
        </button>
      </div>
    </aside>
  );
}

interface DashboardWorkspaceProps {
  standalone?: boolean;
  collapsed?: boolean;
  sidebar?: ReactNode;
  header?: ReactNode;
  children: ReactNode;
}

export function DashboardWorkspace(props: DashboardWorkspaceProps) {
  const shellClassName = [
    props.standalone ? "app-shell standalone-app-shell" : "app-shell",
    props.collapsed ? "sidebar-is-collapsed" : "",
  ].filter(Boolean).join(" ");

  return (
    <main className={shellClassName}>
      {props.sidebar}
      <section className="workspace">
        {props.header}
        {props.children}
      </section>
    </main>
  );
}

interface CompactHeaderProps {
  eyebrow: string;
  title: string;
  subtitle?: string;
  user?: ShellUser;
  notificationCount?: number;
  actions?: ReactNode;
}

export function CompactHeader(props: CompactHeaderProps) {
  const [now, setNow] = useState(() => new Date());
  const notificationCount = props.notificationCount ?? 0;

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <header className="workspace-header compact-header">
      <div className="compact-header-title">
        <p className="eyebrow">{props.eyebrow}</p>
        <h1>{props.title}</h1>
        {props.subtitle ? <p className="lead">{props.subtitle}</p> : null}
      </div>
      <div className="compact-header-search" aria-label="Recherche globale">
        <span className="compact-search-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <circle cx="11" cy="11" r="6" />
            <path d="M20 20l-4.2-4.2" />
          </svg>
        </span>
        <input readOnly value="" placeholder="Rechercher clients, articles, documents..." />
        <kbd>Ctrl + K</kbd>
      </div>
      <div className="compact-header-date">
        <strong>{now.toLocaleDateString("fr-TN", { weekday: "long", day: "2-digit", month: "long", year: "numeric" })}</strong>
        <span>{now.toLocaleTimeString("fr-TN", { hour: "2-digit", minute: "2-digit" })}</span>
      </div>
      {props.user ? (
        <div className="compact-header-user" title={props.user.fullName}>
          <span className="compact-notification" data-count={notificationCount > 0 ? notificationCount : undefined} aria-label="Notifications">!</span>
          <img src="/logo.png" alt="Société EL AWDA EDITIONS" className="compact-user-avatar compact-user-avatar-logo" />
          <span className="compact-user-meta">
            <strong>{props.user.fullName}</strong>
            <small>{props.user.roleName}</small>
          </span>
          <span className="compact-user-arrow" aria-hidden="true">v</span>
        </div>
      ) : null}
      {props.actions ? <div className="workspace-actions">{props.actions}</div> : null}
    </header>
  );
}

interface ServerConnectionActionsProps {
  serverUrl: string;
  pdfHref: string;
  excelHref: string;
  onServerUrlChange: (value: string) => void;
  onSaveServer: () => void;
}

export function ServerConnectionActions(props: ServerConnectionActionsProps) {
  return (
    <div className="dashboard-server-actions" aria-label="Connexion serveur et exports">
      <div className="dashboard-server-group">
        <span>Serveur</span>
        <input
          className="server-input compact"
          aria-label="Adresse API serveur"
          title="Adresse API serveur"
          value={props.serverUrl}
          onChange={(event) => props.onServerUrlChange(event.target.value)}
        />
        <button className="button secondary" type="button" onClick={props.onSaveServer} title="Enregistrer l'adresse serveur">Mettre a jour</button>
      </div>
      <div className="dashboard-export-group">
        <span>Exports</span>
        <a className="button primary" href={props.pdfHref} target="_blank" rel="noreferrer" title="Exporter le tableau de bord en PDF">PDF</a>
        <a className="button secondary" href={props.excelHref} title="Exporter le tableau de bord en Excel">Excel</a>
      </div>
    </div>
  );
}

interface DashboardInfoCard {
  eyebrow: string;
  title: string;
  lines: string[];
}

interface DashboardInfoCardsProps {
  cards: DashboardInfoCard[];
}

export function DashboardInfoCards(props: DashboardInfoCardsProps) {
  return (
    <div className="erp-console">
      {props.cards.map((card) => (
        <article className="console-card accent" key={card.eyebrow}>
          <p className="eyebrow">{card.eyebrow}</p>
          <h3>{card.title}</h3>
          {card.lines.map((line) => (
            <p className="console-line" key={line}>{line}</p>
          ))}
        </article>
      ))}
    </div>
  );
}

interface WorkspaceWindowManagerProps {
  children: ReactNode;
}

export function WorkspaceWindowManager(props: WorkspaceWindowManagerProps) {
  return <section className="window-stage">{props.children}</section>;
}

interface WorkspaceWindowProps {
  className?: string;
  showChrome?: boolean;
  title: string;
  subtitle?: string;
  children: ReactNode;
}

export function WorkspaceWindow(props: WorkspaceWindowProps) {
  return (
    <article className={props.className ?? "window-shell"}>
      {props.showChrome ? (
        <header className="window-bar">
          <div className="window-controls">
            <span />
            <span />
            <span />
          </div>
          <div className="window-title">
            <strong>{props.title}</strong>
            {props.subtitle ? <span>{props.subtitle}</span> : null}
          </div>
        </header>
      ) : null}
      <div className="window-body">{props.children}</div>
    </article>
  );
}

interface ModuleTileGridProps {
  tiles: ShellTile[];
  onOpen: (key: string) => void;
}

export function ModuleTileGrid(props: ModuleTileGridProps) {
  return (
    <section className="erp-launchpad">
      {props.tiles.map((tile) => (
        <button
          key={tile.key}
          type="button"
          className="launch-tile"
          title={`${tile.title}${tile.subtitle ? ` - ${tile.subtitle}` : ""}`}
          aria-label={`${tile.title}${tile.subtitle ? ` - ${tile.subtitle}` : ""}`}
          onClick={() => props.onOpen(tile.key)}
        >
          {tile.icon ? <span className="launch-icon">{tile.icon}</span> : null}
          <span className="launch-copy">
            <strong>{tile.title}</strong>
            {tile.subtitle ? <small>{tile.subtitle}</small> : null}
          </span>
          <span className="launch-arrow" aria-hidden="true">&gt;</span>
        </button>
      ))}
    </section>
  );
}

interface WorkflowShortcutGridProps {
  title: string;
  eyebrow?: string;
  shortcuts: WorkflowShortcut[];
  onOpen: (key: string) => void;
}

export function WorkflowShortcutGrid(props: WorkflowShortcutGridProps) {
  return (
    <section className="workflow-shortcuts">
      <div className="workflow-shortcuts-heading">
        {props.eyebrow ? <p className="eyebrow">{props.eyebrow}</p> : null}
        <h3>{props.title}</h3>
      </div>
      <div className="workflow-shortcut-grid">
        {props.shortcuts.map((shortcut) => (
          <button
            key={shortcut.key}
            type="button"
            className="workflow-shortcut-card"
            title={`${shortcut.title}${shortcut.shortcut ? ` (${shortcut.shortcut})` : ""}`}
            aria-label={`${shortcut.title}${shortcut.shortcut ? `, raccourci ${shortcut.shortcut}` : ""}`}
            onClick={() => props.onOpen(shortcut.key)}
          >
            {shortcut.icon ? <span className="workflow-shortcut-icon">{shortcut.icon}</span> : null}
            <span>
              <strong>{shortcut.title}</strong>
              {shortcut.subtitle ? <small>{shortcut.subtitle}</small> : null}
            </span>
            {shortcut.shortcut ? <kbd>{shortcut.shortcut}</kbd> : null}
          </button>
        ))}
      </div>
    </section>
  );
}

interface OperatorHelpPanelProps {
  title: string;
  items: OperatorHelpItem[];
}

export function OperatorHelpPanel(props: OperatorHelpPanelProps) {
  return (
    <section className="operator-help-panel" aria-label={props.title}>
      <div>
        <p className="eyebrow">Aide rapide</p>
        <h3>{props.title}</h3>
      </div>
      <div className="operator-help-grid">
        {props.items.map((item) => (
          <div className="operator-help-item" key={item.key}>
            <strong>{item.label}</strong>
            <span>{item.value}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

interface WorkspaceTaskbarProps {
  items: ShellNavItem[];
  activeKey: string;
  onSelect: (key: string) => void;
}

export function WorkspaceTaskbar(props: WorkspaceTaskbarProps) {
  return (
    <nav className="workspace-taskbar" aria-label="Modules ouverts">
      {props.items.map((item) => (
        <button
          key={item.key}
          type="button"
          className={item.key === props.activeKey ? "taskbar-item active" : "taskbar-item"}
          title={item.label}
          onClick={() => props.onSelect(item.key)}
        >
          {item.icon ? <span>{item.icon}</span> : null}
          <strong>{item.label}</strong>
        </button>
      ))}
    </nav>
  );
}

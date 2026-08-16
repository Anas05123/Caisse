# Déploiement & Sécurité Infrastructure ERP

Ce dossier contient les configurations officielles pour le déploiement sécurisé du serveur central et la connexion des postes clients (LAN et distants).

---

## 1. Reverse Proxy HTTPS Autoritaire : **Caddy** (Recommandé)

Le reverse proxy officiel retenu pour l'environnement de production est **Caddy** ([`caddy/Caddyfile`](./caddy/Caddyfile)).

### Pourquoi Caddy en production ?
- **Gestion automatique des certificats TLS** : Génère et renouvelle automatiquement les certificats TLS 1.2/1.3 pour les adresses locales (`.local`, IPs privées) ou les domaines publics sans dépendance externe (certbot).
- **Exécutable unique et léger** : Simple à démarrer en service Windows (`caddy.exe run --config Caddyfile`) ou sous Linux (systemd).
- **Sécurité par défaut** : En-têtes HSTS, `X-Content-Type-Options`, `X-Frame-Options` et redirection automatique HTTP ➔ HTTPS.

### Configuration Alternative : Nginx
Le fichier [`nginx/nginx.conf`](./nginx/nginx.conf) est conservé comme **alternative d'appoint** pour les infrastructures disposant déjà d'un serveur Nginx d'entreprise. **Ne pas exécuter Caddy et Nginx en même temps sur le même port 443.**

---

## 2. Accès des Postes Distants : **WireGuard VPN**

Pour connecter des postes situés en dehors du réseau local (succursales, télétravail, expert-comptable) :
1. Installer WireGuard sur le serveur et importer [`wireguard/wg0-server.conf`](./wireguard/wg0-server.conf).
2. Installer WireGuard sur le PC client distant et importer [`wireguard/wg0-client.conf`](./wireguard/wg0-client.conf).
3. **Le port applicatif 4000 et le port PostgreSQL 5432 ne doivent jamais être ouverts sur le routeur internet.** Les postes distants accèdent à l'ERP de façon sécurisée via l'adresse IP virtuelle `10.8.0.1:443`.

---

## 3. Pare-Feu Serveur : **Windows Firewall**

Exécuter le script PowerShell en tant qu'administrateur :
```powershell
powershell.exe -ExecutionPolicy Bypass -File .\firewall\configure-windows-firewall.ps1
```
- ❌ **Bloqué** : Port 5432 (PostgreSQL) et Port 4000 (HTTP non chiffré) depuis l'extérieur.
- ✅ **Autorisé** : Port 443 (HTTPS Caddy) et Port 51820 UDP (WireGuard VPN).

---

## 4. Sauvegardes Chiffrées & Immuabilité

- **Rôle DB Dédié** : [`sql/create-backup-role.sql`](./sql/create-backup-role.sql)
- **Script de Sauvegarde** : [`../runbooks/automated-backup.ps1`](../runbooks/automated-backup.ps1)
- **Test de Restauration** : [`../runbooks/test-restore.ps1`](../runbooks/test-restore.ps1)
- **Guide Opérationnel** : [`../runbooks/backup-restore.md`](../runbooks/backup-restore.md)

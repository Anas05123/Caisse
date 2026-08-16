# Backup And Restore Runbook (Production)

## 1. Objectifs & Politique de Sauvegarde
- **Fréquence** : Sauvegardes automatiques quotidiennes (tous les jours à 13h00 et 20h00 via Windows Task Scheduler).
- **Isolation des Stockages** : 
  1. **Stockage Local** : `C:\Backups_ERP\local\`
  2. **Stockage Secondaire Déporté (Off-Site/NAS/Disque Externe)** : `\\NAS\erp_backups\` ou `E:\Backups\`
  3. **Stockage Cloud Immuable (Recommandé)** : Bucket S3 / Cloudflare R2 / Backblaze B2 avec **Object Lock (WORM)** activé.
- **Immutabilité (WORM - Write Once Read Many)** :
  - Sur un bucket S3 / B2, activer **Object Lock en mode COMPLIANCE** pour une durée de 30 jours.
  - Même avec des identifiants Root/Admin compromis, aucune sauvegarde ne peut être supprimée, écrasée ou chiffrée par un ransomware pendant cette période de rétention.
  - Commande AWS CLI pour uploader avec verrouillage immuable :
    ```bash
    aws s3 cp grossiste_backup.sql.enc s3://my-erp-backups/ --object-lock-mode COMPLIANCE --object-lock-retain-until-date 2026-09-17T00:00:00Z
    ```
- **Chiffrement** : Tous les fichiers de dump sont chiffrés en AES-256 (`.sql.enc`) avec somme de contrôle SHA-256 (`.sha256`).
- **Principe du Moindre Privilège** : La sauvegarde s'exécute avec le rôle PostgreSQL dédié en lecture seule `erp_backup_agent`.
- **Rétention** : Rotation glissante automatique sur 30 jours.

---

## 2. Procédure de Sauvegarde Automatique
Exécuter le script PowerShell :
```powershell
powershell.exe -ExecutionPolicy Bypass -File .\runbooks\automated-backup.ps1 -SecondaryBackupDir "\\NAS\erp_backups"
```

Étapes exécutées par le script :
1. Dump PostgreSQL sans interruption de service via `docker exec pg_dump`.
2. Chiffrement AES-256 du fichier SQL et suppression immédiate du dump en clair.
3. Calcul du hash SHA-256 d'intégrité.
4. Copie vers le stockage secondaire déporté.
5. Purge automatique des archives locales et distantes de plus de 30 jours.

---

## 3. Procédure de Test de Restauration (Vérification Périodique)
Pour vérifier l'intégrité sans impacter la base de production, le script `test-restore.ps1` déchiffre une sauvegarde et la restaure dans une base de test isolée (`grossiste_restore_test`) :

```powershell
powershell.exe -ExecutionPolicy Bypass -File .\runbooks\test-restore.ps1
```

Le script vérifie automatiquement le décompte des lignes sur :
- `Product`
- `Client`
- `Supplier`
- `BusinessDocument`
- `StockLevel`
- `CompanyProfile`
- `FiscalSettings`

---

## 4. Procédure de Restauration en Production (Disaster Recovery)
En cas de sinistre ou remplacement de serveur :
1. Démarrer le conteneur PostgreSQL :
   ```bash
   docker compose up -d postgres
   ```
2. Déchiffrer la sauvegarde la plus récente :
   ```powershell
   # Déchiffrement AES-256 via test-restore.ps1 ou openssl
   powershell.exe -ExecutionPolicy Bypass -File .\runbooks\test-restore.ps1 -TestDbName "grossiste"
   ```
3. Lancer l'API et vérifier `/health` :
   ```bash
   curl http://localhost:4000/health
   ```
4. Ouvrir l'application Electron et vérifier la connexion des postes clients.

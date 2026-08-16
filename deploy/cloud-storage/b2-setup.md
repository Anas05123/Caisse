# Configuration Backblaze B2 Cloud Storage avec Object Lock (Immutabilité)

Ce guide décrit la configuration d'un bucket Backblaze B2 compatible S3 avec **Object Lock en mode COMPLIANCE** (30 jours de rétention immuable).

---

## 1. Création du Bucket sur Backblaze B2

1. Connectez-vous sur votre console **Backblaze B2 Cloud Storage**.
2. Cliquez sur **Buckets** ➔ **Create a Bucket**.
3. Renseignez les paramètres suivants :
   - **Bucket Unique Name** : `erp-stationery-backups` (ou nom unique de votre choix).
   - **Files in Bucket are** : `Private`.
   - **Default Encryption** : `Enable` (SSE-B2).
   - **Object Lock** : Cochez impérativement **Enable Object Lock**.
     *(Important : Sur B2, l'Object Lock ne peut être activé qu'à la création du bucket).*
4. Cliquez sur **Create a Bucket**.

---

## 2. Configuration du Mode de Rétention par Défaut (COMPLIANCE - 30 Jours)

1. Sur la ligne de votre bucket, cliquez sur **Bucket Settings** (ou **Object Lock Settings**).
2. Activez **Default Retention** :
   - **Mode** : `COMPLIANCE` (Le mode Compliance interdit toute suppression ou écrasement, même par le compte propriétaire/administrateur).
   - **Retention Period** : `30 Days`.
3. Cliquez sur **Save**.

---

## 3. Création des Clés d'Application Dédiées (Application Keys)

### 3.1. Clé de Sauvegarde Automatisée (Production Server Uploader)
1. Allez dans **Account** ➔ **Application Keys** ➔ **Add a New Application Key**.
2. Paramètres :
   - **Name of Key** : `erp-backup-uploader`
   - **Allow access to Bucket(s)** : `erp-stationery-backups`
   - **Type of Access** : `Read and Write`
   - **Object Lock** : Cochez **Allow Object Lock capabilities** (`writeBucketObjectLock`, `readBucketObjectLock`)
3. Sauvegardez le `keyID` et `applicationKey` dans `runbooks/.env.backup`.

### 3.2. Clé Développeur en Lecture Seule (Developer Read-Only Access)
Pour permettre aux développeurs d'inspecter, lister et télécharger les sauvegardes sans aucun droit de modification ou suppression :
1. Créez une seconde clé : **Account** ➔ **Application Keys** ➔ **Add a New Application Key**.
2. Paramètres stricts :
   - **Name of Key** : `erp-developer-readonly`
   - **Allow access to Bucket(s)** : `erp-stationery-backups`
   - **Type of Access** : `Read Only` (`readFiles`, `listFiles` uniquement).
   - **Object Lock** : **Laissez DÉCOCHÉ** (aucun droit d'administration Object Lock).
3. Sauvegardez le `keyID` et `applicationKey` dans `runbooks/.env.developer`.

---

## 4. Utilisation par le Développeur (Listing & Téléchargement)

Pour lister et télécharger les sauvegardes chiffrées sans risque d'altération :

### Option A : Via le Script Développeur Clé en Main
```powershell
# Lister et télécharger la dernière sauvegarde (avec déchiffrement optionnel)
powershell.exe -ExecutionPolicy Bypass -File .\runbooks\download-backup.ps1 -Decrypt
```

### Option B : Directement via AWS CLI (S3 Compatible)
```bash
# Configuration temporaire des identifiants Read-Only
export AWS_ACCESS_KEY_ID="<DEVELOPER_READONLY_KEY_ID>"
export AWS_SECRET_ACCESS_KEY="<DEVELOPER_READONLY_APP_KEY>"

# Lister les sauvegardes
aws s3 ls s3://erp-stationery-backups/backups/ --endpoint-url https://s3.us-east-005.backblazeb2.com

# Télécharger une archive
aws s3 cp s3://erp-stationery-backups/backups/grossiste_backup_2026-08-17.sql.enc ./ --endpoint-url https://s3.us-east-005.backblazeb2.com
```

---

## 4. Configuration des Variables d'Environnement sur le Serveur

Créez ou renseignez le fichier `runbooks/.env.backup` sur votre serveur central (ou définissez les variables système Windows) :

```env
# Configuration Backblaze B2 S3-Compatible API
B2_ENDPOINT_URL=https://s3.us-east-005.backblazeb2.com
B2_BUCKET_NAME=erp-stationery-backups
B2_KEY_ID=005xxxxxxxxxxxx0000000001
B2_APPLICATION_KEY=K005xxxxxxxxxxxxxxxxxxxxxxxxx
B2_REGION=us-east-005
B2_OBJECT_LOCK_RETENTION_DAYS=30
B2_OBJECT_LOCK_MODE=COMPLIANCE

# Clé secrète de chiffrement AES-256 des dumps
BACKUP_ENCRYPTION_KEY=VotreCleSecreteTresLongueEtSecurisee2026!#
```

---

## 5. Test et Validation de l'Immutabilité

Exécutez le script de validation pour vérifier le verrouillage réel :
```powershell
powershell.exe -ExecutionPolicy Bypass -File .\runbooks\verify-b2-immutability.ps1
```
Le script téléverse un fichier test, tente de le supprimer immédiatement et valide que Backblaze B2 renvoie une erreur `AccessDenied: Object is protected by Object Lock (COMPLIANCE mode)`.

# Guide de Publication & Mise à Jour Automatique du Client Desktop (Electron)

Ce document décrit le fonctionnement du canal de mise à jour automatique (`electron-updater`) pour les postes clients et la procédure à suivre par le développeur pour publier une nouvelle version.

---

## 1. Fonctionnement du Système de Mise à Jour

- **Canal Sécurisé HTTPS** : Les postes clients interrogent périodiquement le point d'accès `https://<SERVER_IP_OU_DOMAINE>/updates/latest.yml`.
- **Vérification d'Intégrité Cryptographique** : `electron-updater` télécharge le fichier `latest.yml` contenant les hash **SHA-512** de l'exécutable d'installation. Avant toute exécution ou application, l'empreinte de chaque bloc téléchargé est validée.
- **Téléchargement Discret en Arrière-Plan** : Le téléchargement se fait sans bloquer l'opérateur de caisse.
- **Application Non-Intrusive** : La mise à jour est prête et s'applique automatiquement et silencieusement lors de la prochaine fermeture/relance de l'application (`autoInstallOnAppQuit = true`).

---

## 2. Procédure de Publication d'une Nouvelle Version (Pour le Développeur)

Lorsqu'une nouvelle version de l'ERP est prête à être déployée sur les 6+ postes :

### Étape 1 : Incrémenter le Numéro de Version
Dans [`apps/desktop/package.json`](../apps/desktop/package.json), augmentez la version :
```json
{
  "version": "0.1.1"
}
```

### Étape 2 : Compiler le Frontend & le Shell Desktop
```bash
# À la racine du projet
npm run build
```

### Étape 3 : Générer l'Installeur Signé Numériquement
```powershell
# Définir le certificat de signature de code
$env:CSC_LINK = "$PWD\certs\code-signing-cert.pfx"
$env:CSC_KEY_PASSWORD = "CodeSigningPassword2026!#"

# Compiler et signer l'exécutable
npm run dist:win --workspace desktop
```
Cette commande génère et signe numériquement dans `apps/desktop/release/` :
- `Grossiste-ERP-Setup-0.1.1.exe` (L'installeur NSIS complet signé Authenticode)
- `Grossiste-ERP-Setup-0.1.1.exe.blockmap` (Permet les mises à jour différentielles très rapides)
- `latest.yml` (Contient la version `0.1.1`, la date et l'empreinte SHA-512 de sécurité)

### Étape 4 : Déployer les Fichiers sur le Serveur Central
Copiez les 3 fichiers générés dans le dossier `updates/` de l'API sur le serveur :
```bash
# Exemple de copie locale sur le serveur central
cp apps/desktop/release/Grossiste-ERP-Setup-0.1.1.exe* apps/api/updates/
cp apps/desktop/release/latest.yml apps/api/updates/

# Ou via SCP / SSH / Partage réseau vers le serveur
scp apps/desktop/release/latest.yml apps/desktop/release/*.exe* user@10.8.0.1:/path/to/apps/api/updates/
```

### Étape 5 : Propagation Automatique
Dès la publication des fichiers dans `updates/` :
1. Chaque poste client détecte la version `0.1.1` au démarrage (ou lors de la vérification automatique toutes les 4h).
2. L'archive est téléchargée en arrière-plan et validée par son empreinte SHA-512.
3. La nouvelle version est déployée dès le prochain lancement de l'application sur chaque poste.

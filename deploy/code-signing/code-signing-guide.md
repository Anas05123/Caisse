# Guide de Signature Numérique Authenticode & Sécurité des Mises à Jour

Ce guide détaille la mise en place de la signature de code Microsoft Authenticode pour l'application Desktop et la protection contre les attaques par substitution de binaire.

---

## 1. Pourquoi la Signature de Code est Indispensable

- **Protection contre un Serveur Compromis** : Le simple calcul SHA-512 vérifie l'intégrité du transfert réseau mais ne protège pas si un attaquant pirate le serveur et remplace simultanément l'exécutable et le hash dans `latest.yml`.
- **Validation Côté Client (electron-updater)** : Grâce à l'option `verifyUpdateCodeSignature: true` et la liste `publisherName` configurées dans `apps/desktop/package.json`, le client Electron sur chaque poste de travail valide la signature cryptographique Windows Authenticode intégrée dans le binaire avant de l'exécuter.
- **Rejet Immédiat des Binaires Non Signés ou Falsifiés** : Si le binaire sur le serveur est remplacé par un fichier non signé ou signé avec une autre clé, `electron-updater` rejette l'installation avec l'erreur :
  `New version is not signed by the specified publisher. Aborting update.`

---

## 2. Génération du Certificat Développeur

Exécutez sur votre poste de développement (PowerShell Administrateur) :
```powershell
powershell.exe -ExecutionPolicy Bypass -File .\deploy\code-signing\generate-code-signing-cert.ps1
```
Ce script :
1. Génère un certificat Authenticode RSA 3072 bits.
2. Exporte le fichier privé `certs/code-signing-cert.pfx` protégé par mot de passe.
3. Exporte le certificat public `certs/code-signing-cert.cer`.

---

## 3. Compilation et Signature de la Release

Avant de lancer le build d'une nouvelle version sur votre machine de développement :

```powershell
# Définir les variables d'environnement de signature
$env:CSC_LINK = "$PWD\certs\code-signing-cert.pfx"
$env:CSC_KEY_PASSWORD = "CodeSigningPassword2026!#"

# Compiler et générer l'installeur signé
npm run build
npm run dist:win --workspace desktop
```
`electron-builder` utilise automatiquement `signtool.exe` pour signer `Grossiste-ERP-Setup-<version>.exe` et l'exécutable embarqué.

---

## 4. Test et Vérification de la Signature

Pour valider qu'un installeur est correctement signé avant de l'envoyer sur le serveur :
```powershell
powershell.exe -ExecutionPolicy Bypass -File .\deploy\code-signing\verify-signature.ps1 -ExePath "apps\desktop\release\Grossiste-ERP-Setup-0.1.0.exe"
```

---

## 5. Notes pour la Production (Certificat Commercial / EV)

- **Certificat Auto-signé (Phase Interne / Pilote)** : Fonctionne parfaitement pour les tests et la validation de sécurité dès lors que le certificat racine `.cer` est déployé dans le magasin *Trusted Root* des 6 PCs clients.
- **Certificat Commercial / EV (Extended Validation)** : Pour une reconnaissance automatique par Windows Defender SmartScreen sans avertissement "Éditeur inconnu", un certificat Authenticode délivré par une autorité reconnue (DigiCert, Sectigo, GlobalSign ou Azure Trusted Signing) peut être utilisé avec la même configuration `CSC_LINK`.

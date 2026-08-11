# CAHIER DES CHARGES
## Logiciel de Gestion Commerciale

**Sous-titre :** Gestion des articles, clients, fournisseurs, achats, ventes, stock, documents et règlements
**Version :** 1.0  
**Date :** 30 juillet 2026  
**Statut :** Développement avancé / pré-production  
**Confidentialité :** Confidentiel - usage projet  
**Préparé à partir de :** analyse du dépôt actuel

## Table des matières
1. Historique des versions
2. Résumé exécutif
3. Présentation du projet
4. Périmètre du projet
5. Public cible
6. Parties prenantes
7. Glossaire
8. Description fonctionnelle générale
9. Cartographie fonctionnelle
10. Description détaillée des modules
11. User stories
12. Cas d’utilisation
13. Règles de gestion
14. Statuts des documents
15. Calculs
16. Matrice rôles et permissions
17. Modèle de données
18. Spécification API et intégrations
19. Exigences interface utilisateur
20. Exigences non fonctionnelles
21. Exigences sécurité
22. Plan sauvegarde et restauration
23. Stratégie de tests
24. Plan performance
25. Architecture de déploiement
26. Localisation
27. Considérations légales et conformité
28. Roadmap projet
29. Définition MVP
30. Registre des risques
31. Critères d’acceptation globaux
32. Recommandations priorisées
33. Matrice fonctionnalités actuel vs prévu
34. Matrice de traçabilité
35. Conclusion

## 1. Historique des versions

| Version | Date | Auteur | Description des modifications | Statut |
| --- | --- | --- | --- | --- |
| 1.0 | 30 juillet 2026 | Codex - analyse repository | Création du cahier des charges à partir du dépôt existant | Projet |


## 2. Résumé exécutif

Ce document présente le cahier des charges fonctionnel et technique du logiciel de gestion commerciale observé dans le dépôt actuel. Le produit vise les grossistes, distributeurs et PME qui gèrent articles de papeterie, clients, fournisseurs, achats, ventes, stock, documents commerciaux et règlements.

La maturité actuelle est celle d'une application avancée en pré-production : l'architecture complète existe, la base PostgreSQL/Prisma est structurée, plusieurs workflows métier sont implémentés, et des tests de sécurité/concurrence sont présents.

- Bénéfices : centralisation multi-PC, traçabilité documentaire, gestion des encours, stock par dépôt, imports/exports et interface desktop.
- Points restants : audit fiscal tunisien, tests E2E, sauvegardes automatisées, supervision et validation comptable.
- Ce document distingue les éléments implémentés, partiels, manquants et recommandés.


## 3. Présentation du projet

Le projet répond au besoin d'un logiciel de gestion commerciale pour un grossiste en papeterie ou fournitures de bureau. L'objectif est d'éviter les fichiers séparés, les erreurs de stock, les documents non tracés et les pertes de contrôle sur les crédits clients/fournisseurs.

| Élément | Description |
| --- | --- |
| Nom produit | Grossiste ERP |
| Contexte | Gestion commerciale tunisienne orientée grossiste et multi-postes |
| Vision | Application desktop reliée à une API centrale et une base PostgreSQL unique |
| Statut | Développement avancé / pré-production |
| Société cliente | À confirmer |
| Fiscalité définitive | À confirmer par comptable ou conseiller fiscal |


## 4. Périmètre du projet

| Dans le périmètre | Statut |
| --- | --- |
| Articles, catégories, codes-barres, prix et stock minimum | Implémenté / partiel |
| Clients avec code, fiscalité, encours, adresses et contacts | Implémenté / partiel |
| Fournisseurs et historiques | Implémenté / partiel |
| Documents commerciaux unifiés | Partiel |
| Stock par dépôt, mouvements, ajustements | Implémenté / partiel |
| Règlements entrants/sortants | Implémenté / partiel |
| PDF, Excel, CSV import/export | Implémenté / partiel |
| Multi-PC via serveur API + PostgreSQL | Architecturé |

| Hors périmètre actuel | Justification |
| --- | --- |
| Paie et ressources humaines | Aucune preuve de module RH complet |
| Comptabilité générale complète | Reporting et soldes présents, pas de comptabilité certifiée |
| Fabrication / production | Non représenté |
| E-commerce public | Non représenté |
| Application mobile native | Non représenté |


## 5. Public cible

- Grossistes papeterie, librairies de distribution, PME de fournitures scolaires et bureaux.
- Entreprises avec plusieurs postes connectés au même serveur.
- Utilisateurs avec niveau informatique variable, incluant des opérateurs âgés nécessitant une interface lisible.
- Hypothèse marché : usage tunisien francophone avec monnaie TND, TVA et documents commerciaux locaux.


## 6. Parties prenantes

| Partie prenante | Responsabilités | Besoins | Préoccupations |
| --- | --- | --- | --- |
| Propriétaire | Décision et contrôle | Indicateurs, marges, encours | Fraude, pertes |
| Administrateur | Paramétrage, utilisateurs | Accès et configuration | Permissions |
| Commercial | Clients, BL, factures | Saisie rapide | Crédit dépassé |
| Magasinier | Stock et dépôts | Quantités fiables | Stock négatif |
| Achats | Fournisseurs, réceptions | Réapprovisionnement | Réception erronée |
| Comptable | Règlements, soldes | Exports et justification | Écarts |
| Support logiciel | Installation, maintenance | Runbooks et logs | Incident |
| Conseiller fiscal | Validation fiscale | TVA, timbre, factures | Non-conformité |


## 7. Glossaire

| Terme | Définition |
| --- | --- |
| Article | Produit vendu ou acheté, identifié par code, désignation, catégorie et code-barres éventuel. |
| Client | Partenaire acheteur avec solde, encours, fiscalité et historique. |
| Fournisseur | Partenaire vendeur avec factures achat et règlements sortants. |
| Dépôt | Emplacement de stockage. |
| BL | Bon de livraison, document de sortie stock client. |
| Facture | Document financier de vente ou achat. |
| Avoir | Document de correction ou crédit. |
| Règlement | Paiement client ou fournisseur. |
| Encours | Montant restant dû ou crédit consommé. |
| ERP | Système intégré de gestion commerciale. |


## 8. Description fonctionnelle générale

Le modèle fonctionnel est document-driven : les opérations importantes passent par des documents avec statut, dates, partenaires, lignes, montants, liens et impacts stock/compte lorsque validés.

| Workflow | Étapes | Statut actuel |
| --- | --- | --- |
| Vente | Client -> Devis -> Commande client -> BL -> Facture -> Règlement -> Solde client | Partiel : BusinessDocument supporte plusieurs types, BL/facture/règlement présents |
| Achat | Fournisseur -> Commande fournisseur -> Bon de réception -> Facture fournisseur -> Règlement fournisseur | Partiel |
| Stock | Stock initial -> Entrée -> Sortie -> Transfert -> Ajustement -> Inventaire -> Retour | Partiel : niveaux, mouvements, ajustements et impacts de documents |


## 9. Cartographie fonctionnelle

| Module | État | Preuves principales |
| --- | --- | --- |
| Tableau de bord | Implémenté | GET /api/dashboard/summary, App.tsx, shell |
| Articles | Implémenté / partiel | Product, Category, /api/products, import/export CSV |
| Clients | Implémenté / partiel | Client, ClientAddress, ClientContact, /api/clients |
| Fournisseurs | Implémenté / partiel | Supplier, /api/suppliers |
| Documents | Partiel | BusinessDocument, BusinessDocumentLine, BusinessDocumentLink |
| Stock | Implémenté / partiel | StockLevel, StockMovement |
| Règlements | Partiel | Payment, PaymentMethod |
| Rapports | Partiel | /api/reports/* |
| Paramètres | Partiel | CompanyProfile, FiscalSettings |
| Audit | Partiel | createdBy/validatedBy/mouvements; AuditLog dédié absent |


## 10. Description détaillée des modules

| Module | But | Actions/écrans | Règles | Statut | Recommandation |
| --- | --- | --- | --- | --- | --- |
| Tableau de bord | Accès rapide | Tuiles, actions, indicateurs | Session API | Implémenté | Finaliser filtres par rôle |
| Articles | Catalogue | Liste, recherche, CRUD, import/export | Code et barcode uniques | Implémenté / partiel | Pagination API réelle |
| Clients | Comptes clients | Fiche, adresses, contacts, encours | Code unique, blocage | Implémenté / partiel | Historique ouvrable |
| Fournisseurs | Compte fournisseur | Liste, fiche, historique | Code unique | Partiel | Contacts multiples |
| Ventes | Documents clients | BL, facture, PDF | Stock sur validation | Partiel | Devis/avoir complets |
| Achats | Réapprovisionnement | Factures achat, réception prévue | Entrée stock | Partiel | Séparer commande/réception/facture |
| Stock | Disponibilité | Niveaux, mouvements, ajustements | Transactions | Implémenté / partiel | Inventaire complet |
| Règlements | Encaissements | Paiements, reçus PDF | Anti-surpaiement | Partiel | Lettrage multi-factures |
| Rapports | Analyse | PDF/Excel | Permissions | Partiel | TVA/fiscalité |
| Paramètres | Configuration | Société, TVA, préfixes | Admin | Partiel | Sauvegardes/préférences |


## 11. User stories

- En tant que commercial, je souhaite créer rapidement un bon de livraison afin de servir le client sans retard.
- En tant que magasinier, je souhaite consulter le stock disponible afin d’éviter une sortie impossible.
- En tant que propriétaire, je souhaite contrôler les annulations afin de limiter les risques de fraude.
- En tant que comptable, je souhaite consulter les soldes afin de suivre les dettes.
- En tant qu’administrateur, je souhaite gérer les rôles afin de limiter les accès sensibles.
- En tant qu’acheteur, je souhaite enregistrer les achats afin de mettre à jour le stock.


## 12. Cas d’utilisation

| Cas | Acteur | Préconditions | Scénario | Impact stock | Impact financier | Trace |
| --- | --- | --- | --- | --- | --- | --- |
| Connexion | Utilisateur | Compte actif | Saisir identifiant et mot de passe | Aucun | Aucun | Session |
| Créer article | Admin/stock | Catégorie | Saisir code, prix, TVA | Aucun | Aucun | createdAt |
| Créer client | Admin/commercial | Permission | Code auto ou manuel unique | Aucun | Solde initial possible | Historique |
| Créer BL | Commercial | Client, dépôt, articles | Document draft | Aucun en draft | Montants | createdBy |
| Valider BL | Commercial autorisé | Stock suffisant | Passage validated | SALE_OUT | Compte client si posté | validatedBy |
| Générer facture | Commercial | Source validée | Document cible lié | Selon type | Créance | DocumentLink |
| Règlement | Comptable | Facture | Paiement partiel/total | Aucun | Solde | Payment |


## 13. Règles de gestion

| ID | Règle | Statut | Preuve / commentaire |
| --- | --- | --- | --- |
| RG-001 | Un document draft ne doit pas impacter le stock. | Implémenté / partiel | Impact à la validation |
| RG-002 | Un BL validé diminue le stock une seule fois. | Implémenté | stockImpactPostedAt + tests |
| RG-003 | Un bon de réception validé augmente le stock. | Partiel | GOODS_RECEIPT prévu |
| RG-004 | Un document validé ne doit pas être supprimé silencieusement. | Partiel | Restrictions à auditer |
| RG-005 | Les numéros doivent être uniques et concurrency-safe. | Implémenté | pg_advisory_xact_lock + unique |
| RG-006 | Le stock négatif doit être contrôlé. | Implémenté / partiel | Test reject negative stock |
| RG-007 | Permissions vérifiées côté backend. | Implémenté / partiel | requirePermission |
| RG-008 | Mots de passe hachés. | Implémenté | bcryptjs |
| RG-009 | Tokens refusés dans les URLs. | Implémenté | auth.middleware.test |
| RG-010 | Fiscalité validée par expert. | Recommandé critique | À confirmer |


## 14. Statuts des documents

| Objet | Statuts | Actions | Impact |
| --- | --- | --- | --- |
| BusinessDocument | DRAFT, VALIDATED, CANCELLED | Créer/éditer draft, valider, annuler, générer | Stock/compte selon type |
| Invoice | DRAFT, POSTED, CANCELLED | Créer, valider, PDF | Créance/dette |
| Delivery | PENDING, PARTIAL, DELIVERED | Suivi livraison | Dispatch |
| Payment | INBOUND, OUTBOUND | Enregistrer | Solde |
| StockMovement | Entrée/sortie/transfert/ajustement | Créé par opération | Historique |


## 15. Calculs

| Calcul | Source | Précision | Responsabilité | Risque |
| --- | --- | --- | --- | --- |
| Quantité | DocumentLine, StockLevel | Decimal(14,3) | Backend + UI | Migration à auditer |
| Prix/remise | DocumentLine | Decimal(14,2) | Backend autorité | Écart UI/backend |
| Total HT/TVA/TTC | Documents/factures | Decimal(14,2) | Backend + affichage | Arrondis fiscaux |
| Timbre fiscal | FiscalSettings + UI | Decimal(14,2) | Paramétrage | Conformité |
| Solde | Ledger/Payment | Decimal(14,2) | Backend | Concurrence paiement |
| Valorisation | Stock + prix achat | Partiel | Rapports | PMP/FIFO non certifié |


## 16. Matrice rôles et permissions

| Action | Propriétaire | Administrateur | Commercial | Magasinier | Achats | Comptable | Consultation |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Voir articles | Oui | Oui | Oui | Oui | Oui | Oui | Oui |
| Créer articles | Oui | Oui | Non | Partiel | Oui | Non | Non |
| Voir marges | Oui | Oui | Non | Non | Oui | Oui | Non |
| Créer BL | Oui | Oui | Oui | Non | Non | Non | Non |
| Valider BL | Oui | Oui | Oui autorisé | Non | Non | Non | Non |
| Annuler document | Oui | Oui | Restreint | Non | Restreint | Restreint | Non |
| Ajuster stock | Oui | Oui | Non | Oui | Non | Non | Non |
| Enregistrer règlement | Oui | Oui | Restreint | Non | Non | Oui | Non |
| Gérer utilisateurs | Oui | Oui | Non | Non | Non | Non | Non |

Cette matrice est une cible consolidée. Le dépôt contient Role, Permission et requirePermission; la couverture exacte par écran doit rester synchronisée avec les permissions seedées.


## 17. Modèle de données

Le schéma Prisma contient 26 modèles et 12 énumérations. Les entités principales confirment une architecture relationnelle normalisée autour des partenaires, articles, documents, stock, paiements, rôles et paramètres.

| Entité | Champs principaux | Contraintes / index observés | Statut |
| --- | --- | --- | --- |
| Role | id, code, name, description, isSystem, users, permissions, createdAt... | - | Implémenté |
| Permission | id, code, name, description, roles | - | Implémenté |
| RolePermission | roleId, permissionId, role, permission | @@id([roleId, permissionId]) | Implémenté |
| User | id, fullName, email, passwordHash, roleId, isActive, lastLoginAt, createdAt... | @@index([roleId]) | Implémenté |
| AppSession | id, userId, sessionToken, expiresAt, revokedAt, createdAt, updatedAt, user | @@index([userId]), @@index([expiresAt]) | Implémenté |
| Client | id, code, companyName, contactPerson, familyLabel, zoneLabel, priceCategoryLabel, phone... | @@index([companyName]), @@index([city]) | Implémenté |
| ClientAddress | id, clientId, label, addressLine1, addressLine2, city, country, phone... | @@index([clientId]) | Implémenté |
| ClientContact | id, clientId, fullName, roleLabel, phone, email, notes, createdAt... | @@index([clientId]) | Implémenté |
| Supplier | id, code, companyName, contactPerson, phone, email, address, city... | @@index([companyName]), @@index([city]) | Implémenté |
| Category | id, code, name, description, isActive, products, createdAt, updatedAt | @@index([name]) | Implémenté |
| Warehouse | id, code, name, location, notes, isActive, stockLevels, movements... | @@index([name]) | Implémenté |
| Product | id, code, barcode, name, description, categoryId, unitLabel, packagingFormat... | @@index([name]), @@index([categoryId]) | Implémenté |
| StockLevel | id, productId, warehouseId, quantity, reservedQuantity, product, warehouse, createdAt... | @@unique([productId, warehouseId]), @@index([warehouseId]) | Implémenté |
| StockMovement | id, productId, warehouseId, createdById, type, quantity, previousQuantity, newQuantity... | @@index([productId, createdAt]), @@index([warehouseId, createdAt]) | Implémenté |
| PaymentMethod | id, code, name, type, isActive, payments, createdAt, updatedAt | @@index([name]) | Implémenté |
| PurchaseInvoice | id, invoiceNumber, supplierId, warehouseId, createdById, issueDate, dueDate, status... | @@index([supplierId, issueDate]), @@index([warehouseId, issueDate]) | Implémenté |
| PurchaseInvoiceItem | id, purchaseInvoiceId, productId, quantity, unitPrice, discountAmount, taxRate, lineSubtotal... | @@index([purchaseInvoiceId]), @@index([productId]) | Implémenté |
| SalesInvoice | id, invoiceNumber, clientId, warehouseId, createdById, issueDate, dueDate, status... | @@index([clientId, issueDate]), @@index([warehouseId, issueDate]) | Implémenté |
| SalesInvoiceItem | id, salesInvoiceId, productId, quantity, unitPrice, discountAmount, taxRate, lineSubtotal... | @@index([salesInvoiceId]), @@index([productId]) | Implémenté |
| Payment | id, paymentNumber, direction, paymentMethodId, clientId, supplierId, salesInvoiceId, purchaseInvoiceId... | @@index([paymentMethodId]), @@index([paymentDate]) | Implémenté |
| BusinessDocument | id, documentNumber, domain, type, status, issueDate, dueDate, clientId... | @@index([domain, type, status]), @@index([clientId, issueDate]) | Implémenté |
| BusinessDocumentLine | id, documentId, productId, description, quantity, fulfilledQuantity, unitPrice, discountAmount... | @@index([documentId]), @@index([productId]) | Implémenté |
| BusinessDocumentLink | id, sourceDocumentId, targetDocumentId, linkType, createdAt, sourceDocument, targetDocument | @@unique([sourceDocumentId, targetDocumentId, linkType]), @@index([sourceDocumentId]) | Implémenté |
| AccountLedgerEntry | id, partnerType, clientId, supplierId, documentId, paymentId, entryDate, description... | @@index([partnerType, entryDate]), @@index([clientId, entryDate]) | Implémenté |
| CompanyProfile | id, companyName, tradeName, addressLine1, addressLine2, city, region, postalCode... | @@index([defaultWarehouseId]) | Implémenté |
| FiscalSettings | id, currencyCode, localeCode, defaultVatRate, reducedVatRate, superReducedVatRate, fodecEnabled, fodecRate... | - | Implémenté |

Diagramme conceptuel simplifié : User -> Role -> Permission; Client/Supplier -> BusinessDocument -> BusinessDocumentLine -> Product; Product + Warehouse -> StockLevel; BusinessDocument/Payment -> AccountLedgerEntry; Product/Warehouse -> StockMovement.


## 18. Spécification API et intégrations

L’API Express expose les endpoints sous /api et protège les modules métier par requireAuth et requirePermission. La validation est assurée par Zod via parseBody/parseQuery.

| Fichier | Méthode | Chemin |
| --- | --- | --- |
| auth.routes.ts | POST | /login |
| auth.routes.ts | GET | /me |
| auth.routes.ts | POST | /logout |
| commerce.routes.ts | GET | /payment-methods |
| commerce.routes.ts | GET | /purchase-invoices |
| commerce.routes.ts | POST | /purchase-invoices |
| commerce.routes.ts | POST | /purchase-invoices/:id/validate |
| commerce.routes.ts | GET | /purchase-invoices/:id |
| commerce.routes.ts | GET | /purchase-invoices/:id/pdf |
| commerce.routes.ts | GET | /sales-invoices |
| commerce.routes.ts | POST | /sales-invoices |
| commerce.routes.ts | POST | /sales-invoices/:id/validate |
| commerce.routes.ts | GET | /sales-invoices/:id/pdf |
| commerce.routes.ts | GET | /payments |
| commerce.routes.ts | POST | /payments |
| commerce.routes.ts | GET | /payments/:id/pdf |
| dashboard.routes.ts | GET | /summary |
| documents.routes.ts | GET | /business-documents |
| documents.routes.ts | GET | /business-documents/delivery-notes/registry |
| documents.routes.ts | GET | /business-documents/:id |
| documents.routes.ts | GET | /business-documents/:id/pdf |
| documents.routes.ts | POST | /business-documents |
| documents.routes.ts | PUT | /business-documents/:id |
| documents.routes.ts | POST | /business-documents/:id/validate |
| documents.routes.ts | POST | /business-documents/:id/cancel |
| documents.routes.ts | DELETE | /business-documents/:id |
| documents.routes.ts | POST | /business-documents/:id/generate |
| documents.routes.ts | GET | /account-ledger |
| inventory.routes.ts | GET | /products |
| inventory.routes.ts | POST | /products |
| inventory.routes.ts | PUT | /products/:id |
| inventory.routes.ts | POST | /products/import |
| inventory.routes.ts | GET | /products/export/csv |
| inventory.routes.ts | DELETE | /products/:id |
| inventory.routes.ts | GET | /stock-levels |
| inventory.routes.ts | GET | /stock-movements |
| inventory.routes.ts | POST | /stock-adjustments |
| partners.routes.ts | GET | /clients/next-code |
| partners.routes.ts | GET | /clients |
| partners.routes.ts | POST | /clients |
| partners.routes.ts | PUT | /clients/:id |
| partners.routes.ts | DELETE | /clients/:id |
| partners.routes.ts | GET | /suppliers |
| partners.routes.ts | POST | /suppliers |
| partners.routes.ts | PUT | /suppliers/:id |
| partners.routes.ts | DELETE | /suppliers/:id |
| reference.routes.ts | GET | /roles |
| reference.routes.ts | POST | /roles |
| reference.routes.ts | PUT | /roles/:id |
| reference.routes.ts | DELETE | /roles/:id |
| reference.routes.ts | GET | /users |
| reference.routes.ts | POST | /users |
| reference.routes.ts | PUT | /users/:id |
| reference.routes.ts | GET | /categories |
| reference.routes.ts | POST | /categories |
| reference.routes.ts | PUT | /categories/:id |
| reference.routes.ts | DELETE | /categories/:id |
| reference.routes.ts | GET | /warehouses |
| reference.routes.ts | POST | /warehouses |
| reference.routes.ts | PUT | /warehouses/:id |
| reference.routes.ts | DELETE | /warehouses/:id |
| reports.routes.ts | GET | /overview |
| reports.routes.ts | GET | /overview/export/pdf |
| reports.routes.ts | GET | /overview/export/excel |
| reports.routes.ts | GET | /sales |
| reports.routes.ts | GET | /purchases |
| reports.routes.ts | GET | /payments |
| reports.routes.ts | GET | /accounting |
| reports.routes.ts | GET | /balances |
| reports.routes.ts | GET | /sales/export/excel |
| reports.routes.ts | GET | /purchases/export/excel |
| reports.routes.ts | GET | /payments/export/excel |
| settings.routes.ts | GET | /company-profile |
| settings.routes.ts | PUT | /company-profile |
| settings.routes.ts | GET | /fiscal-settings |
| settings.routes.ts | PUT | /fiscal-settings |

- Authentification : POST /api/auth/login, GET /api/auth/me, POST /api/auth/logout.
- Exports : PDF via PDFKit, Excel via ExcelJS, CSV pour produits.
- Pagination/filtrage : présent sur certains modules, à uniformiser.
- Rate limiting et headers sécurité avancés : non confirmés.


## 19. Exigences interface utilisateur

- Interface desktop Electron avec shell principal, barre latérale unique, tableau de bord à gros boutons et fenêtres internes/standalone.
- Libellés majoritairement français; nettoyage linguistique documenté.
- Raccourcis clavier et aide rapide présents côté dashboard; couverture complète à finaliser.
- Objectif UX : simple, lisible, rapide pour opérateurs non techniques et utilisateurs âgés.
- États erreur/chargement/vide/confirmation à garder visibles.


## 20. Exigences non fonctionnelles

| Domaine | Exigence | Cible | Statut |
| --- | --- | --- | --- |
| Performance | Listes paginées et recherches rapides | 2 000+ produits, < 500 ms local | Partiel |
| Sécurité | Auth, RBAC, HTTPS, secrets | OWASP ASVS niveau 2 | Partiel |
| Disponibilité | Sauvegardes | Backup quotidien + test mensuel | Recommandé |
| Utilisabilité | Interface claire | Saisie BL rapide | Partiel |
| Maintenabilité | TypeScript, tests, docs | CI verte | Partiel |
| Scalabilité | Multi-PC | API + DB serveur | Architecturé |


## 21. Exigences sécurité

| Exigence | Statut | Priorité | Commentaire |
| --- | --- | --- | --- |
| Mots de passe hachés | Implémenté | P0 | bcryptjs |
| Sessions serveur | Implémenté / partiel | P0 | AppSession |
| RBAC backend | Implémenté / partiel | P0 | Guards présents |
| Refus tokens en URL | Implémenté | P0 | Test auth |
| HTTPS production | Recommandé | P0 | Déploiement |
| Rate limiting | Manquant | P1 | À ajouter |
| CORS strict | Partiel | P1 | Origines locales |
| Audit log dédié | Partiel/manquant | P1 | Modèle absent |
| Scan dépendances | Partiel | P1 | CI existe |
| MFA admin | Recommandé | P2 | Non présent |


## 22. Plan sauvegarde et restauration

- Base PostgreSQL : sauvegarde logique pg_dump et sauvegarde serveur planifiée.
- Rétention recommandée : 7 quotidiens, 4 hebdomadaires, 12 mensuels.
- Stockage séparé et chiffrement.
- Test de restauration obligatoire avant production.
- Runbook existant : runbooks/backup-restore.md.


## 23. Stratégie de tests

| Test | Couverture actuelle | Priorité |
| --- | --- | --- |
| auth.middleware.test.ts | accepts bearer tokens from the Authorization header | Présent |
| auth.middleware.test.ts | rejects requests that only provide authToken in the query string | Présent |
| auth.middleware.test.ts | blocks missing permissions | Présent |
| auth.middleware.test.ts | allows when one of the requested permissions is present | Présent |
| commerce.service.test.ts | locks the invoice and client rows before posting an inbound payment | Présent |
| commerce.service.test.ts | rejects overpayments after reading the locked invoice balance | Présent |
| documents.service.test.ts | executes the advisory lock without deserializing PostgreSQL void | Présent |
| documents.service.test.ts | returns the existing validated document without reposting stock | Présent |
| documents.service.test.ts | generates a target document only once per source and target type | Présent |
| inventory.service.test.ts | updates stock from the locked row state and records a movement | Présent |
| inventory.service.test.ts | rejects movements that would make stock negative | Présent |
| E2E création BL complète | Manquant/à confirmer | P0 |
| Test charge recherche 5 000 articles | Partiel/à automatiser | P1 |
| Test fiscal TVA/timbre | Audit expert requis | P0 |
| Test restauration backup | Manuel/à automatiser | P0 |


## 24. Plan performance

- Jeu cible : 2 000 produits, 500 clients, 300 fournisseurs, plusieurs dépôts, milliers de mouvements/documents.
- Stratégie : pagination serveur, recherche déclenchée par bouton ou debounce, index PostgreSQL, payloads réduits, lazy loading.
- Points sensibles : produits et stock avec gros volume.
- Objectifs : ouverture liste < 1,5 s local, recherche < 500 ms, validation BL sans double impact.


## 25. Architecture de déploiement

| Couche | Développement | Test/Staging | Production recommandée |
| --- | --- | --- | --- |
| Desktop | Electron local | Installer Windows test | Installer contrôlé/signé |
| Frontend | Vite dev | Build statique | web-dist empaqueté |
| API | Express port 4000 | Render/VPS test | Serveur entreprise/VPS HTTPS |
| Database | Docker PostgreSQL | Postgres hébergé | PostgreSQL sauvegardé |
| Monitoring | Console/logs | Logs hébergeur | Logs centralisés + alertes |

Architecture logique : Postes Electron -> API Express centralisée -> PostgreSQL. Les postes clients ne doivent pas embarquer une base indépendante en production.


## 26. Localisation

| Élément | Statut |
| --- | --- |
| Langue interface | Français majoritaire |
| Monnaie | TND |
| Locale | fr-TN dans FiscalSettings |
| TVA | 19/13/7 dans FiscalSettings; harmonisation avec écrans à vérifier |
| Tunisie | Matricule fiscale, timbre, encours |
| Multilingue complet | Non confirmé |


## 27. Considérations légales et conformité

Cette documentation ne remplace pas un avis juridique, fiscal, comptable ou réglementaire. Toute exploitation commerciale doit être validée par les spécialistes compétents.

- Facturation, TVA, timbre fiscal et obligations tunisiennes : validation comptable obligatoire.
- Protection des données : politique de confidentialité, droits d’accès et rétention à définir.
- Hébergement : localisation, sauvegardes et contrat de service à formaliser.
- Conditions de vente/support logiciel : à rédiger.


## 28. Roadmap projet

| Phase | Objectif | Statut actuel | Critères d’acceptation |
| --- | --- | --- | --- |
| 1 - Stabilisation | CI, architecture, runbooks | Avancé | Check/build verts |
| 2 - UI dashboard | Interface claire | Avancé | Navigation stable |
| 3 - Données maîtres | Articles, clients, fournisseurs | Partiel avancé | CRUD fiable |
| 4 - Stock | Niveaux, mouvements | Partiel avancé | Transactions |
| 5 - Ventes | BL, facture, avoir, règlement | Partiel | Chaînage |
| 6 - Achats | Commandes, réceptions | Partiel | Stock entrée |
| 7 - Paiements | Encaissements | Partiel | Anti-surpaiement |
| 8 - Rapports | Exports | Partiel | Rapports rapides |
| 9 - Sécurité | RBAC, audit | Partiel | OWASP |
| 10 - Performance | Tests volume | Partiel | 5 000 articles |
| 11 - Pilote | Client test | Prévu | Feedback |
| 12 - Lancement | Produit vendable | Prévu | Contrats/support |


## 29. Définition MVP

| Catégorie | Contenu |
| --- | --- |
| MVP requis | Login, rôles, articles, clients, fournisseurs, BL, factures, stock par dépôt, règlements, PDF, sauvegarde, rapports essentiels |
| Post-MVP | Avoirs complets, lettrage avancé, inventaire complet, audit dédié |
| Futur | CRM avancé, mobile, e-commerce, IA d’aide, intégrations fiscales |


## 30. Registre des risques

| ID | Risque | Probabilité | Impact | Priorité | Mitigation | Statut |
| --- | --- | --- | --- | --- | --- | --- |
| R-001 | Incohérence stock | Moyenne | Élevé | P0 | Transactions/tests | Partiel |
| R-002 | Calcul fiscal incorrect | Moyenne | Élevé | P0 | Expert fiscal | Ouvert |
| R-003 | Perte de données | Moyenne | Élevé | P0 | Backups testés | Ouvert |
| R-004 | Permissions insuffisantes | Moyenne | Élevé | P0 | Tests RBAC | Partiel |
| R-005 | Performance recherche | Élevée | Moyen | P1 | Pagination/index | Partiel |
| R-006 | Dépendances vulnérables | Moyenne | Moyen | P1 | npm audit | Ouvert |
| R-007 | Scope creep | Élevée | Moyen | P1 | Phases courtes | En cours |


## 31. Critères d’acceptation globaux

- Fonctionnel : workflows essentiels sans données fictives obligatoires.
- Sécurité : auth et permissions backend obligatoires, HTTPS en production.
- Performance : recherche fluide avec jeu de données cible.
- Fiabilité : validation BL/paiement/stock transactionnelle.
- Déploiement : installation poste client et serveur documentées.
- Documentation : runbooks, cahier des charges, rapports et manuel opérateur.


## 32. Recommandations priorisées

| Priorité | Recommandation | Raison | Risque si ignoré | Complexité |
| --- | --- | --- | --- | --- |
| P0 | Tests E2E BL/facture/paiement | Workflow central | Erreur stock/solde | Moyenne |
| P0 | Valider fiscalité tunisienne | Facturation | Non-conformité | Moyenne |
| P0 | Automatiser backup/restore | Protection données | Perte définitive | Moyenne |
| P0 | Compléter RBAC | Sécurité | Accès non autorisé | Moyenne |
| P1 | Optimiser pagination API | Performance | Lag | Moyenne |
| P1 | Audit log dédié | Traçabilité | Litiges | Moyenne |
| P1 | Rate limiting | Sécurité | Brute force | Faible |
| P2 | Inventaire complet | Stock réel | Écarts | Élevée |


## 33. Matrice fonctionnalités actuel vs prévu

| Module | Fonction | Implémenté | Partiel | Manquant | Prévu | Preuve | Priorité | Recommandation |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Articles | CRUD + import/export | Oui | Oui | Non | Oui | Product + /api/products | P1 | Pagination |
| Clients | Fiche tunisienne | Oui | Oui | Non | Oui | ClientAddress/Contact | P1 | Historique |
| Fournisseurs | CRUD + solde | Oui | Oui | Non | Oui | Supplier | P2 | Contacts |
| BL | Création/validation/PDF | Oui | Oui | Non | Oui | DELIVERY_NOTE | P0 | E2E |
| Factures | Vente/achat/PDF | Oui | Oui | Non | Oui | Sales/PurchaseInvoice | P0 | Chaînage |
| Avoirs | Modèle prévu | Non | Oui | Oui | Oui | CREDIT_NOTE | P1 | Flux correction |
| Stock | Mouvements/niveaux | Oui | Oui | Non | Oui | StockLevel | P0 | Inventaire |
| Paiements | Paiements/reçus | Oui | Oui | Non | Oui | Payment | P0 | Lettrage |
| Rapports | Exports | Oui | Oui | Non | Oui | reports.routes | P1 | TVA |
| Sécurité | Auth/RBAC | Oui | Oui | Non | Oui | auth middleware | P0 | Durcissement |


## 34. Matrice de traçabilité

| ID | Exigence | Module | Cas | Règle | Entité | API | Écran/Test | Statut |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| FONC-001 | Créer un article unique | Articles | Créer article | RG-008 | Product | POST /products | Product form | Implémenté |
| FONC-002 | Créer un client | Clients | Créer client | Code unique | Client | POST /clients | Client form | Implémenté/partiel |
| FONC-003 | Créer BL | Documents | Créer BL | RG-001 | BusinessDocument | POST /business-documents | BL window | Implémenté/partiel |
| FONC-004 | Valider BL | Stock/Ventes | Valider BL | RG-002 | StockMovement | POST /business-documents/:id/validate | documents.service.test | Implémenté |
| FONC-005 | Générer facture | Ventes | Generate facture | Liens | BusinessDocumentLink | POST /business-documents/:id/generate | test | Implémenté/partiel |
| SEC-001 | Refuser token URL | Sécurité | API auth | RG-009 | AppSession | requireAuth | auth.middleware.test | Implémenté |
| PERF-001 | Listes volumineuses | Performance | Recherche | Pagination | Product/Client | GET endpoints | Tests à ajouter | Partiel |
| DATA-001 | Backup/restore | Déploiement | Backup | Sauvegarde | PostgreSQL | N/A | runbook | Recommandé |
| TEST-001 | Concurrence paiement | Paiements | Règlement | Paiement | Payment | POST /payments | commerce.service.test | Implémenté/partiel |


## 35. Conclusion

Le dépôt démontre une base solide pour un ERP de gestion commerciale grossiste : architecture multi-couches, PostgreSQL/Prisma, Electron, API Express, documents commerciaux, stock, paiements, rapports et tests critiques. Le produit n’est pas encore final commercial sans audit fiscal, tests métier complets, sauvegardes automatisées, durcissement sécurité et pilote terrain.

- Forces : architecture cohérente, modèles riches, workflows documentaires, tests ciblés, runbooks.
- Faiblesses : couverture incomplète, fiscalité à confirmer, performance à surveiller, audit log dédié absent.
- Prochaine étape : verrouiller BL -> facture -> règlement avec tests E2E, puis pilote contrôlé.

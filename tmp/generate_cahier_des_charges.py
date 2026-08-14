from __future__ import annotations

from pathlib import Path
from xml.sax.saxutils import escape
import json
import re
import zipfile

from pypdf import PdfReader
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.platypus import (
    ListFlowable,
    ListItem,
    PageBreak,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

ROOT = Path(r"C:\Users\Anas\Desktop\ALL ASSETS\Application for caisse")
OUT = ROOT / "docs" / "cahier-des-charges"
OUT.mkdir(parents=True, exist_ok=True)

VERSION = "1.0"
DATE_FR = "30 juillet 2026"


def read_json(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


pkg = read_json(ROOT / "package.json")
api_pkg = read_json(ROOT / "apps/api/package.json")
web_pkg = read_json(ROOT / "apps/web/package.json")
desktop_pkg = read_json(ROOT / "apps/desktop/package.json")
schema = (ROOT / "apps/api/prisma/schema.prisma").read_text(encoding="utf-8")
models = re.findall(r"^model\s+(\w+)\s+\{", schema, re.M)
enums = re.findall(r"^enum\s+(\w+)\s+\{", schema, re.M)
product_name = desktop_pkg.get("build", {}).get("productName", "Grossiste ERP")

route_rows: list[list[str]] = []
for route in sorted((ROOT / "apps/api/src/routes").glob("*.ts")):
    txt = route.read_text(encoding="utf-8")
    for match in re.finditer(r"(\w+Router)\.(get|post|put|delete)\(\s*\n\s*[\"']([^\"']+)", txt):
        route_rows.append([route.name, match.group(2).upper(), match.group(3)])

test_rows: list[list[str]] = []
for test in sorted((ROOT / "apps/api/src").glob("modules/*/__tests__/*.ts")):
    txt = test.read_text(encoding="utf-8")
    for match in re.finditer(r'it\("([^"]+)"', txt):
        test_rows.append([test.name, match.group(1), "Présent"])

phase_reports = sorted(p.name for p in (ROOT / "docs").glob("PHASE_*_REPORT.md"))


def p(text: str) -> dict:
    return {"type": "p", "text": text}


def b(items: list[str]) -> dict:
    return {"type": "bullets", "items": items}


def t(headers: list[str], rows: list[list[str]]) -> dict:
    return {"type": "table", "headers": headers, "rows": rows}


sections: list[tuple[str, list[dict]]] = []


def add(title: str, content: list[dict]) -> None:
    sections.append((title, content))


add("Historique des versions", [
    t(["Version", "Date", "Auteur", "Description des modifications", "Statut"], [[VERSION, DATE_FR, "Codex - analyse repository", "Création du cahier des charges à partir du dépôt existant", "Projet"]]),
])
add("Résumé exécutif", [
    p("Ce document présente le cahier des charges fonctionnel et technique du logiciel de gestion commerciale observé dans le dépôt actuel. Le produit vise les grossistes, distributeurs et PME qui gèrent articles de papeterie, clients, fournisseurs, achats, ventes, stock, documents commerciaux et règlements."),
    p("La maturité actuelle est celle d'une application avancée en pré-production : l'architecture complète existe, la base PostgreSQL/Prisma est structurée, plusieurs workflows métier sont implémentés, et des tests de sécurité/concurrence sont présents."),
    b(["Bénéfices : centralisation multi-PC, traçabilité documentaire, gestion des encours, stock par dépôt, imports/exports et interface desktop.", "Points restants : audit fiscal tunisien, tests E2E, sauvegardes automatisées, supervision et validation comptable.", "Ce document distingue les éléments implémentés, partiels, manquants et recommandés."]),
])
add("Présentation du projet", [
    p("Le projet répond au besoin d'un logiciel de gestion commerciale pour un grossiste en papeterie ou fournitures de bureau. L'objectif est d'éviter les fichiers séparés, les erreurs de stock, les documents non tracés et les pertes de contrôle sur les crédits clients/fournisseurs."),
    t(["Élément", "Description"], [["Nom produit", product_name], ["Contexte", "Gestion commerciale tunisienne orientée grossiste et multi-postes"], ["Vision", "Application desktop reliée à une API centrale et une base PostgreSQL unique"], ["Statut", "Développement avancé / pré-production"], ["Société cliente", "À confirmer"], ["Fiscalité définitive", "À confirmer par comptable ou conseiller fiscal"]]),
])
add("Périmètre du projet", [
    t(["Dans le périmètre", "Statut"], [["Articles, catégories, codes-barres, prix et stock minimum", "Implémenté / partiel"], ["Clients avec code, fiscalité, encours, adresses et contacts", "Implémenté / partiel"], ["Fournisseurs et historiques", "Implémenté / partiel"], ["Documents commerciaux unifiés", "Partiel"], ["Stock par dépôt, mouvements, ajustements", "Implémenté / partiel"], ["Règlements entrants/sortants", "Implémenté / partiel"], ["PDF, Excel, CSV import/export", "Implémenté / partiel"], ["Multi-PC via serveur API + PostgreSQL", "Architecturé"]]),
    t(["Hors périmètre actuel", "Justification"], [["Paie et ressources humaines", "Aucune preuve de module RH complet"], ["Comptabilité générale complète", "Reporting et soldes présents, pas de comptabilité certifiée"], ["Fabrication / production", "Non représenté"], ["E-commerce public", "Non représenté"], ["Application mobile native", "Non représenté"]]),
])
add("Public cible", [
    b(["Grossistes papeterie, librairies de distribution, PME de fournitures scolaires et bureaux.", "Entreprises avec plusieurs postes connectés au même serveur.", "Utilisateurs avec niveau informatique variable, incluant des opérateurs âgés nécessitant une interface lisible.", "Hypothèse marché : usage tunisien francophone avec monnaie TND, TVA et documents commerciaux locaux."]),
])
add("Parties prenantes", [
    t(["Partie prenante", "Responsabilités", "Besoins", "Préoccupations"], [["Propriétaire", "Décision et contrôle", "Indicateurs, marges, encours", "Fraude, pertes"], ["Administrateur", "Paramétrage, utilisateurs", "Accès et configuration", "Permissions"], ["Commercial", "Clients, BL, factures", "Saisie rapide", "Crédit dépassé"], ["Magasinier", "Stock et dépôts", "Quantités fiables", "Stock négatif"], ["Achats", "Fournisseurs, réceptions", "Réapprovisionnement", "Réception erronée"], ["Comptable", "Règlements, soldes", "Exports et justification", "Écarts"], ["Support logiciel", "Installation, maintenance", "Runbooks et logs", "Incident"], ["Conseiller fiscal", "Validation fiscale", "TVA, timbre, factures", "Non-conformité"]]),
])
add("Glossaire", [
    t(["Terme", "Définition"], [["Article", "Produit vendu ou acheté, identifié par code, désignation, catégorie et code-barres éventuel."], ["Client", "Partenaire acheteur avec solde, encours, fiscalité et historique."], ["Fournisseur", "Partenaire vendeur avec factures achat et règlements sortants."], ["Dépôt", "Emplacement de stockage."], ["BL", "Bon de livraison, document de sortie stock client."], ["Facture", "Document financier de vente ou achat."], ["Avoir", "Document de correction ou crédit."], ["Règlement", "Paiement client ou fournisseur."], ["Encours", "Montant restant dû ou crédit consommé."], ["ERP", "Système intégré de gestion commerciale."]]),
])
add("Description fonctionnelle générale", [
    p("Le modèle fonctionnel est document-driven : les opérations importantes passent par des documents avec statut, dates, partenaires, lignes, montants, liens et impacts stock/compte lorsque validés."),
    t(["Workflow", "Étapes", "Statut actuel"], [["Vente", "Client -> Devis -> Commande client -> BL -> Facture -> Règlement -> Solde client", "Partiel : BusinessDocument supporte plusieurs types, BL/facture/règlement présents"], ["Achat", "Fournisseur -> Commande fournisseur -> Bon de réception -> Facture fournisseur -> Règlement fournisseur", "Partiel"], ["Stock", "Stock initial -> Entrée -> Sortie -> Transfert -> Ajustement -> Inventaire -> Retour", "Partiel : niveaux, mouvements, ajustements et impacts de documents"]]),
])
add("Cartographie fonctionnelle", [
    t(["Module", "État", "Preuves principales"], [["Tableau de bord", "Implémenté", "GET /api/dashboard/summary, App.tsx, shell"], ["Articles", "Implémenté / partiel", "Product, Category, /api/products, import/export CSV"], ["Clients", "Implémenté / partiel", "Client, ClientAddress, ClientContact, /api/clients"], ["Fournisseurs", "Implémenté / partiel", "Supplier, /api/suppliers"], ["Documents", "Partiel", "BusinessDocument, BusinessDocumentLine, BusinessDocumentLink"], ["Stock", "Implémenté / partiel", "StockLevel, StockMovement"], ["Règlements", "Partiel", "Payment, PaymentMethod"], ["Rapports", "Partiel", "/api/reports/*"], ["Paramètres", "Partiel", "CompanyProfile, FiscalSettings"], ["Audit", "Partiel", "createdBy/validatedBy/mouvements; AuditLog dédié absent"]]),
])
add("Description détaillée des modules", [
    t(["Module", "But", "Actions/écrans", "Règles", "Statut", "Recommandation"], [["Tableau de bord", "Accès rapide", "Tuiles, actions, indicateurs", "Session API", "Implémenté", "Finaliser filtres par rôle"], ["Articles", "Catalogue", "Liste, recherche, CRUD, import/export", "Code et barcode uniques", "Implémenté / partiel", "Pagination API réelle"], ["Clients", "Comptes clients", "Fiche, adresses, contacts, encours", "Code unique, blocage", "Implémenté / partiel", "Historique ouvrable"], ["Fournisseurs", "Compte fournisseur", "Liste, fiche, historique", "Code unique", "Partiel", "Contacts multiples"], ["Ventes", "Documents clients", "BL, facture, PDF", "Stock sur validation", "Partiel", "Devis/avoir complets"], ["Achats", "Réapprovisionnement", "Factures achat, réception prévue", "Entrée stock", "Partiel", "Séparer commande/réception/facture"], ["Stock", "Disponibilité", "Niveaux, mouvements, ajustements", "Transactions", "Implémenté / partiel", "Inventaire complet"], ["Règlements", "Encaissements", "Paiements, reçus PDF", "Anti-surpaiement", "Partiel", "Lettrage multi-factures"], ["Rapports", "Analyse", "PDF/Excel", "Permissions", "Partiel", "TVA/fiscalité"], ["Paramètres", "Configuration", "Société, TVA, préfixes", "Admin", "Partiel", "Sauvegardes/préférences"]]),
])
add("User stories", [
    b(["En tant que commercial, je souhaite créer rapidement un bon de livraison afin de servir le client sans retard.", "En tant que magasinier, je souhaite consulter le stock disponible afin d’éviter une sortie impossible.", "En tant que propriétaire, je souhaite contrôler les annulations afin de limiter les risques de fraude.", "En tant que comptable, je souhaite consulter les soldes afin de suivre les dettes.", "En tant qu’administrateur, je souhaite gérer les rôles afin de limiter les accès sensibles.", "En tant qu’acheteur, je souhaite enregistrer les achats afin de mettre à jour le stock."]),
])
add("Cas d’utilisation", [
    t(["Cas", "Acteur", "Préconditions", "Scénario", "Impact stock", "Impact financier", "Trace"], [["Connexion", "Utilisateur", "Compte actif", "Saisir identifiant et mot de passe", "Aucun", "Aucun", "Session"], ["Créer article", "Admin/stock", "Catégorie", "Saisir code, prix, TVA", "Aucun", "Aucun", "createdAt"], ["Créer client", "Admin/commercial", "Permission", "Code auto ou manuel unique", "Aucun", "Solde initial possible", "Historique"], ["Créer BL", "Commercial", "Client, dépôt, articles", "Document draft", "Aucun en draft", "Montants", "createdBy"], ["Valider BL", "Commercial autorisé", "Stock suffisant", "Passage validated", "SALE_OUT", "Compte client si posté", "validatedBy"], ["Générer facture", "Commercial", "Source validée", "Document cible lié", "Selon type", "Créance", "DocumentLink"], ["Règlement", "Comptable", "Facture", "Paiement partiel/total", "Aucun", "Solde", "Payment"]]),
])
add("Règles de gestion", [
    t(["ID", "Règle", "Statut", "Preuve / commentaire"], [["RG-001", "Un document draft ne doit pas impacter le stock.", "Implémenté / partiel", "Impact à la validation"], ["RG-002", "Un BL validé diminue le stock une seule fois.", "Implémenté", "stockImpactPostedAt + tests"], ["RG-003", "Un bon de réception validé augmente le stock.", "Partiel", "GOODS_RECEIPT prévu"], ["RG-004", "Un document validé ne doit pas être supprimé silencieusement.", "Partiel", "Restrictions à auditer"], ["RG-005", "Les numéros doivent être uniques et concurrency-safe.", "Implémenté", "pg_advisory_xact_lock + unique"], ["RG-006", "Le stock négatif doit être contrôlé.", "Implémenté / partiel", "Test reject negative stock"], ["RG-007", "Permissions vérifiées côté backend.", "Implémenté / partiel", "requirePermission"], ["RG-008", "Mots de passe hachés.", "Implémenté", "bcryptjs"], ["RG-009", "Tokens refusés dans les URLs.", "Implémenté", "auth.middleware.test"], ["RG-010", "Fiscalité validée par expert.", "Recommandé critique", "À confirmer"]]),
])
add("Statuts des documents", [
    t(["Objet", "Statuts", "Actions", "Impact"], [["BusinessDocument", "DRAFT, VALIDATED, CANCELLED", "Créer/éditer draft, valider, annuler, générer", "Stock/compte selon type"], ["Invoice", "DRAFT, POSTED, CANCELLED", "Créer, valider, PDF", "Créance/dette"], ["Delivery", "PENDING, PARTIAL, DELIVERED", "Suivi livraison", "Dispatch"], ["Payment", "INBOUND, OUTBOUND", "Enregistrer", "Solde"], ["StockMovement", "Entrée/sortie/transfert/ajustement", "Créé par opération", "Historique"]]),
])
add("Calculs", [
    t(["Calcul", "Source", "Précision", "Responsabilité", "Risque"], [["Quantité", "DocumentLine, StockLevel", "Decimal(14,3)", "Backend + UI", "Migration à auditer"], ["Prix/remise", "DocumentLine", "Decimal(14,2)", "Backend autorité", "Écart UI/backend"], ["Total HT/TVA/TTC", "Documents/factures", "Decimal(14,2)", "Backend + affichage", "Arrondis fiscaux"], ["Timbre fiscal", "FiscalSettings + UI", "Decimal(14,2)", "Paramétrage", "Conformité"], ["Solde", "Ledger/Payment", "Decimal(14,2)", "Backend", "Concurrence paiement"], ["Valorisation", "Stock + prix achat", "Partiel", "Rapports", "PMP/FIFO non certifié"]]),
])
add("Matrice rôles et permissions", [
    t(["Action", "Propriétaire", "Administrateur", "Commercial", "Magasinier", "Achats", "Comptable", "Consultation"], [["Voir articles", "Oui", "Oui", "Oui", "Oui", "Oui", "Oui", "Oui"], ["Créer articles", "Oui", "Oui", "Non", "Partiel", "Oui", "Non", "Non"], ["Voir marges", "Oui", "Oui", "Non", "Non", "Oui", "Oui", "Non"], ["Créer BL", "Oui", "Oui", "Oui", "Non", "Non", "Non", "Non"], ["Valider BL", "Oui", "Oui", "Oui autorisé", "Non", "Non", "Non", "Non"], ["Annuler document", "Oui", "Oui", "Restreint", "Non", "Restreint", "Restreint", "Non"], ["Ajuster stock", "Oui", "Oui", "Non", "Oui", "Non", "Non", "Non"], ["Enregistrer règlement", "Oui", "Oui", "Restreint", "Non", "Non", "Oui", "Non"], ["Gérer utilisateurs", "Oui", "Oui", "Non", "Non", "Non", "Non", "Non"]]),
    p("Cette matrice est une cible consolidée. Le dépôt contient Role, Permission et requirePermission; la couverture exacte par écran doit rester synchronisée avec les permissions seedées."),
])

important_models = ["Role", "Permission", "RolePermission", "User", "AppSession", "Client", "ClientAddress", "ClientContact", "Supplier", "Category", "Warehouse", "Product", "StockLevel", "StockMovement", "PaymentMethod", "PurchaseInvoice", "PurchaseInvoiceItem", "SalesInvoice", "SalesInvoiceItem", "Payment", "BusinessDocument", "BusinessDocumentLine", "BusinessDocumentLink", "AccountLedgerEntry", "CompanyProfile", "FiscalSettings"]
model_rows = []
for model in important_models:
    match = re.search(r"model\s+" + model + r"\s+\{([\s\S]*?)\n\}", schema)
    fields, constraints = [], []
    if match:
        for line in match.group(1).splitlines():
            line = line.strip()
            if not line or line.startswith("//"):
                continue
            if line.startswith("@@"):
                constraints.append(line)
            else:
                fields.append(line.split()[0])
    model_rows.append([model, ", ".join(fields[:8]) + ("..." if len(fields) > 8 else ""), ", ".join(constraints[:2]) or "-", "Implémenté"])

add("Modèle de données", [
    p(f"Le schéma Prisma contient {len(models)} modèles et {len(enums)} énumérations. Les entités principales confirment une architecture relationnelle normalisée autour des partenaires, articles, documents, stock, paiements, rôles et paramètres."),
    t(["Entité", "Champs principaux", "Contraintes / index observés", "Statut"], model_rows),
    p("Diagramme conceptuel simplifié : User -> Role -> Permission; Client/Supplier -> BusinessDocument -> BusinessDocumentLine -> Product; Product + Warehouse -> StockLevel; BusinessDocument/Payment -> AccountLedgerEntry; Product/Warehouse -> StockMovement."),
])
add("Spécification API et intégrations", [
    p("L’API Express expose les endpoints sous /api et protège les modules métier par requireAuth et requirePermission. La validation est assurée par Zod via parseBody/parseQuery."),
    t(["Fichier", "Méthode", "Chemin"], route_rows),
    b(["Authentification : POST /api/auth/login, GET /api/auth/me, POST /api/auth/logout.", "Exports : PDF via PDFKit, Excel via ExcelJS, CSV pour produits.", "Pagination/filtrage : présent sur certains modules, à uniformiser.", "Rate limiting et headers sécurité avancés : non confirmés."]),
])
add("Exigences interface utilisateur", [
    b(["Interface desktop Electron avec shell principal, barre latérale unique, tableau de bord à gros boutons et fenêtres internes/standalone.", "Libellés majoritairement français; nettoyage linguistique documenté.", "Raccourcis clavier et aide rapide présents côté dashboard; couverture complète à finaliser.", "Objectif UX : simple, lisible, rapide pour opérateurs non techniques et utilisateurs âgés.", "États erreur/chargement/vide/confirmation à garder visibles."]),
])
add("Exigences non fonctionnelles", [
    t(["Domaine", "Exigence", "Cible", "Statut"], [["Performance", "Listes paginées et recherches rapides", "2 000+ produits, < 500 ms local", "Partiel"], ["Sécurité", "Auth, RBAC, HTTPS, secrets", "OWASP ASVS niveau 2", "Partiel"], ["Disponibilité", "Sauvegardes", "Backup quotidien + test mensuel", "Recommandé"], ["Utilisabilité", "Interface claire", "Saisie BL rapide", "Partiel"], ["Maintenabilité", "TypeScript, tests, docs", "CI verte", "Partiel"], ["Scalabilité", "Multi-PC", "API + DB serveur", "Architecturé"]]),
])
add("Exigences sécurité", [
    t(["Exigence", "Statut", "Priorité", "Commentaire"], [["Mots de passe hachés", "Implémenté", "P0", "bcryptjs"], ["Sessions serveur", "Implémenté / partiel", "P0", "AppSession"], ["RBAC backend", "Implémenté / partiel", "P0", "Guards présents"], ["Refus tokens en URL", "Implémenté", "P0", "Test auth"], ["HTTPS production", "Recommandé", "P0", "Déploiement"], ["Rate limiting", "Manquant", "P1", "À ajouter"], ["CORS strict", "Partiel", "P1", "Origines locales"], ["Audit log dédié", "Partiel/manquant", "P1", "Modèle absent"], ["Scan dépendances", "Partiel", "P1", "CI existe"], ["MFA admin", "Recommandé", "P2", "Non présent"]]),
])
add("Plan sauvegarde et restauration", [
    b(["Base PostgreSQL : sauvegarde logique pg_dump et sauvegarde serveur planifiée.", "Rétention recommandée : 7 quotidiens, 4 hebdomadaires, 12 mensuels.", "Stockage séparé et chiffrement.", "Test de restauration obligatoire avant production.", "Runbook existant : runbooks/backup-restore.md."]),
])
add("Stratégie de tests", [
    t(["Test", "Couverture actuelle", "Priorité"], test_rows + [["E2E création BL complète", "Manquant/à confirmer", "P0"], ["Test charge recherche 5 000 articles", "Partiel/à automatiser", "P1"], ["Test fiscal TVA/timbre", "Audit expert requis", "P0"], ["Test restauration backup", "Manuel/à automatiser", "P0"]]),
])
add("Plan performance", [
    b(["Jeu cible : 2 000 produits, 500 clients, 300 fournisseurs, plusieurs dépôts, milliers de mouvements/documents.", "Stratégie : pagination serveur, recherche déclenchée par bouton ou debounce, index PostgreSQL, payloads réduits, lazy loading.", "Points sensibles : produits et stock avec gros volume.", "Objectifs : ouverture liste < 1,5 s local, recherche < 500 ms, validation BL sans double impact."]),
])
add("Architecture de déploiement", [
    t(["Couche", "Développement", "Test/Staging", "Production recommandée"], [["Desktop", "Electron local", "Installer Windows test", "Installer contrôlé/signé"], ["Frontend", "Vite dev", "Build statique", "web-dist empaqueté"], ["API", "Express port 4000", "Render/VPS test", "Serveur entreprise/VPS HTTPS"], ["Database", "Docker PostgreSQL", "Postgres hébergé", "PostgreSQL sauvegardé"], ["Monitoring", "Console/logs", "Logs hébergeur", "Logs centralisés + alertes"]]),
    p("Architecture logique : Postes Electron -> API Express centralisée -> PostgreSQL. Les postes clients ne doivent pas embarquer une base indépendante en production."),
])
add("Localisation", [
    t(["Élément", "Statut"], [["Langue interface", "Français majoritaire"], ["Monnaie", "TND"], ["Locale", "fr-TN dans FiscalSettings"], ["TVA", "19/13/7 dans FiscalSettings; harmonisation avec écrans à vérifier"], ["Tunisie", "Matricule fiscale, timbre, encours"], ["Multilingue complet", "Non confirmé"]]),
])
add("Considérations légales et conformité", [
    p("Cette documentation ne remplace pas un avis juridique, fiscal, comptable ou réglementaire. Toute exploitation commerciale doit être validée par les spécialistes compétents."),
    b(["Facturation, TVA, timbre fiscal et obligations tunisiennes : validation comptable obligatoire.", "Protection des données : politique de confidentialité, droits d’accès et rétention à définir.", "Hébergement : localisation, sauvegardes et contrat de service à formaliser.", "Conditions de vente/support logiciel : à rédiger."]),
])
add("Roadmap projet", [
    t(["Phase", "Objectif", "Statut actuel", "Critères d’acceptation"], [["1 - Stabilisation", "CI, architecture, runbooks", "Avancé", "Check/build verts"], ["2 - UI dashboard", "Interface claire", "Avancé", "Navigation stable"], ["3 - Données maîtres", "Articles, clients, fournisseurs", "Partiel avancé", "CRUD fiable"], ["4 - Stock", "Niveaux, mouvements", "Partiel avancé", "Transactions"], ["5 - Ventes", "BL, facture, avoir, règlement", "Partiel", "Chaînage"], ["6 - Achats", "Commandes, réceptions", "Partiel", "Stock entrée"], ["7 - Paiements", "Encaissements", "Partiel", "Anti-surpaiement"], ["8 - Rapports", "Exports", "Partiel", "Rapports rapides"], ["9 - Sécurité", "RBAC, audit", "Partiel", "OWASP"], ["10 - Performance", "Tests volume", "Partiel", "5 000 articles"], ["11 - Pilote", "Client test", "Prévu", "Feedback"], ["12 - Lancement", "Produit vendable", "Prévu", "Contrats/support"]]),
])
add("Définition MVP", [
    t(["Catégorie", "Contenu"], [["MVP requis", "Login, rôles, articles, clients, fournisseurs, BL, factures, stock par dépôt, règlements, PDF, sauvegarde, rapports essentiels"], ["Post-MVP", "Avoirs complets, lettrage avancé, inventaire complet, audit dédié"], ["Futur", "CRM avancé, mobile, e-commerce, IA d’aide, intégrations fiscales"]]),
])
add("Registre des risques", [
    t(["ID", "Risque", "Probabilité", "Impact", "Priorité", "Mitigation", "Statut"], [["R-001", "Incohérence stock", "Moyenne", "Élevé", "P0", "Transactions/tests", "Partiel"], ["R-002", "Calcul fiscal incorrect", "Moyenne", "Élevé", "P0", "Expert fiscal", "Ouvert"], ["R-003", "Perte de données", "Moyenne", "Élevé", "P0", "Backups testés", "Ouvert"], ["R-004", "Permissions insuffisantes", "Moyenne", "Élevé", "P0", "Tests RBAC", "Partiel"], ["R-005", "Performance recherche", "Élevée", "Moyen", "P1", "Pagination/index", "Partiel"], ["R-006", "Dépendances vulnérables", "Moyenne", "Moyen", "P1", "npm audit", "Ouvert"], ["R-007", "Scope creep", "Élevée", "Moyen", "P1", "Phases courtes", "En cours"]]),
])
add("Critères d’acceptation globaux", [
    b(["Fonctionnel : workflows essentiels sans données fictives obligatoires.", "Sécurité : auth et permissions backend obligatoires, HTTPS en production.", "Performance : recherche fluide avec jeu de données cible.", "Fiabilité : validation BL/paiement/stock transactionnelle.", "Déploiement : installation poste client et serveur documentées.", "Documentation : runbooks, cahier des charges, rapports et manuel opérateur."]),
])
add("Recommandations priorisées", [
    t(["Priorité", "Recommandation", "Raison", "Risque si ignoré", "Complexité"], [["P0", "Tests E2E BL/facture/paiement", "Workflow central", "Erreur stock/solde", "Moyenne"], ["P0", "Valider fiscalité tunisienne", "Facturation", "Non-conformité", "Moyenne"], ["P0", "Automatiser backup/restore", "Protection données", "Perte définitive", "Moyenne"], ["P0", "Compléter RBAC", "Sécurité", "Accès non autorisé", "Moyenne"], ["P1", "Optimiser pagination API", "Performance", "Lag", "Moyenne"], ["P1", "Audit log dédié", "Traçabilité", "Litiges", "Moyenne"], ["P1", "Rate limiting", "Sécurité", "Brute force", "Faible"], ["P2", "Inventaire complet", "Stock réel", "Écarts", "Élevée"]]),
])
add("Matrice fonctionnalités actuel vs prévu", [
    t(["Module", "Fonction", "Implémenté", "Partiel", "Manquant", "Prévu", "Preuve", "Priorité", "Recommandation"], [["Articles", "CRUD + import/export", "Oui", "Oui", "Non", "Oui", "Product + /api/products", "P1", "Pagination"], ["Clients", "Fiche tunisienne", "Oui", "Oui", "Non", "Oui", "ClientAddress/Contact", "P1", "Historique"], ["Fournisseurs", "CRUD + solde", "Oui", "Oui", "Non", "Oui", "Supplier", "P2", "Contacts"], ["BL", "Création/validation/PDF", "Oui", "Oui", "Non", "Oui", "DELIVERY_NOTE", "P0", "E2E"], ["Factures", "Vente/achat/PDF", "Oui", "Oui", "Non", "Oui", "Sales/PurchaseInvoice", "P0", "Chaînage"], ["Avoirs", "Modèle prévu", "Non", "Oui", "Oui", "Oui", "CREDIT_NOTE", "P1", "Flux correction"], ["Stock", "Mouvements/niveaux", "Oui", "Oui", "Non", "Oui", "StockLevel", "P0", "Inventaire"], ["Paiements", "Paiements/reçus", "Oui", "Oui", "Non", "Oui", "Payment", "P0", "Lettrage"], ["Rapports", "Exports", "Oui", "Oui", "Non", "Oui", "reports.routes", "P1", "TVA"], ["Sécurité", "Auth/RBAC", "Oui", "Oui", "Non", "Oui", "auth middleware", "P0", "Durcissement"]]),
])
add("Matrice de traçabilité", [
    t(["ID", "Exigence", "Module", "Cas", "Règle", "Entité", "API", "Écran/Test", "Statut"], [["FONC-001", "Créer un article unique", "Articles", "Créer article", "RG-008", "Product", "POST /products", "Product form", "Implémenté"], ["FONC-002", "Créer un client", "Clients", "Créer client", "Code unique", "Client", "POST /clients", "Client form", "Implémenté/partiel"], ["FONC-003", "Créer BL", "Documents", "Créer BL", "RG-001", "BusinessDocument", "POST /business-documents", "BL window", "Implémenté/partiel"], ["FONC-004", "Valider BL", "Stock/Ventes", "Valider BL", "RG-002", "StockMovement", "POST /business-documents/:id/validate", "documents.service.test", "Implémenté"], ["FONC-005", "Générer facture", "Ventes", "Generate facture", "Liens", "BusinessDocumentLink", "POST /business-documents/:id/generate", "test", "Implémenté/partiel"], ["SEC-001", "Refuser token URL", "Sécurité", "API auth", "RG-009", "AppSession", "requireAuth", "auth.middleware.test", "Implémenté"], ["PERF-001", "Listes volumineuses", "Performance", "Recherche", "Pagination", "Product/Client", "GET endpoints", "Tests à ajouter", "Partiel"], ["DATA-001", "Backup/restore", "Déploiement", "Backup", "Sauvegarde", "PostgreSQL", "N/A", "runbook", "Recommandé"], ["TEST-001", "Concurrence paiement", "Paiements", "Règlement", "Paiement", "Payment", "POST /payments", "commerce.service.test", "Implémenté/partiel"]]),
])
add("Conclusion", [
    p("Le dépôt démontre une base solide pour un ERP de gestion commerciale grossiste : architecture multi-couches, PostgreSQL/Prisma, Electron, API Express, documents commerciaux, stock, paiements, rapports et tests critiques. Le produit n’est pas encore final commercial sans audit fiscal, tests métier complets, sauvegardes automatisées, durcissement sécurité et pilote terrain."),
    b(["Forces : architecture cohérente, modèles riches, workflows documentaires, tests ciblés, runbooks.", "Faiblesses : couverture incomplète, fiscalité à confirmer, performance à surveiller, audit log dédié absent.", "Prochaine étape : verrouiller BL -> facture -> règlement avec tests E2E, puis pilote contrôlé."]),
])


def make_markdown() -> Path:
    lines = [
        "# CAHIER DES CHARGES",
        "## Logiciel de Gestion Commerciale",
        "",
        "**Sous-titre :** Gestion des articles, clients, fournisseurs, achats, ventes, stock, documents et règlements",
        f"**Version :** {VERSION}  ",
        f"**Date :** {DATE_FR}  ",
        "**Statut :** Développement avancé / pré-production  ",
        "**Confidentialité :** Confidentiel - usage projet  ",
        "**Préparé à partir de :** analyse du dépôt actuel",
        "",
        "## Table des matières",
    ]
    for i, (title, _) in enumerate(sections, 1):
        lines.append(f"{i}. {title}")
    for i, (title, content) in enumerate(sections, 1):
        lines.extend(["", f"## {i}. {title}", ""])
        for item in content:
            if item["type"] == "p":
                lines.extend([item["text"], ""])
            elif item["type"] == "bullets":
                lines.extend([f"- {x}" for x in item["items"]] + [""])
            elif item["type"] == "table":
                lines.append("| " + " | ".join(item["headers"]) + " |")
                lines.append("| " + " | ".join(["---"] * len(item["headers"])) + " |")
                for row in item["rows"]:
                    lines.append("| " + " | ".join(str(c).replace("\n", " ") for c in row) + " |")
                lines.append("")
    path = OUT / "Analyse_Repository_Cahier_des_Charges.md"
    path.write_text("\n".join(lines), encoding="utf-8")
    return path


styles = getSampleStyleSheet()
styles.add(ParagraphStyle(name="CoverTitle", parent=styles["Title"], fontSize=26, leading=32, textColor=colors.HexColor("#0b2f6b"), alignment=TA_CENTER, spaceAfter=16))
styles.add(ParagraphStyle(name="CoverSub", parent=styles["Normal"], fontSize=13, leading=18, textColor=colors.HexColor("#26364f"), alignment=TA_CENTER, spaceAfter=10))
styles.add(ParagraphStyle(name="H1x", parent=styles["Heading1"], fontSize=17, leading=22, textColor=colors.HexColor("#0b2f6b"), spaceBefore=14, spaceAfter=8))
styles.add(ParagraphStyle(name="Bodyx", parent=styles["BodyText"], fontSize=8.8, leading=12, textColor=colors.HexColor("#1f2937"), spaceAfter=5))
styles.add(ParagraphStyle(name="Smallx", parent=styles["BodyText"], fontSize=7.2, leading=9, textColor=colors.HexColor("#1f2937")))
styles.add(ParagraphStyle(name="TOCx", parent=styles["BodyText"], fontSize=9, leading=12, textColor=colors.HexColor("#0b2f6b"), spaceAfter=2))


def clean(value: object) -> str:
    return escape(str(value)).replace("\n", "<br/>")


def make_table(headers: list[str], rows: list[list[str]], widths: list[float] | None = None) -> Table:
    rows = rows[:120]
    data = [[Paragraph(f"<b>{clean(h)}</b>", styles["Smallx"]) for h in headers]]
    for row in rows:
        data.append([Paragraph(clean(c), styles["Smallx"]) for c in row])
    if widths is None:
        widths = [(A4[0] - 3.2 * cm) / len(headers)] * len(headers)
    tbl = Table(data, colWidths=widths, repeatRows=1, hAlign="LEFT")
    tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#dbeafe")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.HexColor("#0b2f6b")),
        ("GRID", (0, 0), (-1, -1), 0.25, colors.HexColor("#cbd5e1")),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 4),
        ("RIGHTPADDING", (0, 0), (-1, -1), 4),
        ("TOPPADDING", (0, 0), (-1, -1), 3),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
    ]))
    return tbl


class CahierDoc(SimpleDocTemplate):
    def afterFlowable(self, flowable):
        if isinstance(flowable, Paragraph) and flowable.style.name == "H1x":
            text = flowable.getPlainText()
            key = f"h{self.seq.nextf('heading')}"
            self.canv.bookmarkPage(key)
            self.canv.addOutlineEntry(text, key, level=0, closed=False)


def footer(canvas, doc):
    canvas.saveState()
    canvas.setFont("Helvetica", 7)
    canvas.setFillColor(colors.HexColor("#64748b"))
    canvas.drawString(1.6 * cm, 1.0 * cm, "Cahier des charges - Gestion Commerciale")
    canvas.drawRightString(A4[0] - 1.6 * cm, 1.0 * cm, f"Version {VERSION} - Page {doc.page}")
    canvas.restoreState()


def make_pdf() -> Path:
    pdf_path = OUT / "Cahier_des_Charges_Gestion_Commerciale.pdf"
    doc = CahierDoc(str(pdf_path), pagesize=A4, rightMargin=1.6 * cm, leftMargin=1.6 * cm, topMargin=1.7 * cm, bottomMargin=1.5 * cm)
    story = [Spacer(1, 3 * cm), Paragraph("CAHIER DES CHARGES", styles["CoverTitle"]), Paragraph("Logiciel de Gestion Commerciale", styles["CoverSub"]), Paragraph("Gestion des articles, clients, fournisseurs, achats, ventes, stock, documents et règlements", styles["CoverSub"]), Spacer(1, 1 * cm)]
    story.append(make_table(["Métadonnée", "Valeur"], [["Produit", product_name], ["Version document", VERSION], ["Date", DATE_FR], ["Statut", "Développement avancé / pré-production"], ["Confidentialité", "Confidentiel - usage projet"], ["Société", "À confirmer"]], [5 * cm, 10 * cm]))
    story += [PageBreak(), Paragraph("Table des matières", styles["H1x"])]
    for i, (title, _) in enumerate(sections, 1):
        story.append(Paragraph(f"{i}. {clean(title)}", styles["TOCx"]))
    story.append(PageBreak())
    for i, (title, content) in enumerate(sections, 1):
        story.append(Paragraph(f"{i}. {clean(title)}", styles["H1x"]))
        for item in content:
            if item["type"] == "p":
                story.append(Paragraph(clean(item["text"]), styles["Bodyx"]))
            elif item["type"] == "bullets":
                story.append(ListFlowable([ListItem(Paragraph(clean(x), styles["Bodyx"])) for x in item["items"]], bulletType="bullet"))
                story.append(Spacer(1, 4))
            elif item["type"] == "table":
                cols = len(item["headers"])
                avail = A4[0] - 3.2 * cm
                if cols == 2:
                    widths = [avail * 0.32, avail * 0.68]
                elif cols == 3:
                    widths = [avail * 0.28, avail * 0.22, avail * 0.50]
                elif cols == 4:
                    widths = [avail * 0.22, avail * 0.25, avail * 0.25, avail * 0.28]
                else:
                    widths = [avail / cols] * cols
                story.append(make_table(item["headers"], item["rows"], widths))
                story.append(Spacer(1, 7))
    doc.build(story, onFirstPage=footer, onLaterPages=footer)
    return pdf_path


def wp(text: str, style: str | None = None, bold: bool = False) -> str:
    ppr = f'<w:pPr><w:pStyle w:val="{style}"/></w:pPr>' if style else ""
    rpr = "<w:rPr><w:b/></w:rPr>" if bold else ""
    return f'<w:p>{ppr}<w:r>{rpr}<w:t xml:space="preserve">{escape(str(text))}</w:t></w:r></w:p>'


def wt(headers: list[str], rows: list[list[str]]) -> str:
    tbl = '<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/><w:tblBorders><w:top w:val="single" w:sz="4" w:color="CBD5E1"/><w:left w:val="single" w:sz="4" w:color="CBD5E1"/><w:bottom w:val="single" w:sz="4" w:color="CBD5E1"/><w:right w:val="single" w:sz="4" w:color="CBD5E1"/><w:insideH w:val="single" w:sz="4" w:color="CBD5E1"/><w:insideV w:val="single" w:sz="4" w:color="CBD5E1"/></w:tblBorders></w:tblPr>'
    def row(cells: list[str], header: bool = False) -> str:
        out = "<w:tr>"
        for cell in cells:
            shade = '<w:shd w:fill="DBEAFE"/>' if header else ""
            out += f'<w:tc><w:tcPr><w:tcW w:w="2400" w:type="dxa"/>{shade}</w:tcPr>{wp(str(cell), bold=header)}</w:tc>'
        return out + "</w:tr>"
    tbl += row(headers, True)
    for r in rows[:80]:
        tbl += row([str(c) for c in r])
    return tbl + "</w:tbl>"


def make_docx() -> Path:
    ns = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
    body = [wp("CAHIER DES CHARGES", "Title"), wp("Logiciel de Gestion Commerciale", "Subtitle"), wp("Gestion des articles, clients, fournisseurs, achats, ventes, stock, documents et règlements"), wp(f"Version {VERSION} - {DATE_FR} - Confidentiel - Préparé à partir du dépôt actuel"), wp("Table des matières", "Heading1")]
    for i, (title, _) in enumerate(sections, 1):
        body.append(wp(f"{i}. {title}"))
    for i, (title, content) in enumerate(sections, 1):
        body.append(wp(f"{i}. {title}", "Heading1"))
        for item in content:
            if item["type"] == "p":
                body.append(wp(item["text"]))
            elif item["type"] == "bullets":
                body.extend(wp("• " + x) for x in item["items"])
            elif item["type"] == "table":
                body.append(wt(item["headers"], item["rows"]))
    sect = '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr>'
    document_xml = f'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="{ns}"><w:body>{"".join(body)}{sect}</w:body></w:document>'
    styles_xml = f'''<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="{ns}">
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="20"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:rPr><w:b/><w:color w:val="0B2F6B"/><w:sz w:val="40"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Subtitle"><w:name w:val="Subtitle"/><w:basedOn w:val="Normal"/><w:rPr><w:color w:val="26364F"/><w:sz w:val="26"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:before="240" w:after="120"/></w:pPr><w:rPr><w:b/><w:color w:val="0B2F6B"/><w:sz w:val="30"/></w:rPr></w:style>
</w:styles>'''
    content_types = '''<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>'''
    rels = '''<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'''
    word_rels = '''<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'''
    docx_path = OUT / "Cahier_des_Charges_Gestion_Commerciale.docx"
    with zipfile.ZipFile(docx_path, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("[Content_Types].xml", content_types)
        z.writestr("_rels/.rels", rels)
        z.writestr("word/_rels/document.xml.rels", word_rels)
        z.writestr("word/document.xml", document_xml)
        z.writestr("word/styles.xml", styles_xml)
    return docx_path


def make_summary(pdf_path: Path, docx_path: Path, md_path: Path) -> Path:
    pages = len(PdfReader(str(pdf_path)).pages)
    summary = f"""# Résumé d'analyse - Cahier des charges

Date: {DATE_FR}

## Inventaire rapide
- Workspaces npm: {', '.join(pkg.get('workspaces', []))}
- API: Express {api_pkg['dependencies'].get('express')} + TypeScript {api_pkg['devDependencies'].get('typescript')}
- Frontend: React {web_pkg['dependencies'].get('react')} + Vite {web_pkg['devDependencies'].get('vite')}
- Desktop: Electron {desktop_pkg['devDependencies'].get('electron')}
- ORM: Prisma {api_pkg['devDependencies'].get('prisma')} / PostgreSQL
- Modèles Prisma: {len(models)}
- Énumérations Prisma: {len(enums)}
- Endpoints détectés: {len(route_rows)}
- Tests métier/sécurité détectés: {len(test_rows)}
- Rapports de phase existants détectés: {len(phase_reports)}

## Validation fichiers générés
- DOCX: {docx_path}
- PDF: {pdf_path}
- Pages PDF: {pages}
- Markdown source: {md_path}

## Limites
- Les captures d'écran runtime n'ont pas été intégrées afin d'éviter d'exposer des données réelles ou tokens.
- La conformité fiscale tunisienne est documentée comme à confirmer par expert.
- Le DOCX est éditable; la table des matières peut nécessiter mise à jour dans Word selon lecteur.
"""
    path = OUT / "Resume_generation.md"
    path.write_text(summary, encoding="utf-8")
    return path


def main() -> None:
    md_path = make_markdown()
    pdf_path = make_pdf()
    docx_path = make_docx()
    summary_path = make_summary(pdf_path, docx_path, md_path)
    print(json.dumps({
        "docx": str(docx_path),
        "pdf": str(pdf_path),
        "markdown": str(md_path),
        "summary": str(summary_path),
        "pages": len(PdfReader(str(pdf_path)).pages),
        "models": len(models),
        "enums": len(enums),
        "routes": len(route_rows),
        "tests": len(test_rows),
    }, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()

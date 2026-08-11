import bcrypt from "bcryptjs";
import { PrismaClient, StockMovementType } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const permissions = [
    ["users.manage", "Manage users"],
    ["roles.manage", "Manage roles"],
    ["clients.manage", "Manage clients"],
    ["suppliers.manage", "Manage suppliers"],
    ["products.manage", "Manage products"],
    ["categories.manage", "Manage categories"],
    ["warehouses.manage", "Manage warehouses"],
    ["stock.manage", "Manage stock"],
    ["purchases.manage", "Manage purchase invoices"],
    ["sales.manage", "Manage sales invoices"],
    ["payments.manage", "Manage payments"],
    ["accounting.view", "View accounting and partner balances"],
    ["settings.manage", "Manage company and fiscal settings"],
    ["dashboard.view", "View dashboard"],
  ];

  for (const [code, name] of permissions) {
    await prisma.permission.upsert({
      where: { code },
      update: { name },
      create: {
        code,
        name,
      },
    });
  }

  const adminRole = await prisma.role.upsert({
    where: { code: "SUPER_ADMIN" },
    update: {
      name: "Super Admin",
      isSystem: true,
    },
    create: {
      code: "SUPER_ADMIN",
      name: "Super Admin",
      description: "Full access to the wholesale application",
      isSystem: true,
    },
  });

  const salesRole = await prisma.role.upsert({
    where: { code: "SALES" },
    update: {
      name: "Sales",
      isSystem: true,
    },
    create: {
      code: "SALES",
      name: "Sales",
      description: "Sales and client operations",
      isSystem: true,
    },
  });

  const stockRole = await prisma.role.upsert({
    where: { code: "STOCK_MANAGER" },
    update: {
      name: "Stock Manager",
      isSystem: true,
    },
    create: {
      code: "STOCK_MANAGER",
      name: "Stock Manager",
      description: "Warehouse and stock control",
      isSystem: true,
    },
  });

  const allPermissionRecords = await prisma.permission.findMany();

  await prisma.rolePermission.deleteMany({
    where: {
      roleId: {
        in: [adminRole.id, salesRole.id, stockRole.id],
      },
    },
  });

  await prisma.rolePermission.createMany({
    data: [
      ...allPermissionRecords.map((permission) => ({
        roleId: adminRole.id,
        permissionId: permission.id,
      })),
      ...allPermissionRecords
        .filter((permission) =>
          ["dashboard.view", "clients.manage", "products.manage", "sales.manage", "payments.manage", "accounting.view"].includes(permission.code),
        )
        .map((permission) => ({
          roleId: salesRole.id,
          permissionId: permission.id,
        })),
      ...allPermissionRecords
        .filter((permission) =>
          ["dashboard.view", "products.manage", "warehouses.manage", "stock.manage", "purchases.manage", "accounting.view"].includes(permission.code),
        )
        .map((permission) => ({
          roleId: stockRole.id,
          permissionId: permission.id,
        })),
    ],
    skipDuplicates: true,
  });

  const adminPassword = await bcrypt.hash("55", 10);

  const adminUser = await prisma.user.upsert({
    where: { email: "admin@grossiste.local" },
    update: {
      fullName: "System Administrator",
      passwordHash: adminPassword,
      roleId: adminRole.id,
      isActive: true,
    },
    create: {
      fullName: "System Administrator",
      email: "admin@grossiste.local",
      passwordHash: adminPassword,
      roleId: adminRole.id,
      isActive: true,
    },
  });

  const notebookCategory = await prisma.category.upsert({
    where: { code: "NOTEBOOKS" },
    update: { name: "Notebooks", isActive: true },
    create: {
      code: "NOTEBOOKS",
      name: "Notebooks",
      description: "Exercise books and notebooks",
      isActive: true,
    },
  });

  const paperCategory = await prisma.category.upsert({
    where: { code: "PAPER" },
    update: { name: "Paper", isActive: true },
    create: {
      code: "PAPER",
      name: "Paper",
      description: "Office and school paper products",
      isActive: true,
    },
  });

  const pensCategory = await prisma.category.upsert({
    where: { code: "PENS" },
    update: { name: "Pens", isActive: true },
    create: {
      code: "PENS",
      name: "Pens",
      description: "Pens and writing products",
      isActive: true,
    },
  });

  const mainWarehouse = await prisma.warehouse.upsert({
    where: { code: "MAIN" },
    update: { name: "Main Warehouse", isActive: true },
    create: {
      code: "MAIN",
      name: "Main Warehouse",
      location: "Head office depot",
      isActive: true,
    },
  });

  const secondaryWarehouse = await prisma.warehouse.upsert({
    where: { code: "SHOWROOM" },
    update: { name: "Showroom Warehouse", isActive: true },
    create: {
      code: "SHOWROOM",
      name: "Showroom Warehouse",
      location: "Customer pickup point",
      isActive: true,
    },
  });

  const paymentMethods = [
    { code: "CASH", name: "Cash", type: "CASH" as const },
    { code: "CARD", name: "Card", type: "CARD" as const },
    { code: "TRANSFER", name: "Bank Transfer", type: "TRANSFER" as const },
    { code: "CHEQUE", name: "Cheque", type: "CHEQUE" as const },
  ];

  for (const method of paymentMethods) {
    await prisma.paymentMethod.upsert({
      where: { code: method.code },
      update: {
        name: method.name,
        type: method.type,
        isActive: true,
      },
      create: {
        ...method,
        isActive: true,
      },
    });
  }

  await prisma.client.upsert({
    where: { code: "CLT-001" },
    update: {
      companyName: "Atlas School Supplies",
      city: "Tunis",
      creditLimit: 2500,
      currentBalance: 0,
      isActive: true,
    },
    create: {
      code: "CLT-001",
      companyName: "Atlas School Supplies",
      contactPerson: "Nadia Rahman",
      phone: "+216 22 400 110",
      city: "Tunis",
      paymentTerms: "30 jours",
      creditLimit: 2500,
      currentBalance: 0,
      isActive: true,
    },
  });

  await prisma.supplier.upsert({
    where: { code: "SUP-001" },
    update: {
      companyName: "Global Paper Import",
      city: "Tunis",
      currentBalance: 0,
      isActive: true,
    },
    create: {
      code: "SUP-001",
      companyName: "Global Paper Import",
      contactPerson: "Farid Hassan",
      phone: "+216 71 500 220",
      city: "Tunis",
      paymentTerms: "45 jours",
      currentBalance: 0,
      isActive: true,
    },
  });

  const products = [
    {
      code: "NOTE-A5-100",
      barcode: "1001001001001",
      name: "A5 Premium Notebook",
      categoryId: notebookCategory.id,
      unitLabel: "pcs",
      packagingFormat: "box",
      purchasePrice: 2.2,
      wholesalePrice: 3.2,
      retailPrice: 3.8,
      reorderPoint: 180,
      taxRate: 19,
      description: "100 pages premium student notebook",
    },
    {
      code: "PAPR-A4-80",
      barcode: "1001001001002",
      name: "A4 Copy Paper 80gsm",
      categoryId: paperCategory.id,
      unitLabel: "ream",
      packagingFormat: "carton",
      purchasePrice: 3.1,
      wholesalePrice: 4.1,
      retailPrice: 4.8,
      reorderPoint: 300,
      taxRate: 19,
      description: "Standard office printing paper",
    },
    {
      code: "PEN-GEL-BLU",
      barcode: "1001001001003",
      name: "Blue Gel Pen",
      categoryId: pensCategory.id,
      unitLabel: "box",
      packagingFormat: "carton",
      purchasePrice: 5.2,
      wholesalePrice: 7.8,
      retailPrice: 8.9,
      reorderPoint: 120,
      taxRate: 19,
      description: "Smooth blue gel ink pen",
    },
  ];

  const productRecords = [];

  for (const product of products) {
    const productRecord = await prisma.product.upsert({
      where: { code: product.code },
      update: product,
      create: {
        ...product,
        isActive: true,
      },
    });

    productRecords.push(productRecord);
  }

  const stockSeeds = [
    { product: productRecords[0], warehouse: mainWarehouse, quantity: 420 },
    { product: productRecords[1], warehouse: mainWarehouse, quantity: 860 },
    { product: productRecords[2], warehouse: secondaryWarehouse, quantity: 98 },
  ];

  for (const item of stockSeeds) {
    const stockLevel = await prisma.stockLevel.upsert({
      where: {
        productId_warehouseId: {
          productId: item.product.id,
          warehouseId: item.warehouse.id,
        },
      },
      update: {
        quantity: item.quantity,
      },
      create: {
        productId: item.product.id,
        warehouseId: item.warehouse.id,
        quantity: item.quantity,
        reservedQuantity: 0,
      },
    });

    const hasMovement = await prisma.stockMovement.findFirst({
      where: {
        productId: item.product.id,
        warehouseId: item.warehouse.id,
        type: StockMovementType.OPENING_BALANCE,
      },
    });

    if (!hasMovement) {
      await prisma.stockMovement.create({
        data: {
          productId: item.product.id,
          warehouseId: item.warehouse.id,
          createdById: adminUser.id,
          type: StockMovementType.OPENING_BALANCE,
          quantity: item.quantity,
          previousQuantity: 0,
          newQuantity: stockLevel.quantity,
          notes: "Initial seeded opening balance",
        },
      });
    }
  }

  await prisma.companyProfile.upsert({
    where: { id: "default" },
    update: {
      companyName: "Grossiste Papeterie Tunisie",
      tradeName: "Commercial ERP",
      addressLine1: "Zone Industrielle Charguia",
      city: "Tunis",
      country: "Tunisie",
      phone: "+216 71 000 000",
      email: "contact@grossiste.local",
      taxRegistration: "0000000/L/A/M/000",
      registerNumber: "B0000002000",
      defaultWarehouseId: mainWarehouse.id,
    },
    create: {
      id: "default",
      companyName: "Grossiste Papeterie Tunisie",
      tradeName: "Commercial ERP",
      addressLine1: "Zone Industrielle Charguia",
      city: "Tunis",
      country: "Tunisie",
      phone: "+216 71 000 000",
      email: "contact@grossiste.local",
      taxRegistration: "0000000/L/A/M/000",
      registerNumber: "B0000002000",
      defaultWarehouseId: mainWarehouse.id,
    },
  });

  await prisma.fiscalSettings.upsert({
    where: { id: "default" },
    update: {
      currencyCode: "TND",
      localeCode: "fr-TN",
      defaultVatRate: 19,
      reducedVatRate: 13,
      superReducedVatRate: 7,
      fodecEnabled: false,
      fodecRate: 0,
      stampDutyEnabled: true,
      stampDutyAmount: 1,
      quotationValidityDays: 15,
      paymentTermsDays: 30,
      invoicePrefix: "FV",
      deliveryPrefix: "BL",
      supplierInvoicePrefix: "FA",
      quotationPrefix: "DV",
      purchaseOrderPrefix: "BCF",
      clientOrderPrefix: "BCC",
    },
    create: {
      id: "default",
      currencyCode: "TND",
      localeCode: "fr-TN",
      defaultVatRate: 19,
      reducedVatRate: 13,
      superReducedVatRate: 7,
      fodecEnabled: false,
      fodecRate: 0,
      stampDutyEnabled: true,
      stampDutyAmount: 1,
      quotationValidityDays: 15,
      paymentTermsDays: 30,
      invoicePrefix: "FV",
      deliveryPrefix: "BL",
      supplierInvoicePrefix: "FA",
      quotationPrefix: "DV",
      purchaseOrderPrefix: "BCF",
      clientOrderPrefix: "BCC",
    },
  });

  await createBulkTestData();
}

async function createBulkTestData() {
  const clientCount = 5000;
  const supplierCount = 150;
  const productCount = 5000;

  const cities = ["Tunis", "Sfax", "Sousse", "Gabes", "Monastir", "Bizerte", "Kairouan", "Nabeul", "Ariana", "Ben Arous", "Medenine", "Mahdia", "Beja", "Gafsa", "Kasserine", "Tozeur", "Kebili", "Zaghouan", "Manouba", "Siliana"];
  const regions = ["Grand Tunis", "Sahel", "Cap Bon", "Sud", "Centre", "Nord-Ouest", "Sud-Est"];
  const firstNames = ["Ahmed", "Mohamed", "Youssef", "Anis", "Karim", "Walid", "Sami", "Mehdi", "Nizar", "Firas", "Nadia", "Sarra", "Amira", "Ons", "Meriem", "Ines", "Rania", "Houda", "Salma", "Amina"];
  const lastNames = ["Ben Salah", "Trabelsi", "Masmoudi", "Ayari", "Jlassi", "Khemiri", "Mabrouk", "Haddad", "Gharbi", "Mejri", "Chebbi", "Bouzid", "Mansouri", "Abassi", "Baccouche", "Saidi", "Miled", "Ferchichi", "Karray", "Zouari"];
  const companyPrefixes = ["El Amana", "Atlas", "Carthage", "Medina", "Sahel", "Djerba", "Cap Bon", "Ifriqiya", "Olivier", "Saphir", "Jasmin", "Hannibal", "Alyssa", "Kairouan", "Aouda", "Nour", "Megrine", "Ribat", "Oasis", "Bardo"];
  const companyActivities = ["Papeterie", "Librairie", "Distribution", "Fournitures", "Commerce", "Depot Scolaire", "Bureautique", "Articles Scolaires", "Office Store", "Grossiste"];

  const clients = Array.from({ length: clientCount }, (_, index) => {
    const idx = index + 1;
    const prefix = companyPrefixes[index % companyPrefixes.length];
    const activity = companyActivities[index % companyActivities.length];
    const city = cities[index % cities.length];
    const firstName = firstNames[index % firstNames.length];
    const lastName = lastNames[(index * 3) % lastNames.length];
    const paymentTerms = idx % 3 === 0 ? "30 jours" : idx % 3 === 1 ? "45 jours" : "60 jours";
    return {
      code: `CLT-PERF-${String(idx).padStart(4, "0")}`,
      companyName: `${prefix} ${activity} ${city} ${idx}`,
      contactPerson: `${firstName} ${lastName}`,
      phone: `+216 ${String(20000000 + idx).slice(-8)}`,
      email: `client.perf${idx}@grossiste.test`,
      address: `${idx} Rue de la Republique, ${city}`,
      city,
      region: regions[index % regions.length],
      taxRegistration: `${String(1000000 + idx).slice(-7)}/A/M/${String(idx % 999).padStart(3, "0")}`,
      paymentTerms,
      creditLimit: Number((1200 + (idx % 80) * 75).toFixed(2)),
      currentBalance: Number((idx % 6 === 0 ? 0 : 30 + (idx % 140) * 3.25).toFixed(2)),
      paymentDueDays: idx % 4 === 0 ? 60 : idx % 4 === 1 ? 45 : 30,
      deliveryDueDays: idx % 3 === 0 ? 2 : 1,
      priceCategoryLabel: idx % 5 === 0 ? "Revendeur" : "Normal",
      zoneLabel: regions[index % regions.length],
      familyLabel: idx % 4 === 0 ? "Librairie" : idx % 4 === 1 ? "Ecole privee" : idx % 4 === 2 ? "Bureau" : "Grossiste",
      notes: `Client test performance ${idx} - donnees synthetiques tunisiennes`,
      isActive: idx % 10 !== 0,
    };
  });

  const suppliers = Array.from({ length: supplierCount }, (_, index) => {
    const idx = index + 1;
    const prefix = companyPrefixes[(index + 4) % companyPrefixes.length];
    const activity = companyActivities[(index + 5) % companyActivities.length];
    const city = cities[(index + 5) % cities.length];
    const firstName = firstNames[(index + 7) % firstNames.length];
    const lastName = lastNames[(index * 5) % lastNames.length];
    const paymentTerms = idx % 2 === 0 ? "30 jours" : "45 jours";
    return {
      code: `FRS-PERF-${String(idx).padStart(4, "0")}`,
      companyName: `${prefix} ${activity} Import ${idx}`,
      contactPerson: `${firstName} ${lastName}`,
      phone: `+216 ${String(21000000 + idx).slice(-8)}`,
      email: `fournisseur.perf${idx}@grossiste.test`,
      address: `${idx} Avenue Habib Bourguiba, ${city}`,
      city,
      region: regions[(index + 2) % regions.length],
      taxRegistration: `${String(2000000 + idx).slice(-7)}/B/M/${String(idx % 999).padStart(3, "0")}`,
      paymentTerms,
      currentBalance: Number((idx % 4 === 0 ? 0 : 50 + idx * 0.7).toFixed(2)),
      notes: `Fournisseur test performance ${idx} - donnees synthetiques tunisiennes`,
      isActive: idx % 12 !== 0,
    };
  });

  await prisma.client.createMany({ data: clients, skipDuplicates: true });
  await prisma.supplier.createMany({ data: suppliers, skipDuplicates: true });

  const performanceCategories = [
    { code: "CAHIERS", name: "Cahiers", description: "Cahiers scolaires et registres" },
    { code: "ECRITURE", name: "Ecriture", description: "Stylos, crayons, marqueurs" },
    { code: "PAPIER-RAMES", name: "Papier et rames", description: "Papier copie, papier couleur, bristol" },
    { code: "CLASSEMENT", name: "Classement", description: "Classeurs, chemises, pochettes" },
    { code: "DESSIN", name: "Dessin", description: "Feutres, gouache, papier dessin" },
    { code: "COLLAGE", name: "Collage", description: "Colle, scotch, adhesifs" },
    { code: "BUREAU", name: "Bureau", description: "Agrafeuses, trombones, calculatrices" },
    { code: "CARTABLES", name: "Cartables", description: "Trousses, sacs, accessoires scolaires" },
  ];

  for (const category of performanceCategories) {
    await prisma.category.upsert({
      where: { code: category.code },
      update: { name: category.name, description: category.description, isActive: true },
      create: { ...category, isActive: true },
    });
  }

  const categoryRecords = await prisma.category.findMany({
    where: { code: { in: performanceCategories.map((category) => category.code) } },
  });
  const categoryByCode = new Map(categoryRecords.map((category) => [category.code, category.id]));

  const stationeryFamilies = [
    { category: "CAHIERS", base: "Cahier", variants: ["48 pages", "72 pages", "96 pages", "120 pages", "192 pages", "Travaux pratiques"], units: ["pcs", "paquet"], packaging: ["carton", "pack"], tax: 19 },
    { category: "ECRITURE", base: "Stylo", variants: ["bleu", "noir", "rouge", "vert", "gel", "bille", "effacable"], units: ["boite", "pcs"], packaging: ["carton", "boite"], tax: 19 },
    { category: "ECRITURE", base: "Crayon", variants: ["HB", "2B", "couleur", "graphite", "mine 0.5", "mine 0.7"], units: ["boite", "pcs"], packaging: ["boite", "carton"], tax: 19 },
    { category: "PAPIER-RAMES", base: "Rame papier", variants: ["A4 80g", "A4 70g", "A3 80g", "couleur pastel", "bristol blanc", "bristol couleur"], units: ["rame", "paquet"], packaging: ["carton", "pack"], tax: 19 },
    { category: "CLASSEMENT", base: "Classeur", variants: ["dos 4cm", "dos 8cm", "levier", "souple", "rigide", "archive"], units: ["pcs", "carton"], packaging: ["carton", "pack"], tax: 19 },
    { category: "CLASSEMENT", base: "Chemise", variants: ["cartonnee", "plastique", "a elastique", "a rabat", "sous-chemise", "pochette perforee"], units: ["paquet", "pcs"], packaging: ["pack", "carton"], tax: 19 },
    { category: "DESSIN", base: "Feutre", variants: ["12 couleurs", "18 couleurs", "24 couleurs", "permanent", "tableau blanc", "surligneur"], units: ["boite", "pcs"], packaging: ["boite", "carton"], tax: 19 },
    { category: "DESSIN", base: "Peinture", variants: ["gouache 6 couleurs", "gouache 12 couleurs", "aquarelle", "pinceaux", "palette", "papier dessin"], units: ["boite", "pcs"], packaging: ["boite", "carton"], tax: 19 },
    { category: "COLLAGE", base: "Colle", variants: ["stick 8g", "stick 21g", "liquide", "blanche", "scotch transparent", "ruban double face"], units: ["pcs", "boite"], packaging: ["boite", "carton"], tax: 19 },
    { category: "BUREAU", base: "Accessoire bureau", variants: ["agrafeuse", "perforateur", "trombones", "punaises", "calculatrice", "ciseaux", "taille-crayon", "gomme"], units: ["pcs", "boite"], packaging: ["boite", "carton"], tax: 19 },
    { category: "CARTABLES", base: "Accessoire scolaire", variants: ["trousse", "ardoise", "regle 30cm", "equerre", "compas", "rapporteur", "cartable"], units: ["pcs", "carton"], packaging: ["carton", "pack"], tax: 19 },
  ];
  const brands = ["Maped", "Bic", "Pilot", "Stabilo", "Staedtler", "Faber-Castell", "Oxford", "Clairefontaine", "Double A", "Keyroad", "Rotring", "UHU", "Tesa", "Deli", "Milan", "M&G", "Scribe", "Techno", "Campus", "Tunis Pap"];
  const colors = ["bleu", "noir", "rouge", "vert", "jaune", "orange", "rose", "violet", "blanc", "gris"];

  const products = Array.from({ length: productCount }, (_, index) => {
    const idx = index + 1;
    const family = stationeryFamilies[index % stationeryFamilies.length];
    const variant = family.variants[Math.floor(index / stationeryFamilies.length) % family.variants.length];
    const brand = brands[(index * 7) % brands.length];
    const color = colors[(index * 11) % colors.length];
    const categoryId = categoryByCode.get(family.category) ?? categoryRecords[0]?.id;
    const purchasePrice = Number((0.18 + (idx % 90) * 0.145).toFixed(2));
    const wholesalePrice = Number((purchasePrice * (1.18 + (idx % 11) / 100)).toFixed(2));
    const retailPrice = Number((wholesalePrice * 1.16).toFixed(2));

    return {
      code: `ART-PERF-${String(idx).padStart(5, "0")}`,
      barcode: `619${String(100000000 + idx).padStart(9, "0")}`,
      name: `${family.base} ${variant} ${brand} ${color}`.replace(/\s+/g, " "),
      description: `Article papeterie test performance ${idx}: ${family.base} ${variant}, usage grossiste Tunisie`,
      categoryId,
      unitLabel: family.units[index % family.units.length],
      packagingFormat: family.packaging[index % family.packaging.length],
      purchasePrice,
      wholesalePrice,
      retailPrice,
      reorderPoint: Number((20 + (idx % 180)).toFixed(3)),
      taxRate: family.tax,
      isActive: idx % 25 !== 0,
    };
  }).filter((product) => Boolean(product.categoryId));

  await prisma.product.createMany({ data: products, skipDuplicates: true });

  const warehouses = await prisma.warehouse.findMany({
    where: { code: { in: ["MAIN", "SHOWROOM"] } },
  });
  const seededProducts = await prisma.product.findMany({
    where: { code: { startsWith: "ART-PERF-" } },
    select: { id: true, code: true },
  });
  const mainWarehouse = warehouses.find((warehouse) => warehouse.code === "MAIN") ?? warehouses[0];
  const showroomWarehouse = warehouses.find((warehouse) => warehouse.code === "SHOWROOM") ?? mainWarehouse;

  if (mainWarehouse) {
    await prisma.stockLevel.createMany({
      data: seededProducts.flatMap((product, index) => {
        const mainQty = 50 + (index % 600);
        const showroomQty = index % 3 === 0 ? 12 + (index % 140) : 0;
        return [
          {
            productId: product.id,
            warehouseId: mainWarehouse.id,
            quantity: mainQty,
            reservedQuantity: 0,
          },
          ...(showroomWarehouse && showroomWarehouse.id !== mainWarehouse.id
            ? [{
                productId: product.id,
                warehouseId: showroomWarehouse.id,
                quantity: showroomQty,
                reservedQuantity: 0,
              }]
            : []),
        ];
      }),
      skipDuplicates: true,
    });
  }

  console.log(`Bulk test seed prepared ${clients.length} clients, ${suppliers.length} suppliers, and ${products.length} stationery products.`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });

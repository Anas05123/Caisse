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
      city: "Sfax",
      currentBalance: 0,
      isActive: true,
    },
    create: {
      code: "SUP-001",
      companyName: "Global Paper Import",
      contactPerson: "Farid Hassan",
      phone: "+216 71 500 220",
      city: "Sfax",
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

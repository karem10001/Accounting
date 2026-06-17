import { eq } from "drizzle-orm";
import { accounts, expenseCategories, systemSettings } from "../drizzle/schema";
import { getDb } from "./db";

const DEFAULT_ACCOUNTS = [
  // Assets (أصول)
  { code: "1000", nameAr: "الأصول المتداولة", nameEn: "Current Assets", type: "asset", normalBalance: "debit", isSystem: true, parentId: null },
  { code: "1100", nameAr: "النقدية", nameEn: "Cash", type: "asset", subType: "cash", normalBalance: "debit", isSystem: true, parentId: null },
  { code: "1110", nameAr: "الصندوق", nameEn: "Petty Cash", type: "asset", subType: "petty_cash", normalBalance: "debit", isSystem: true, parentId: null },
  { code: "1200", nameAr: "العهدة", nameEn: "Custody", type: "asset", subType: "custody", normalBalance: "debit", isSystem: true, parentId: null },
  { code: "1300", nameAr: "السلفيات", nameEn: "Advances", type: "asset", subType: "advances", normalBalance: "debit", isSystem: true, parentId: null },
  { code: "1400", nameAr: "حسابات الموظفين", nameEn: "Employee Accounts", type: "asset", subType: "employees", normalBalance: "debit", isSystem: true, parentId: null },
  { code: "1500", nameAr: "الأصول الثابتة", nameEn: "Fixed Assets", type: "asset", normalBalance: "debit", isSystem: true, parentId: null },

  // Liabilities (خصوم)
  { code: "2000", nameAr: "الالتزامات المتداولة", nameEn: "Current Liabilities", type: "liability", normalBalance: "credit", isSystem: true, parentId: null },
  { code: "2100", nameAr: "الالتزامات", nameEn: "Liabilities", type: "liability", subType: "liabilities", normalBalance: "credit", isSystem: true, parentId: null },
  { code: "2200", nameAr: "الإيجارات المستحقة", nameEn: "Accrued Rent", type: "liability", normalBalance: "credit", isSystem: true, parentId: null },
  { code: "2300", nameAr: "الرواتب المستحقة", nameEn: "Accrued Salaries", type: "liability", normalBalance: "credit", isSystem: true, parentId: null },

  // Equity (حقوق الملكية)
  { code: "3000", nameAr: "حقوق الملكية", nameEn: "Equity", type: "equity", normalBalance: "credit", isSystem: true, parentId: null },
  { code: "3100", nameAr: "رأس المال", nameEn: "Capital", type: "equity", subType: "capital", normalBalance: "credit", isSystem: true, parentId: null },
  { code: "3200", nameAr: "جاري الشركاء", nameEn: "Partners Current Accounts", type: "equity", subType: "partners_current", normalBalance: "credit", isSystem: true, parentId: null },
  { code: "3210", nameAr: "جاري الشريك الأول", nameEn: "Partner 1 Current Account", type: "equity", normalBalance: "credit", isSystem: true, parentId: null },
  { code: "3220", nameAr: "جاري الشريك الثاني", nameEn: "Partner 2 Current Account", type: "equity", normalBalance: "credit", isSystem: true, parentId: null },
  { code: "3230", nameAr: "جاري الشريك الثالث", nameEn: "Partner 3 Current Account", type: "equity", normalBalance: "credit", isSystem: true, parentId: null },
  { code: "3300", nameAr: "الأرباح المحتجزة", nameEn: "Retained Earnings", type: "equity", normalBalance: "credit", isSystem: true, parentId: null },

  // Revenue (إيرادات)
  { code: "4000", nameAr: "الإيرادات", nameEn: "Revenues", type: "revenue", normalBalance: "credit", isSystem: true, parentId: null },
  { code: "4100", nameAr: "إيرادات المبيعات", nameEn: "Sales Revenue", type: "revenue", subType: "sales", normalBalance: "credit", isSystem: true, parentId: null },
  { code: "4200", nameAr: "إيرادات أخرى", nameEn: "Other Revenue", type: "revenue", normalBalance: "credit", isSystem: true, parentId: null },

  // Expenses (مصروفات)
  { code: "5000", nameAr: "المصروفات", nameEn: "Expenses", type: "expense", normalBalance: "debit", isSystem: true, parentId: null },
  { code: "5100", nameAr: "مصروفات الرواتب", nameEn: "Salary Expenses", type: "expense", subType: "payroll_cost_center", normalBalance: "debit", isSystem: true, parentId: null },
  { code: "5200", nameAr: "إيجار المقر", nameEn: "Premises Rent", type: "expense", subType: "rent_premises", normalBalance: "debit", isSystem: true, parentId: null },
  { code: "5210", nameAr: "إيجار السيارات", nameEn: "Vehicle Rent", type: "expense", subType: "rent_vehicle", normalBalance: "debit", isSystem: true, parentId: null },
  { code: "5300", nameAr: "مصاريف الاتصال", nameEn: "Communication Expenses", type: "expense", subType: "communication", normalBalance: "debit", isSystem: true, parentId: null },
  { code: "5310", nameAr: "شرائح الاتصال", nameEn: "SIM Cards", type: "expense", normalBalance: "debit", isSystem: true, parentId: null },
  { code: "5320", nameAr: "اشتراك الإنترنت", nameEn: "Internet Subscription", type: "expense", normalBalance: "debit", isSystem: true, parentId: null },
  { code: "5400", nameAr: "مصروفات الكهرباء", nameEn: "Electricity Expenses", type: "expense", normalBalance: "debit", isSystem: true, parentId: null },
  { code: "5410", nameAr: "مصروفات المياه", nameEn: "Water Expenses", type: "expense", normalBalance: "debit", isSystem: true, parentId: null },
  { code: "5500", nameAr: "مصروفات البوفيه", nameEn: "Buffet Expenses", type: "expense", normalBalance: "debit", isSystem: true, parentId: null },
  { code: "5900", nameAr: "مصروفات أخرى", nameEn: "Other Expenses", type: "expense", normalBalance: "debit", isSystem: true, parentId: null },
];

const DEFAULT_EXPENSE_CATEGORIES = [
  { nameAr: "الكهرباء", nameEn: "Electricity", isSystem: true, isApproved: true, status: "approved" },
  { nameAr: "المياه", nameEn: "Water", isSystem: true, isApproved: true, status: "approved" },
  { nameAr: "الإنترنت", nameEn: "Internet", isSystem: true, isApproved: true, status: "approved" },
  { nameAr: "البوفيه", nameEn: "Buffet", isSystem: true, isApproved: true, status: "approved" },
  { nameAr: "شرائح الاتصال", nameEn: "SIM Cards", isSystem: true, isApproved: true, status: "approved" },
  { nameAr: "اشتراك الإنترنت", nameEn: "Internet Subscription", isSystem: true, isApproved: true, status: "approved" },
  { nameAr: "إيجار المقر", nameEn: "Premises Rent", isSystem: true, isApproved: true, status: "approved" },
  { nameAr: "إيجار السيارات", nameEn: "Vehicle Rent", isSystem: true, isApproved: true, status: "approved" },
  { nameAr: "مصاريف الاتصال", nameEn: "Communication Expenses", isSystem: true, isApproved: true, status: "approved" },
];

export async function seedDefaultData(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");

  // Check if already seeded
  const existing = await db.select().from(systemSettings).where(eq(systemSettings.key, "seeded")).limit(1);
  if (existing.length > 0 && existing[0].value === "true") {
    return { alreadySeeded: true };
  }

  // Insert accounts
  for (const acc of DEFAULT_ACCOUNTS) {
    try {
      await db.insert(accounts).values({
        code: acc.code,
        nameAr: acc.nameAr,
        nameEn: acc.nameEn,
        type: acc.type as any,
        subType: acc.subType,
        normalBalance: acc.normalBalance as any,
        isSystem: acc.isSystem,
        isActive: true,
      });
    } catch { /* skip duplicates */ }
  }

  // Insert expense categories
  for (const cat of DEFAULT_EXPENSE_CATEGORIES) {
    try {
      await db.insert(expenseCategories).values({
        nameAr: cat.nameAr,
        nameEn: cat.nameEn,
        isSystem: cat.isSystem,
        isApproved: cat.isApproved,
        status: cat.status as any,
        isActive: true,
        requestedBy: userId,
        approvedBy: userId,
        approvedAt: new Date(),
      });
    } catch { /* skip duplicates */ }
  }

  // Mark as seeded
  await db.insert(systemSettings).values({ key: "seeded", value: "true", updatedBy: userId }).onDuplicateKeyUpdate({ set: { value: "true" } });

  return { success: true };
}

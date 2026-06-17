import {
  boolean,
  decimal,
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
  date,
  json,
} from "drizzle-orm/mysql-core";

// ─────────────────────────────────────────────
// USERS & ROLES
// ─────────────────────────────────────────────
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  accountingRole: mysqlEnum("accountingRole", [
    "financial_manager",
    "accountant",
    "cashier",
    "operations_manager",
  ]),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// ─────────────────────────────────────────────
// CHART OF ACCOUNTS (دليل الحسابات)
// ─────────────────────────────────────────────
export const accounts = mysqlTable("accounts", {
  id: int("id").autoincrement().primaryKey(),
  code: varchar("code", { length: 20 }).notNull().unique(),
  nameAr: varchar("nameAr", { length: 200 }).notNull(),
  nameEn: varchar("nameEn", { length: 200 }).notNull(),
  type: mysqlEnum("type", [
    "asset",        // أصول
    "liability",    // خصوم
    "equity",       // حقوق ملكية
    "revenue",      // إيرادات
    "expense",      // مصروفات
  ]).notNull(),
  subType: varchar("subType", { length: 50 }), // e.g. cash, bank, rent, payroll_cost_center
  parentId: int("parentId"),                   // null = root account
  isActive: boolean("isActive").default(true).notNull(),
  isSystem: boolean("isSystem").default(false).notNull(), // system accounts can't be deleted
  normalBalance: mysqlEnum("normalBalance", ["debit", "credit"]).notNull(),
  description: text("description"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Account = typeof accounts.$inferSelect;
export type InsertAccount = typeof accounts.$inferInsert;

// ─────────────────────────────────────────────
// OPENING BALANCES (الأرصدة الافتتاحية)
// ─────────────────────────────────────────────
export const openingBalances = mysqlTable("opening_balances", {
  id: int("id").autoincrement().primaryKey(),
  accountId: int("accountId").notNull(),
  fiscalYear: int("fiscalYear").notNull(),
  debitAmount: decimal("debitAmount", { precision: 15, scale: 2 }).default("0.00").notNull(),
  creditAmount: decimal("creditAmount", { precision: 15, scale: 2 }).default("0.00").notNull(),
  createdBy: int("createdBy").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

// ─────────────────────────────────────────────
// JOURNAL ENTRIES (القيود اليومية)
// ─────────────────────────────────────────────
export const journalEntries = mysqlTable("journal_entries", {
  id: int("id").autoincrement().primaryKey(),
  entryNumber: varchar("entryNumber", { length: 30 }).notNull().unique(),
  entryDate: date("entryDate").notNull(),
  descriptionAr: text("descriptionAr").notNull(),
  descriptionEn: text("descriptionEn"),
  type: mysqlEnum("type", [
    "manual",         // يدوي
    "auto_rent",      // تلقائي - إيجار
    "payroll",        // رواتب
    "advance",        // سلفة
    "custody",        // عهدة
    "closing",        // إقفال
    "opening",        // افتتاح
    "distribution",   // توزيع أرباح
  ]).default("manual").notNull(),
  status: mysqlEnum("status", ["draft", "posted", "pending_approval"]).default("posted").notNull(),
  reference: varchar("reference", { length: 100 }),
  costCenter: varchar("costCenter", { length: 50 }),  // e.g. "payroll"
  fiscalYear: int("fiscalYear").notNull(),
  fiscalMonth: int("fiscalMonth").notNull(),
  totalDebit: decimal("totalDebit", { precision: 15, scale: 2 }).default("0.00").notNull(),
  totalCredit: decimal("totalCredit", { precision: 15, scale: 2 }).default("0.00").notNull(),
  createdBy: int("createdBy").notNull(),
  approvedBy: int("approvedBy"),
  approvedAt: timestamp("approvedAt"),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type JournalEntry = typeof journalEntries.$inferSelect;
export type InsertJournalEntry = typeof journalEntries.$inferInsert;

// ─────────────────────────────────────────────
// JOURNAL ENTRY LINES (سطور القيد)
// ─────────────────────────────────────────────
export const journalEntryLines = mysqlTable("journal_entry_lines", {
  id: int("id").autoincrement().primaryKey(),
  journalEntryId: int("journalEntryId").notNull(),
  accountId: int("accountId").notNull(),
  descriptionAr: text("descriptionAr"),
  descriptionEn: text("descriptionEn"),
  debitAmount: decimal("debitAmount", { precision: 15, scale: 2 }).default("0.00").notNull(),
  creditAmount: decimal("creditAmount", { precision: 15, scale: 2 }).default("0.00").notNull(),
  hasVat: boolean("hasVat").default(false).notNull(),
  vatAmount: decimal("vatAmount", { precision: 15, scale: 2 }).default("0.00").notNull(),
  vatRate: decimal("vatRate", { precision: 5, scale: 2 }).default("15.00"),
  lineOrder: int("lineOrder").default(0).notNull(),
  employeeId: int("employeeId"),   // link to employee if relevant
  partnerId: int("partnerId"),     // link to partner if relevant
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type JournalEntryLine = typeof journalEntryLines.$inferSelect;
export type InsertJournalEntryLine = typeof journalEntryLines.$inferInsert;

// ─────────────────────────────────────────────
// EXPENSE CATEGORIES (فئات المصروفات)
// ─────────────────────────────────────────────
export const expenseCategories = mysqlTable("expense_categories", {
  id: int("id").autoincrement().primaryKey(),
  nameAr: varchar("nameAr", { length: 200 }).notNull(),
  nameEn: varchar("nameEn", { length: 200 }).notNull(),
  accountId: int("accountId"),
  isSystem: boolean("isSystem").default(false).notNull(), // system = predefined
  isApproved: boolean("isApproved").default(false).notNull(),
  approvedBy: int("approvedBy"),
  approvedAt: timestamp("approvedAt"),
  requestedBy: int("requestedBy"),
  status: mysqlEnum("status", ["pending", "approved", "rejected"]).default("pending").notNull(),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

// ─────────────────────────────────────────────
// EMPLOYEES (الموظفون)
// ─────────────────────────────────────────────
export const employees = mysqlTable("employees", {
  id: int("id").autoincrement().primaryKey(),
  employeeNumber: varchar("employeeNumber", { length: 20 }).notNull().unique(),
  nameAr: varchar("nameAr", { length: 200 }).notNull(),
  nameEn: varchar("nameEn", { length: 200 }),
  nationalId: varchar("nationalId", { length: 20 }),
  department: varchar("department", { length: 100 }),
  position: varchar("position", { length: 100 }),
  basicSalary: decimal("basicSalary", { precision: 12, scale: 2 }).notNull(),
  hireDate: date("hireDate"),
  terminationDate: date("terminationDate"),
  isActive: boolean("isActive").default(true).notNull(),
  phone: varchar("phone", { length: 20 }),
  email: varchar("email", { length: 200 }),
  bankAccount: varchar("bankAccount", { length: 50 }),
  notes: text("notes"),
  createdBy: int("createdBy").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Employee = typeof employees.$inferSelect;
export type InsertEmployee = typeof employees.$inferInsert;

// ─────────────────────────────────────────────
// PAYROLL RECORDS (سجلات الرواتب)
// ─────────────────────────────────────────────
export const payrollRecords = mysqlTable("payroll_records", {
  id: int("id").autoincrement().primaryKey(),
  employeeId: int("employeeId").notNull(),
  fiscalYear: int("fiscalYear").notNull(),
  fiscalMonth: int("fiscalMonth").notNull(),
  basicSalary: decimal("basicSalary", { precision: 12, scale: 2 }).notNull(),
  commissions: decimal("commissions", { precision: 12, scale: 2 }).default("0.00").notNull(),
  allowances: decimal("allowances", { precision: 12, scale: 2 }).default("0.00").notNull(),
  deductions: decimal("deductions", { precision: 12, scale: 2 }).default("0.00").notNull(),
  advanceDeduction: decimal("advanceDeduction", { precision: 12, scale: 2 }).default("0.00").notNull(),
  grossSalary: decimal("grossSalary", { precision: 12, scale: 2 }).notNull(),
  netSalary: decimal("netSalary", { precision: 12, scale: 2 }).notNull(),
  journalEntryId: int("journalEntryId"),
  notes: text("notes"),
  createdBy: int("createdBy").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type PayrollRecord = typeof payrollRecords.$inferSelect;

// ─────────────────────────────────────────────
// ADVANCES (السلفيات)
// ─────────────────────────────────────────────
export const advances = mysqlTable("advances", {
  id: int("id").autoincrement().primaryKey(),
  employeeId: int("employeeId").notNull(),
  amount: decimal("amount", { precision: 12, scale: 2 }).notNull(),
  remainingAmount: decimal("remainingAmount", { precision: 12, scale: 2 }).notNull(),
  issueDate: date("issueDate").notNull(),
  dueDate: date("dueDate").notNull(),
  recoveryType: mysqlEnum("recoveryType", ["lump_sum", "installments"]).notNull(),
  installmentAmount: decimal("installmentAmount", { precision: 12, scale: 2 }),
  installmentMonths: int("installmentMonths"),
  status: mysqlEnum("status", ["open", "partial", "closed"]).default("open").notNull(),
  journalEntryId: int("journalEntryId"),
  notes: text("notes"),
  createdBy: int("createdBy").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Advance = typeof advances.$inferSelect;
export type InsertAdvance = typeof advances.$inferInsert;

// ─────────────────────────────────────────────
// ADVANCE PAYMENTS (سداد السلفيات)
// ─────────────────────────────────────────────
export const advancePayments = mysqlTable("advance_payments", {
  id: int("id").autoincrement().primaryKey(),
  advanceId: int("advanceId").notNull(),
  paymentDate: date("paymentDate").notNull(),
  amount: decimal("amount", { precision: 12, scale: 2 }).notNull(),
  payrollRecordId: int("payrollRecordId"),
  journalEntryId: int("journalEntryId"),
  notes: text("notes"),
  createdBy: int("createdBy").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

// ─────────────────────────────────────────────
// CUSTODY (العهدة)
// ─────────────────────────────────────────────
export const custodies = mysqlTable("custodies", {
  id: int("id").autoincrement().primaryKey(),
  employeeId: int("employeeId").notNull(),
  description: text("descriptionAr").notNull(),
  descriptionEn: text("descriptionEn"),
  amount: decimal("amount", { precision: 12, scale: 2 }).notNull(),
  remainingAmount: decimal("remainingAmount", { precision: 12, scale: 2 }).notNull(),
  issueDate: date("issueDate").notNull(),
  dueDate: date("dueDate"),
  status: mysqlEnum("status", ["open", "partial", "closed"]).default("open").notNull(),
  journalEntryId: int("journalEntryId"),
  notes: text("notes"),
  createdBy: int("createdBy").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Custody = typeof custodies.$inferSelect;
export type InsertCustody = typeof custodies.$inferInsert;

// ─────────────────────────────────────────────
// CUSTODY RETURNS (استرداد العهدة)
// ─────────────────────────────────────────────
export const custodyReturns = mysqlTable("custody_returns", {
  id: int("id").autoincrement().primaryKey(),
  custodyId: int("custodyId").notNull(),
  returnDate: date("returnDate").notNull(),
  amount: decimal("amount", { precision: 12, scale: 2 }).notNull(),
  journalEntryId: int("journalEntryId"),
  notes: text("notes"),
  createdBy: int("createdBy").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

// ─────────────────────────────────────────────
// PARTNERS (الشركاء)
// ─────────────────────────────────────────────
export const partners = mysqlTable("partners", {
  id: int("id").autoincrement().primaryKey(),
  nameAr: varchar("nameAr", { length: 200 }).notNull(),
  nameEn: varchar("nameEn", { length: 200 }),
  nationalId: varchar("nationalId", { length: 20 }),
  sharePercentage: decimal("sharePercentage", { precision: 5, scale: 2 }).default("33.33").notNull(),
  accountId: int("accountId"),  // linked جاري الشركاء account
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Partner = typeof partners.$inferSelect;

// ─────────────────────────────────────────────
// RENT SETTINGS (إعدادات الإيجارات)
// ─────────────────────────────────────────────
export const rentSettings = mysqlTable("rent_settings", {
  id: int("id").autoincrement().primaryKey(),
  nameAr: varchar("nameAr", { length: 200 }).notNull(),
  nameEn: varchar("nameEn", { length: 200 }),
  type: mysqlEnum("type", ["premises", "vehicle", "other"]).notNull(),
  monthlyAmount: decimal("monthlyAmount", { precision: 12, scale: 2 }).notNull(),
  debitAccountId: int("debitAccountId").notNull(),
  creditAccountId: int("creditAccountId").notNull(),
  isActive: boolean("isActive").default(true).notNull(),
  startDate: date("startDate").notNull(),
  endDate: date("endDate"),
  createdBy: int("createdBy").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

// ─────────────────────────────────────────────
// MONTHLY CLOSING (الإقفال الشهري)
// ─────────────────────────────────────────────
export const monthlyClosings = mysqlTable("monthly_closings", {
  id: int("id").autoincrement().primaryKey(),
  fiscalYear: int("fiscalYear").notNull(),
  fiscalMonth: int("fiscalMonth").notNull(),
  closedAt: timestamp("closedAt").defaultNow().notNull(),
  closedBy: int("closedBy").notNull(),
  totalRevenue: decimal("totalRevenue", { precision: 15, scale: 2 }).default("0.00").notNull(),
  totalExpenses: decimal("totalExpenses", { precision: 15, scale: 2 }).default("0.00").notNull(),
  netIncome: decimal("netIncome", { precision: 15, scale: 2 }).default("0.00").notNull(),
  journalEntryId: int("journalEntryId"),
  notes: text("notes"),
});

// ─────────────────────────────────────────────
// MONTHLY ACCOUNT BALANCES (الأرصدة الشهرية)
// ─────────────────────────────────────────────
export const monthlyAccountBalances = mysqlTable("monthly_account_balances", {
  id: int("id").autoincrement().primaryKey(),
  accountId: int("accountId").notNull(),
  fiscalYear: int("fiscalYear").notNull(),
  fiscalMonth: int("fiscalMonth").notNull(),
  openingDebit: decimal("openingDebit", { precision: 15, scale: 2 }).default("0.00").notNull(),
  openingCredit: decimal("openingCredit", { precision: 15, scale: 2 }).default("0.00").notNull(),
  periodDebit: decimal("periodDebit", { precision: 15, scale: 2 }).default("0.00").notNull(),
  periodCredit: decimal("periodCredit", { precision: 15, scale: 2 }).default("0.00").notNull(),
  closingDebit: decimal("closingDebit", { precision: 15, scale: 2 }).default("0.00").notNull(),
  closingCredit: decimal("closingCredit", { precision: 15, scale: 2 }).default("0.00").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

// ─────────────────────────────────────────────
// NOTIFICATIONS (الإشعارات)
// ─────────────────────────────────────────────
export const notifications = mysqlTable("notifications", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  titleAr: varchar("titleAr", { length: 300 }).notNull(),
  titleEn: varchar("titleEn", { length: 300 }),
  messageAr: text("messageAr").notNull(),
  messageEn: text("messageEn"),
  type: mysqlEnum("type", [
    "advance_due",
    "custody_due",
    "expense_approval",
    "monthly_closing",
    "system",
  ]).notNull(),
  isRead: boolean("isRead").default(false).notNull(),
  relatedId: int("relatedId"),
  relatedType: varchar("relatedType", { length: 50 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Notification = typeof notifications.$inferSelect;

// ─────────────────────────────────────────────
// AUDIT LOG (سجل التدقيق)
// ─────────────────────────────────────────────
export const auditLogs = mysqlTable("audit_logs", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  userName: varchar("userName", { length: 200 }),
  action: varchar("action", { length: 100 }).notNull(),
  entity: varchar("entity", { length: 100 }).notNull(),
  entityId: int("entityId"),
  oldValues: json("oldValues"),
  newValues: json("newValues"),
  ipAddress: varchar("ipAddress", { length: 45 }),
  userAgent: text("userAgent"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type AuditLog = typeof auditLogs.$inferSelect;

// ─────────────────────────────────────────────
// API KEYS (مفاتيح API)
// ─────────────────────────────────────────────
export const apiKeys = mysqlTable("api_keys", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 200 }).notNull(),
  keyHash: varchar("keyHash", { length: 64 }).notNull().unique(),
  keyPrefix: varchar("keyPrefix", { length: 10 }).notNull(),
  permissions: json("permissions"),
  isActive: boolean("isActive").default(true).notNull(),
  lastUsedAt: timestamp("lastUsedAt"),
  expiresAt: timestamp("expiresAt"),
  createdBy: int("createdBy").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

// ─────────────────────────────────────────────
// SYSTEM SETTINGS (إعدادات النظام)
// ─────────────────────────────────────────────
export const systemSettings = mysqlTable("system_settings", {
  id: int("id").autoincrement().primaryKey(),
  key: varchar("key", { length: 100 }).notNull().unique(),
  value: text("value"),
  updatedBy: int("updatedBy"),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

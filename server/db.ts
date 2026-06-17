import { and, asc, desc, eq, gte, inArray, isNull, lte, or, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  accounts,
  advances,
  advancePayments,
  auditLogs,
  custodies,
  custodyReturns,
  employees,
  expenseCategories,
  InsertAccount,
  InsertAdvance,
  InsertCustody,
  InsertEmployee,
  InsertJournalEntry,
  InsertJournalEntryLine,
  InsertUser,
  journalEntries,
  journalEntryLines,
  monthlyAccountBalances,
  monthlyClosings,
  notifications,
  openingBalances,
  partners,
  payrollRecords,
  rentSettings,
  systemSettings,
  users,
} from "../drizzle/schema";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ─────────────────────────────────────────────
// USERS
// ─────────────────────────────────────────────
export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) return;

  const values: InsertUser = { openId: user.openId };
  const updateSet: Record<string, unknown> = {};

  const fields = ["name", "email", "loginMethod"] as const;
  fields.forEach((f) => {
    const v = user[f];
    if (v !== undefined) { values[f] = v ?? null; updateSet[f] = v ?? null; }
  });
  if (user.lastSignedIn !== undefined) { values.lastSignedIn = user.lastSignedIn; updateSet.lastSignedIn = user.lastSignedIn; }
  if (user.role !== undefined) { values.role = user.role; updateSet.role = user.role; }
  if (!values.lastSignedIn) values.lastSignedIn = new Date();
  if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();

  // Check if this is the owner - give them financial_manager role automatically
  const ENV = await import("./_core/env").then(m => m.ENV);
  if (user.openId === ENV.ownerOpenId) {
    values.role = 'admin';
    updateSet.role = 'admin';
  }
  // For any admin user: ensure they always have financial_manager accountingRole
  // Also: never overwrite an existing accountingRole during a simple lastSignedIn update
  const existing = await db.select({ accountingRole: users.accountingRole, role: users.role }).from(users).where(eq(users.openId, user.openId)).limit(1);
  const existingRole = existing[0]?.role;
  const existingAccountingRole = existing[0]?.accountingRole;
  const effectiveRole = values.role ?? existingRole;
  if (effectiveRole === 'admin' && !existingAccountingRole) {
    // First time admin logs in - set financial_manager
    values.accountingRole = 'financial_manager';
    updateSet.accountingRole = 'financial_manager';
  } else if (existingAccountingRole && !user.accountingRole) {
    // Preserve existing accountingRole - don't overwrite on simple login updates
    delete updateSet.accountingRole;
  }

  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result[0];
}

export async function getAllUsers() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(users).orderBy(asc(users.name));
}

export async function updateUserRole(userId: number, accountingRole: string) {
  const db = await getDb();
  if (!db) return;
  await db.update(users).set({ accountingRole: accountingRole as any, updatedAt: new Date() }).where(eq(users.id, userId));
}

// ─────────────────────────────────────────────
// ACCOUNTS (دليل الحسابات)
// ─────────────────────────────────────────────
export async function getAccounts(activeOnly = true) {
  const db = await getDb();
  if (!db) return [];
  const q = db.select().from(accounts);
  if (activeOnly) return q.where(eq(accounts.isActive, true)).orderBy(asc(accounts.code));
  return q.orderBy(asc(accounts.code));
}

export async function getAccountById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(accounts).where(eq(accounts.id, id)).limit(1);
  return result[0];
}

export async function createAccount(data: InsertAccount) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const result = await db.insert(accounts).values(data);
  return result;
}

export async function updateAccount(id: number, data: Partial<InsertAccount>) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(accounts).set({ ...data, updatedAt: new Date() }).where(eq(accounts.id, id));
}

// ─────────────────────────────────────────────
// JOURNAL ENTRIES (القيود اليومية)
// ─────────────────────────────────────────────
export async function getNextEntryNumber(fiscalYear: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const result = await db
    .select({ count: sql<number>`COUNT(*)` })
    .from(journalEntries)
    .where(eq(journalEntries.fiscalYear, fiscalYear));
  const count = (result[0]?.count ?? 0) + 1;
  return `JE-${fiscalYear}-${String(count).padStart(5, "0")}`;
}

export async function createJournalEntry(
  entry: InsertJournalEntry,
  lines: InsertJournalEntryLine[]
) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const entryResult = await db.insert(journalEntries).values(entry);
  const entryId = (entryResult as any)[0]?.insertId ?? (entryResult as any).insertId;
  if (lines.length > 0) {
    await db.insert(journalEntryLines).values(lines.map((l) => ({ ...l, journalEntryId: entryId })));
  }
  return entryId;
}

export async function getJournalEntries(filters: {
  fiscalYear?: number;
  fiscalMonth?: number;
  type?: string;
  status?: string;
  fromDate?: string;
  toDate?: string;
  limit?: number;
  offset?: number;
}) {
  const db = await getDb();
  if (!db) return { entries: [], total: 0 };
  const conditions = [];
  if (filters.fiscalYear) conditions.push(eq(journalEntries.fiscalYear, filters.fiscalYear));
  if (filters.fiscalMonth) conditions.push(eq(journalEntries.fiscalMonth, filters.fiscalMonth));
  if (filters.type) conditions.push(eq(journalEntries.type, filters.type as any));
  if (filters.status) conditions.push(eq(journalEntries.status, filters.status as any));
  if (filters.fromDate) conditions.push(sql`${journalEntries.entryDate} >= ${filters.fromDate}`);
  if (filters.toDate) conditions.push(sql`${journalEntries.entryDate} <= ${filters.toDate}`);

  const where = conditions.length > 0 ? and(...conditions) : undefined;
  const total = await db.select({ count: sql<number>`COUNT(*)` }).from(journalEntries).where(where);
  const entries = await db
    .select()
    .from(journalEntries)
    .where(where)
    .orderBy(desc(journalEntries.entryDate), desc(journalEntries.id))
    .limit(filters.limit ?? 50)
    .offset(filters.offset ?? 0);
  return { entries, total: total[0]?.count ?? 0 };
}

export async function getJournalEntryWithLines(id: number) {
  const db = await getDb();
  if (!db) return null;
  const [entry] = await db.select().from(journalEntries).where(eq(journalEntries.id, id)).limit(1);
  if (!entry) return null;
  const lines = await db.select().from(journalEntryLines).where(eq(journalEntryLines.journalEntryId, id)).orderBy(asc(journalEntryLines.lineOrder));
  return { entry, lines };
}

// ─────────────────────────────────────────────
// EMPLOYEES (الموظفون)
// ─────────────────────────────────────────────
export async function getEmployees(activeOnly = true) {
  const db = await getDb();
  if (!db) return [];
  if (activeOnly) return db.select().from(employees).where(eq(employees.isActive, true)).orderBy(asc(employees.nameAr));
  return db.select().from(employees).orderBy(asc(employees.nameAr));
}

export async function getEmployeeById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(employees).where(eq(employees.id, id)).limit(1);
  return result[0];
}

export async function createEmployee(data: InsertEmployee) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  return db.insert(employees).values(data);
}

export async function updateEmployee(id: number, data: Partial<InsertEmployee>) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(employees).set({ ...data, updatedAt: new Date() }).where(eq(employees.id, id));
}

// ─────────────────────────────────────────────
// ADVANCES (السلفيات)
// ─────────────────────────────────────────────
export async function getAdvances(filters: { employeeId?: number; status?: string }) {
  const db = await getDb();
  if (!db) return [];
  const conditions = [];
  if (filters.employeeId) conditions.push(eq(advances.employeeId, filters.employeeId));
  if (filters.status) conditions.push(eq(advances.status, filters.status as any));
  const where = conditions.length > 0 ? and(...conditions) : undefined;
  return db.select().from(advances).where(where).orderBy(desc(advances.issueDate));
}

export async function createAdvance(data: InsertAdvance) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  return db.insert(advances).values(data);
}

export async function updateAdvance(id: number, data: Partial<InsertAdvance>) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(advances).set({ ...data, updatedAt: new Date() }).where(eq(advances.id, id));
}

export async function getAdvancesWithEmployees() {
  const db = await getDb();
  if (!db) return [];
  return db
    .select({
      advance: advances,
      employee: employees,
    })
    .from(advances)
    .innerJoin(employees, eq(advances.employeeId, employees.id))
    .orderBy(desc(advances.dueDate));
}

export async function getDueAdvances(daysAhead = 7) {
  const db = await getDb();
  if (!db) return [];
  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + daysAhead);
  const futureDateStr = futureDate.toISOString().split("T")[0];
  const todayStr = new Date().toISOString().split("T")[0];
  return db
    .select({ advance: advances, employee: employees })
    .from(advances)
    .innerJoin(employees, eq(advances.employeeId, employees.id))
    .where(
      and(
        sql`${advances.dueDate} <= ${futureDateStr}`,
        sql`${advances.dueDate} >= ${todayStr}`,
        or(eq(advances.status, "open"), eq(advances.status, "partial"))
      )
    );
}

// ─────────────────────────────────────────────
// CUSTODY (العهدة)
// ─────────────────────────────────────────────
export async function getCustodies(filters: { employeeId?: number; status?: string }) {
  const db = await getDb();
  if (!db) return [];
  const conditions = [];
  if (filters.employeeId) conditions.push(eq(custodies.employeeId, filters.employeeId));
  if (filters.status) conditions.push(eq(custodies.status, filters.status as any));
  const where = conditions.length > 0 ? and(...conditions) : undefined;
  return db.select().from(custodies).where(where).orderBy(desc(custodies.issueDate));
}

export async function getCustodiesWithEmployees() {
  const db = await getDb();
  if (!db) return [];
  return db
    .select({ custody: custodies, employee: employees })
    .from(custodies)
    .innerJoin(employees, eq(custodies.employeeId, employees.id))
    .orderBy(desc(custodies.issueDate));
}
export async function createCustody(data: InsertCustody) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  return db.insert(custodies).values(data);
}

export async function updateCustody(id: number, data: Partial<InsertCustody>) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(custodies).set({ ...data, updatedAt: new Date() }).where(eq(custodies.id, id));
}

// ─────────────────────────────────────────────
// PAYROLL
// ─────────────────────────────────────────────
export async function getPayrollRecords(filters: { employeeId?: number; fiscalYear?: number; fiscalMonth?: number }) {
  const db = await getDb();
  if (!db) return [];
  const conditions = [];
  if (filters.employeeId) conditions.push(eq(payrollRecords.employeeId, filters.employeeId));
  if (filters.fiscalYear) conditions.push(eq(payrollRecords.fiscalYear, filters.fiscalYear));
  if (filters.fiscalMonth) conditions.push(eq(payrollRecords.fiscalMonth, filters.fiscalMonth));
  const where = conditions.length > 0 ? and(...conditions) : undefined;
  return db.select().from(payrollRecords).where(where).orderBy(desc(payrollRecords.fiscalYear), desc(payrollRecords.fiscalMonth));
}

// ─────────────────────────────────────────────
// PARTNERS (الشركاء)
// ─────────────────────────────────────────────
export async function getPartners() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(partners).where(eq(partners.isActive, true)).orderBy(asc(partners.nameAr));
}

// ─────────────────────────────────────────────
// RENT SETTINGS (إعدادات الإيجارات)
// ─────────────────────────────────────────────
export async function getRentSettings() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(rentSettings).where(eq(rentSettings.isActive, true));
}

// ─────────────────────────────────────────────
// EXPENSE CATEGORIES
// ─────────────────────────────────────────────
export async function getExpenseCategories(approvedOnly = false) {
  const db = await getDb();
  if (!db) return [];
  if (approvedOnly) {
    return db.select().from(expenseCategories)
      .where(and(eq(expenseCategories.isActive, true), or(eq(expenseCategories.isSystem, true), eq(expenseCategories.isApproved, true))))
      .orderBy(asc(expenseCategories.nameAr));
  }
  return db.select().from(expenseCategories).where(eq(expenseCategories.isActive, true)).orderBy(asc(expenseCategories.nameAr));
}

// ─────────────────────────────────────────────
// TRIAL BALANCE (ميزان المراجعة)
// ─────────────────────────────────────────────
export async function getTrialBalance(fiscalYear: number, fiscalMonth: number) {
  const db = await getDb();
  if (!db) return [];

  // Get all accounts with their movements for the period
  const result = await db.execute(sql`
    SELECT
      a.id,
      a.code,
      a.nameAr,
      a.nameEn,
      a.type,
      a.normalBalance,
      COALESCE(ob.debitAmount, 0) as openingDebit,
      COALESCE(ob.creditAmount, 0) as openingCredit,
      COALESCE(SUM(jel.debitAmount), 0) as periodDebit,
      COALESCE(SUM(jel.creditAmount), 0) as periodCredit
    FROM accounts a
    LEFT JOIN opening_balances ob ON ob.accountId = a.id AND ob.fiscalYear = ${fiscalYear}
    LEFT JOIN journal_entry_lines jel ON jel.accountId = a.id
    LEFT JOIN journal_entries je ON je.id = jel.journalEntryId
      AND je.fiscalYear = ${fiscalYear}
      AND je.fiscalMonth = ${fiscalMonth}
      AND je.status = 'posted'
    WHERE a.isActive = true
    GROUP BY a.id, a.code, a.nameAr, a.nameEn, a.type, a.normalBalance, ob.debitAmount, ob.creditAmount
    ORDER BY a.code
  `);
  return (result as unknown as [any[]])[0];
}

// ─────────────────────────────────────────────
// ACCOUNT LEDGER (كشف حساب)
// ─────────────────────────────────────────────
export async function getAccountLedger(accountId: number, fiscalYear: number, fiscalMonth?: number) {
  const db = await getDb();
  if (!db) return [];
  const conditions = [
    eq(journalEntryLines.accountId, accountId),
    eq(journalEntries.fiscalYear, fiscalYear),
    eq(journalEntries.status, "posted"),
  ];
  if (fiscalMonth) conditions.push(eq(journalEntries.fiscalMonth, fiscalMonth));

  return db
    .select({
      lineId: journalEntryLines.id,
      entryId: journalEntries.id,
      entryNumber: journalEntries.entryNumber,
      entryDate: journalEntries.entryDate,
      descriptionAr: journalEntries.descriptionAr,
      lineDescriptionAr: journalEntryLines.descriptionAr,
      debitAmount: journalEntryLines.debitAmount,
      creditAmount: journalEntryLines.creditAmount,
      fiscalMonth: journalEntries.fiscalMonth,
    })
    .from(journalEntryLines)
    .innerJoin(journalEntries, eq(journalEntryLines.journalEntryId, journalEntries.id))
    .where(and(...conditions))
    .orderBy(asc(journalEntries.entryDate), asc(journalEntries.id));
}

// ─────────────────────────────────────────────
// INCOME STATEMENT (قائمة الدخل)
// ─────────────────────────────────────────────
export async function getIncomeStatement(fiscalYear: number, fiscalMonth: number) {
  const db = await getDb();
  if (!db) return { revenues: [], expenses: [], totalRevenue: 0, totalExpenses: 0, netIncome: 0 };

  const result = await db.execute(sql`
    SELECT
      a.id,
      a.code,
      a.nameAr,
      a.nameEn,
      a.type,
      COALESCE(SUM(jel.creditAmount - jel.debitAmount), 0) as balance
    FROM accounts a
    LEFT JOIN journal_entry_lines jel ON jel.accountId = a.id
    LEFT JOIN journal_entries je ON je.id = jel.journalEntryId
      AND je.fiscalYear = ${fiscalYear}
      AND je.fiscalMonth = ${fiscalMonth}
      AND je.status = 'posted'
    WHERE a.type IN ('revenue', 'expense') AND a.isActive = true
    GROUP BY a.id, a.code, a.nameAr, a.nameEn, a.type
    ORDER BY a.type, a.code
  `);

  const rows = (result as unknown as [any[]])[0];
  const revenues = rows.filter((r) => r.type === "revenue");
  const expenses = rows.filter((r) => r.type === "expense");
  const totalRevenue = revenues.reduce((s, r) => s + parseFloat(r.balance || 0), 0);
  const totalExpenses = expenses.reduce((s, r) => s + Math.abs(parseFloat(r.balance || 0)), 0);

  return { revenues, expenses, totalRevenue, totalExpenses, netIncome: totalRevenue - totalExpenses };
}

// ─────────────────────────────────────────────
// BALANCE SHEET (الميزانية العمومية)
// ─────────────────────────────────────────────
export async function getBalanceSheet(fiscalYear: number, fiscalMonth: number) {
  const db = await getDb();
  if (!db) return { assets: [], liabilities: [], equity: [], totalAssets: 0, totalLiabilitiesEquity: 0 };

  const result = await db.execute(sql`
    SELECT
      a.id,
      a.code,
      a.nameAr,
      a.nameEn,
      a.type,
      a.normalBalance,
      COALESCE(ob.debitAmount - ob.creditAmount, 0) as openingBalance,
      COALESCE(SUM(jel.debitAmount - jel.creditAmount), 0) as periodMovement
    FROM accounts a
    LEFT JOIN opening_balances ob ON ob.accountId = a.id AND ob.fiscalYear = ${fiscalYear}
    LEFT JOIN journal_entry_lines jel ON jel.accountId = a.id
    LEFT JOIN journal_entries je ON je.id = jel.journalEntryId
      AND je.fiscalYear = ${fiscalYear}
      AND je.fiscalMonth <= ${fiscalMonth}
      AND je.status = 'posted'
    WHERE a.type IN ('asset', 'liability', 'equity') AND a.isActive = true
    GROUP BY a.id, a.code, a.nameAr, a.nameEn, a.type, a.normalBalance, ob.debitAmount, ob.creditAmount
    ORDER BY a.type, a.code
  `);

  const rows = (result as unknown as [any[]])[0];
  const assets = rows.filter((r) => r.type === "asset");
  const liabilities = rows.filter((r) => r.type === "liability");
  const equity = rows.filter((r) => r.type === "equity");
  const totalAssets = assets.reduce((s, r) => s + parseFloat(r.openingBalance || 0) + parseFloat(r.periodMovement || 0), 0);
  const totalLiabilitiesEquity = [...liabilities, ...equity].reduce((s, r) => s + Math.abs(parseFloat(r.openingBalance || 0) + parseFloat(r.periodMovement || 0)), 0);

  return { assets, liabilities, equity, totalAssets, totalLiabilitiesEquity };
}

// ─────────────────────────────────────────────
// NOTIFICATIONS
// ─────────────────────────────────────────────
export async function createNotification(data: {
  userId: number;
  titleAr: string;
  titleEn?: string;
  messageAr: string;
  messageEn?: string;
  type: "advance_due" | "custody_due" | "expense_approval" | "monthly_closing" | "system";
  relatedId?: number;
  relatedType?: string;
}) {
  const db = await getDb();
  if (!db) return;
  await db.insert(notifications).values(data);
}

export async function getUserNotifications(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(notifications).where(eq(notifications.userId, userId)).orderBy(desc(notifications.createdAt)).limit(50);
}

export async function markNotificationRead(id: number) {
  const db = await getDb();
  if (!db) return;
  await db.update(notifications).set({ isRead: true }).where(eq(notifications.id, id));
}

export async function markAllNotificationsRead(userId: number) {
  const db = await getDb();
  if (!db) return;
  await db.update(notifications).set({ isRead: true }).where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)));
}

// ─────────────────────────────────────────────
// AUDIT LOG
// ─────────────────────────────────────────────
export async function createAuditLog(data: {
  userId: number;
  userName?: string;
  action: string;
  entity: string;
  entityId?: number;
  oldValues?: unknown;
  newValues?: unknown;
  ipAddress?: string;
  userAgent?: string;
}) {
  const db = await getDb();
  if (!db) return;
  await db.insert(auditLogs).values(data as any);
}

export async function getAuditLogs(filters: { entity?: string; userId?: number; limit?: number; offset?: number }) {
  const db = await getDb();
  if (!db) return { logs: [], total: 0 };
  const conditions = [];
  if (filters.entity) conditions.push(eq(auditLogs.entity, filters.entity));
  if (filters.userId) conditions.push(eq(auditLogs.userId, filters.userId));
  const where = conditions.length > 0 ? and(...conditions) : undefined;
  const total = await db.select({ count: sql<number>`COUNT(*)` }).from(auditLogs).where(where);
  const logs = await db.select().from(auditLogs).where(where).orderBy(desc(auditLogs.createdAt)).limit(filters.limit ?? 100).offset(filters.offset ?? 0);
  return { logs, total: total[0]?.count ?? 0 };
}

// ─────────────────────────────────────────────
// SYSTEM SETTINGS
// ─────────────────────────────────────────────
export async function getSystemSetting(key: string) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(systemSettings).where(eq(systemSettings.key, key)).limit(1);
  return result[0]?.value ?? null;
}

export async function setSystemSetting(key: string, value: string, updatedBy?: number) {
  const db = await getDb();
  if (!db) return;
  await db.insert(systemSettings).values({ key, value, updatedBy }).onDuplicateKeyUpdate({ set: { value, updatedBy } });
}
export async function getAllSettings() {
  const db = await getDb();
  if (!db) return {};
  const rows = await db.select().from(systemSettings);
  return Object.fromEntries(rows.map(r => [r.key, r.value]));
}

// ─────────────────────────────────────────────
// OPENING BALANCES
// ─────────────────────────────────────────────
export async function getOpeningBalances(fiscalYear: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select({ ob: openingBalances, account: accounts })
    .from(openingBalances)
    .innerJoin(accounts, eq(openingBalances.accountId, accounts.id))
    .where(eq(openingBalances.fiscalYear, fiscalYear));
}

export async function upsertOpeningBalance(accountId: number, fiscalYear: number, debitAmount: number, creditAmount: number, createdBy: number) {
  const db = await getDb();
  if (!db) return;
  await db.insert(openingBalances)
    .values({ accountId, fiscalYear, debitAmount: String(debitAmount), creditAmount: String(creditAmount), createdBy })
    .onDuplicateKeyUpdate({ set: { debitAmount: String(debitAmount), creditAmount: String(creditAmount) } });
}

// ─────────────────────────────────────────────
// MONTHLY CLOSING
// ─────────────────────────────────────────────
export async function getMonthlyClosing(fiscalYear: number, fiscalMonth: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(monthlyClosings)
    .where(and(eq(monthlyClosings.fiscalYear, fiscalYear), eq(monthlyClosings.fiscalMonth, fiscalMonth)))
    .limit(1);
  return result[0] ?? null;
}

// ─────────────────────────────────────────────
// CASHIER SUMMARY (ملخص أمين الصندوق)
// ─────────────────────────────────────────────
export async function getCashierSummary(filters: {
  fiscalYear?: number;
  fiscalMonth?: number;
  fromDate?: string;
  toDate?: string;
}) {
  const db = await getDb();
  if (!db) return { totalDebit: 0, totalCredit: 0, netBalance: 0, entries: [] };

  const conditions: any[] = [];
  if (filters.fiscalYear) conditions.push(eq(journalEntries.fiscalYear, filters.fiscalYear));
  if (filters.fiscalMonth) conditions.push(eq(journalEntries.fiscalMonth, filters.fiscalMonth));
  if (filters.fromDate) conditions.push(sql`${journalEntries.entryDate} >= ${filters.fromDate}`);
  if (filters.toDate) conditions.push(sql`${journalEntries.entryDate} <= ${filters.toDate}`);
  conditions.push(eq(journalEntries.status, "posted"));

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  // Get all posted journal entries with their lines joined to cash/petty-cash accounts
  // Cash accounts: 1100 (النقدية), 1110 (الصندوق)
  const cashAccountIds = await db
    .select({ id: accounts.id })
    .from(accounts)
    .where(sql`${accounts.code} IN ('1100', '1110')`);
  const cashIds = cashAccountIds.map((a) => a.id);

  if (cashIds.length === 0) {
    // fallback: return all entries summary
    const entries = await db
      .select()
      .from(journalEntries)
      .where(where)
      .orderBy(desc(journalEntries.entryDate), desc(journalEntries.id))
      .limit(200);
    const totalDebit = entries.reduce((s, e) => s + parseFloat(String(e.totalDebit ?? 0)), 0);
    const totalCredit = entries.reduce((s, e) => s + parseFloat(String(e.totalCredit ?? 0)), 0);
    return { totalDebit, totalCredit, netBalance: totalDebit - totalCredit, entries };
  }

  // Get lines touching cash accounts
  const cashLines = await db
    .select({
      journalEntryId: journalEntryLines.journalEntryId,
      accountId: journalEntryLines.accountId,
      debitAmount: journalEntryLines.debitAmount,
      creditAmount: journalEntryLines.creditAmount,
      descriptionAr: journalEntryLines.descriptionAr,
    })
    .from(journalEntryLines)
    .where(sql`${journalEntryLines.accountId} IN (${sql.join(cashIds.map(id => sql`${id}`), sql`, `)})`);

  const entryIdsSet = new Set<number>(); cashLines.forEach(l => entryIdsSet.add(l.journalEntryId)); const entryIds = Array.from(entryIdsSet);
  if (entryIds.length === 0) {
    return { totalDebit: 0, totalCredit: 0, netBalance: 0, entries: [] };
  }

  const entries = await db
    .select()
    .from(journalEntries)
    .where(and(where, sql`${journalEntries.id} IN (${sql.join(entryIds.map(id => sql`${id}`), sql`, `)})`))
    .orderBy(desc(journalEntries.entryDate), desc(journalEntries.id));

  // Calculate totals from cash account perspective
  let totalReceived = 0; // debit to cash = money received
  let totalSpent = 0;    // credit to cash = money paid out

  for (const line of cashLines) {
    totalReceived += parseFloat(String(line.debitAmount ?? 0));
    totalSpent += parseFloat(String(line.creditAmount ?? 0));
  }

  return {
    totalReceived,
    totalSpent,
    netBalance: totalReceived - totalSpent,
    entries,
    cashLines,
  };
}

// ─────────────────────────────────────────────
// PENDING USERS (المستخدمون المعلقون)
// ─────────────────────────────────────────────
export async function createPendingUser(data: { email: string; nameAr: string; accountingRole: string; inviteToken: string; invitedBy: number }) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  // Store in system_settings as a simple JSON list of pending invites
  const key = `pending_invite_${data.inviteToken}`;
  const value = JSON.stringify({ ...data, createdAt: new Date().toISOString() });
  await db.insert(systemSettings).values({ key, value, updatedBy: data.invitedBy }).onDuplicateKeyUpdate({ set: { value } });
}

export async function getPendingInvites() {
  const db = await getDb();
  if (!db) return [];
  const result = await db.select().from(systemSettings).where(sql`${systemSettings.key} LIKE 'pending_invite_%'`);
  return result.map((r) => {
    try { return JSON.parse(r.value ?? "{}"); } catch { return null; }
  }).filter(Boolean);
}

export async function deletePendingInvite(token: string) {
  const db = await getDb();
  if (!db) return;
  await db.delete(systemSettings).where(eq(systemSettings.key, `pending_invite_${token}`));
}


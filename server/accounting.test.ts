import { describe, expect, it, vi, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// ─── Mock DB ─────────────────────────────────────────────────────────────────
vi.mock("./db", () => ({
  getDb: vi.fn().mockResolvedValue(null),
  getAccounts: vi.fn().mockResolvedValue([
    { id: 1, code: "1100", nameAr: "النقدية", nameEn: "Cash", type: "asset", normalBalance: "debit", isActive: true, isSystem: true },
    { id: 2, code: "4000", nameAr: "الإيرادات", nameEn: "Revenue", type: "revenue", normalBalance: "credit", isActive: true, isSystem: true },
  ]),
  getJournalEntries: vi.fn().mockResolvedValue([]),
  getJournalEntryWithLines: vi.fn().mockResolvedValue(null),
  createJournalEntry: vi.fn().mockResolvedValue({ id: 1 }),
  getEmployees: vi.fn().mockResolvedValue([]),
  getAdvances: vi.fn().mockResolvedValue([]),
  getCustodies: vi.fn().mockResolvedValue([]),
  getPayrollRecords: vi.fn().mockResolvedValue([]),
  getPartners: vi.fn().mockResolvedValue([]),
  getRentSettings: vi.fn().mockResolvedValue([]),
  getExpenseCategories: vi.fn().mockResolvedValue([]),
  getNotifications: vi.fn().mockResolvedValue([]),
  getUserNotifications: vi.fn().mockResolvedValue([]),
  markNotificationsRead: vi.fn().mockResolvedValue(undefined),
  markAllNotificationsRead: vi.fn().mockResolvedValue(undefined),
  getAuditLogs: vi.fn().mockResolvedValue({ logs: [], total: 0 }),
  getMonthlyClosings: vi.fn().mockResolvedValue([]),
  getMonthlyClosing: vi.fn().mockResolvedValue(null),
  getNextEntryNumber: vi.fn().mockResolvedValue("JE-2025-001"),
  getOpeningBalances: vi.fn().mockResolvedValue([]),
  getTrialBalance: vi.fn().mockResolvedValue([]),
  getIncomeStatement: vi.fn().mockResolvedValue({ revenues: [], expenses: [], totalRevenue: "0", totalExpenses: "0", netIncome: "0" }),
  getBalanceSheet: vi.fn().mockResolvedValue({ assets: [], liabilities: [], equity: [], totalAssets: "0", totalLiabilities: "0", totalEquity: "0" }),
  getCashFlowStatement: vi.fn().mockResolvedValue({ operatingActivities: [], investingActivities: [], financingActivities: [], netCashFlow: "0" }),
  getAllUsers: vi.fn().mockResolvedValue([]),
  updateUserRole: vi.fn().mockResolvedValue(undefined),
  getSystemSetting: vi.fn().mockResolvedValue(null),
  setSystemSetting: vi.fn().mockResolvedValue(undefined),
  createAuditLog: vi.fn().mockResolvedValue(undefined),
  getCustodiesWithEmployees: vi.fn().mockResolvedValue([]),
  getAdvancesWithEmployees: vi.fn().mockResolvedValue([]),
  getAccountById: vi.fn().mockResolvedValue(null),
  createAccount: vi.fn().mockResolvedValue(undefined),
  updateAccount: vi.fn().mockResolvedValue(undefined),
  createEmployee: vi.fn().mockResolvedValue({ id: 1 }),
  updateEmployee: vi.fn().mockResolvedValue(undefined),
  getEmployeeById: vi.fn().mockResolvedValue(null),
  createAdvance: vi.fn().mockResolvedValue({ id: 1 }),
  updateAdvance: vi.fn().mockResolvedValue(undefined),
  createCustody: vi.fn().mockResolvedValue({ id: 1 }),
  updateCustody: vi.fn().mockResolvedValue(undefined),
  createPayrollRecord: vi.fn().mockResolvedValue({ id: 1 }),
  createPartner: vi.fn().mockResolvedValue({ id: 1 }),
  updatePartner: vi.fn().mockResolvedValue(undefined),
  createRentSetting: vi.fn().mockResolvedValue({ id: 1 }),
  updateRentSetting: vi.fn().mockResolvedValue(undefined),
  createExpenseCategory: vi.fn().mockResolvedValue({ id: 1 }),
  updateExpenseCategory: vi.fn().mockResolvedValue(undefined),
  createNotification: vi.fn().mockResolvedValue(undefined),
  markNotificationRead: vi.fn().mockResolvedValue(undefined),
  createOpeningBalance: vi.fn().mockResolvedValue(undefined),
  createMonthlyClosing: vi.fn().mockResolvedValue(undefined),
  upsertUser: vi.fn().mockResolvedValue(undefined),
  getUserByOpenId: vi.fn().mockResolvedValue(null),
}));

vi.mock("./seed", () => ({
  seedDefaultData: vi.fn().mockResolvedValue(undefined),
}));

// ─── Context Factories ────────────────────────────────────────────────────────
function makeCtx(role: "financial_manager" | "accountant" | "cashier" | "operations_manager" = "financial_manager"): TrpcContext {
  // Use role="admin" only for financial_manager (admin bypasses all checks)
  // Other roles use role="user" so FORBIDDEN checks work correctly
  const systemRole = role === "financial_manager" ? "admin" : "user";
  return {
    user: {
      id: 1,
      openId: "test-user",
      name: "Test User",
      email: "test@example.com",
      loginMethod: "manus",
      role: systemRole,
      accountingRole: role,
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    } as any,
    req: { protocol: "https", headers: {} } as any,
    res: { clearCookie: vi.fn() } as any,
  };
}

// ─── AUTH TESTS ───────────────────────────────────────────────────────────────
describe("auth", () => {
  it("returns null for unauthenticated user", async () => {
    const ctx: TrpcContext = { user: null, req: { protocol: "https", headers: {} } as any, res: { clearCookie: vi.fn() } as any };
    const caller = appRouter.createCaller(ctx);
    const result = await caller.auth.me();
    expect(result).toBeNull();
  });

  it("returns user for authenticated user", async () => {
    const ctx = makeCtx();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.auth.me();
    expect(result).toBeDefined();
    expect(result?.name).toBe("Test User");
  });

  it("clears session cookie on logout", async () => {
    const ctx = makeCtx();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.auth.logout();
    expect(result.success).toBe(true);
  });
});

// ─── ACCOUNTS TESTS ───────────────────────────────────────────────────────────
describe("accounts", () => {
  it("financial manager can list all accounts", async () => {
    const caller = appRouter.createCaller(makeCtx("financial_manager"));
    const result = await caller.accounts.listAll();
    expect(Array.isArray(result)).toBe(true);
    expect(result.length).toBe(2);
  });

  it("cashier can list active accounts", async () => {
    const caller = appRouter.createCaller(makeCtx("cashier"));
    const result = await caller.accounts.list();
    expect(Array.isArray(result)).toBe(true);
  });

  it("cashier cannot create account (FORBIDDEN)", async () => {
    const caller = appRouter.createCaller(makeCtx("cashier"));
    await expect(caller.accounts.create({
      code: "9999",
      nameAr: "حساب اختبار",
      nameEn: "Test Account",
      type: "asset",
      normalBalance: "debit",
    })).rejects.toThrow();
  });
});

// ─── JOURNAL ENTRIES TESTS ────────────────────────────────────────────────────
describe("journalEntries", () => {
  it("cashier can create journal entry", async () => {
    const caller = appRouter.createCaller(makeCtx("cashier"));
    const result = await caller.journalEntries.create({
      entryDate: "2025-01-15",
      descriptionAr: "قيد اختبار",
      type: "manual",
      lines: [
        { accountId: 1, debit: "1000", credit: "0", descriptionAr: "مدين" },
        { accountId: 2, debit: "0", credit: "1000", descriptionAr: "دائن" },
      ],
    });
    expect(result).toBeDefined();
  });

  it("accountant can list journal entries", async () => {
    const caller = appRouter.createCaller(makeCtx("accountant"));
    const result = await caller.journalEntries.list({});
    expect(Array.isArray(result)).toBe(true);
  });
});

// ─── EMPLOYEES TESTS ──────────────────────────────────────────────────────────
describe("employees", () => {
  it("financial manager can create employee", async () => {
    const caller = appRouter.createCaller(makeCtx("financial_manager"));
    const result = await caller.employees.create({
      employeeNumber: "EMP001",
      nameAr: "أحمد محمد",
      nameEn: "Ahmed Mohammed",
      department: "المبيعات",
      position: "موظف مبيعات",
      basicSalary: 5000,
      hireDate: "2024-01-01",
    });
    expect(result).toBeDefined();
  });

  it("cashier cannot create employee (FORBIDDEN)", async () => {
    const caller = appRouter.createCaller(makeCtx("cashier"));
    await expect(caller.employees.create({
      employeeNumber: "EMP002",
      nameAr: "موظف",
      nameEn: "Employee",
      department: "قسم",
      position: "وظيفة",
      basicSalary: 3000,
      hireDate: "2024-01-01",
    })).rejects.toThrow();
  });
});

// ─── ROLE-BASED ACCESS TESTS ──────────────────────────────────────────────────
describe("role-based access control", () => {
  it("operations manager can list employees", async () => {
    const caller = appRouter.createCaller(makeCtx("operations_manager"));
    const result = await caller.employees.list({});
    expect(Array.isArray(result)).toBe(true);
  });

  it("operations manager cannot access audit log (FORBIDDEN)", async () => {
    const caller = appRouter.createCaller(makeCtx("operations_manager"));
    await expect(caller.auditLog.list({})).rejects.toThrow();
  });

  it("financial manager can access audit log", async () => {
    const caller = appRouter.createCaller(makeCtx("financial_manager"));
    const result = await caller.auditLog.list({});
    expect(result).toBeDefined();
  });

  it("cashier cannot list partners (FORBIDDEN)", async () => {
    const caller = appRouter.createCaller(makeCtx("cashier"));
    await expect(caller.partners.list()).rejects.toThrow();
  });
});

// ─── ADVANCES TESTS ───────────────────────────────────────────────────────────
describe("advances", () => {
  it("accountant can list advances", async () => {
    const caller = appRouter.createCaller(makeCtx("accountant"));
    const result = await caller.advances.list({});
    expect(Array.isArray(result)).toBe(true);
  });

  it("cashier cannot list advances (FORBIDDEN)", async () => {
    const caller = appRouter.createCaller(makeCtx("cashier"));
    await expect(caller.advances.list({})).rejects.toThrow();
  });
});

// ─── NOTIFICATIONS TESTS ──────────────────────────────────────────────────────
describe("notifications", () => {
  it("authenticated user can list notifications", async () => {
    const caller = appRouter.createCaller(makeCtx("accountant"));
    const result = await caller.notifications.list();
    expect(Array.isArray(result)).toBe(true);
  });
});

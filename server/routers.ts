import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { TRPCError } from "@trpc/server";
import { z } from "zod/v4";
import * as db from "./db";
import { createAuditLog, createNotification, getAllSettings, getAllUsers, getDueAdvances, getMonthlyClosing, getNextEntryNumber, getSystemSetting, setSystemSetting, updateUserRole, getCashierSummary, createPendingUser, getPendingInvites, deletePendingInvite } from "./db";
import { nanoid } from "nanoid";
import { eq } from "drizzle-orm";
import { getDb } from "./db";
import { accounts, expenseCategories, partners, rentSettings, monthlyClosings, journalEntries, advances, custodies, payrollRecords } from "../drizzle/schema";
import { seedDefaultData } from "./seed.ts";

// ─────────────────────────────────────────────
// ROLE MIDDLEWARE
// ─────────────────────────────────────────────
// Admin role always bypasses accounting role checks
const isAdmin = (ctx: { user: { role: string; accountingRole?: string | null } }) =>
  ctx.user.role === "admin";

const financialManagerProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (!isAdmin(ctx) && (!ctx.user.accountingRole || !["financial_manager"].includes(ctx.user.accountingRole))) {
    throw new TRPCError({ code: "FORBIDDEN", message: "يجب أن تكون مديراً مالياً للوصول إلى هذه الميزة" });
  }
  return next({ ctx });
});

const accountingProcedure = protectedProcedure.use(({ ctx, next }) => {
  const allowed = ["financial_manager", "accountant", "operations_manager"];
  if (!isAdmin(ctx) && (!ctx.user.accountingRole || !allowed.includes(ctx.user.accountingRole))) {
    throw new TRPCError({ code: "FORBIDDEN", message: "ليس لديك صلاحية الوصول إلى هذه الميزة" });
  }
  return next({ ctx });
});

const cashierProcedure = protectedProcedure.use(({ ctx, next }) => {
  const allowed = ["financial_manager", "accountant", "cashier", "operations_manager"];
  if (!isAdmin(ctx) && (!ctx.user.accountingRole || !allowed.includes(ctx.user.accountingRole))) {
    throw new TRPCError({ code: "FORBIDDEN", message: "ليس لديك صلاحية الوصول إلى هذه الميزة" });
  }
  return next({ ctx });
});

// Helper to log audit
async function audit(userId: number, userName: string | null | undefined, action: string, entity: string, entityId?: number, oldValues?: unknown, newValues?: unknown) {
  await createAuditLog({ userId, userName: userName ?? undefined, action, entity, entityId, oldValues, newValues });
}

// ─────────────────────────────────────────────
// ACCOUNTS ROUTER
// ─────────────────────────────────────────────
const accountsRouter = router({
  list: cashierProcedure.query(async () => db.getAccounts()),
  listAll: accountingProcedure.query(async () => db.getAccounts(false)),
  getById: cashierProcedure.input(z.object({ id: z.number() })).query(async ({ input }) => db.getAccountById(input.id)),
  create: financialManagerProcedure.input(z.object({
    code: z.string().min(1),
    nameAr: z.string().min(1),
    nameEn: z.string().min(1),
    type: z.enum(["asset", "liability", "equity", "revenue", "expense"]),
    subType: z.string().optional(),
    parentId: z.number().optional(),
    normalBalance: z.enum(["debit", "credit"]),
    description: z.string().optional(),
  })).mutation(async ({ input, ctx }) => {
    await db.createAccount({ ...input, isSystem: false, isActive: true });
    await audit(ctx.user.id, ctx.user.name, "CREATE", "accounts", undefined, undefined, input);
    return { success: true };
  }),
  update: financialManagerProcedure.input(z.object({
    id: z.number(),
    nameAr: z.string().optional(),
    nameEn: z.string().optional(),
    isActive: z.boolean().optional(),
    description: z.string().optional(),
  })).mutation(async ({ input, ctx }) => {
    const { id, ...data } = input;
    await db.updateAccount(id, data);
    await audit(ctx.user.id, ctx.user.name, "UPDATE", "accounts", id, undefined, data);
    return { success: true };
  }),
});

// ─────────────────────────────────────────────
// JOURNAL ENTRIES ROUTER
// ─────────────────────────────────────────────
const journalEntriesRouter = router({
  list: accountingProcedure.input(z.object({
    fiscalYear: z.number().optional(),
    fiscalMonth: z.number().optional(),
    type: z.string().optional(),
    status: z.string().optional(),
    fromDate: z.string().optional(),
    toDate: z.string().optional(),
    limit: z.number().optional(),
    offset: z.number().optional(),
  })).query(async ({ input }) => db.getJournalEntries(input)),

  getById: accountingProcedure.input(z.object({ id: z.number() })).query(async ({ input }) => db.getJournalEntryWithLines(input.id)),

  create: cashierProcedure.input(z.object({
    entryDate: z.string(),
    descriptionAr: z.string().min(1),
    descriptionEn: z.string().optional(),
    type: z.enum(["manual", "auto_rent", "payroll", "advance", "custody", "closing", "opening", "distribution"]).default("manual"),
    reference: z.string().optional(),
    costCenter: z.string().optional(),
    notes: z.string().optional(),
    lines: z.array(z.object({
      accountId: z.number(),
      descriptionAr: z.string().optional(),
      descriptionEn: z.string().optional(),
      debitAmount: z.number().min(0).default(0),
      creditAmount: z.number().min(0).default(0),
      hasVat: z.boolean().default(false),
      vatAmount: z.number().min(0).default(0),
      lineOrder: z.number().default(0),
      employeeId: z.number().optional(),
      partnerId: z.number().optional(),
    })),
  })).mutation(async ({ input, ctx }) => {
    const date = new Date(input.entryDate);
    const fiscalYear = date.getFullYear();
    const fiscalMonth = date.getMonth() + 1;

    // Check if month is closed
    const closing = await getMonthlyClosing(fiscalYear, fiscalMonth);
    if (closing) throw new TRPCError({ code: "BAD_REQUEST", message: "هذا الشهر مغلق ولا يمكن إضافة قيود جديدة" });

    const totalDebit = input.lines.reduce((s, l) => s + l.debitAmount, 0);
    const totalCredit = input.lines.reduce((s, l) => s + l.creditAmount, 0);
    if (Math.abs(totalDebit - totalCredit) > 0.01) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "إجمالي المدين يجب أن يساوي إجمالي الدائن" });
    }

    const entryNumber = await getNextEntryNumber(fiscalYear);
    const entryId = await db.createJournalEntry(
      {
        entryNumber,
        entryDate: input.entryDate as any,
        descriptionAr: input.descriptionAr,
        descriptionEn: input.descriptionEn,
        type: input.type,
        status: "posted",
        reference: input.reference,
        costCenter: input.costCenter,
        fiscalYear,
        fiscalMonth,
        totalDebit: String(totalDebit),
        totalCredit: String(totalCredit),
        createdBy: ctx.user.id,
        notes: input.notes,
      },
      input.lines.map((l, i) => ({
        accountId: l.accountId,
        journalEntryId: 0, // will be overwritten in createJournalEntry
        descriptionAr: l.descriptionAr,
        descriptionEn: l.descriptionEn,
        debitAmount: String(l.debitAmount),
        creditAmount: String(l.creditAmount),
        hasVat: l.hasVat,
        vatAmount: String(l.vatAmount),
        lineOrder: i,
        employeeId: l.employeeId,
        partnerId: l.partnerId,
      }))
    );
    await audit(ctx.user.id, ctx.user.name, "CREATE", "journal_entries", entryId, undefined, { entryNumber, totalDebit, totalCredit });
    return { success: true, entryId, entryNumber };
  }),

  getTrialBalance: accountingProcedure.input(z.object({ fiscalYear: z.number(), fiscalMonth: z.number() })).query(async ({ input }) => db.getTrialBalance(input.fiscalYear, input.fiscalMonth)),
  getAccountLedger: accountingProcedure.input(z.object({ accountId: z.number(), fiscalYear: z.number(), fiscalMonth: z.number().optional() })).query(async ({ input }) => db.getAccountLedger(input.accountId, input.fiscalYear, input.fiscalMonth)),
  getIncomeStatement: accountingProcedure.input(z.object({ fiscalYear: z.number(), fiscalMonth: z.number() })).query(async ({ input }) => db.getIncomeStatement(input.fiscalYear, input.fiscalMonth)),
  getBalanceSheet: accountingProcedure.input(z.object({ fiscalYear: z.number(), fiscalMonth: z.number() })).query(async ({ input }) => db.getBalanceSheet(input.fiscalYear, input.fiscalMonth)),
});

// ─────────────────────────────────────────────
// EMPLOYEES ROUTER
// ─────────────────────────────────────────────
const employeesRouter = router({
  list: accountingProcedure.query(async () => db.getEmployees()),
  listAll: accountingProcedure.query(async () => db.getEmployees(false)),
  getById: accountingProcedure.input(z.object({ id: z.number() })).query(async ({ input }) => db.getEmployeeById(input.id)),
  create: financialManagerProcedure.input(z.object({
    employeeNumber: z.string().min(1),
    nameAr: z.string().min(1),
    nameEn: z.string().optional(),
    nationalId: z.string().optional(),
    department: z.string().optional(),
    position: z.string().optional(),
    basicSalary: z.number().min(0),
    hireDate: z.string().optional(),
    phone: z.string().optional(),
    email: z.string().optional(),
    bankAccount: z.string().optional(),
    notes: z.string().optional(),
  })).mutation(async ({ input, ctx }) => {
    await db.createEmployee({ ...input, basicSalary: String(input.basicSalary), hireDate: input.hireDate as any, createdBy: ctx.user.id } as any);
    await audit(ctx.user.id, ctx.user.name, "CREATE", "employees", undefined, undefined, { nameAr: input.nameAr });
    return { success: true };
  }),
  update: financialManagerProcedure.input(z.object({
    id: z.number(),
    nameAr: z.string().optional(),
    nameEn: z.string().optional(),
    department: z.string().optional(),
    position: z.string().optional(),
    basicSalary: z.number().optional(),
    phone: z.string().optional(),
    email: z.string().optional(),
    isActive: z.boolean().optional(),
    terminationDate: z.string().optional(),
    notes: z.string().optional(),
  })).mutation(async ({ input, ctx }) => {
    const { id, basicSalary, terminationDate, ...rest } = input;
    await db.updateEmployee(id, { ...rest, ...(basicSalary !== undefined ? { basicSalary: String(basicSalary) } : {}), ...(terminationDate !== undefined ? { terminationDate: terminationDate as any } : {}) });
    await audit(ctx.user.id, ctx.user.name, "UPDATE", "employees", id, undefined, input);
    return { success: true };
  }),
  importFromExcel: financialManagerProcedure.input(z.object({
    employees: z.array(z.object({
      employeeNumber: z.string(),
      nameAr: z.string(),
      nameEn: z.string().optional(),
      department: z.string().optional(),
      position: z.string().optional(),
      basicSalary: z.number(),
      phone: z.string().optional(),
      email: z.string().optional(),
    }))
  })).mutation(async ({ input, ctx }) => {
    let created = 0;
    for (const emp of input.employees) {
      try {
        await db.createEmployee({ ...emp, basicSalary: String(emp.basicSalary), createdBy: ctx.user.id });
        created++;
      } catch { /* skip duplicates */ }
    }
    await audit(ctx.user.id, ctx.user.name, "IMPORT", "employees", undefined, undefined, { count: created });
    return { success: true, created };
  }),
});

// ─────────────────────────────────────────────
// ADVANCES ROUTER
// ─────────────────────────────────────────────
const advancesRouter = router({
  list: accountingProcedure.input(z.object({ employeeId: z.number().optional(), status: z.string().optional() })).query(async ({ input }) => db.getAdvances(input)),
  listWithEmployees: accountingProcedure.query(async () => db.getAdvancesWithEmployees()),
  create: financialManagerProcedure.input(z.object({
    employeeId: z.number(),
    amount: z.number().min(0.01),
    issueDate: z.string(),
    dueDate: z.string(),
    recoveryType: z.enum(["lump_sum", "installments"]),
    installmentAmount: z.number().optional(),
    installmentMonths: z.number().optional(),
    notes: z.string().optional(),
  })).mutation(async ({ input, ctx }) => {
    await db.createAdvance({
      employeeId: input.employeeId,
      amount: String(input.amount),
      remainingAmount: String(input.amount),
      issueDate: input.issueDate as any,
      dueDate: input.dueDate as any,
      recoveryType: input.recoveryType,
      installmentAmount: input.installmentAmount ? String(input.installmentAmount) : undefined,
      installmentMonths: input.installmentMonths,
      notes: input.notes,
      createdBy: ctx.user.id,
    } as any);
    await audit(ctx.user.id, ctx.user.name, "CREATE", "advances", undefined, undefined, input);
    return { success: true };
  }),
  recordPayment: financialManagerProcedure.input(z.object({
    advanceId: z.number(),
    amount: z.number().min(0.01),
    paymentDate: z.string(),
    notes: z.string().optional(),
  })).mutation(async ({ input, ctx }) => {
    const dbConn = await getDb();
    if (!dbConn) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
    const [advance] = await dbConn.select().from(advances).where(eq(advances.id, input.advanceId)).limit(1);
    if (!advance) throw new TRPCError({ code: "NOT_FOUND" });
    const remaining = parseFloat(String(advance.remainingAmount)) - input.amount;
    const newStatus = remaining <= 0 ? "closed" : "partial";
    await db.updateAdvance(input.advanceId, { remainingAmount: String(Math.max(0, remaining)), status: newStatus });
    const dbConn2 = await getDb();
    if (dbConn2) {
      await dbConn2.insert((await import("../drizzle/schema")).advancePayments).values({
        advanceId: input.advanceId,
        paymentDate: input.paymentDate as any,
        amount: String(input.amount),
        notes: input.notes,
        createdBy: ctx.user.id,
      });
    }
    await audit(ctx.user.id, ctx.user.name, "PAYMENT", "advances", input.advanceId, undefined, input);
    return { success: true };
  }),
});

// ─────────────────────────────────────────────
// CUSTODY ROUTER
// ─────────────────────────────────────────────
const custodyRouter = router({
  list: accountingProcedure.input(z.object({ employeeId: z.number().optional(), status: z.string().optional() })).query(async ({ input }) => db.getCustodies(input)),
  listWithEmployees: accountingProcedure.query(async () => db.getCustodiesWithEmployees()),
  create: financialManagerProcedure.input(z.object({
    employeeId: z.number(),
    descriptionAr: z.string().min(1),
    descriptionEn: z.string().optional(),
    amount: z.number().min(0.01),
    issueDate: z.string(),
    dueDate: z.string().optional(),
    notes: z.string().optional(),
  })).mutation(async ({ input, ctx }) => {
    await db.createCustody({
      employeeId: input.employeeId,
      description: input.descriptionAr,
      descriptionEn: input.descriptionEn,
      amount: String(input.amount),
      remainingAmount: String(input.amount),
      issueDate: input.issueDate as any,
      dueDate: input.dueDate as any,
      notes: input.notes,
      createdBy: ctx.user.id,
    } as any);
    await audit(ctx.user.id, ctx.user.name, "CREATE", "custodies", undefined, undefined, input);
    return { success: true };
  }),
  recordReturn: financialManagerProcedure.input(z.object({
    custodyId: z.number(),
    amount: z.number().min(0.01),
    returnDate: z.string(),
    notes: z.string().optional(),
  })).mutation(async ({ input, ctx }) => {
    const dbConn = await getDb();
    if (!dbConn) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
    const [custody] = await dbConn.select().from(custodies).where(eq(custodies.id, input.custodyId)).limit(1);
    if (!custody) throw new TRPCError({ code: "NOT_FOUND" });
    const remaining = parseFloat(String(custody.remainingAmount)) - input.amount;
    const newStatus = remaining <= 0 ? "closed" : "partial";
    await db.updateCustody(input.custodyId, { remainingAmount: String(Math.max(0, remaining)), status: newStatus });
    const dbConn2 = await getDb();
    if (dbConn2) {
      await dbConn2.insert((await import("../drizzle/schema")).custodyReturns).values({
        custodyId: input.custodyId,
        returnDate: input.returnDate as any,
        amount: String(input.amount),
        notes: input.notes,
        createdBy: ctx.user.id,
      });
    }
    await audit(ctx.user.id, ctx.user.name, "RETURN", "custodies", input.custodyId, undefined, input);
    return { success: true };
  }),
});

// ─────────────────────────────────────────────
// PAYROLL ROUTER
// ─────────────────────────────────────────────
const payrollRouter = router({
  list: accountingProcedure.input(z.object({ employeeId: z.number().optional(), fiscalYear: z.number().optional(), fiscalMonth: z.number().optional() })).query(async ({ input }) => db.getPayrollRecords(input)),
  create: financialManagerProcedure.input(z.object({
    employeeId: z.number(),
    fiscalYear: z.number(),
    fiscalMonth: z.number(),
    basicSalary: z.number(),
    commissions: z.number().default(0),
    allowances: z.number().default(0),
    deductions: z.number().default(0),
    advanceDeduction: z.number().default(0),
    notes: z.string().optional(),
  })).mutation(async ({ input, ctx }) => {
    const grossSalary = input.basicSalary + input.commissions + input.allowances;
    const netSalary = grossSalary - input.deductions - input.advanceDeduction;
    const dbConn = await getDb();
    if (!dbConn) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
    await dbConn.insert(payrollRecords).values({
      employeeId: input.employeeId,
      fiscalYear: input.fiscalYear,
      fiscalMonth: input.fiscalMonth,
      basicSalary: String(input.basicSalary),
      commissions: String(input.commissions),
      allowances: String(input.allowances),
      deductions: String(input.deductions),
      advanceDeduction: String(input.advanceDeduction),
      grossSalary: String(grossSalary),
      netSalary: String(netSalary),
      notes: input.notes,
      createdBy: ctx.user.id,
    });

    // Check for due advances and send notifications
    const dueAdvances = await getDueAdvances(30);
    const accountantUsers = await getAllUsers();
    for (const { advance, employee } of dueAdvances) {
      for (const user of accountantUsers) {
        if (user.accountingRole === "accountant" || user.accountingRole === "financial_manager") {
          await createNotification({
            userId: user.id,
            titleAr: "تنبيه: سلفة مستحقة",
            titleEn: "Alert: Advance Due",
            messageAr: `سلفة الموظف ${employee.nameAr} بمبلغ ${advance.remainingAmount} ريال مستحقة في ${advance.dueDate}`,
            messageEn: `Advance for ${employee.nameAr} of ${advance.remainingAmount} SAR is due on ${advance.dueDate}`,
            type: "advance_due",
            relatedId: advance.id,
            relatedType: "advance",
          });
        }
      }
    }

    await audit(ctx.user.id, ctx.user.name, "CREATE", "payroll", undefined, undefined, { employeeId: input.employeeId, fiscalYear: input.fiscalYear, fiscalMonth: input.fiscalMonth });
    return { success: true, grossSalary, netSalary };
  }),
});

// ─────────────────────────────────────────────
// PARTNERS ROUTER
// ─────────────────────────────────────────────
const partnersRouter = router({
  list: accountingProcedure.query(async () => db.getPartners()),
  create: financialManagerProcedure.input(z.object({
    nameAr: z.string().min(1),
    nameEn: z.string().optional(),
    nationalId: z.string().optional(),
    sharePercentage: z.number().default(33.33),
    accountId: z.number().optional(),
  })).mutation(async ({ input, ctx }) => {
    const dbConn = await getDb();
    if (!dbConn) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
    await dbConn.insert(partners).values({ ...input, sharePercentage: String(input.sharePercentage) });
    await audit(ctx.user.id, ctx.user.name, "CREATE", "partners", undefined, undefined, input);
    return { success: true };
  }),
  update: financialManagerProcedure.input(z.object({
    id: z.number(),
    nameAr: z.string().optional(),
    nameEn: z.string().optional(),
    sharePercentage: z.number().optional(),
  })).mutation(async ({ input, ctx }) => {
    const dbConn = await getDb();
    if (!dbConn) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
    const { id, sharePercentage, ...rest } = input;
    await dbConn.update(partners).set({ ...rest, ...(sharePercentage ? { sharePercentage: String(sharePercentage) as any } : {}), updatedAt: new Date() }).where(eq(partners.id, id));
    await audit(ctx.user.id, ctx.user.name, "UPDATE", "partners", id, undefined, input);
    return { success: true };
  }),
  addTransaction: financialManagerProcedure.input(z.object({
    partnerId: z.number(),
    type: z.enum(["deposit", "withdrawal", "profit_distribution", "capital_addition"]),
    amount: z.number().min(0.01),
    description: z.string().optional(),
    transactionDate: z.string(),
  })).mutation(async ({ input, ctx }) => {
    const dbConn = await getDb();
    if (!dbConn) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
    const [partner] = await dbConn.select().from(partners).where(eq(partners.id, input.partnerId)).limit(1);
    if (!partner) throw new TRPCError({ code: "NOT_FOUND" });
    // Record as audit log entry - actual accounting done via journal entries
    await audit(ctx.user.id, ctx.user.name, "CREATE", "partner_transactions", input.partnerId, undefined, {
      type: input.type,
      amount: input.amount,
      description: input.description,
      transactionDate: input.transactionDate,
      partnerName: partner.nameAr,
    });
    return { success: true };
  }),
});

// ─────────────────────────────────────────────
// RENT SETTINGS ROUTER
// ─────────────────────────────────────────────
const rentSettingsRouter = router({
  list: accountingProcedure.query(async () => db.getRentSettings()),
  create: financialManagerProcedure.input(z.object({
    nameAr: z.string().min(1),
    nameEn: z.string().optional(),
    type: z.enum(["premises", "vehicle", "other"]),
    monthlyAmount: z.number().min(0),
    debitAccountId: z.number(),
    creditAccountId: z.number(),
    startDate: z.string(),
    endDate: z.string().optional(),
  })).mutation(async ({ input, ctx }) => {
    const dbConn = await getDb();
    if (!dbConn) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
    await dbConn.insert(rentSettings).values({
      nameAr: input.nameAr,
      nameEn: input.nameEn,
      type: input.type,
      monthlyAmount: String(input.monthlyAmount) as any,
      debitAccountId: input.debitAccountId,
      creditAccountId: input.creditAccountId,
      startDate: input.startDate as any,
      endDate: input.endDate as any,
      createdBy: ctx.user.id,
    });
    await audit(ctx.user.id, ctx.user.name, "CREATE", "rent_settings", undefined, undefined, input);
    return { success: true };
  }),
  generateMonthlyEntries: financialManagerProcedure.input(z.object({ fiscalYear: z.number(), fiscalMonth: z.number() })).mutation(async ({ input, ctx }) => {
    const rents = await db.getRentSettings();
    let created = 0;
    for (const rent of rents) {
      const entryDate: any = `${input.fiscalYear}-${String(input.fiscalMonth).padStart(2, "0")}-01`;
      const entryNumber = await getNextEntryNumber(input.fiscalYear);
      await db.createJournalEntry(
        {
          entryNumber,
          entryDate,
          descriptionAr: `استهلاك إيجار شهري - ${rent.nameAr}`,
          descriptionEn: `Monthly rent amortization - ${rent.nameEn || rent.nameAr}`,
          type: "auto_rent",
          status: "posted",
          fiscalYear: input.fiscalYear,
          fiscalMonth: input.fiscalMonth,
          totalDebit: String(rent.monthlyAmount),
          totalCredit: String(rent.monthlyAmount),
          createdBy: ctx.user.id,
        },
        [
          { accountId: rent.debitAccountId, debitAmount: String(rent.monthlyAmount), creditAmount: "0", hasVat: false, vatAmount: "0", lineOrder: 0, journalEntryId: 0 },
          { accountId: rent.creditAccountId, debitAmount: "0", creditAmount: String(rent.monthlyAmount), hasVat: false, vatAmount: "0", lineOrder: 1, journalEntryId: 0 },
        ]
      );
      created++;
    }
    return { success: true, created };
  }),
});

// ─────────────────────────────────────────────
// EXPENSE CATEGORIES ROUTER
// ─────────────────────────────────────────────
const expenseCategoriesRouter = router({
  list: cashierProcedure.query(async () => db.getExpenseCategories(true)),
  listAll: financialManagerProcedure.query(async () => db.getExpenseCategories(false)),
  request: accountingProcedure.input(z.object({ nameAr: z.string().min(1), nameEn: z.string().min(1), accountId: z.number().optional() })).mutation(async ({ input, ctx }) => {
    const dbConn = await getDb();
    if (!dbConn) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
    await dbConn.insert(expenseCategories).values({ ...input, isSystem: false, isApproved: false, status: "pending", requestedBy: ctx.user.id });
    // Notify financial managers
    const allUsers = await getAllUsers();
    for (const user of allUsers) {
      if (user.accountingRole === "financial_manager") {
        await createNotification({ userId: user.id, titleAr: "طلب فئة مصروف جديدة", titleEn: "New Expense Category Request", messageAr: `طلب إضافة فئة مصروف جديدة: ${input.nameAr}`, messageEn: `New expense category requested: ${input.nameEn}`, type: "expense_approval" });
      }
    }
    return { success: true };
  }),
  approve: financialManagerProcedure.input(z.object({ id: z.number(), approved: z.boolean() })).mutation(async ({ input, ctx }) => {
    const dbConn = await getDb();
    if (!dbConn) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
    await dbConn.update(expenseCategories).set({
      isApproved: input.approved,
      status: input.approved ? "approved" : "rejected",
      approvedBy: ctx.user.id,
      approvedAt: new Date(),
    }).where(eq(expenseCategories.id, input.id));
    await audit(ctx.user.id, ctx.user.name, input.approved ? "APPROVE" : "REJECT", "expense_categories", input.id);
    return { success: true };
  }),
});

// ─────────────────────────────────────────────
// NOTIFICATIONS ROUTER
// ─────────────────────────────────────────────
const notificationsRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => db.getUserNotifications(ctx.user.id)),
  markRead: protectedProcedure.input(z.object({ id: z.number() })).mutation(async ({ input }) => { await db.markNotificationRead(input.id); return { success: true }; }),
  markAllRead: protectedProcedure.mutation(async ({ ctx }) => { await db.markAllNotificationsRead(ctx.user.id); return { success: true }; }),
});

// ─────────────────────────────────────────────
// AUDIT LOG ROUTER
// ─────────────────────────────────────────────
const auditLogRouter = router({
  list: financialManagerProcedure.input(z.object({ entity: z.string().optional(), userId: z.number().optional(), limit: z.number().optional(), offset: z.number().optional() })).query(async ({ input }) => db.getAuditLogs(input)),
});

// ─────────────────────────────────────────────
// OPENING BALANCES ROUTER
// ─────────────────────────────────────────────
const openingBalancesRouter = router({
  list: accountingProcedure.input(z.object({ fiscalYear: z.number() })).query(async ({ input }) => db.getOpeningBalances(input.fiscalYear)),
  upsert: financialManagerProcedure.input(z.object({
    fiscalYear: z.number(),
    balances: z.array(z.object({ accountId: z.number(), debitAmount: z.number(), creditAmount: z.number() })),
  })).mutation(async ({ input, ctx }) => {
    for (const b of input.balances) {
      await db.upsertOpeningBalance(b.accountId, input.fiscalYear, b.debitAmount, b.creditAmount, ctx.user.id);
    }
    await audit(ctx.user.id, ctx.user.name, "UPSERT", "opening_balances", undefined, undefined, { fiscalYear: input.fiscalYear, count: input.balances.length });
    return { success: true };
  }),
});

// ─────────────────────────────────────────────
// MONTHLY CLOSING ROUTER
// ─────────────────────────────────────────────
const monthlyClosingRouter = router({
  getStatus: accountingProcedure.input(z.object({ fiscalYear: z.number(), fiscalMonth: z.number() })).query(async ({ input }) => db.getMonthlyClosing(input.fiscalYear, input.fiscalMonth)),
  close: financialManagerProcedure.input(z.object({ fiscalYear: z.number(), fiscalMonth: z.number(), notes: z.string().optional() })).mutation(async ({ input, ctx }) => {
    const existing = await db.getMonthlyClosing(input.fiscalYear, input.fiscalMonth);
    if (existing) throw new TRPCError({ code: "BAD_REQUEST", message: "هذا الشهر مغلق بالفعل" });
    const income = await db.getIncomeStatement(input.fiscalYear, input.fiscalMonth);
    const dbConn = await getDb();
    if (!dbConn) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
    await dbConn.insert(monthlyClosings).values({
      fiscalYear: input.fiscalYear,
      fiscalMonth: input.fiscalMonth,
      closedBy: ctx.user.id,
      totalRevenue: String(income.totalRevenue),
      totalExpenses: String(income.totalExpenses),
      netIncome: String(income.netIncome),
      notes: input.notes,
    });
    await audit(ctx.user.id, ctx.user.name, "CLOSE", "monthly_closings", undefined, undefined, input);
    return { success: true, netIncome: income.netIncome };
  }),
});

// ─────────────────────────────────────────────
// USERS MANAGEMENT ROUTER
// ─────────────────────────────────────────────
const usersRouter = router({
  list: financialManagerProcedure.query(async () => getAllUsers()),
  updateRole: financialManagerProcedure.input(z.object({ userId: z.number(), accountingRole: z.enum(["financial_manager", "accountant", "cashier", "operations_manager"]) })).mutation(async ({ input, ctx }) => {
    await updateUserRole(input.userId, input.accountingRole);
    await audit(ctx.user.id, ctx.user.name, "UPDATE_ROLE", "users", input.userId, undefined, { accountingRole: input.accountingRole });
    return { success: true };
  }),
  // Invite system: create a pending invite that assigns a role when user first logs in
  createInvite: financialManagerProcedure.input(z.object({
    email: z.string().email().optional(),
    nameAr: z.string().min(2),
    accountingRole: z.enum(["financial_manager", "accountant", "cashier", "operations_manager"]),
    origin: z.string().optional(),
  })).mutation(async ({ input, ctx }) => {
    const token = nanoid(32);
    await createPendingUser({ email: input.email ?? "", nameAr: input.nameAr, accountingRole: input.accountingRole, inviteToken: token, invitedBy: ctx.user.id });
    await audit(ctx.user.id, ctx.user.name, "CREATE_INVITE", "users", undefined, undefined, { nameAr: input.nameAr, accountingRole: input.accountingRole });
    const origin = input.origin ?? ctx.req.headers.origin ?? ctx.req.headers.referer?.replace(/\/$/, "") ?? "";
    return { token, inviteUrl: `${origin}/join?token=${token}` };
  }),
  listInvites: financialManagerProcedure.query(async () => getPendingInvites()),
  deleteInvite: financialManagerProcedure.input(z.object({ token: z.string() })).mutation(async ({ input, ctx }) => {
    await deletePendingInvite(input.token);
    await audit(ctx.user.id, ctx.user.name, "DELETE_INVITE", "users", undefined, undefined, { token: input.token });
    return { success: true };
  }),
  // Accept invite: apply role to current logged-in user
  acceptInvite: protectedProcedure.input(z.object({ token: z.string() })).mutation(async ({ input, ctx }) => {
    const invites = await getPendingInvites();
    const invite = invites.find((i: any) => i.inviteToken === input.token);
    if (!invite) throw new TRPCError({ code: "NOT_FOUND", message: "رمز الدعوة غير صالح أو منتهي الصلاحية" });
    await updateUserRole(ctx.user.id, invite.accountingRole);
    await deletePendingInvite(input.token);
    await audit(ctx.user.id, ctx.user.name, "ACCEPT_INVITE", "users", ctx.user.id, undefined, { accountingRole: invite.accountingRole });
    return { success: true, accountingRole: invite.accountingRole, message: `تم تفعيل حسابك بنجاح كـ ${invite.accountingRole}` };
  }),
});

// ─────────────────────────────────────────────
// CASHIER SUMMARY ROUTER
// ─────────────────────────────────────────────
const cashierRouter = router({
  summary: protectedProcedure.input(z.object({
    fiscalYear: z.number().optional(),
    fiscalMonth: z.number().optional(),
    fromDate: z.string().optional(),
    toDate: z.string().optional(),
  })).query(async ({ input }) => getCashierSummary(input)),
});

// ─────────────────────────────────────────────
// SETTINGS ROUTER
// ─────────────────────────────────────────────
const settingsRouter = router({
  get: protectedProcedure.input(z.object({ key: z.string() })).query(async ({ input }) => getSystemSetting(input.key)),
  getAll: protectedProcedure.query(async () => getAllSettings()),
  set: financialManagerProcedure.input(z.object({ key: z.string(), value: z.string() })).mutation(async ({ input, ctx }) => {
    await setSystemSetting(input.key, input.value, ctx.user.id);
    return { success: true };
  }),
  setMultiple: financialManagerProcedure.input(z.record(z.string(), z.string())).mutation(async ({ input, ctx }) => {
    for (const [key, value] of Object.entries(input)) {
      await setSystemSetting(key, value, ctx.user.id);
    }
    await audit(ctx.user.id, ctx.user.name, "UPDATE", "system_settings", undefined, undefined, input);
    return { success: true };
  }),
  seed: financialManagerProcedure.mutation(async ({ ctx }) => {
    await seedDefaultData(ctx.user.id);
    await audit(ctx.user.id, ctx.user.name, "SEED", "system", undefined, undefined, {});
    return { success: true };
  }),
});

// ─────────────────────────────────────────────
// MAIN APP ROUTER
// ─────────────────────────────────────────────
export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  accounts: accountsRouter,
  journalEntries: journalEntriesRouter,
  employees: employeesRouter,
  advances: advancesRouter,
  custody: custodyRouter,
  payroll: payrollRouter,
  partners: partnersRouter,
  rentSettings: rentSettingsRouter,
  expenseCategories: expenseCategoriesRouter,
  notifications: notificationsRouter,
  auditLog: auditLogRouter,
  openingBalances: openingBalancesRouter,
  monthlyClosing: monthlyClosingRouter,
  users: usersRouter,
  settings: settingsRouter,
  cashier: cashierRouter,
});

export type AppRouter = typeof appRouter;

/**
 * REST API for external system integrations
 * Base path: /api/v1
 * Authentication: Bearer token (JWT) via Authorization header
 */
import express from "express";
import { getDb } from "./db";
import { journalEntries, journalEntryLines, accounts, employees, advances, custodies, payrollRecords } from "../drizzle/schema";
import { eq, and, gte, lte, desc } from "drizzle-orm";
import { ENV } from "./_core/env";
import { jwtVerify } from "jose";

const router = express.Router();

// ─── API Key Authentication Middleware ───────────────────────────────────────
async function authenticateApiKey(req: express.Request, res: express.Response, next: express.NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Unauthorized: Missing or invalid Authorization header" });
  }
  const token = authHeader.slice(7);
  // Simple API key check against environment variable
  const apiKey = process.env.EXTERNAL_API_KEY;
  if (apiKey && token === apiKey) {
    return next();
  }
  // Also accept JWT tokens
  try {
    const secret = new TextEncoder().encode(process.env.JWT_SECRET || "secret");
    await jwtVerify(token, secret);
    return next();
  } catch {
    return res.status(401).json({ error: "Unauthorized: Invalid token" });
  }
}

router.use(authenticateApiKey);

// ─── ACCOUNTS ────────────────────────────────────────────────────────────────
/**
 * @route GET /api/v1/accounts
 * @desc Get all chart of accounts
 */
router.get("/accounts", async (_req, res) => {
  try {
    const db = await getDb();
    if (!db) return res.status(503).json({ error: "Database unavailable" });
    const result = await db.select().from(accounts).where(eq(accounts.isActive, true));
    res.json({ data: result, count: result.length });
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

// ─── JOURNAL ENTRIES ─────────────────────────────────────────────────────────
/**
 * @route GET /api/v1/journal-entries
 * @query fiscalYear, fiscalMonth, fromDate, toDate, limit, offset
 */
router.get("/journal-entries", async (req, res) => {
  try {
    const db = await getDb();
    if (!db) return res.status(503).json({ error: "Database unavailable" });
    const { fiscalYear, fiscalMonth, fromDate, toDate, limit = "50", offset = "0" } = req.query as Record<string, string>;
    const conditions = [];
    if (fiscalYear) conditions.push(eq(journalEntries.fiscalYear, parseInt(fiscalYear)));
    if (fiscalMonth) conditions.push(eq(journalEntries.fiscalMonth, parseInt(fiscalMonth)));
    if (fromDate) conditions.push(gte(journalEntries.entryDate, new Date(fromDate)));
    if (toDate) conditions.push(lte(journalEntries.entryDate, new Date(toDate)));
    const entries = await db.select().from(journalEntries)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(journalEntries.entryDate))
      .limit(parseInt(limit))
      .offset(parseInt(offset));
    res.json({ data: entries, count: entries.length });
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

/**
 * @route GET /api/v1/journal-entries/:id
 */
router.get("/journal-entries/:id", async (req, res) => {
  try {
    const db = await getDb();
    if (!db) return res.status(503).json({ error: "Database unavailable" });
    const id = parseInt(req.params.id);
    const [entry] = await db.select().from(journalEntries).where(eq(journalEntries.id, id));
    if (!entry) return res.status(404).json({ error: "Journal entry not found" });
    const lines = await db.select().from(journalEntryLines).where(eq(journalEntryLines.journalEntryId, id));
    res.json({ data: { ...entry, lines } });
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

// ─── EMPLOYEES ───────────────────────────────────────────────────────────────
/**
 * @route GET /api/v1/employees
 */
router.get("/employees", async (_req, res) => {
  try {
    const db = await getDb();
    if (!db) return res.status(503).json({ error: "Database unavailable" });
    const result = await db.select().from(employees).where(eq(employees.isActive, true));
    res.json({ data: result, count: result.length });
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

/**
 * @route GET /api/v1/employees/:id
 */
router.get("/employees/:id", async (req, res) => {
  try {
    const db = await getDb();
    if (!db) return res.status(503).json({ error: "Database unavailable" });
    const id = parseInt(req.params.id);
    const [emp] = await db.select().from(employees).where(eq(employees.id, id));
    if (!emp) return res.status(404).json({ error: "Employee not found" });
    const empAdvances = await db.select().from(advances).where(eq(advances.employeeId, id));
    const empCustodies = await db.select().from(custodies).where(eq(custodies.employeeId, id));
    res.json({ data: { ...emp, advances: empAdvances, custodies: empCustodies } });
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

// ─── ADVANCES ────────────────────────────────────────────────────────────────
/**
 * @route GET /api/v1/advances
 * @query status (open|closed|partial)
 */
router.get("/advances", async (req, res) => {
  try {
    const db = await getDb();
    if (!db) return res.status(503).json({ error: "Database unavailable" });
    const { status } = req.query as Record<string, string>;
    const conditions = status ? [eq(advances.status, status as any)] : [];
    const result = await db.select().from(advances)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(advances.createdAt));
    res.json({ data: result, count: result.length });
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

// ─── CUSTODIES ───────────────────────────────────────────────────────────────
/**
 * @route GET /api/v1/custodies
 */
router.get("/custodies", async (_req, res) => {
  try {
    const db = await getDb();
    if (!db) return res.status(503).json({ error: "Database unavailable" });
    const result = await db.select().from(custodies).orderBy(desc(custodies.createdAt));
    res.json({ data: result, count: result.length });
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

// ─── PAYROLL ─────────────────────────────────────────────────────────────────
/**
 * @route GET /api/v1/payroll
 * @query fiscalYear, fiscalMonth
 */
router.get("/payroll", async (req, res) => {
  try {
    const db = await getDb();
    if (!db) return res.status(503).json({ error: "Database unavailable" });
    const { fiscalYear, fiscalMonth } = req.query as Record<string, string>;
    const conditions = [];
    if (fiscalYear) conditions.push(eq(payrollRecords.fiscalYear, parseInt(fiscalYear)));
    if (fiscalMonth) conditions.push(eq(payrollRecords.fiscalMonth, parseInt(fiscalMonth)));
    const result = await db.select().from(payrollRecords)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(payrollRecords.createdAt));
    res.json({ data: result, count: result.length });
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

// ─── API DOCUMENTATION ───────────────────────────────────────────────────────
router.get("/", (_req, res) => {
  res.json({
    name: "نظام المحاسبة - REST API",
    version: "1.0.0",
    description: "REST API for external system integration",
    authentication: "Bearer token via Authorization header",
    baseUrl: "/api/v1",
    endpoints: [
      { method: "GET", path: "/accounts", description: "Get all chart of accounts" },
      { method: "GET", path: "/journal-entries", description: "List journal entries", query: ["fiscalYear", "fiscalMonth", "fromDate", "toDate", "limit", "offset"] },
      { method: "GET", path: "/journal-entries/:id", description: "Get journal entry with lines" },
      { method: "GET", path: "/employees", description: "List active employees" },
      { method: "GET", path: "/employees/:id", description: "Get employee with advances and custodies" },
      { method: "GET", path: "/advances", description: "List advances", query: ["status"] },
      { method: "GET", path: "/custodies", description: "List custodies" },
      { method: "GET", path: "/payroll", description: "List payroll records", query: ["fiscalYear", "fiscalMonth"] },
    ]
  });
});

export default router;

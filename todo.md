# نظام محاسبي متكامل - TODO

## Phase 1: Database Schema & Infrastructure
- [x] Design and create complete database schema (accounts, journal entries, employees, etc.)
- [x] Create all Drizzle migrations and apply to DB
- [x] Set up role-based auth middleware (Financial Manager, Accountant, Cashier, Operations Manager)
- [x] Extend users table with accounting roles

## Phase 2: Chart of Accounts & Core Accounting
- [x] Chart of accounts CRUD (النقدية، الصندوق، العهدة، السلفيات، الموظفين، الإيرادات، المصروفات، رأس المال، الالتزامات، جاري الشركاء، إيجار المقر، إيجار السيارات، مصاريف الاتصال)
- [x] Sub-accounts support (detailed per employee for advances/custody)
- [x] Cost center for payroll (مركز تكلفة الرواتب)
- [x] Opening balances Excel template and import

## Phase 3: Journal Entry System (American Style)
- [x] Daily journal entry form (debit/credit, description, date, reference)
- [x] VAT prompt (15%) on every expense entry
- [x] Journal entries are immutable (no edit/delete after posting)
- [x] Auto journal entries for monthly rent amortization
- [x] Journal entry listing with filters (date, account, type)
- [x] Journal entry approval workflow for free-form expenses

## Phase 4: User Roles & Permissions
- [x] Financial Manager: full access
- [x] Accountant: employee reports, payroll, expenses, custody, advances
- [x] Cashier: simplified transaction posting interface only
- [x] Operations Manager: employee reports, payroll, expenses, custody, advances
- [x] Role-based route guards on frontend and backend
- [x] Cashier simplified UI (no accounting terminology shown)

## Phase 5: Employee Management
- [x] Employee CRUD (name, ID, department, basic salary, etc.)
- [x] Excel import for employee data
- [x] Detailed employee report (salary, deductions, commissions, advances, net paid)
- [x] Payroll journal entry (manual input as journal entry)
- [x] Advance management (create, track status: open/partial/closed)
- [x] Advance recovery: lump-sum or monthly installments
- [x] Custody (عهدة) management per employee
- [x] Advance due date alerts triggered when payroll entries are entered
- [x] Internal notifications for upcoming advance due dates

## Phase 6: Financial Reports
- [x] Detailed monthly trial balance (opening balance, movement, closing balance)
- [x] Income statement (monthly)
- [x] Balance sheet (monthly)
- [x] Cash flow statement - indirect method (monthly)
- [x] Expense analysis report (comparative across periods)
- [x] Employee & payroll report
- [x] Advances & custody status report per employee
- [x] Print support for all reports
- [x] PDF export for all reports
- [x] Excel export for all reports

## Phase 7: Monthly Closing & Automatic Entries
- [x] Monthly account closing (reset revenue/expense accounts, keep historical records)
- [x] Automatic monthly rent amortization journal entries
- [x] Monthly closing workflow with confirmation
- [x] Historical monthly balance records

## Phase 8: Partners Management
- [x] Three partners current accounts (جاري الشركاء)
- [x] Detailed partner account tracking (balance, withdrawals, capital additions)
- [x] Annual profit distribution (manual entry, equal 1/3 each)

## Phase 9: Free-form Expense Approval Workflow
- [x] Free-form expense categories require Financial Manager approval
- [x] Approval request workflow
- [x] Notification to Financial Manager for pending approvals

## Phase 10: Audit Log
- [x] Record every action (who, when, what)
- [x] Audit log viewable by Financial Manager only
- [x] Audit log filtering and search

## Phase 11: REST API
- [x] API authentication (API key)
- [x] Journal entries API endpoints
- [x] Accounts API endpoints
- [x] Reports API endpoints
- [x] API documentation

## Phase 12: Backup & Data Management
- [x] Automatic backup system
- [x] Excel data import (employees, opening balances)
- [x] Excel template generation for opening balances

## Phase 13: UI/UX & Bilingual Support
- [x] Arabic-first UI with English toggle
- [x] Green color scheme (all shades)
- [x] Professional financial dashboard
- [x] Cashier simplified interface
- [x] RTL layout support
- [x] Print stylesheets for reports

## Phase 14: User Manual
- [x] Comprehensive bilingual user manual (Arabic/English)
- [x] Role-specific usage guides

## Phase 15: Testing & Delivery
- [x] Vitest unit tests for core accounting logic (18/18 passing)
- [x] Final checkpoint and delivery

## Phase 16: Branding & Company Data
- [x] Upload IHC official logo to all pages
- [x] Professional login page with IHC branding
- [x] Remove "Made with Manus" branding
- [x] Insert official company data (IHC - Reg: 7053364357, VAT: 7052224040)
- [x] Insert partners from contract (Oracore 66.67%, Saad Al-Qahtani 33.33%)
- [x] Fix role-based access control (admin bypass + accountingRole preservation)

## Phase 17: Cashier Balance Page & User Management Fix
- [x] Add cashier balance summary page (total received, total spent, net balance with details)
- [x] Fix user management - invite system for adding new users with accounting roles
- [x] Create JoinPage for accepting invites and auto-assigning roles
- [x] Add acceptInvite, createInvite, listInvites, deleteInvite procedures
- [x] Register cashierRouter in appRouter (cashier.summary endpoint)
- [x] 18/18 tests passing, 0 TypeScript errors

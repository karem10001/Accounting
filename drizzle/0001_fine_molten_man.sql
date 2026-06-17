CREATE TABLE `accounts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`code` varchar(20) NOT NULL,
	`nameAr` varchar(200) NOT NULL,
	`nameEn` varchar(200) NOT NULL,
	`type` enum('asset','liability','equity','revenue','expense') NOT NULL,
	`subType` varchar(50),
	`parentId` int,
	`isActive` boolean NOT NULL DEFAULT true,
	`isSystem` boolean NOT NULL DEFAULT false,
	`normalBalance` enum('debit','credit') NOT NULL,
	`description` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `accounts_id` PRIMARY KEY(`id`),
	CONSTRAINT `accounts_code_unique` UNIQUE(`code`)
);
--> statement-breakpoint
CREATE TABLE `advance_payments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`advanceId` int NOT NULL,
	`paymentDate` date NOT NULL,
	`amount` decimal(12,2) NOT NULL,
	`payrollRecordId` int,
	`journalEntryId` int,
	`notes` text,
	`createdBy` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `advance_payments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `advances` (
	`id` int AUTO_INCREMENT NOT NULL,
	`employeeId` int NOT NULL,
	`amount` decimal(12,2) NOT NULL,
	`remainingAmount` decimal(12,2) NOT NULL,
	`issueDate` date NOT NULL,
	`dueDate` date NOT NULL,
	`recoveryType` enum('lump_sum','installments') NOT NULL,
	`installmentAmount` decimal(12,2),
	`installmentMonths` int,
	`status` enum('open','partial','closed') NOT NULL DEFAULT 'open',
	`journalEntryId` int,
	`notes` text,
	`createdBy` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `advances_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `api_keys` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(200) NOT NULL,
	`keyHash` varchar(64) NOT NULL,
	`keyPrefix` varchar(10) NOT NULL,
	`permissions` json,
	`isActive` boolean NOT NULL DEFAULT true,
	`lastUsedAt` timestamp,
	`expiresAt` timestamp,
	`createdBy` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `api_keys_id` PRIMARY KEY(`id`),
	CONSTRAINT `api_keys_keyHash_unique` UNIQUE(`keyHash`)
);
--> statement-breakpoint
CREATE TABLE `audit_logs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`userName` varchar(200),
	`action` varchar(100) NOT NULL,
	`entity` varchar(100) NOT NULL,
	`entityId` int,
	`oldValues` json,
	`newValues` json,
	`ipAddress` varchar(45),
	`userAgent` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `audit_logs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `custodies` (
	`id` int AUTO_INCREMENT NOT NULL,
	`employeeId` int NOT NULL,
	`descriptionAr` text NOT NULL,
	`descriptionEn` text,
	`amount` decimal(12,2) NOT NULL,
	`remainingAmount` decimal(12,2) NOT NULL,
	`issueDate` date NOT NULL,
	`dueDate` date,
	`status` enum('open','partial','closed') NOT NULL DEFAULT 'open',
	`journalEntryId` int,
	`notes` text,
	`createdBy` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `custodies_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `custody_returns` (
	`id` int AUTO_INCREMENT NOT NULL,
	`custodyId` int NOT NULL,
	`returnDate` date NOT NULL,
	`amount` decimal(12,2) NOT NULL,
	`journalEntryId` int,
	`notes` text,
	`createdBy` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `custody_returns_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `employees` (
	`id` int AUTO_INCREMENT NOT NULL,
	`employeeNumber` varchar(20) NOT NULL,
	`nameAr` varchar(200) NOT NULL,
	`nameEn` varchar(200),
	`nationalId` varchar(20),
	`department` varchar(100),
	`position` varchar(100),
	`basicSalary` decimal(12,2) NOT NULL,
	`hireDate` date,
	`terminationDate` date,
	`isActive` boolean NOT NULL DEFAULT true,
	`phone` varchar(20),
	`email` varchar(200),
	`bankAccount` varchar(50),
	`notes` text,
	`createdBy` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `employees_id` PRIMARY KEY(`id`),
	CONSTRAINT `employees_employeeNumber_unique` UNIQUE(`employeeNumber`)
);
--> statement-breakpoint
CREATE TABLE `expense_categories` (
	`id` int AUTO_INCREMENT NOT NULL,
	`nameAr` varchar(200) NOT NULL,
	`nameEn` varchar(200) NOT NULL,
	`accountId` int,
	`isSystem` boolean NOT NULL DEFAULT false,
	`isApproved` boolean NOT NULL DEFAULT false,
	`approvedBy` int,
	`approvedAt` timestamp,
	`requestedBy` int,
	`status` enum('pending','approved','rejected') NOT NULL DEFAULT 'pending',
	`isActive` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `expense_categories_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `journal_entries` (
	`id` int AUTO_INCREMENT NOT NULL,
	`entryNumber` varchar(30) NOT NULL,
	`entryDate` date NOT NULL,
	`descriptionAr` text NOT NULL,
	`descriptionEn` text,
	`type` enum('manual','auto_rent','payroll','advance','custody','closing','opening','distribution') NOT NULL DEFAULT 'manual',
	`status` enum('draft','posted','pending_approval') NOT NULL DEFAULT 'posted',
	`reference` varchar(100),
	`costCenter` varchar(50),
	`fiscalYear` int NOT NULL,
	`fiscalMonth` int NOT NULL,
	`totalDebit` decimal(15,2) NOT NULL DEFAULT '0.00',
	`totalCredit` decimal(15,2) NOT NULL DEFAULT '0.00',
	`createdBy` int NOT NULL,
	`approvedBy` int,
	`approvedAt` timestamp,
	`notes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `journal_entries_id` PRIMARY KEY(`id`),
	CONSTRAINT `journal_entries_entryNumber_unique` UNIQUE(`entryNumber`)
);
--> statement-breakpoint
CREATE TABLE `journal_entry_lines` (
	`id` int AUTO_INCREMENT NOT NULL,
	`journalEntryId` int NOT NULL,
	`accountId` int NOT NULL,
	`descriptionAr` text,
	`descriptionEn` text,
	`debitAmount` decimal(15,2) NOT NULL DEFAULT '0.00',
	`creditAmount` decimal(15,2) NOT NULL DEFAULT '0.00',
	`hasVat` boolean NOT NULL DEFAULT false,
	`vatAmount` decimal(15,2) NOT NULL DEFAULT '0.00',
	`vatRate` decimal(5,2) DEFAULT '15.00',
	`lineOrder` int NOT NULL DEFAULT 0,
	`employeeId` int,
	`partnerId` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `journal_entry_lines_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `monthly_account_balances` (
	`id` int AUTO_INCREMENT NOT NULL,
	`accountId` int NOT NULL,
	`fiscalYear` int NOT NULL,
	`fiscalMonth` int NOT NULL,
	`openingDebit` decimal(15,2) NOT NULL DEFAULT '0.00',
	`openingCredit` decimal(15,2) NOT NULL DEFAULT '0.00',
	`periodDebit` decimal(15,2) NOT NULL DEFAULT '0.00',
	`periodCredit` decimal(15,2) NOT NULL DEFAULT '0.00',
	`closingDebit` decimal(15,2) NOT NULL DEFAULT '0.00',
	`closingCredit` decimal(15,2) NOT NULL DEFAULT '0.00',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `monthly_account_balances_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `monthly_closings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`fiscalYear` int NOT NULL,
	`fiscalMonth` int NOT NULL,
	`closedAt` timestamp NOT NULL DEFAULT (now()),
	`closedBy` int NOT NULL,
	`totalRevenue` decimal(15,2) NOT NULL DEFAULT '0.00',
	`totalExpenses` decimal(15,2) NOT NULL DEFAULT '0.00',
	`netIncome` decimal(15,2) NOT NULL DEFAULT '0.00',
	`journalEntryId` int,
	`notes` text,
	CONSTRAINT `monthly_closings_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `notifications` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`titleAr` varchar(300) NOT NULL,
	`titleEn` varchar(300),
	`messageAr` text NOT NULL,
	`messageEn` text,
	`type` enum('advance_due','custody_due','expense_approval','monthly_closing','system') NOT NULL,
	`isRead` boolean NOT NULL DEFAULT false,
	`relatedId` int,
	`relatedType` varchar(50),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `notifications_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `opening_balances` (
	`id` int AUTO_INCREMENT NOT NULL,
	`accountId` int NOT NULL,
	`fiscalYear` int NOT NULL,
	`debitAmount` decimal(15,2) NOT NULL DEFAULT '0.00',
	`creditAmount` decimal(15,2) NOT NULL DEFAULT '0.00',
	`createdBy` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `opening_balances_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `partners` (
	`id` int AUTO_INCREMENT NOT NULL,
	`nameAr` varchar(200) NOT NULL,
	`nameEn` varchar(200),
	`nationalId` varchar(20),
	`sharePercentage` decimal(5,2) NOT NULL DEFAULT '33.33',
	`accountId` int,
	`isActive` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `partners_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `payroll_records` (
	`id` int AUTO_INCREMENT NOT NULL,
	`employeeId` int NOT NULL,
	`fiscalYear` int NOT NULL,
	`fiscalMonth` int NOT NULL,
	`basicSalary` decimal(12,2) NOT NULL,
	`commissions` decimal(12,2) NOT NULL DEFAULT '0.00',
	`allowances` decimal(12,2) NOT NULL DEFAULT '0.00',
	`deductions` decimal(12,2) NOT NULL DEFAULT '0.00',
	`advanceDeduction` decimal(12,2) NOT NULL DEFAULT '0.00',
	`grossSalary` decimal(12,2) NOT NULL,
	`netSalary` decimal(12,2) NOT NULL,
	`journalEntryId` int,
	`notes` text,
	`createdBy` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `payroll_records_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `rent_settings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`nameAr` varchar(200) NOT NULL,
	`nameEn` varchar(200),
	`type` enum('premises','vehicle','other') NOT NULL,
	`monthlyAmount` decimal(12,2) NOT NULL,
	`debitAccountId` int NOT NULL,
	`creditAccountId` int NOT NULL,
	`isActive` boolean NOT NULL DEFAULT true,
	`startDate` date NOT NULL,
	`endDate` date,
	`createdBy` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `rent_settings_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `system_settings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`key` varchar(100) NOT NULL,
	`value` text,
	`updatedBy` int,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `system_settings_id` PRIMARY KEY(`id`),
	CONSTRAINT `system_settings_key_unique` UNIQUE(`key`)
);
--> statement-breakpoint
ALTER TABLE `users` ADD `accountingRole` enum('financial_manager','accountant','cashier','operations_manager');--> statement-breakpoint
ALTER TABLE `users` ADD `isActive` boolean DEFAULT true NOT NULL;
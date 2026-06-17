import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const url = process.env.DATABASE_URL;
if (!url) { console.error('No DATABASE_URL'); process.exit(1); }

const conn = await mysql.createConnection(url);

// Check system_settings columns
const [cols] = await conn.execute('SHOW COLUMNS FROM system_settings');
console.log('system_settings columns:', cols.map(c => c.Field));

// Check existing system_settings
const [existing] = await conn.execute('SELECT * FROM system_settings LIMIT 5');
console.log('Existing system_settings:', JSON.stringify(existing, null, 2));

// Insert/update company settings as key-value pairs
const settings = [
  ['company_name_ar', 'شركة إنتيليكشوال هارموني القابضة'],
  ['company_name_en', 'Intellectual Harmony Holding Co.'],
  ['company_registration', '7053364357'],
  ['company_vat', '7052224040'],
  ['company_address', 'الرياض، المملكة العربية السعودية'],
  ['company_type', 'شركة ذات مسؤولية محدودة - قابضة'],
  ['company_capital', '99000'],
  ['financial_year_start', '2025-01-01'],
  ['currency', 'SAR'],
];

for (const [key, value] of settings) {
  try {
    await conn.execute(
      'INSERT INTO system_settings (`key`, `value`) VALUES (?, ?) ON DUPLICATE KEY UPDATE `value` = ?',
      [key, value, value]
    );
    console.log(`✓ Set ${key} = ${value}`);
  } catch(e) {
    // Try different column names
    console.log(`  Error for ${key}: ${e.message}`);
  }
}

// Get partner account IDs
const [accounts] = await conn.execute("SELECT id, code FROM accounts WHERE code IN ('3001','3002','3003') LIMIT 3");
console.log('Partner accounts:', JSON.stringify(accounts));

// Insert partners
const partnerData = [
  { nameAr: 'شركة أوراكور', nameEn: 'Ora Core Company', nationalId: null, sharePercentage: '66.67' },
  { nameAr: 'سعد عبود عون القحطاني', nameEn: 'Saad Aboud Awn Al-Qahtani', nationalId: '7053158726', sharePercentage: '33.33' },
];

for (const p of partnerData) {
  try {
    await conn.execute(
      'INSERT INTO partners (nameAr, nameEn, nationalId, sharePercentage, isActive, createdAt, updatedAt) VALUES (?, ?, ?, ?, 1, NOW(), NOW())',
      [p.nameAr, p.nameEn, p.nationalId, p.sharePercentage]
    );
    console.log(`✓ Inserted partner: ${p.nameAr}`);
  } catch(e) {
    console.log(`  Partner error: ${e.message}`);
  }
}

// Verify
const [partners] = await conn.execute('SELECT * FROM partners');
console.log('Partners now:', JSON.stringify(partners, null, 2));

await conn.end();
console.log('Done!');

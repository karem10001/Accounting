import mysql from 'mysql2/promise';

const conn = await mysql.createConnection(process.env.DATABASE_URL);

const settings = [
  ['company_name_ar', 'شركة إنتيليكشوال هارموني القابضة'],
  ['company_name_en', 'Intellectual Harmony Holding Co.'],
  ['company_registration', '7053364357'],
  ['company_vat', '7052224040'],
  ['company_type', 'شركة ذات مسؤولية محدودة - قابضة'],
  ['company_capital', '99000'],
  ['company_address', 'الرياض، المملكة العربية السعودية'],
  ['currency', 'SAR'],
  ['financial_year_start', '2026-01-01'],
  ['seeded', 'true'],
];

for (const [key, value] of settings) {
  await conn.execute(
    'INSERT INTO system_settings (`key`, `value`, `updatedBy`) VALUES (?, ?, 1) ON DUPLICATE KEY UPDATE `value` = VALUES(`value`)',
    [key, value]
  );
}

// Check if partners already exist
const [existing] = await conn.execute('SELECT COUNT(*) as cnt FROM partners');
if (existing[0].cnt === 0) {
  await conn.execute(
    'INSERT INTO partners (`name`, `nameEn`, `sharePercentage`, `capitalAmount`, `notes`) VALUES (?, ?, ?, ?, ?)',
    ['شركة أوراكور', 'Oracore Company', '66.67', '66000', 'شريك مؤسس - 66 حصة']
  );
  await conn.execute(
    'INSERT INTO partners (`name`, `nameEn`, `sharePercentage`, `capitalAmount`, `notes`) VALUES (?, ?, ?, ?, ?)',
    ['سعد عبود عون القحطاني', 'Saad Aboud Awn Al-Qahtani', '33.33', '33000', 'شريك مؤسس - 33 حصة']
  );
  console.log('Partners inserted');
} else {
  console.log('Partners already exist:', existing[0].cnt);
}

console.log('Company data seeded successfully');
await conn.end();

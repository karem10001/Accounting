# توثيق واجهة برمجة التطبيقات (REST API)
# API Documentation

**Base URL:** `https://your-domain.com/api/v1`

---

## المصادقة / Authentication

All API endpoints require an API key passed in the `Authorization` header.

```
Authorization: Bearer YOUR_API_KEY
```

API keys are managed by the Financial Manager in the system settings.

---

## نقاط النهاية / Endpoints

### 1. الحسابات / Accounts

#### GET /api/v1/accounts
Returns all active accounts in the chart of accounts.

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "code": "1100",
      "nameAr": "النقدية",
      "nameEn": "Cash",
      "type": "asset",
      "subType": "cash",
      "normalBalance": "debit",
      "isActive": true
    }
  ]
}
```

---

### 2. القيود اليومية / Journal Entries

#### GET /api/v1/journal-entries
Returns journal entries with optional filters.

**Query Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| `year` | number | Fiscal year (default: current year) |
| `month` | number | Fiscal month (1-12) |
| `limit` | number | Max records (default: 50, max: 200) |
| `offset` | number | Pagination offset |

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "entryNumber": "JE-2026-001",
      "entryDate": "2026-01-15",
      "descriptionAr": "إيراد مبيعات",
      "descriptionEn": "Sales Revenue",
      "totalDebit": "5000.00",
      "totalCredit": "5000.00",
      "fiscalYear": 2026,
      "fiscalMonth": 1,
      "lines": [
        {
          "id": 1,
          "accountId": 1,
          "accountCode": "1100",
          "accountNameAr": "النقدية",
          "debitAmount": "5000.00",
          "creditAmount": "0.00",
          "hasVat": false
        }
      ]
    }
  ],
  "total": 250,
  "limit": 50,
  "offset": 0
}
```

#### POST /api/v1/journal-entries
Creates a new journal entry.

**Request Body:**
```json
{
  "entryDate": "2026-01-15",
  "descriptionAr": "إيراد مبيعات",
  "descriptionEn": "Sales Revenue",
  "fiscalYear": 2026,
  "fiscalMonth": 1,
  "lines": [
    {
      "accountId": 1,
      "debitAmount": 5000,
      "creditAmount": 0,
      "descriptionAr": "نقدية",
      "hasVat": false
    },
    {
      "accountId": 15,
      "debitAmount": 0,
      "creditAmount": 5000,
      "descriptionAr": "إيرادات",
      "hasVat": false
    }
  ]
}
```

**Validation Rules:**
- Total debits must equal total credits
- Minimum 2 lines per entry
- Entry date must be in an open fiscal period

---

### 3. ميزان المراجعة / Trial Balance

#### GET /api/v1/reports/trial-balance
Returns the detailed monthly trial balance.

**Query Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| `year` | number | Fiscal year (required) |
| `month` | number | Fiscal month 1-12 (required) |

**Response:**
```json
{
  "success": true,
  "data": {
    "year": 2026,
    "month": 1,
    "accounts": [
      {
        "accountId": 1,
        "accountCode": "1100",
        "accountNameAr": "النقدية",
        "openingBalance": "10000.00",
        "totalDebit": "5000.00",
        "totalCredit": "2000.00",
        "closingBalance": "13000.00",
        "normalBalance": "debit"
      }
    ],
    "totals": {
      "openingDebit": "50000.00",
      "openingCredit": "50000.00",
      "totalDebit": "25000.00",
      "totalCredit": "25000.00",
      "closingDebit": "75000.00",
      "closingCredit": "75000.00"
    }
  }
}
```

---

### 4. قائمة الدخل / Income Statement

#### GET /api/v1/reports/income-statement
Returns the monthly income statement.

**Query Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| `year` | number | Fiscal year (required) |
| `month` | number | Fiscal month 1-12 (required) |

**Response:**
```json
{
  "success": true,
  "data": {
    "year": 2026,
    "month": 1,
    "revenues": [
      { "accountId": 15, "nameAr": "إيرادات المبيعات", "amount": "50000.00" }
    ],
    "expenses": [
      { "accountId": 20, "nameAr": "مصروفات الرواتب", "amount": "30000.00" }
    ],
    "totalRevenues": "50000.00",
    "totalExpenses": "30000.00",
    "netIncome": "20000.00"
  }
}
```

---

### 5. الموظفون / Employees

#### GET /api/v1/employees
Returns all active employees.

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "employeeNumber": "EMP-001",
      "nameAr": "أحمد محمد",
      "nameEn": "Ahmed Mohammed",
      "department": "المبيعات",
      "basicSalary": "5000.00",
      "isActive": true,
      "hireDate": "2024-01-01"
    }
  ]
}
```

---

### 6. السلفيات / Advances

#### GET /api/v1/advances
Returns all advances with optional status filter.

**Query Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| `status` | string | `open`, `partial`, `closed` |
| `employeeId` | number | Filter by employee |

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "employeeId": 1,
      "employeeNameAr": "أحمد محمد",
      "amount": "2000.00",
      "remainingAmount": "1000.00",
      "issueDate": "2026-01-01",
      "dueDate": "2026-03-01",
      "status": "partial",
      "recoveryType": "installments"
    }
  ]
}
```

---

## رموز الأخطاء / Error Codes

| Code | Description |
|------|-------------|
| `401` | Unauthorized - Invalid or missing API key |
| `403` | Forbidden - Insufficient permissions |
| `400` | Bad Request - Invalid input data |
| `404` | Not Found - Resource not found |
| `422` | Unprocessable Entity - Business rule violation (e.g., unbalanced journal entry) |
| `500` | Internal Server Error |

**Error Response Format:**
```json
{
  "success": false,
  "error": {
    "code": "UNBALANCED_ENTRY",
    "message": "Total debits must equal total credits",
    "messageAr": "يجب أن يتساوى إجمالي المدين مع إجمالي الدائن"
  }
}
```

---

## حدود الاستخدام / Rate Limits

- 100 requests per minute per API key
- 1000 requests per hour per API key

---

## نماذج التكامل / Integration Examples

### JavaScript / Node.js
```javascript
const response = await fetch('https://your-domain.com/api/v1/accounts', {
  headers: {
    'Authorization': 'Bearer YOUR_API_KEY',
    'Content-Type': 'application/json'
  }
});
const data = await response.json();
```

### Python
```python
import requests

headers = {
    'Authorization': 'Bearer YOUR_API_KEY',
    'Content-Type': 'application/json'
}

response = requests.get('https://your-domain.com/api/v1/accounts', headers=headers)
data = response.json()
```

### cURL
```bash
curl -X GET "https://your-domain.com/api/v1/accounts" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json"
```

---

## ملاحظات مهمة / Important Notes

1. **القيود غير قابلة للتعديل** / Journal entries are immutable once posted
2. **الفترات المغلقة** / Closed fiscal periods cannot accept new entries
3. **التوازن** / All journal entries must be balanced (debits = credits)
4. **الضريبة** / VAT (15%) is automatically calculated when `hasVat: true` on expense lines

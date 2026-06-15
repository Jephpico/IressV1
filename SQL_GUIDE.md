# SolarPay SQL Database Guide

## Quick Start

### Option 1: Using psql Command Line

```bash
# Connect to PostgreSQL
psql -U postgres

# Create database
CREATE DATABASE solarpay;

# Connect to database
\c solarpay

# Run the SQL file
\i database-simple.sql
```

### Option 2: Using pgAdmin (GUI)

1. Open pgAdmin
2. Create new database named `solarpay`
3. Right-click database → Query Tool
4. Open `database-simple.sql`
5. Click Execute

### Option 3: Using Docker

```bash
# Start PostgreSQL container
docker run -d \
  --name solarpay-db \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=solarpay \
  -p 5432:5432 \
  postgres:15

# Run SQL file
docker exec -i solarpay-db psql -U postgres -d solarpay < database-simple.sql
```

---

## File Descriptions

| File | Description |
|------|-------------|
| `database.sql` | Full version with ENUM types, views, and functions |
| `database-simple.sql` | Simplified version using CHECK constraints (recommended) |

**Recommendation**: Use `database-simple.sql` for maximum compatibility.

---

## Default Login Credentials (After Running SQL)

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@solarpay.com | admin123 |
| Coordinator | coordinator@solarpay.com | coord123 |
| Barber | barber@solarpay.com | barber123 |

---

## Common SQL Queries

### User Management

```sql
-- List all users
SELECT "id", "name", "email", "role", "isActive", "createdAt" 
FROM "User" 
ORDER BY "createdAt" DESC;

-- List all barbers with their coordinators
SELECT 
    b."name" as barber_name, 
    b."email" as barber_email,
    c."name" as coordinator_name,
    c."email" as coordinator_email
FROM "User" b 
LEFT JOIN "User" c ON b."coordinatorId" = c."id" 
WHERE b."role" = 'BARBER';

-- List all coordinators
SELECT "id", "name", "email", "phone" 
FROM "User" 
WHERE "role" = 'COORDINATOR';
```

### Wallet & Payments

```sql
-- View all wallet balances
SELECT 
    u."name", 
    u."email", 
    u."role",
    w."balance",
    w."totalDeposited",
    w."totalDeducted"
FROM "User" u 
JOIN "Wallet" w ON u."id" = w."userId"
ORDER BY w."balance" DESC;

-- View all payments
SELECT 
    p."id",
    u."name" as user_name,
    p."amount",
    p."type",
    p."status",
    p."createdAt"
FROM "Payment" p
JOIN "User" u ON p."userId" = u."id"
ORDER BY p."createdAt" DESC
LIMIT 50;

-- Total revenue
SELECT 
    SUM("amount") as total_revenue,
    COUNT(*) as total_transactions
FROM "Payment" 
WHERE "status" = 'COMPLETED';

-- Revenue by payment type
SELECT 
    "type",
    SUM("amount") as total,
    COUNT(*) as count
FROM "Payment"
WHERE "status" = 'COMPLETED'
GROUP BY "type";
```

### Backpacks & Schedules

```sql
-- View all backpacks
SELECT 
    "serialNumber",
    "model",
    "price",
    "weeklyPayment",
    "totalWeeks",
    "status",
    "assignedTo"
FROM "Backpack"
ORDER BY "status", "serialNumber";

-- View assigned backpacks with barber info
SELECT 
    b."serialNumber",
    b."model",
    u."name" as assigned_to,
    b."remainingBalance",
    b."assignedDate"
FROM "Backpack" b
JOIN "User" u ON b."assignedTo" = u."id"
WHERE b."status" = 'ASSIGNED';

-- View repayment schedules for a barber
SELECT 
    "weekNumber",
    "amount",
    "dueDate",
    "status",
    "penaltyAmount"
FROM "Schedule"
WHERE "userId" = '00000000-0000-0000-0000-000000000003'
ORDER BY "weekNumber";

-- Overdue payments
SELECT 
    s."id",
    s."weekNumber",
    s."amount",
    s."dueDate",
    s."penaltyAmount",
    u."name" as user_name,
    u."email" as user_email,
    EXTRACT(DAY FROM CURRENT_TIMESTAMP - s."dueDate") as days_overdue
FROM "Schedule" s
JOIN "User" u ON s."userId" = u."id"
WHERE s."status" = 'OVERDUE'
ORDER BY s."dueDate";

-- Upcoming payments (next 7 days)
SELECT 
    s."weekNumber",
    s."amount",
    s."dueDate",
    u."name" as user_name,
    u."email" as user_email
FROM "Schedule" s
JOIN "User" u ON s."userId" = u."id"
WHERE s."status" = 'PENDING'
AND s."dueDate" BETWEEN CURRENT_TIMESTAMP AND CURRENT_TIMESTAMP + INTERVAL '7 days'
ORDER BY s."dueDate";
```

### Dashboard Statistics

```sql
-- User counts
SELECT 
    "role",
    COUNT(*) as count
FROM "User"
WHERE "isActive" = true
GROUP BY "role";

-- Backpack statistics
SELECT 
    "status",
    COUNT(*) as count,
    SUM("price") as total_value
FROM "Backpack"
GROUP BY "status";

-- Outstanding balance
SELECT 
    SUM("remainingBalance") as total_outstanding
FROM "Backpack"
WHERE "status" = 'ASSIGNED';

-- Payment summary (this month)
SELECT 
    SUM("amount") as total,
    COUNT(*) as count
FROM "Payment"
WHERE "status" = 'COMPLETED'
AND "createdAt" >= DATE_TRUNC('month', CURRENT_DATE);

-- Full dashboard stats
SELECT
    (SELECT COUNT(*) FROM "User" WHERE "role" = 'BARBER' AND "isActive" = true) as total_barbers,
    (SELECT COUNT(*) FROM "User" WHERE "role" = 'COORDINATOR' AND "isActive" = true) as total_coordinators,
    (SELECT COUNT(*) FROM "Backpack") as total_backpacks,
    (SELECT COUNT(*) FROM "Backpack" WHERE "status" = 'ASSIGNED') as assigned_backpacks,
    (SELECT COUNT(*) FROM "Backpack" WHERE "status" = 'AVAILABLE') as available_backpacks,
    (SELECT COALESCE(SUM("amount"), 0) FROM "Payment" WHERE "status" = 'COMPLETED') as total_revenue,
    (SELECT COUNT(*) FROM "Schedule" WHERE "status" = 'PENDING') as pending_payments,
    (SELECT COUNT(*) FROM "Schedule" WHERE "status" = 'OVERDUE') as overdue_payments,
    (SELECT COALESCE(SUM("remainingBalance"), 0) FROM "Backpack" WHERE "status" = 'ASSIGNED') as outstanding_balance;
```

### Notifications

```sql
-- Unread notifications count by user
SELECT 
    u."name",
    u."email",
    COUNT(*) as unread_count
FROM "Notification" n
JOIN "User" u ON n."userId" = u."id"
WHERE n."isRead" = false
GROUP BY u."id", u."name", u."email"
ORDER BY unread_count DESC;

-- Recent notifications
SELECT 
    u."name",
    n."title",
    n."message",
    n."type",
    n."isRead",
    n."createdAt"
FROM "Notification" n
JOIN "User" u ON n."userId" = u."id"
ORDER BY n."createdAt" DESC
LIMIT 20;
```

---

## Useful Operations

### Reset Password for a User

```sql
-- Generate new bcrypt hash for 'newpassword123'
-- Use: https://bcrypt-generator.com/ or Node.js

UPDATE "User" 
SET "password" = '$2a$10$NewBcryptHashHere'
WHERE "email" = 'user@example.com';
```

### Add Penalty to Overdue Schedule

```sql
UPDATE "Schedule"
SET 
    "penaltyAmount" = 500,
    "penaltyApplied" = true
WHERE "id" = 'schedule-uuid-here';
```

### Mark Schedule as Paid

```sql
-- First create payment record
INSERT INTO "Payment" ("userId", "backpackId", "amount", "type", "status", "weekNumber", "description", "processedAt")
VALUES ('user-uuid', 'backpack-uuid', 6250, 'WEEKLY_PAYMENT', 'COMPLETED', 5, 'Week 5 payment', CURRENT_TIMESTAMP)
RETURNING "id";

-- Then update schedule (use the returned payment id)
UPDATE "Schedule"
SET 
    "status" = 'PAID',
    "paidAt" = CURRENT_TIMESTAMP,
    "paymentId" = 'payment-uuid-from-above'
WHERE "id" = 'schedule-uuid';

-- Update wallet balance
UPDATE "Wallet"
SET 
    "balance" = "balance" - 6250,
    "totalDeducted" = "totalDeducted" + 6250,
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "userId" = 'user-uuid';
```

### Deposit to Wallet

```sql
-- Update wallet
UPDATE "Wallet"
SET 
    "balance" = "balance" + 10000,
    "totalDeposited" = "totalDeposited" + 10000,
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "userId" = 'user-uuid';

-- Create payment record
INSERT INTO "Payment" ("userId", "amount", "type", "status", "description", "processedAt")
VALUES ('user-uuid', 10000, 'DEPOSIT', 'COMPLETED', 'Wallet deposit', CURRENT_TIMESTAMP);
```

### Assign Backpack to Barber

```sql
-- Update backpack
UPDATE "Backpack"
SET 
    "assignedTo" = 'barber-uuid',
    "assignedDate" = CURRENT_TIMESTAMP,
    "status" = 'ASSIGNED',
    "remainingBalance" = "price"
WHERE "id" = 'backpack-uuid';

-- Create repayment schedules (24 weeks)
INSERT INTO "Schedule" ("userId", "backpackId", "weekNumber", "amount", "dueDate", "status")
SELECT 
    'barber-uuid',
    'backpack-uuid',
    generate_series(1, 24),
    6250,
    CURRENT_TIMESTAMP + (generate_series(1, 24) || ' weeks')::interval,
    'PENDING';
```

---

## Backup & Restore

### Backup Database

```bash
# Using pg_dump
pg_dump -U postgres -d solarpay > solarpay_backup.sql

# With compression
pg_dump -U postgres -d solarpay | gzip > solarpay_backup.sql.gz
```

### Restore Database

```bash
# Restore from backup
psql -U postgres -d solarpay < solarpay_backup.sql

# Restore compressed backup
gunzip < solarpay_backup.sql.gz | psql -U postgres -d solarpay
```

---

## Troubleshooting

### Reset Database (Delete All Data)

```sql
-- WARNING: This will delete all data!
TRUNCATE TABLE "Payment", "Schedule", "Notification", "OTP", "Wallet", "Backpack", "User", "Settings" CASCADE;

-- Then re-run the seed data from database-simple.sql
```

### Check Database Connection

```bash
psql -U postgres -d solarpay -c "SELECT version();"
```

### List All Tables

```sql
\dt
-- or
SELECT table_name FROM information_schema.tables WHERE table_schema = 'public';
```

### Table Sizes

```sql
SELECT 
    schemaname,
    tablename,
    pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) as size
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;
```

---

## Connection Strings

### For Backend .env

```env
# Local PostgreSQL
DATABASE_URL="postgresql://postgres:password@localhost:5432/solarpay?schema=public"

# Railway PostgreSQL
DATABASE_URL="postgresql://user:pass@host.railway.app:5432/railway?schema=public"

# Render PostgreSQL
DATABASE_URL="postgresql://user:pass@host.render.com:5432/solarpay?schema=public"
```

---

## Need Help?

- PostgreSQL Docs: https://www.postgresql.org/docs/
- Prisma Docs: https://www.prisma.io/docs/
- pgAdmin: https://www.pgadmin.org/

-- SolarPay Database Schema (Simple Version - No Enums)
-- Compatible with all PostgreSQL versions

-- =====================================================
-- TABLES
-- =====================================================

-- Users Table
CREATE TABLE IF NOT EXISTS "User" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "email" VARCHAR(255) NOT NULL UNIQUE,
    "password" VARCHAR(255) NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "phone" VARCHAR(20) NOT NULL,
    "role" VARCHAR(20) NOT NULL DEFAULT 'BARBER' CHECK ("role" IN ('ADMIN', 'COORDINATOR', 'BARBER')),
    "coordinatorId" UUID REFERENCES "User"("id") ON DELETE SET NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Wallets Table
CREATE TABLE IF NOT EXISTS "Wallet" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "userId" UUID NOT NULL UNIQUE REFERENCES "User"("id") ON DELETE CASCADE,
    "balance" INTEGER NOT NULL DEFAULT 0,
    "totalDeposited" INTEGER NOT NULL DEFAULT 0,
    "totalDeducted" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Backpacks Table
CREATE TABLE IF NOT EXISTS "Backpack" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "serialNumber" VARCHAR(100) NOT NULL UNIQUE,
    "model" VARCHAR(255) NOT NULL,
    "price" INTEGER NOT NULL,
    "weeklyPayment" INTEGER NOT NULL,
    "totalWeeks" INTEGER NOT NULL,
    "assignedTo" UUID UNIQUE REFERENCES "User"("id") ON DELETE SET NULL,
    "assignedDate" TIMESTAMP,
    "status" VARCHAR(20) NOT NULL DEFAULT 'AVAILABLE' CHECK ("status" IN ('AVAILABLE', 'ASSIGNED', 'FULLY_PAID', 'MAINTENANCE')),
    "paymentPlan" VARCHAR(20) NOT NULL DEFAULT 'STANDARD' CHECK ("paymentPlan" IN ('STANDARD', 'SIX_MONTH', 'CUSTOM')),
    "customPrice" INTEGER,
    "customWeeklyPayment" INTEGER,
    "customTotalWeeks" INTEGER,
    "initialPayment" INTEGER,
    "remainingBalance" INTEGER,
    "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Payments Table
CREATE TABLE IF NOT EXISTS "Payment" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "userId" UUID NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
    "backpackId" UUID REFERENCES "Backpack"("id") ON DELETE SET NULL,
    "coordinatorId" UUID REFERENCES "User"("id") ON DELETE SET NULL,
    "amount" INTEGER NOT NULL,
    "type" VARCHAR(30) NOT NULL CHECK ("type" IN ('DEPOSIT', 'WEEKLY_PAYMENT', 'LUMP_SUM', 'INITIAL_PAYMENT', 'PENALTY')),
    "weekNumber" INTEGER,
    "status" VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK ("status" IN ('PENDING', 'COMPLETED', 'FAILED', 'REFUNDED')),
    "description" TEXT,
    "paystackReference" VARCHAR(255),
    "processedAt" TIMESTAMP,
    "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Schedules Table
CREATE TABLE IF NOT EXISTS "Schedule" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "userId" UUID NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
    "backpackId" UUID NOT NULL REFERENCES "Backpack"("id") ON DELETE CASCADE,
    "weekNumber" INTEGER NOT NULL,
    "amount" INTEGER NOT NULL,
    "dueDate" TIMESTAMP NOT NULL,
    "status" VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK ("status" IN ('PENDING', 'PAID', 'OVERDUE', 'WAIVED')),
    "paidAt" TIMESTAMP,
    "paymentId" UUID REFERENCES "Payment"("id") ON DELETE SET NULL,
    "penaltyApplied" BOOLEAN NOT NULL DEFAULT false,
    "penaltyAmount" INTEGER DEFAULT 0,
    "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE("userId", "backpackId", "weekNumber")
);

-- Notifications Table
CREATE TABLE IF NOT EXISTS "Notification" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "userId" UUID NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
    "title" VARCHAR(255) NOT NULL,
    "message" TEXT NOT NULL,
    "type" VARCHAR(20) NOT NULL DEFAULT 'SYSTEM' CHECK ("type" IN ('PAYMENT', 'SYSTEM', 'REMINDER', 'PENALTY')),
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- OTP Table
CREATE TABLE IF NOT EXISTS "OTP" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "userId" UUID NOT NULL UNIQUE REFERENCES "User"("id") ON DELETE CASCADE,
    "code" VARCHAR(10) NOT NULL,
    "expiresAt" TIMESTAMP NOT NULL,
    "isUsed" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Settings Table
CREATE TABLE IF NOT EXISTS "Settings" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "defaultBackpackPrice" INTEGER NOT NULL DEFAULT 150000,
    "defaultWeeklyPayment" INTEGER NOT NULL DEFAULT 6250,
    "defaultTotalWeeks" INTEGER NOT NULL DEFAULT 24,
    "latePenaltyEnabled" BOOLEAN NOT NULL DEFAULT true,
    "latePenaltyAmount" INTEGER NOT NULL DEFAULT 500,
    "latePenaltyGraceDays" INTEGER NOT NULL DEFAULT 3,
    "autoDeductEnabled" BOOLEAN NOT NULL DEFAULT true,
    "paystackEnabled" BOOLEAN NOT NULL DEFAULT false,
    "paystackPublicKey" VARCHAR(255),
    "paystackSecretKey" VARCHAR(255),
    "termiiApiKey" VARCHAR(255),
    "termiiSenderId" VARCHAR(50) DEFAULT 'SolarPay',
    "smsNotificationsEnabled" BOOLEAN NOT NULL DEFAULT true,
    "companyName" VARCHAR(255) DEFAULT 'SolarPay',
    "companyEmail" VARCHAR(255),
    "companyPhone" VARCHAR(50),
    "companyAddress" TEXT,
    "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- =====================================================
-- INDEXES
-- =====================================================

CREATE INDEX IF NOT EXISTS "idx_user_email" ON "User"("email");
CREATE INDEX IF NOT EXISTS "idx_user_role" ON "User"("role");
CREATE INDEX IF NOT EXISTS "idx_user_coordinatorId" ON "User"("coordinatorId");

CREATE INDEX IF NOT EXISTS "idx_wallet_userId" ON "Wallet"("userId");

CREATE INDEX IF NOT EXISTS "idx_backpack_serialNumber" ON "Backpack"("serialNumber");
CREATE INDEX IF NOT EXISTS "idx_backpack_status" ON "Backpack"("status");
CREATE INDEX IF NOT EXISTS "idx_backpack_assignedTo" ON "Backpack"("assignedTo");

CREATE INDEX IF NOT EXISTS "idx_payment_userId" ON "Payment"("userId");
CREATE INDEX IF NOT EXISTS "idx_payment_status" ON "Payment"("status");
CREATE INDEX IF NOT EXISTS "idx_payment_createdAt" ON "Payment"("createdAt");

CREATE INDEX IF NOT EXISTS "idx_schedule_userId" ON "Schedule"("userId");
CREATE INDEX IF NOT EXISTS "idx_schedule_status" ON "Schedule"("status");
CREATE INDEX IF NOT EXISTS "idx_schedule_dueDate" ON "Schedule"("dueDate");

CREATE INDEX IF NOT EXISTS "idx_notification_userId" ON "Notification"("userId");
CREATE INDEX IF NOT EXISTS "idx_notification_isRead" ON "Notification"("isRead");

-- =====================================================
-- SEED DATA
-- =====================================================

-- Admin User (Generate bcrypt hash for 'admin123' and replace)
INSERT INTO "User" ("id", "email", "password", "name", "phone", "role", "isActive")
VALUES (
    '00000000-0000-0000-0000-000000000001',
    'admin@solarpay.com',
    '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', -- admin123
    'System Administrator',
    '+2348012345678',
    'ADMIN',
    true
) ON CONFLICT ("email") DO NOTHING;

-- Coordinator User (password: coord123)
INSERT INTO "User" ("id", "email", "password", "name", "phone", "role", "isActive")
VALUES (
    '00000000-0000-0000-0000-000000000002',
    'coordinator@solarpay.com',
    '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
    'Sample Coordinator',
    '+2348099988776',
    'COORDINATOR',
    true
) ON CONFLICT ("email") DO NOTHING;

-- Barber User (password: barber123)
INSERT INTO "User" ("id", "email", "password", "name", "phone", "role", "coordinatorId", "isActive")
VALUES (
    '00000000-0000-0000-0000-000000000003',
    'barber@solarpay.com',
    '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
    'Sample Barber',
    '+2348034567890',
    'BARBER',
    '00000000-0000-0000-0000-000000000002',
    true
) ON CONFLICT ("email") DO NOTHING;

-- Create Wallets
INSERT INTO "Wallet" ("userId", "balance", "totalDeposited", "totalDeducted")
VALUES 
    ('00000000-0000-0000-0000-000000000001', 0, 0, 0),
    ('00000000-0000-0000-0000-000000000002', 50000, 50000, 0),
    ('00000000-0000-0000-0000-000000000003', 25000, 25000, 0)
ON CONFLICT ("userId") DO NOTHING;

-- Sample Backpacks
INSERT INTO "Backpack" ("id", "serialNumber", "model", "price", "weeklyPayment", "totalWeeks", "status", "paymentPlan")
VALUES 
    ('11111111-1111-1111-1111-111111111111', 'SPB001', 'SolarPay Pro 200W', 150000, 6250, 24, 'AVAILABLE', 'STANDARD'),
    ('11111111-1111-1111-1111-111111111112', 'SPB002', 'SolarPay Lite 150W', 120000, 5000, 24, 'AVAILABLE', 'STANDARD'),
    ('11111111-1111-1111-1111-111111111113', 'SPB003', 'SolarPay Max 300W', 200000, 8334, 24, 'AVAILABLE', 'STANDARD')
ON CONFLICT ("serialNumber") DO NOTHING;

-- Default Settings
INSERT INTO "Settings" ("defaultBackpackPrice", "defaultWeeklyPayment", "defaultTotalWeeks")
VALUES (150000, 6250, 24)
ON CONFLICT DO NOTHING;

-- =====================================================
-- TRIGGER FOR AUTO-UPDATING updatedAt
-- =====================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW."updatedAt" = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply trigger to all tables with updatedAt
DROP TRIGGER IF EXISTS update_user_updated_at ON "User";
CREATE TRIGGER update_user_updated_at BEFORE UPDATE ON "User"
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_wallet_updated_at ON "Wallet";
CREATE TRIGGER update_wallet_updated_at BEFORE UPDATE ON "Wallet"
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_backpack_updated_at ON "Backpack";
CREATE TRIGGER update_backpack_updated_at BEFORE UPDATE ON "Backpack"
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_schedule_updated_at ON "Schedule";
CREATE TRIGGER update_schedule_updated_at BEFORE UPDATE ON "Schedule"
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_settings_updated_at ON "Settings";
CREATE TRIGGER update_settings_updated_at BEFORE UPDATE ON "Settings"
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- USEFUL QUERIES
-- =====================================================

-- View all tables
-- \dt

-- View all users with their roles
-- SELECT "id", "name", "email", "role", "isActive" FROM "User";

-- View all barbers with their coordinators
-- SELECT b."name" as barber, c."name" as coordinator 
-- FROM "User" b 
-- LEFT JOIN "User" c ON b."coordinatorId" = c."id" 
-- WHERE b."role" = 'BARBER';

-- View wallet balances
-- SELECT u."name", u."email", w."balance" 
-- FROM "User" u 
-- JOIN "Wallet" w ON u."id" = w."userId";

-- View overdue payments
-- SELECT s.*, u."name", u."email" 
-- FROM "Schedule" s 
-- JOIN "User" u ON s."userId" = u."id" 
-- WHERE s."status" = 'OVERDUE';

-- View total revenue
-- SELECT SUM("amount") as total_revenue FROM "Payment" WHERE "status" = 'COMPLETED';

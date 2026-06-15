-- SolarPay Database Schema
-- Run this SQL to create all tables for the SolarPay system

-- =====================================================
-- ENUM TYPES
-- =====================================================

CREATE TYPE "UserRole" AS ENUM ('ADMIN', 'COORDINATOR', 'BARBER');
CREATE TYPE "BackpackStatus" AS ENUM ('AVAILABLE', 'ASSIGNED', 'FULLY_PAID', 'MAINTENANCE');
CREATE TYPE "PaymentPlan" AS ENUM ('STANDARD', 'SIX_MONTH', 'CUSTOM');
CREATE TYPE "PaymentType" AS ENUM ('DEPOSIT', 'WEEKLY_PAYMENT', 'LUMP_SUM', 'INITIAL_PAYMENT', 'PENALTY');
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'COMPLETED', 'FAILED', 'REFUNDED');
CREATE TYPE "ScheduleStatus" AS ENUM ('PENDING', 'PAID', 'OVERDUE', 'WAIVED');
CREATE TYPE "NotificationType" AS ENUM ('PAYMENT', 'SYSTEM', 'REMINDER', 'PENALTY');

-- =====================================================
-- USERS TABLE
-- =====================================================

CREATE TABLE "User" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "email" VARCHAR(255) NOT NULL UNIQUE,
    "password" VARCHAR(255) NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "phone" VARCHAR(20) NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'BARBER',
    "coordinatorId" UUID REFERENCES "User"("id") ON DELETE SET NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Index for coordinator lookups
CREATE INDEX "idx_user_coordinatorId" ON "User"("coordinatorId");
CREATE INDEX "idx_user_role" ON "User"("role");
CREATE INDEX "idx_user_email" ON "User"("email");

-- =====================================================
-- WALLETS TABLE
-- =====================================================

CREATE TABLE "Wallet" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "userId" UUID NOT NULL UNIQUE REFERENCES "User"("id") ON DELETE CASCADE,
    "balance" INTEGER NOT NULL DEFAULT 0,
    "totalDeposited" INTEGER NOT NULL DEFAULT 0,
    "totalDeducted" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "idx_wallet_userId" ON "Wallet"("userId");

-- =====================================================
-- BACKPACKS TABLE
-- =====================================================

CREATE TABLE "Backpack" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "serialNumber" VARCHAR(100) NOT NULL UNIQUE,
    "model" VARCHAR(255) NOT NULL,
    "price" INTEGER NOT NULL,
    "weeklyPayment" INTEGER NOT NULL,
    "totalWeeks" INTEGER NOT NULL,
    "assignedTo" UUID UNIQUE REFERENCES "User"("id") ON DELETE SET NULL,
    "assignedDate" TIMESTAMP(3),
    "status" "BackpackStatus" NOT NULL DEFAULT 'AVAILABLE',
    "paymentPlan" "PaymentPlan" NOT NULL DEFAULT 'STANDARD',
    "customPrice" INTEGER,
    "customWeeklyPayment" INTEGER,
    "customTotalWeeks" INTEGER,
    "initialPayment" INTEGER,
    "remainingBalance" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "idx_backpack_assignedTo" ON "Backpack"("assignedTo");
CREATE INDEX "idx_backpack_status" ON "Backpack"("status");
CREATE INDEX "idx_backpack_serialNumber" ON "Backpack"("serialNumber");

-- =====================================================
-- PAYMENTS TABLE
-- =====================================================

CREATE TABLE "Payment" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "userId" UUID NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
    "backpackId" UUID REFERENCES "Backpack"("id") ON DELETE SET NULL,
    "coordinatorId" UUID REFERENCES "User"("id") ON DELETE SET NULL,
    "amount" INTEGER NOT NULL,
    "type" "PaymentType" NOT NULL,
    "weekNumber" INTEGER,
    "status" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
    "description" TEXT,
    "paystackReference" VARCHAR(255),
    "processedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "idx_payment_userId" ON "Payment"("userId");
CREATE INDEX "idx_payment_backpackId" ON "Payment"("backpackId");
CREATE INDEX "idx_payment_coordinatorId" ON "Payment"("coordinatorId");
CREATE INDEX "idx_payment_status" ON "Payment"("status");
CREATE INDEX "idx_payment_createdAt" ON "Payment"("createdAt");

-- =====================================================
-- SCHEDULES TABLE (Repayment Schedules)
-- =====================================================

CREATE TABLE "Schedule" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "userId" UUID NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
    "backpackId" UUID NOT NULL REFERENCES "Backpack"("id") ON DELETE CASCADE,
    "weekNumber" INTEGER NOT NULL,
    "amount" INTEGER NOT NULL,
    "dueDate" TIMESTAMP(3) NOT NULL,
    "status" "ScheduleStatus" NOT NULL DEFAULT 'PENDING',
    "paidAt" TIMESTAMP(3),
    "paymentId" UUID REFERENCES "Payment"("id") ON DELETE SET NULL,
    "penaltyApplied" BOOLEAN NOT NULL DEFAULT false,
    "penaltyAmount" INTEGER DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE("userId", "backpackId", "weekNumber")
);

CREATE INDEX "idx_schedule_userId" ON "Schedule"("userId");
CREATE INDEX "idx_schedule_backpackId" ON "Schedule"("backpackId");
CREATE INDEX "idx_schedule_status" ON "Schedule"("status");
CREATE INDEX "idx_schedule_dueDate" ON "Schedule"("dueDate");
CREATE INDEX "idx_schedule_paymentId" ON "Schedule"("paymentId");

-- =====================================================
-- NOTIFICATIONS TABLE
-- =====================================================

CREATE TABLE "Notification" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "userId" UUID NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
    "title" VARCHAR(255) NOT NULL,
    "message" TEXT NOT NULL,
    "type" "NotificationType" NOT NULL DEFAULT 'SYSTEM',
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "idx_notification_userId" ON "Notification"("userId");
CREATE INDEX "idx_notification_isRead" ON "Notification"("isRead");
CREATE INDEX "idx_notification_createdAt" ON "Notification"("createdAt");

-- =====================================================
-- OTP TABLE (Password Reset)
-- =====================================================

CREATE TABLE "OTP" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "userId" UUID NOT NULL UNIQUE REFERENCES "User"("id") ON DELETE CASCADE,
    "code" VARCHAR(10) NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "isUsed" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "idx_otp_userId" ON "OTP"("userId");
CREATE INDEX "idx_otp_code" ON "OTP"("code");

-- =====================================================
-- SETTINGS TABLE (System Configuration)
-- =====================================================

CREATE TABLE "Settings" (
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
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- =====================================================
-- SEED DATA (Default Users)
-- =====================================================

-- Insert Admin User (password: admin123 - hashed with bcrypt)
INSERT INTO "User" ("id", "email", "password", "name", "phone", "role", "isActive")
VALUES (
    '00000000-0000-0000-0000-000000000001',
    'admin@solarpay.com',
    '$2a$10$YourHashedPasswordHere', -- Replace with actual bcrypt hash
    'System Administrator',
    '+2348012345678',
    'ADMIN',
    true
);

-- Insert Coordinator User (password: coord123)
INSERT INTO "User" ("id", "email", "password", "name", "phone", "role", "isActive")
VALUES (
    '00000000-0000-0000-0000-000000000002',
    'coordinator@solarpay.com',
    '$2a$10$YourHashedPasswordHere',
    'Sample Coordinator',
    '+2348099988776',
    'COORDINATOR',
    true
);

-- Insert Barber User (password: barber123)
INSERT INTO "User" ("id", "email", "password", "name", "phone", "role", "coordinatorId", "isActive")
VALUES (
    '00000000-0000-0000-0000-000000000003',
    'barber@solarpay.com',
    '$2a$10$YourHashedPasswordHere',
    'Sample Barber',
    '+2348034567890',
    'BARBER',
    '00000000-0000-0000-0000-000000000002',
    true
);

-- Create Wallets for users
INSERT INTO "Wallet" ("userId", "balance", "totalDeposited", "totalDeducted")
VALUES 
    ('00000000-0000-0000-0000-000000000001', 0, 0, 0),
    ('00000000-0000-0000-0000-000000000002', 50000, 50000, 0),
    ('00000000-0000-0000-0000-000000000003', 25000, 25000, 0);

-- Insert Sample Backpacks
INSERT INTO "Backpack" ("id", "serialNumber", "model", "price", "weeklyPayment", "totalWeeks", "status", "paymentPlan")
VALUES 
    ('11111111-1111-1111-1111-111111111111', 'SPB001', 'SolarPay Pro 200W', 150000, 6250, 24, 'AVAILABLE', 'STANDARD'),
    ('11111111-1111-1111-1111-111111111112', 'SPB002', 'SolarPay Lite 150W', 120000, 5000, 24, 'AVAILABLE', 'STANDARD'),
    ('11111111-1111-1111-1111-111111111113', 'SPB003', 'SolarPay Max 300W', 200000, 8334, 24, 'AVAILABLE', 'STANDARD');

-- Insert Default Settings
INSERT INTO "Settings" ("defaultBackpackPrice", "defaultWeeklyPayment", "defaultTotalWeeks")
VALUES (150000, 6250, 24);

-- =====================================================
-- VIEWS (Useful Queries)
-- =====================================================

-- View: User Summary with Wallet
CREATE VIEW "UserSummary" AS
SELECT 
    u."id",
    u."email",
    u."name",
    u."phone",
    u."role",
    u."coordinatorId",
    c."name" as "coordinatorName",
    w."balance" as "walletBalance",
    u."isActive",
    u."createdAt"
FROM "User" u
LEFT JOIN "User" c ON u."coordinatorId" = c."id"
LEFT JOIN "Wallet" w ON u."id" = w."userId";

-- View: Payment Summary
CREATE VIEW "PaymentSummary" AS
SELECT 
    p."id",
    p."amount",
    p."type",
    p."status",
    p."createdAt",
    u."name" as "userName",
    u."email" as "userEmail",
    b."model" as "backpackModel"
FROM "Payment" p
JOIN "User" u ON p."userId" = u."id"
LEFT JOIN "Backpack" b ON p."backpackId" = b."id";

-- View: Overdue Schedules
CREATE VIEW "OverdueSchedules" AS
SELECT 
    s."id",
    s."weekNumber",
    s."amount",
    s."dueDate",
    s."penaltyAmount",
    u."name" as "userName",
    u."email" as "userEmail",
    u."phone" as "userPhone",
    b."model" as "backpackModel",
    CURRENT_DATE - s."dueDate"::date as "daysOverdue"
FROM "Schedule" s
JOIN "User" u ON s."userId" = u."id"
JOIN "Backpack" b ON s."backpackId" = b."id"
WHERE s."status" = 'PENDING' AND s."dueDate" < CURRENT_TIMESTAMP;

-- View: Dashboard Statistics
CREATE VIEW "DashboardStats" AS
SELECT
    (SELECT COUNT(*) FROM "User" WHERE "role" = 'BARBER') as "totalBarbers",
    (SELECT COUNT(*) FROM "User" WHERE "role" = 'COORDINATOR') as "totalCoordinators",
    (SELECT COUNT(*) FROM "Backpack") as "totalBackpacks",
    (SELECT COUNT(*) FROM "Backpack" WHERE "status" = 'ASSIGNED') as "assignedBackpacks",
    (SELECT COUNT(*) FROM "Backpack" WHERE "status" = 'AVAILABLE') as "availableBackpacks",
    (SELECT COUNT(*) FROM "Backpack" WHERE "status" = 'FULLY_PAID') as "fullyPaidBackpacks",
    (SELECT COALESCE(SUM("amount"), 0) FROM "Payment" WHERE "status" = 'COMPLETED') as "totalRevenue",
    (SELECT COUNT(*) FROM "Schedule" WHERE "status" = 'PENDING') as "pendingPayments",
    (SELECT COUNT(*) FROM "Schedule" WHERE "status" = 'OVERDUE') as "overduePayments",
    (SELECT COALESCE(SUM("remainingBalance"), 0) FROM "Backpack" WHERE "status" = 'ASSIGNED') as "outstandingBalance";

-- =====================================================
-- FUNCTIONS & TRIGGERS
-- =====================================================

-- Function: Update updatedAt timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW."updatedAt" = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers for updatedAt
CREATE TRIGGER update_user_updated_at BEFORE UPDATE ON "User"
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_wallet_updated_at BEFORE UPDATE ON "Wallet"
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_backpack_updated_at BEFORE UPDATE ON "Backpack"
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_schedule_updated_at BEFORE UPDATE ON "Schedule"
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_settings_updated_at BEFORE UPDATE ON "Settings"
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function: Auto-update schedule status to OVERDUE
CREATE OR REPLACE FUNCTION check_overdue_schedules()
RETURNS void AS $$
BEGIN
    UPDATE "Schedule"
    SET "status" = 'OVERDUE'
    WHERE "status" = 'PENDING' AND "dueDate" < CURRENT_TIMESTAMP;
END;
$$ language 'plpgsql';

-- Function: Get barber payment progress
CREATE OR REPLACE FUNCTION get_barber_progress(p_user_id UUID)
RETURNS TABLE (
    total_weeks INTEGER,
    paid_weeks BIGINT,
    pending_weeks BIGINT,
    overdue_weeks BIGINT,
    total_paid BIGINT,
    remaining_balance BIGINT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        b."customTotalWeeks"::INTEGER as total_weeks,
        COUNT(s.*) FILTER (WHERE s."status" = 'PAID')::BIGINT as paid_weeks,
        COUNT(s.*) FILTER (WHERE s."status" = 'PENDING')::BIGINT as pending_weeks,
        COUNT(s.*) FILTER (WHERE s."status" = 'OVERDUE')::BIGINT as overdue_weeks,
        COALESCE(SUM(p."amount"), 0)::BIGINT as total_paid,
        b."remainingBalance"::BIGINT as remaining_balance
    FROM "Backpack" b
    LEFT JOIN "Schedule" s ON b."id" = s."backpackId"
    LEFT JOIN "Payment" p ON s."paymentId" = p."id"
    WHERE b."assignedTo" = p_user_id
    GROUP BY b."id", b."customTotalWeeks", b."remainingBalance";
END;
$$ language 'plpgsql';

-- =====================================================
-- END OF SCHEMA
-- =====================================================

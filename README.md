# SolarPay API

Backend API for the SolarPay pay-as-you-go solar backpack system for barbers.

## Features

- **User Management**: Admin, Coordinator, and Barber roles with proper authentication
- **Wallet System**: Digital wallets for payments and deposits
- **Payment Processing**: Weekly payments, lump sum payments, and coordinator payments
- **Repayment Schedules**: Automatic schedule generation with due date tracking
- **Paystack Integration**: Payment gateway for wallet funding
- **SMS Notifications**: OTP-based password reset via Termii
- **Late Payment Penalties**: Configurable penalty system
- **Dashboard Statistics**: Role-based analytics and reporting

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js with TypeScript
- **Database**: PostgreSQL
- **ORM**: Prisma
- **Authentication**: JWT (JSON Web Tokens)
- **Payment**: Paystack
- **SMS**: Termii API

## Prerequisites

- Node.js 18+ installed
- PostgreSQL database
- Paystack account (for payments)
- Termii account (for SMS)

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

```bash
cp .env.example .env
```

Edit `.env` with your actual values:

```env
# Database (Required)
DATABASE_URL="postgresql://username:password@localhost:5432/solarpay?schema=public"

# JWT (Required)
JWT_SECRET="your-super-secret-jwt-key-change-this-in-production"
JWT_EXPIRES_IN="7d"

# Paystack (Optional - for payments)
PAYSTACK_SECRET_KEY="sk_test_your_paystack_secret_key"
PAYSTACK_PUBLIC_KEY="pk_test_your_paystack_public_key"

# SMS (Optional - for password reset OTP)
TERMII_API_KEY="your_termii_api_key"
TERMII_SENDER_ID="SolarPay"

# Server
PORT=3000
NODE_ENV="development"
FRONTEND_URL="http://localhost:5173"
```

### 3. Setup Database

```bash
# Generate Prisma client
npm run db:generate

# Run database migrations
npm run db:migrate

# Seed database with default data
npm run db:seed
```

### 4. Start Development Server

```bash
npm run dev
```

The API will be available at `http://localhost:3000`

### 5. Production Build

```bash
npm run build
npm start
```

## Default Credentials

After seeding, you can login with these accounts:

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@solarpay.com | admin123 |
| Coordinator | coordinator@solarpay.com | coord123 |
| Barber | barber@solarpay.com | barber123 |

## API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user
- `POST /api/auth/change-password` - Change password

### Users (Admin)
- `GET /api/users` - List all users
- `POST /api/users` - Create user (barber/coordinator)
- `GET /api/users/barbers` - List all barbers
- `GET /api/users/coordinators` - List all coordinators
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user
- `POST /api/users/:id/assign-coordinator` - Assign coordinator to barber

### Backpacks (Admin)
- `GET /api/backpacks` - List all backpacks
- `GET /api/backpacks/available` - List available backpacks
- `POST /api/backpacks` - Create backpack
- `POST /api/backpacks/:id/assign` - Assign backpack to barber
- `PUT /api/backpacks/:id` - Update backpack
- `DELETE /api/backpacks/:id` - Delete backpack

### Wallets
- `GET /api/wallets/my-wallet` - Get my wallet
- `GET /api/wallets` - List all wallets (Admin)
- `GET /api/wallets/user/:userId` - Get user's wallet
- `GET /api/wallets/my-barbers` - Get barbers' wallets (Coordinator)
- `POST /api/wallets/deposit` - Deposit to wallet (Admin)

### Payments
- `GET /api/payments/my-payments` - Get my payments
- `GET /api/payments` - List all payments (Admin)
- `GET /api/payments/user/:userId` - Get user's payments
- `POST /api/payments/weekly-payment` - Process weekly payment
- `POST /api/payments/lump-sum` - Process lump sum payment
- `POST /api/payments/coordinator-pay` - Coordinator pays for barber

### Schedules
- `GET /api/schedules/my-schedules` - Get my schedules
- `GET /api/schedules` - List all schedules (Admin)
- `GET /api/schedules/user/:userId` - Get user's schedules
- `GET /api/schedules/overdue/all` - Get overdue schedules (Admin)
- `GET /api/schedules/upcoming/all` - Get upcoming schedules (Admin)
- `POST /api/schedules/:id/apply-penalty` - Apply late penalty

### Notifications
- `GET /api/notifications/my-notifications` - Get my notifications
- `GET /api/notifications/unread-count` - Get unread count
- `PATCH /api/notifications/:id/read` - Mark as read
- `PATCH /api/notifications/mark-all-read` - Mark all as read
- `DELETE /api/notifications/:id` - Delete notification
- `POST /api/notifications/send` - Send notification (Admin)
- `POST /api/notifications/broadcast` - Broadcast notification (Admin)

### Paystack
- `POST /api/paystack/initialize` - Initialize transaction
- `GET /api/paystack/verify/:reference` - Verify transaction
- `POST /api/paystack/webhook` - Webhook handler
- `GET /api/paystack/banks` - Get banks list
- `GET /api/paystack/resolve-account` - Resolve bank account

### OTP (Password Reset)
- `POST /api/otp/request-reset` - Request password reset OTP
- `POST /api/otp/verify-otp` - Verify OTP
- `POST /api/otp/reset-password` - Reset password with OTP
- `POST /api/otp/resend-otp` - Resend OTP

### Settings
- `GET /api/settings` - Get settings
- `PUT /api/settings` - Update settings (Admin)
- `GET /api/settings/public` - Get public settings

### Statistics
- `GET /api/stats/admin` - Admin dashboard stats
- `GET /api/stats/coordinator` - Coordinator dashboard stats
- `GET /api/stats/barber` - Barber dashboard stats

## Database Schema

### Users
- id, email, password, name, phone, role, coordinatorId
- Relations: wallet, backpack, payments, schedules, notifications

### Backpacks
- id, serialNumber, model, price, weeklyPayment, totalWeeks
- status, assignedTo, assignedDate, remainingBalance
- paymentPlan, customPrice, customWeeklyPayment, customTotalWeeks

### Wallets
- id, userId, balance, createdAt, updatedAt

### Payments
- id, userId, backpackId, amount, type, status
- weekNumber, description, paystackReference, processedAt

### Schedules
- id, userId, backpackId, weekNumber, amount, dueDate
- status, paidAt, paymentId, penaltyApplied, penaltyAmount

### Notifications
- id, userId, title, message, type, isRead, createdAt

### Settings
- System configuration for penalties, Paystack, SMS, etc.

## Deployment

### Railway/Render/Heroku

1. Set environment variables in platform dashboard
2. Add build command: `npm run build`
3. Add start command: `npm start`
4. Connect PostgreSQL database

### Docker

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

## License

MIT

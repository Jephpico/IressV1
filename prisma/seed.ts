import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create admin user
  const adminPassword = await bcrypt.hash('admin123', 10);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@solarpay.com' },
    update: {},
    create: {
      email: 'admin@solarpay.com',
      password: adminPassword,
      name: 'System Administrator',
      phone: '+2348012345678',
      role: 'ADMIN'
    }
  });
  console.log('✅ Admin user created:', admin.email);

  // Create sample coordinator
  const coordinatorPassword = await bcrypt.hash('coord123', 10);
  const coordinator = await prisma.user.upsert({
    where: { email: 'coordinator@solarpay.com' },
    update: {},
    create: {
      email: 'coordinator@solarpay.com',
      password: coordinatorPassword,
      name: 'Sample Coordinator',
      phone: '+2348023456789',
      role: 'COORDINATOR'
    }
  });
  console.log('✅ Coordinator user created:', coordinator.email);

  // Create sample barber
  const barberPassword = await bcrypt.hash('barber123', 10);
  const barber = await prisma.user.upsert({
    where: { email: 'barber@solarpay.com' },
    update: {},
    create: {
      email: 'barber@solarpay.com',
      password: barberPassword,
      name: 'Sample Barber',
      phone: '+2348034567890',
      role: 'BARBER',
      coordinatorId: coordinator.id
    }
  });
  console.log('✅ Barber user created:', barber.email);

  // Create wallets for users
  await prisma.wallet.upsert({
    where: { userId: admin.id },
    update: {},
    create: {
      userId: admin.id,
      balance: 0
    }
  });

  await prisma.wallet.upsert({
    where: { userId: coordinator.id },
    update: {},
    create: {
      userId: coordinator.id,
      balance: 50000
    }
  });

  await prisma.wallet.upsert({
    where: { userId: barber.id },
    update: {},
    create: {
      userId: barber.id,
      balance: 25000
    }
  });
  console.log('✅ Wallets created');

  // Create sample backpacks
  const backpack1 = await prisma.backpack.upsert({
    where: { serialNumber: 'SPB001' },
    update: {},
    create: {
      serialNumber: 'SPB001',
      model: 'BPNL Pro 200W',
      price: 150000,
      weeklyPayment: 6250,
      totalWeeks: 24,
      status: 'AVAILABLE',
      paymentPlan: 'STANDARD'
    }
  });

  const backpack2 = await prisma.backpack.upsert({
    where: { serialNumber: 'SPB002' },
    update: {},
    create: {
      serialNumber: 'SPB002',
      model: 'BPNL Lite 150W',
      price: 120000,
      weeklyPayment: 5000,
      totalWeeks: 24,
      status: 'AVAILABLE',
      paymentPlan: 'STANDARD'
    }
  });

  const backpack3 = await prisma.backpack.upsert({
    where: { serialNumber: 'SPB003' },
    update: {},
    create: {
      serialNumber: 'SPB003',
      model: 'BPNL Max 300W',
      price: 200000,
      weeklyPayment: 8334,
      totalWeeks: 24,
      status: 'AVAILABLE',
      paymentPlan: 'STANDARD'
    }
  });
  console.log('✅ Sample backpacks created');

  // Create default settings
  await prisma.settings.upsert({
    where: { id: '' },
    update: {},
    create: {
      defaultBackpackPrice: 150000,
      defaultWeeklyPayment: 6250,
      defaultTotalWeeks: 24,
      latePenaltyEnabled: true,
      latePenaltyAmount: 500,
      latePenaltyGraceDays: 3,
      autoDeductEnabled: true,
      paystackEnabled: false,
      smsNotificationsEnabled: true,
      companyName: 'BPNL',
      companyEmail: 'support@solarpay.com',
      companyPhone: '+2348000000000'
    }
  });
  console.log('✅ Default settings created');

  console.log('\n🎉 Database seeded successfully!');
  console.log('\nDefault credentials:');
  console.log('  Admin: admin@solarpay.com / admin123');
  console.log('  Coordinator: coordinator@solarpay.com / coord123');
  console.log('  Barber: barber@solarpay.com / barber123');
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

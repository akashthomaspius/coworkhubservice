'use strict';

const { v4: uuidv4 } = require('uuid');
const bcryptjs = require('bcryptjs');

module.exports = {
  async up(queryInterface, Sequelize) {
    // Create sample admin user
    const adminId = uuidv4();
    const hashedPassword = await bcryptjs.hash('admin@123', 10);

    await queryInterface.bulkInsert('users', [
      {
        id: adminId,
        name: 'Admin User',
        email: 'admin@coworkhub.com',
        password: hashedPassword,
        phone: '+1234567890',
        role: 'admin',
        refreshTokens: [],
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ]);

    // Create sample center
    const centerId = uuidv4();
    await queryInterface.bulkInsert('centers', [
      {
        id: centerId,
        name: 'Tech Hub Downtown',
        location: '123 Main Street, City Center',
        contactEmail: 'contact@techhub.com',
        contactPhone: '+1-800-TECH-HUB',
        totalSeats: 50,
        amenities: JSON.stringify(['WiFi', 'Coffee', 'Meeting Rooms', 'Parking']),
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ]);

    // Link admin user to center
    await queryInterface.bulkInsert('user_centers', [
      {
        id: uuidv4(),
        userId: adminId,
        centerId: centerId,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ]);

    // Create sample clients
    const clientIds = [];
    for (let i = 1; i <= 3; i++) {
      const clientId = uuidv4();
      clientIds.push(clientId);
      await queryInterface.bulkInsert('clients', [
        {
          id: clientId,
          centerId: centerId,
          name: `Tech Company ${i}`,
          email: `company${i}@example.com`,
          phone: `+1-555-000${i}`,
          company: `TechCorp ${i}`,
          status: 'active',
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ]);
    }

    // Create sample seats
    for (let i = 1; i <= 5; i++) {
      await queryInterface.bulkInsert('seats', [
        {
          id: uuidv4(),
          centerId: centerId,
          clientId: i <= 3 ? clientIds[i - 1] : null,
          seatNumber: `A-${i}`,
          status: i <= 3 ? 'occupied' : 'available',
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ]);
    }

    // Create sample bookings
    const now = new Date();
    const nextMonth = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    await queryInterface.bulkInsert('bookings', [
      {
        id: uuidv4(),
        centerId: centerId,
        clientId: clientIds[0],
        startDate: now,
        endDate: nextMonth,
        status: 'confirmed',
        amount: 2000,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ]);

    // Create sample expenses
    await queryInterface.bulkInsert('expenses', [
      {
        id: uuidv4(),
        centerId: centerId,
        category: 'utilities',
        description: 'Monthly electricity bill',
        amount: 500,
        date: now,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: uuidv4(),
        centerId: centerId,
        category: 'maintenance',
        description: 'Office furniture repair',
        amount: 150,
        date: now,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ]);

    // Create sample notifications
    await queryInterface.bulkInsert('notifications', [
      {
        id: uuidv4(),
        centerId: centerId,
        title: 'Welcome to CoWork Hub',
        message: 'Your coworking space is ready to use',
        type: 'success',
        metadata: JSON.stringify({}),
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ]);

    console.log('✅ Sample data seeded successfully');
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('notifications', null, {});
    await queryInterface.bulkDelete('expenses', null, {});
    await queryInterface.bulkDelete('bookings', null, {});
    await queryInterface.bulkDelete('seats', null, {});
    await queryInterface.bulkDelete('clients', null, {});
    await queryInterface.bulkDelete('user_centers', null, {});
    await queryInterface.bulkDelete('centers', null, {});
    await queryInterface.bulkDelete('users', null, {});

    console.log('✅ Sample data removed');
  }
};

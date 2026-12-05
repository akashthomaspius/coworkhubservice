require('dotenv').config();
const mongoose = require('mongoose');
const Center = require('../models/Center');
const Client = require('../models/Client');
const Seat = require('../models/Seat');
const Booking = require('../models/Booking');
const Expense = require('../models/Expense');
const Notification = require('../models/Notification');

const seed = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB');

  // Clear all collections
  await Promise.all([
    Center.deleteMany({}),
    Client.deleteMany({}),
    Seat.deleteMany({}),
    Booking.deleteMany({}),
    Expense.deleteMany({}),
    Notification.deleteMany({})
  ]);
  console.log('Cleared all collections');

  // --- Centers ---
  const [downtown, midtown, suburban] = await Center.insertMany([
    {
      name: 'CoWork Hub Downtown',
      address: '123 Market Street',
      city: 'San Francisco', state: 'CA', zip: '94105',
      phone: '(415) 555-0101', email: 'downtown@coworkhub.com',
      floors: 2, totalDesks: 60, meetingRooms: 4,
      status: 'active', manager: 'Sarah Johnson', operatingHours: '24/7'
    },
    {
      name: 'CoWork Hub Midtown',
      address: '456 Mission Street',
      city: 'San Francisco', state: 'CA', zip: '94107',
      phone: '(415) 555-0202', email: 'midtown@coworkhub.com',
      floors: 3, totalDesks: 90, meetingRooms: 6,
      status: 'active', manager: 'Michael Chen', operatingHours: '6AM - 10PM'
    },
    {
      name: 'CoWork Hub Suburban',
      address: '789 Blossom Hill Rd',
      city: 'San Jose', state: 'CA', zip: '95123',
      phone: '(408) 555-0303', email: 'suburban@coworkhub.com',
      floors: 1, totalDesks: 30, meetingRooms: 2,
      status: 'active', manager: 'Emily Rodriguez', operatingHours: '8AM - 8PM'
    }
  ]);
  console.log('Centers seeded');

  // --- Clients ---
  const clients = await Client.insertMany([
    { name: 'Alice Johnson', email: 'alice@techcorp.com', phone: '(415) 555-1001', plan: 'Monthly Desk', amount: 350, status: 'active', center: downtown._id },
    { name: 'Bob Wilson', email: 'bob@startup.io', phone: '(415) 555-1002', plan: 'Yearly', amount: 8000, status: 'active', center: downtown._id },
    { name: 'Carol Martinez', email: 'carol@design.co', phone: '(415) 555-1003', plan: 'Hot Desk', amount: 250, status: 'active', center: midtown._id },
    { name: 'David Chen', email: 'david@devshop.com', phone: '(415) 555-1004', plan: 'Meeting Room', amount: 150, status: 'inactive', center: midtown._id },
    { name: 'Emma Davis', email: 'emma@freelance.net', phone: '(408) 555-1005', plan: 'Hot Desk', amount: 250, status: 'pending', center: suburban._id }
  ]);
  console.log('Clients seeded');

  // --- Seats ---
  const seatData = [];
  // Downtown Floor 1 — desks
  for (let i = 1; i <= 8; i++) {
    seatData.push({
      number: `D1-${String(i).padStart(2, '0')}`,
      type: 'desk',
      status: i <= 2 ? 'occupied' : 'available',
      clientName: i === 1 ? 'Alice Johnson' : i === 2 ? 'Bob Wilson' : null,
      floor: 1, x: ((i - 1) % 4) * 80 + 20, y: Math.floor((i - 1) / 4) * 60 + 20,
      center: downtown._id
    });
  }
  // Downtown Floor 1 — meeting rooms
  seatData.push(
    { number: 'MR-01', type: 'meeting', status: 'available', floor: 1, x: 360, y: 20, width: 100, height: 70, center: downtown._id },
    { number: 'MR-02', type: 'meeting', status: 'occupied', floor: 1, x: 360, y: 100, width: 100, height: 70, center: downtown._id }
  );
  // Midtown
  for (let i = 1; i <= 6; i++) {
    seatData.push({
      number: `M1-${String(i).padStart(2, '0')}`,
      type: 'desk',
      status: i === 1 ? 'occupied' : 'available',
      clientName: i === 1 ? 'Carol Martinez' : null,
      floor: 1, x: ((i - 1) % 3) * 80 + 20, y: Math.floor((i - 1) / 3) * 60 + 20,
      center: midtown._id
    });
  }
  await Seat.insertMany(seatData);
  console.log('Seats seeded');

  // --- Bookings ---
  const today = new Date();
  await Booking.insertMany([
    { clientName: 'Alice Johnson', email: 'alice@techcorp.com', resource: 'Meeting Room A', date: new Date(today.getTime() + 86400000), time: '10:00 AM', duration: '2 hours', status: 'pending', center: downtown._id },
    { clientName: 'Bob Wilson', email: 'bob@startup.io', resource: 'Conference Room B', date: new Date(today.getTime() + 172800000), time: '2:00 PM', duration: '4 hours', status: 'confirmed', center: downtown._id },
    { clientName: 'Carol Martinez', email: 'carol@design.co', resource: 'Design Studio', date: new Date(today.getTime() + 86400000), time: '9:00 AM', duration: 'Full day', status: 'pending', center: midtown._id },
    { clientName: 'Emma Davis', email: 'emma@freelance.net', resource: 'Hot Desk Area', date: new Date(today.getTime() + 259200000), time: '8:00 AM', duration: '4 hours', status: 'confirmed', center: suburban._id }
  ]);
  console.log('Bookings seeded');

  // --- Expenses ---
  await Expense.insertMany([
    { category: 'Rent', amount: 8500, date: new Date(), description: 'Monthly office rent - Downtown', recurring: true, center: downtown._id },
    { category: 'Utilities', amount: 1200, date: new Date(), description: 'Electricity and water', recurring: true, center: downtown._id },
    { category: 'Internet', amount: 300, date: new Date(), description: 'Fiber internet subscription', recurring: true, center: downtown._id },
    { category: 'Maintenance', amount: 450, date: new Date(), description: 'HVAC service and cleaning', recurring: false, center: midtown._id },
    { category: 'Marketing', amount: 800, date: new Date(), description: 'Social media ads - Q1', recurring: false, center: downtown._id },
    { category: 'Supplies', amount: 250, date: new Date(), description: 'Office supplies and coffee', recurring: false, center: suburban._id }
  ]);
  console.log('Expenses seeded');

  // --- Notifications ---
  await Notification.insertMany([
    { type: 'booking', message: 'New booking request from Alice Johnson for Meeting Room A', read: false, center: downtown._id },
    { type: 'client', message: 'Emma Davis membership is pending approval', read: false, center: suburban._id },
    { type: 'system', message: 'Monthly revenue report is ready for review', read: true, center: downtown._id }
  ]);
  console.log('Notifications seeded');

  console.log('\n✅ Database seeded successfully!');
  console.log(`📍 Downtown Center ID: ${downtown._id}`);
  console.log(`📍 Midtown Center ID:  ${midtown._id}`);
  console.log(`📍 Suburban Center ID: ${suburban._id}`);

  await mongoose.disconnect();
};

seed().catch(err => {
  console.error('Seed failed:', err);
  process.exit(1);
});

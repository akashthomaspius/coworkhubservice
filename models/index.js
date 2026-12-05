const User = require('./User');
const Center = require('./Center');
const Client = require('./Client');
const Seat = require('./Seat');
const Booking = require('./Booking');
const Expense = require('./Expense');
const Notification = require('./Notification');

// Setup relationships
Center.hasMany(Client, { foreignKey: 'centerId', as: 'clients' });
Center.hasMany(Seat, { foreignKey: 'centerId', as: 'seats' });
Center.hasMany(Booking, { foreignKey: 'centerId', as: 'bookings' });
Center.hasMany(Expense, { foreignKey: 'centerId', as: 'expenses' });
Center.hasMany(Notification, { foreignKey: 'centerId', as: 'notifications' });

Client.hasMany(Seat, { foreignKey: 'clientId', as: 'seats' });

User.belongsToMany(Center, {
  through: 'UserCenters',
  as: 'centers',
  foreignKey: 'userId',
  otherKey: 'centerId'
});

Center.belongsToMany(User, {
  through: 'UserCenters',
  as: 'users',
  foreignKey: 'centerId',
  otherKey: 'userId'
});

module.exports = {
  User,
  Center,
  Client,
  Seat,
  Booking,
  Expense,
  Notification
};

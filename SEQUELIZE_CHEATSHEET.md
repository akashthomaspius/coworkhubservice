# Sequelize Cheatsheet - Quick Reference

Quick reference for common Mongoose → Sequelize patterns used in this project.

## Model Definition

### Single Model
```javascript
// Sequelize
const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const User = sequelize.define('User', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  name: { type: DataTypes.STRING, allowNull: false },
  email: { type: DataTypes.STRING, unique: true, allowNull: false },
  status: { type: DataTypes.ENUM('active', 'inactive'), defaultValue: 'active' }
}, { timestamps: true });

module.exports = User;
```

### Relationships

**One-to-Many:**
```javascript
// In Center model file
Center.hasMany(Client, { foreignKey: 'centerId', as: 'clients' });

// In Client model file
Client.belongsTo(Center, { foreignKey: 'centerId', as: 'center' });
```

**Many-to-Many:**
```javascript
User.belongsToMany(Center, {
  through: 'UserCenters',  // Junction table name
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
```

## CRUD Operations

### Create
```javascript
// Single
const user = await User.create({
  name: 'John',
  email: 'john@example.com'
});

// Bulk
await User.bulkCreate([
  { name: 'John', email: 'john@example.com' },
  { name: 'Jane', email: 'jane@example.com' }
]);
```

### Read
```javascript
// By Primary Key (ID)
const user = await User.findByPk(id);

// By Attribute
const user = await User.findOne({ where: { email: 'john@example.com' } });

// All
const users = await User.findAll();

// Count
const count = await User.count();

// With Conditions
const users = await User.findAll({ where: { status: 'active' } });

// With Include (Join)
const client = await Client.findByPk(id, {
  include: [{ model: Center, as: 'center' }]
});

// Multiple Includes
const booking = await Booking.findByPk(id, {
  include: [
    { model: Center, as: 'center', attributes: ['id', 'name'] },
    { model: User, as: 'user' }
  ]
});
```

### Update
```javascript
// Update instance
const user = await User.findByPk(id);
await user.update({ name: 'Jane' });

// Direct update (returns count)
await User.update(
  { status: 'inactive' },
  { where: { id } }
);

// Bulk update
await User.update(
  { status: 'inactive' },
  { where: { role: 'staff' } }
);
```

### Delete
```javascript
// By ID
await User.destroy({ where: { id } });

// Multiple
await User.destroy({ where: { status: 'inactive' } });

// Truncate table
await User.destroy({ truncate: true });
```

## Querying

### Where Conditions
```javascript
const { Op } = require('sequelize');

// Operators
where: {
  id: { [Op.eq]: 1 }              // equal
  id: { [Op.ne]: 1 }              // not equal
  id: { [Op.gt]: 1 }              // greater than
  id: { [Op.gte]: 1 }             // greater or equal
  id: { [Op.lt]: 1 }              // less than
  id: { [Op.lte]: 1 }             // less or equal
  id: { [Op.in]: [1, 2, 3] }      // in array
  id: { [Op.notIn]: [1, 2, 3] }   // not in array
  name: { [Op.like]: '%john%' }   // substring (case-sensitive)
  name: { [Op.iLike]: '%john%' }  // substring (case-insensitive)
  price: { [Op.between]: [10, 20] } // between
  status: { [Op.ne]: null }       // is not null
}

// Combined (AND)
where: {
  status: 'active',
  role: 'admin'
}

// Combined (OR)
where: {
  [Op.or]: [
    { status: 'active' },
    { status: 'pending' }
  ]
}
```

### Sorting
```javascript
// Ascending
order: [['name', 'ASC']]

// Descending
order: [['createdAt', 'DESC']]

// Multiple fields
order: [
  ['name', 'ASC'],
  ['email', 'DESC']
]

// With include
order: [
  ['createdAt', 'DESC'],
  [{ model: Center, as: 'center' }, 'name', 'ASC']
]
```

### Pagination
```javascript
const page = req.query.page || 1;
const limit = req.query.limit || 10;

const { count, rows } = await User.findAndCountAll({
  where,
  limit,
  offset: (page - 1) * limit,
  order: [['createdAt', 'DESC']]
});

res.json({
  data: rows,
  total: count,
  pages: Math.ceil(count / limit),
  currentPage: page
});
```

### Limiting Fields
```javascript
// Include only
attributes: ['id', 'name', 'email']

// Exclude
attributes: { exclude: ['password', 'refreshTokens'] }

// Aliases
attributes: [
  'id',
  'name',
  ['createdAt', 'joinedAt']  // rename column
]
```

## Aggregation

### Group By
```javascript
const summary = await Expense.findAll({
  attributes: [
    'category',
    [fn('SUM', col('amount')), 'total'],
    [fn('COUNT', col('id')), 'count'],
    [fn('AVG', col('amount')), 'average']
  ],
  where: { centerId },
  group: ['category'],
  raw: true
});

// Result:
// [
//   { category: 'Rent', total: 5000, count: 1, average: 5000 },
//   { category: 'Utilities', total: 800, count: 2, average: 400 }
// ]
```

### Available Aggregation Functions
```javascript
const { fn, col } = require('sequelize');

fn('SUM', col('amount'))       // Sum
fn('AVG', col('amount'))       // Average
fn('COUNT', col('id'))         // Count
fn('COUNT', col('DISTINCT id')) // Count distinct
fn('MIN', col('amount'))       // Minimum
fn('MAX', col('amount'))       // Maximum
fn('GROUP_CONCAT', col('name')) // Concatenate (MySQL)
```

### Complex Aggregation
```javascript
const stats = await Client.findAll({
  attributes: [
    'status',
    [fn('COUNT', col('id')), 'count'],
    [fn('SUM', col('amount')), 'revenue'],
    [fn('AVG', col('amount')), 'avgRevenue']
  ],
  where: { centerId },
  group: ['status'],
  raw: true
});
```

## Transactions

```javascript
const { sequelize } = require('../config/db');

try {
  const result = await sequelize.transaction(async (t) => {
    // All operations use this transaction
    const client = await Client.create({ name: 'John' }, { transaction: t });
    const seat = await Seat.create({ number: 'A1', clientId: client.id }, { transaction: t });
    return { client, seat };
  });
} catch (error) {
  // Transaction rolled back automatically
  console.error('Transaction failed:', error);
}
```

## Hooks (Lifecycle Events)

```javascript
// Before create
User.addHook('beforeCreate', async (user) => {
  user.email = user.email.toLowerCase();
});

// Before save (create or update)
User.addHook('beforeSave', async (user) => {
  if (user.changed('password')) {
    user.password = await bcrypt.hash(user.password, 12);
  }
});

// After create
User.addHook('afterCreate', async (user) => {
  console.log('User created:', user.id);
});

// Or define in model
sequelize.define('User', {
  // ...
}, {
  hooks: {
    beforeCreate: async (user) => {
      user.email = user.email.toLowerCase();
    }
  }
});
```

## Instance Methods

```javascript
const User = sequelize.define('User', { /* ... */ });

// Add method
User.prototype.myMethod = async function() {
  return this.name.toUpperCase();
};

// Usage
const user = await User.findByPk(1);
const result = await user.myMethod();
```

## Validations

```javascript
const User = sequelize.define('User', {
  email: {
    type: DataTypes.STRING,
    validate: {
      isEmail: true
    }
  },
  age: {
    type: DataTypes.INTEGER,
    validate: {
      min: 18,
      max: 120
    }
  },
  role: {
    type: DataTypes.ENUM('admin', 'user'),
    validate: {
      isIn: [['admin', 'user']]
    }
  }
});
```

## Common Patterns in This Project

### Finding with Related Data
```javascript
// From clients route
const client = await Client.findByPk(id, {
  include: [{ model: Center, as: 'center', attributes: ['id', 'name'] }]
});
```

### Pagination with Search
```javascript
// From clients route
const { count, rows } = await Client.findAndCountAll({
  where: {
    centerId: center,
    status: status,
    [Op.or]: [
      { name: { [Op.iLike]: `%${search}%` } },
      { email: { [Op.iLike]: `%${search}%` } }
    ]
  },
  include: [{ model: Center, as: 'center', attributes: ['id', 'name'] }],
  order: [['name', 'ASC']],
  limit: Number(limit),
  offset: (Number(page) - 1) * Number(limit)
});
```

### Dashboard Stats
```javascript
// Aggregation example
const expenseStats = await Expense.findAll({
  attributes: [
    'category',
    [fn('SUM', col('amount')), 'total'],
    [fn('COUNT', col('id')), 'count']
  ],
  where: { centerId },
  group: ['category'],
  raw: true
});
```

### Updating with Conditions
```javascript
// From booking route
const booking = await Booking.findByPk(id);
if (!booking) return res.status(404).json({ error: 'Not found' });
await booking.update({ status: 'confirmed' });
```

---

## Troubleshooting

### Common Errors

**"Cannot find foreign key"**
- Ensure relationship is defined in models/index.js
- Use correct foreignKey name (usually `${model}Id`)

**"Attribute not found in group"**
- When using group by, all non-aggregated fields must be in group
- Or add to `attributes` with aggregation function

**"Transaction not passed"**
- For operations within transaction, add `{ transaction: t }` option
- Affects: create, update, destroy, etc.

**"Model is not defined"**
- Ensure model is imported from models/index.js
- Not just from individual model file

---

## Resources

- **Sequelize Docs:** https://sequelize.org/api/v6/
- **PostgreSQL Operators:** https://www.postgresql.org/docs/current/functions-comparison.html
- **SQL Functions:** https://www.postgresql.org/docs/current/functions.html

require('dotenv').config();

// Polyfill Web Fetch globals for Node 16 before importing @libsql/client
if (!globalThis.fetch || !globalThis.Headers) {
  const nodeFetch = require('node-fetch');
  globalThis.fetch = nodeFetch;
  globalThis.Headers = nodeFetch.Headers;
  globalThis.Request = nodeFetch.Request;
  globalThis.Response = nodeFetch.Response;
}

const express = require('express');
const path = require('path');
const { db, initDatabase } = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.post('/api/checkout', async (req, res) => {
  try {
    const { customer, items, total, currency } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: 'Cart is empty' });
    }

    const orderId = 'DB-' + Math.floor(100000 + Math.random() * 900000);
    const totalKes = Number(total) || 0;
    const activeCurrency = currency === 'USD' ? 'USD' : 'KES';
    const customerName = customer && customer.name ? String(customer.name).trim() : 'Guest';
    const customerPhone = customer && customer.phone ? String(customer.phone).trim() : '';
    const deliveryAddress = customer && customer.address ? String(customer.address).trim() : '';
    const paymentMethod = customer && customer.paymentMethod ? String(customer.paymentMethod) : 'mpesa';

    const statements = [
      {
        sql: `INSERT INTO orders (
          order_ref, customer_name, customer_phone, delivery_address,
          payment_method, currency, total_kes, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          orderId,
          customerName,
          customerPhone,
          deliveryAddress,
          paymentMethod,
          activeCurrency,
          totalKes,
          'RECEIVED'
        ]
      }
    ];

    for (const item of items) {
      statements.push({
        sql: `INSERT INTO order_items (
          order_ref, product_id, product_name, size, qty, price_kes
        ) VALUES (?, ?, ?, ?, ?, ?)`,
        args: [
          orderId,
          Number(item.id) || 0,
          String(item.name || ''),
          String(item.size || ''),
          Number(item.qty) || 1,
          Number(item.priceKES) || 0
        ]
      });
    }

    await db.batch(statements, 'write');

    return res.json({
      success: true,
      orderId,
      message: 'Order received and saved to Turso database'
    });
  } catch (err) {
    console.error('Checkout DB error:', err);
    return res.status(500).json({
      success: false,
      message: 'Failed to save order to database'
    });
  }
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

initDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`David Boutique running at http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Database initialization failed:', err);
    process.exit(1);
  });
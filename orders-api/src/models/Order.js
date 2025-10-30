const pool = require("@db");
const productModel = require("./Product");

const health = async () => {
  try {
    await pool.query("SELECT 1");
  } catch (error) {
    throw error;
  }
};

const insertItem = async (orderId, { productId, qty }) => {
  const query = `INSERT INTO order_items (order_id, product_id, qty, unit_price_cents, subtotal_cents) VALUES (?, ?, ?, ?, ?)`;
  const price = await productModel.findById(productId).price_cents;
  const subtotal = price * qty;

  try {
    const [result] = await pool.query(query, [
      orderId,
      productId,
      qty,
      price,
      subtotal,
    ]);
    return result;
  } catch (error) {
    throw error;
  }
};

const decrementStock = async (productId, qty) => {
  const query = `UPDATE products SET stock = stock - ? WHERE id = ?`;

  try {
    const [result] = await pool.query(query, [qty, productId]);
    return result;
  } catch (error) {
    throw error;
  }
};

const findById = async (id) => {
  const query = `SELECT * FROM orders WHERE id = ?`;
  const [rows] = await pool.query(query, [id]);
  return rows.shift();
};

const filter = async (
  status = "",
  from = "",
  to = "",
  cursor = 0,
  limit = 10
) => {
  const conditions = ["id > ?"];
  const params = [cursor];

  if (status) {
    conditions.push("status = ?");
    params.push(status);
  }

  if (from) {
    conditions.push("created_at >= ?");
    params.push(from);
  }

  if (to) {
    conditions.push("created_at <= ?");
    params.push(to);
  }

  const whereClause = `WHERE ${conditions.join(" AND ")}`;
  const query = `
    SELECT * FROM orders
    ${whereClause}
    ORDER BY id ASC
    LIMIT ?
  `;
  params.push(limit);

  const [rows] = await pool.query(query, params);
  return rows;
};

const confirm = async (id) => {
  const query = `UPDATE orders SET status = 'CONFIRMED' WHERE id = ? AND status = 'CREATED'`;

  try {
    const [result] = await pool.query(query, [id]);
    return result;
  } catch (error) {
    throw error;
  }
};

const saveIdempotencyKey = async (
  key,
  response,
  targetType,
  targetId,
  status
) => {
  const query = `
    INSERT INTO idempotency_keys (\`key\`, target_type, target_id, status, response_body)
    VALUES (?, ?, ?, ?, ?)
  `;

  try {
    const [result] = await pool.query(query, [
      key,
      targetType,
      targetId,
      status,
      response,
    ]);
    return result;
  } catch (error) {
    throw error;
  }
};

const findIdempotencyKey = async (key) => {
  const query = `SELECT response_body FROM idempotency_keys WHERE \`key\` = ?`;

  try {
    const [result] = await pool.query(query, [key]);
    return result;
  } catch (error) {
    throw error;
  }
};

const getItems = async (orderId) => {
  const query = `
    SELECT oi.product_id, oi.qty, p.name, p.price_cents
    FROM order_items oi
    JOIN products p ON p.id = oi.product_id
    WHERE oi.order_id = ?
  `;

  try {
    const [result] = await pool.query(query, [orderId]);
    return result;
  } catch (error) {
    throw error;
  }
};

const create = async (customerId, items) => {
  let total = 0;
  let orderId = null;

  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    const enrichedItems = [];

    for (const item of items) {
      const [rows] = await conn.query(
        "SELECT stock, price_cents FROM products WHERE id = ? FOR UPDATE",
        [item.product_id]
      );
      const product = rows.shift();
      if (!product || product.stock < item.qty) {
        throw new Error(`Insufficient stock for product ${item.product_id}`);
      }

      const subtotal = product.price_cents * item.qty;
      total += subtotal;

      enrichedItems.push({
        ...item,
        unit_price_cents: product.price_cents,
        subtotal_cents: subtotal,
      });
    }

    const [orderResult] = await conn.query(
      "INSERT INTO orders (customer_id, total_cents) VALUES (?, ?)",
      [customerId, total]
    );
    orderId = orderResult.insertId;

    for (const item of enrichedItems) {
      await conn.query(
        `INSERT INTO order_items (order_id, product_id, qty, unit_price_cents, subtotal_cents)
     VALUES (?, ?, ?, ?, ?)`,
        [
          orderId,
          item.product_id,
          item.qty,
          item.unit_price_cents,
          item.subtotal_cents,
        ]
      );

      await conn.query("UPDATE products SET stock = stock - ? WHERE id = ?", [
        item.qty,
        item.product_id,
      ]);
    }
    await conn.commit();
    return { orderId, total };
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
};

const cancel = async (orderId) => {
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    await conn.query("UPDATE orders SET status = 'CANCELED' WHERE id = ?", [
      orderId,
    ]);

    const [items] = await conn.query(
      "SELECT product_id, qty FROM order_items WHERE order_id = ?",
      [orderId]
    );

    for (const item of items) {
      await conn.query("UPDATE products SET stock = stock + ? WHERE id = ?", [
        item.qty,
        item.product_id,
      ]);
    }

    await conn.commit();
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
};

module.exports = {
  health,
  create,
  insertItem,
  decrementStock,
  findById,
  filter,
  confirm,
  cancel,
  saveIdempotencyKey,
  findIdempotencyKey,
  getItems,
};

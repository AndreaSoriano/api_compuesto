const pool = require("@db");

const create = async ({ sku, name, price, stock }) => {
  const query = `INSERT INTO products (sku, name, price_cents, stock) VALUES (?, ?, ?, ?)`;

  try {
    const [result] = await pool.query(query, [sku, name, price, stock]);
    return result;
  } catch (error) {
    throw error;
  }
};

const update = async (id, { price, stock }) => {
  const fields = [];
  const values = [];

  if (price !== undefined) {
    fields.push("price_cents = ?");
    values.push(price);
  }
  if (stock !== undefined) {
    fields.push("stock = ?");
    values.push(stock);
  }

  if (fields.length === 0) {
    throw new Error("No fields to update");
  }

  const query = `UPDATE products SET ${fields.join(", ")} WHERE id = ?`;
  values.push(id);

  try {
    const [result] = await pool.query(query, values);
    return result;
  } catch (error) {
    throw error;
  }
};

const findById = async (id) => {
  const query = `SELECT * FROM products WHERE id = ?`;

  try {
    const [rows] = await pool.query(query, [id]);
    return rows.shift();
  } catch (error) {
    throw error;
  }
};

const filter = async (search = "", cursor = 0, limit = 10) => {
  const query = `
    SELECT * FROM products
    WHERE (? = '' OR name LIKE CONCAT('%', ?, '%'))
      AND id > ?
    ORDER BY id ASC
    LIMIT ?
  `;

  try {
    const [rows] = await pool.query(query, [search, search, cursor, limit]);
    return rows;
  } catch (error) {
    throw error;
  }
};

module.exports = {
  create,
  update,
  findById,
  filter,
};

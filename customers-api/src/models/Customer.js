const pool = require("@db");

const health = async () => {
  try {
    await pool.query("SELECT 1");
  } catch (error) {
    throw error;
  }
};

const create = async ({ name, email, phone }) => {
  const query = `INSERT INTO customers (name, email, phone) VALUES (?,?,?)`;

  try {
    const [result] = await pool.query(query, [name, email, phone]);
    return result;
  } catch (error) {
    throw error;
  }
};

const findById = async (id) => {
  const query = `SELECT * FROM customers WHERE id = ? AND deleted_at IS NULL`;

  try {
    const [rows] = await pool.query(query, [id]);
    return rows.shift();
  } catch (error) {
    throw error;
  }
};

const filter = async (search, cursor, limit) => {
  const query = `
      SELECT *
      FROM customers
      WHERE (? = '' OR name LIKE CONCAT('%', ?, '%') OR email LIKE CONCAT('%', ?, '%'))
        AND id > ?
        AND deleted_at IS NULL
      ORDER BY id ASC
      LIMIT ?
    `;

  try {
    const [rows] = await pool.query(query, [
      search,
      search,
      search,
      cursor,
      limit,
    ]);
    return rows;
  } catch (error) {
    throw error;
  }
};

const update = async (id, { name, email, phone }) => {
  const sql = `UPDATE customers SET name = ?, email = ?, phone = ? WHERE id = ? AND deleted_at IS NULL`;

  try {
    const [result] = await pool.query(sql, [name, email, phone, id]);
    return result;
  } catch (error) {
    throw error;
  }
};

const destroy = async (id) => {
  const sql = `UPDATE customers SET deleted_at = NOW() WHERE id = ? AND deleted_at IS NULL`;

  try {
    const [result] = await pool.query(sql, [id]);
    return result;
  } catch (error) {
    throw error;
  }
};

module.exports = {
  health,
  create,
  findById,
  filter,
  update,
  destroy,
};

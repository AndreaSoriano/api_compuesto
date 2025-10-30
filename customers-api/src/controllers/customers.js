const { z } = require("zod");
const model = require("../models/Customer");

const customerValidate = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  phone: z.string().min(7).optional(),
});

const health = async (req, res) => {
  try {
    await model.health();
    return res.status(200).json({
      db: "ok",
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return res.status(500).json({
      db: "fail",
      error: error.message,
    });
  }
};

const store = async ({ body }, res) => {
  const parse = customerValidate.safeParse(body);
  if (!parse.success) {
    return res
      .status(400)
      .json({ error: "Invalid payload", details: parse.error.errors });
  }
  try {
    const result = await model.create(parse.data);
    return res.status(201).json({
      id: result.insertId,
      ...body,
    });
  } catch (error) {
    console.error("Customer creation failed:", error.message);
    return res
      .status(500)
      .json({ error: "Database error", details: error.message });
  }
};

const index = async ({ query }, res) => {
  const { search = "", cursor = 0, limit = 10 } = query;

  try {
    const customers = await model.filter(search, Number(cursor), Number(limit));
    const nextCursor =
      customers.length > 0 ? customers[customers.length - 1].id : null;

    return res.json({
      results: customers,
      nextCursor,
    });
  } catch (error) {
    console.error("Customer list failed:", error.message);
    return res
      .status(500)
      .json({ error: "Database error", details: error.message });
  }
};

const show = async ({ params }, res) => {
  const { id } = params;

  try {
    const customer = await model.findById(Number(id));
    if (!customer) {
      return res.status(404).json({ error: "Customer not found" });
    }

    return res.json(customer);
  } catch (error) {
    console.error("Customer detail failed:", error.message);
    return res
      .status(500)
      .json({ error: "Database error", details: error.message });
  }
};

const update = async ({ params, body }, res) => {
  const { id } = params;
  const parse = customerValidate.safeParse(body);
  if (!parse.success) {
    return res
      .status(400)
      .json({ error: "Invalid payload", details: parse.error.errors });
  }

  try {
    const result = await model.update(Number(id), parse.data);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Customer not found or deleted" });
    }

    return res.json({ success: true, updated: body });
  } catch (error) {
    console.error("Customer update failed:", error.message);
    return res
      .status(500)
      .json({ error: "Database error", details: error.message });
  }
};

const destroy = async ({ params }, res) => {
  const { id } = params;

  try {
    const result = await model.destroy(Number(id));
    if (result.affectedRows === 0) {
      return res
        .status(404)
        .json({ error: "Customer not found or already deleted" });
    }

    return res.json({ success: true, deletedAt: new Date().toISOString() });
  } catch (error) {
    console.error("Customer deletion failed:", error.message);
    return res
      .status(500)
      .json({ error: "Database error", details: error.message });
  }
};

module.exports = {
  health,
  store,
  index,
  show,
  update,
  destroy,
};

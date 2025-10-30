const model = require("../models/Order");
const axios = require("axios");

const health = async (req, res) => {
  try {
    await model.health();
    return res.status(201).json({
      db: "ok",
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return res.status(500).json({
      db: "fail",
      error: err.message,
    });
  }
};

const store = async ({ body }, res) => {
  const { customer_id, items } = body;
  if (!customer_id || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: "Invalid payload" });
  }

  try {
    const customerRes = await axios.get(
      `${process.env.CUSTOMERS_INTERNAL_BASE}/internal/customers/${customer_id}`,
      { headers: { Authorization: `Bearer ${process.env.SERVICE_TOKEN}` } }
    );
    if (!customerRes.data) {
      return res.status(404).json({ error: "Customer not found" });
    }

    try {
      const { orderId, total } = await model.create(customer_id, items);

      return res.status(201).json({ id: orderId, status: "CREATED", total });
    } catch (err) {
      return res.status(400).json({ error: err.message });
    }
  } catch (err) {
    return res
      .status(500)
      .json({ error: "Customer validation failed", details: err.message });
  }
};

const index = async ({ query }, res) => {
  const { status = "", from = "", to = "", cursor = 0, limit = 10 } = query;

  try {
    const orders = await model.filter(
      status,
      from,
      to,
      Number(cursor),
      Number(limit)
    );

    const nextCursor = orders.length > 0 ? orders[orders.length - 1].id : null;

    return res.json({
      results: orders,
      nextCursor,
    });
  } catch (error) {
    console.error("Order list failed:", error.message);
    return res
      .status(500)
      .json({ error: "Database error", details: error.message });
  }
};

const show = async ({ params }, res) => {
  const { id } = params;
  try {
    const order = await model.findById(Number(id));
    if (!order) return res.status(404).json({ error: "Order not found" });

    const items = await model.getItems(order.id);
    return res.json({ ...order, items });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

const confirm = async ({ params, headers }, res) => {
  const { id } = params;
  const key = headers["x-idempotency-key"];
  if (!key) return res.status(400).json({ error: "Missing X-Idempotency-Key" });

  try {
    const existing = await model.findIdempotencyKey(key);
    if (existing?.response_body)
      return res.json(JSON.parse(existing.response_body));

    const result = await model.confirm(Number(id));
    if (result.affectedRows === 0) {
      return res
        .status(400)
        .json({ error: "Order not found or already confirmed" });
    }

    const response = { success: true, status: "CONFIRMED" };
    await model.saveIdempotencyKey(
      key,
      JSON.stringify(response),
      "ORDER_CONFIRM",
      Number(id),
      "SUCCESS"
    );
    return res.json(response);
  } catch (err) {
    const response = { success: false };
    await model.saveIdempotencyKey(
      key,
      JSON.stringify(response),
      "ORDER_CONFIRM",
      Number(id),
      "FAILED"
    );
    console.error("Order confirm failed:", err.message);
    return res
      .status(500)
      .json({ error: "Database error", details: err.message });
  }
};

const cancel = async ({ params }, res) => {
  const { id } = params;
  try {
    const order = await model.findById(Number(id));
    if (!order) return res.status(404).json({ error: "Order not found" });

    const createdAt = new Date(order.created_at);
    const now = new Date();
    const diffMinutes = (now - createdAt) / 60000;

    const canCancel =
      order.status === "CREATED" ||
      (order.status === "CONFIRMED" && diffMinutes <= 10);

    if (!canCancel) {
      return res.status(400).json({ error: "Cannot cancel after 10 minutes" });
    }

    try {
      await model.cancel(order.id);
      return res.json({ success: true, status: "CANCELLED" });
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

module.exports = { health, index, show, store, confirm, cancel };

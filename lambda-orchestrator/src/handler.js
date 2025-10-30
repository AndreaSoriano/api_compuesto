const axios = require("axios");

module.exports.orchestrate = async (event) => {
  const body = JSON.parse(event.body);
  const { customer_id, items, idempotency_key, correlation_id = null } = body;

  if (
    !customer_id ||
    !Array.isArray(items) ||
    items.length === 0 ||
    !idempotency_key
  ) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: "Invalid payload" }),
    };
  }

  try {
    const customerRes = await axios.get(
      `${process.env.CUSTOMERS_URL}/internal/customers/${customer_id}`,
      { headers: { Authorization: `Bearer ${process.env.SERVICE_TOKEN}` } }
    );
    const customer = customerRes.data;

    const orderRes = await axios.post(`${process.env.ORDERS_URL}/orders`, {
      customer_id,
      items,
    });
    const order = orderRes.data;

    const confirmRes = await axios.post(
      `${process.env.ORDERS_URL}/orders/${order.id}/confirm`,
      {},
      {
        headers: {
          "X-Idempotency-Key": idempotency_key,
        },
      }
    );

    const confirmedOrder = {
      id: order.id,
      status: "CONFIRMED",
      total_cents: Math.round(order.total * 100),
      items: items.map((item) => ({
        product_id: item.product_id,
        qty: item.qty,
        unit_price_cents: Math.round(order.unit_prices[item.product_id] * 100),
        subtotal_cents: Math.round(
          order.unit_prices[item.product_id] * item.qty * 100
        ),
      })),
    };

    return {
      statusCode: 201,
      body: JSON.stringify({
        success: true,
        correlationId: correlation_id,
        data: {
          customer,
          order: confirmedOrder,
        },
      }),
    };
  } catch (err) {
    console.error("Orchestration failed:", err.message);
    return {
      statusCode: 500,
      body: JSON.stringify({
        error: "Orchestration error",
        details: err.message,
      }),
    };
  }
};

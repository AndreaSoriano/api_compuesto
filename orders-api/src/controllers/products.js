const model = require("../models/Product");
const { z } = require("zod");

const productCreateValidate = z.object({
  sku: z.string().min(1),
  name: z.string().min(1, "Name is required"),
  price: z.number().nonnegative("Price must be >= 0"),
  stock: z.number().int().nonnegative("Stock must be >= 0"),
});

const productUpdateValidate = z
  .object({
    price: z.number().nonnegative().optional(),
    stock: z.number().int().nonnegative().optional(),
  })
  .refine((data) => data.price !== undefined || data.stock !== undefined, {
    message: "At least one field (price or stock) must be provided",
  });

const store = async ({ body }, res) => {
  const parse = productCreateValidate.safeParse(body);
  if (!parse.success) {
    return res
      .status(400)
      .json({ error: "Invalid payload", details: parse.error.errors });
  }

  try {
    const result = await model.create(parse.data);
    return res.status(201).json({ id: result.insertId, ...body });
  } catch (err) {
    return res
      .status(500)
      .json({ error: "Database error", details: err.message });
  }
};

const update = async ({ params, body }, res) => {
  const { id } = params;

  const parse = productUpdateValidate.safeParse(body);
  if (!parse.success) {
    return res
      .status(400)
      .json({ error: "Invalid payload", details: parse.error.errors });
  }

  try {
    const result = await model.update(Number(id), body);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Product not found" });
    }

    return res.json({ success: true, ...body });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
};

const show = async ({ params }, res) => {
  const { id } = params;

  try {
    const product = await model.findById(Number(id));
    if (!product) {
      return res.status(404).json({ error: "Product not found" });
    }
    return res.json(product);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

const index = async ({ query }, res) => {
  const { search = "", cursor = 0, limit = 10 } = query;

  try {
    const products = await model.filter(search, Number(cursor), Number(limit));
    const nextCursor =
      products.length > 0 ? products[products.length - 1].id : null;

    return res.json({ results: products, nextCursor });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

module.exports = { store, update, show, index };

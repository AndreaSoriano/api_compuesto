console.log("Starting orders-api...");
require("module-alias/register");

const express = require("express");
const swaggerUi = require("swagger-ui-express");
const swaggerDocument = require("../docs/customers-api.json");

const app = express();
app.use(express.json());
app.use("/docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));

const OrdersRoutes = require("./routes/orders");
const ProductsRoutes = require("./routes/products");

app.use(OrdersRoutes);
app.use(ProductsRoutes);

app.listen(3002, () => {
  console.log("orders-api running on port 3002");
});

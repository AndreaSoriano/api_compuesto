console.log("Starting customers-api...");
require("module-alias/register");
require("dotenv").config();

const express = require("express");
const swaggerUi = require("swagger-ui-express");
const swaggerDocument = require("../docs/customers-api.json");

const app = express();
app.use(express.json());
app.use("/docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));

const CustomersRoutes = require("./routes");

app.use(CustomersRoutes);

app.listen(3001, () => {
  console.log("orders-api running on port 3001");
});

const { Router } = require("express");
const controller = require("../controllers/products");

const router = Router();

router.post("/products", controller.store);
router.patch("/products/:id", controller.update);
router.get("/products/:id", controller.show);
router.get("/products", controller.index);

module.exports = router;

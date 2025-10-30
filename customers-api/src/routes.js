const { Router } = require("express");
const controller = require("./controllers/customers");
const authServiceToken = require("../middlewares/authServiceToken");

const router = Router();

router.get("/health", controller.health);
router.get("/customers", controller.index);
router.get("/customers/:id", controller.show);
router.post("/customers", controller.store);
router.put("/customers/:id", controller.update);
router.delete("/customers/:id", controller.destroy);
router.get("/internal/customers/:id", authServiceToken, controller.show);

module.exports = router;

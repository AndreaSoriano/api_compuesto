const { Router } = require("express");
const controller = require("../controllers/orders");

const router = Router();

router.get("/health", controller.health);
router.get("/orders", controller.index);
router.get("/orders/:id", controller.show);
router.post("/orders", controller.store);
router.post("/orders/:id/confirm", controller.confirm);
router.post("/orders/:id/cancel", controller.cancel);

module.exports = router;

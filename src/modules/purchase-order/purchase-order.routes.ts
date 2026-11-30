import { Router } from "express";
import { purchaseOrderController } from "./purchase-order.controller.ts";
import { createPurchaseOrderSchema, updatePurchaseOrderSchema } from "./purchase-order.validation.ts";
import { validateBody } from "../../common/middleware/validate-body.ts";
import { forbidRole } from "../../common/middleware/require-role.ts";

const router = Router();

router.post("/", forbidRole("admin"), validateBody(createPurchaseOrderSchema), purchaseOrderController.create);
router.get("/", purchaseOrderController.getAll);
router.get("/:id", purchaseOrderController.getById);
router.put("/:id", forbidRole("admin"), validateBody(updatePurchaseOrderSchema), purchaseOrderController.update);
router.patch("/:id", forbidRole("admin"), validateBody(updatePurchaseOrderSchema), purchaseOrderController.update);
router.delete("/:id", forbidRole("admin"), purchaseOrderController.delete);

export default router;

import { Router } from "express";
import { penawaranController } from "./penawaran.controller.ts";
import { createPenawaranSchema, updatePenawaranSchema } from "./penawaran.validation.ts";
import { validateBody } from "../../common/middleware/validate-body.ts";
import { forbidRole } from "../../common/middleware/require-role.ts";

const router = Router();

router.post("/", forbidRole("admin"), validateBody(createPenawaranSchema), penawaranController.create);
router.get("/", penawaranController.getAll);
router.get("/:id", penawaranController.getById);
router.put("/:id", forbidRole("admin"), validateBody(updatePenawaranSchema), penawaranController.update);
router.patch("/:id", forbidRole("admin"), validateBody(updatePenawaranSchema), penawaranController.update);
router.delete("/:id", forbidRole("admin"), penawaranController.delete);

export default router;

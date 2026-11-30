import { Router } from "express";
import { tiketController } from "./tiket.controller.ts";
import { createTiketSchema, updateTiketSchema } from "./tiket.validation.ts";
import { validateBody } from "../../common/middleware/validate-body.ts";
import { forbidRole } from "../../common/middleware/require-role.ts"; 

const router = Router();

router.post("/", forbidRole("admin"), validateBody(createTiketSchema), tiketController.create);
router.get("/", tiketController.getAll);
router.get("/:id", tiketController.getById);
router.put("/:id", forbidRole("admin"), validateBody(updateTiketSchema), tiketController.update);
router.patch("/:id", forbidRole("admin"), validateBody(updateTiketSchema), tiketController.update);
router.delete("/:id", forbidRole("admin"), tiketController.delete);

export default router;

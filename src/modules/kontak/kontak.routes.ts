import { Router } from "express";
import { kontakController } from "./kontak.controller.ts";
import { createKontakSchema, updateKontakSchema } from "./kontak.validation.ts";
import { validateBody } from "../../common/middleware/validate-body.ts";
import { forbidRole } from "../../common/middleware/require-role.ts";

const router = Router();

router.post("/", forbidRole("admin"), validateBody(createKontakSchema), kontakController.create);
router.get("/", kontakController.getAll);
router.get("/:id", kontakController.getById);
router.put("/:id", forbidRole("admin"), validateBody(updateKontakSchema), kontakController.update);
router.patch("/:id", forbidRole("admin"), validateBody(updateKontakSchema), kontakController.update);
router.delete("/:id", forbidRole("admin"), kontakController.delete);

export default router;

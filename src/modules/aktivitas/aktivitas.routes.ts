import { Router } from "express";
import { aktivitasController } from "./aktivitas.controller.ts";
import { createAktivitasSchema, updateAktivitasSchema } from "./aktivitas.validation.ts";
import { validateBody } from "../../common/middleware/validate-body.ts";
import { forbidRole } from "../../common/middleware/require-role.ts";

const router = Router();

router.post("/", forbidRole("admin"), validateBody(createAktivitasSchema), aktivitasController.create);
router.get("/", aktivitasController.getAll);
router.get("/:id", aktivitasController.getById);
router.put("/:id", forbidRole("admin"), validateBody(updateAktivitasSchema), aktivitasController.update);
router.patch("/:id", forbidRole("admin"), validateBody(updateAktivitasSchema), aktivitasController.update);
router.delete("/:id", forbidRole("admin"), aktivitasController.delete);

export default router;

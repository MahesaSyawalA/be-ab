import { Router } from "express";
import { tahapKanbanController } from "./tahap-kanban.controller.ts";
import { createTahapKanbanSchema, updateTahapKanbanSchema } from "./tahap-kanban.validation.ts";
import { validateBody } from "../../common/middleware/validate-body.ts";
import { forbidRole } from "../../common/middleware/require-role.ts";

const router = Router();

router.post("/", forbidRole("admin"), validateBody(createTahapKanbanSchema), tahapKanbanController.create);
router.get("/", tahapKanbanController.getAll);
router.get("/:id", tahapKanbanController.getById);
router.put("/:id", forbidRole("admin"), validateBody(updateTahapKanbanSchema), tahapKanbanController.update);
router.patch("/:id", forbidRole("admin"), validateBody(updateTahapKanbanSchema), tahapKanbanController.update);
router.delete("/:id", forbidRole("admin"), tahapKanbanController.delete);

export default router;

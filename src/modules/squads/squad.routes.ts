import { Router } from "express";
import { squadsController } from "./squad.controller.ts";
import { createSquadSchema, updateSquadSchema } from "./squad.validation.ts";
import { validateBody } from "../../common/middleware/validate-body.ts";
import { forbidRole } from "../../common/middleware/require-role.ts";

const router = Router();

router.post("/", forbidRole("admin"), validateBody(createSquadSchema), squadsController.create);
router.get("/", squadsController.getAll);
router.get("/:id", squadsController.getById);
router.put("/:id", forbidRole("admin"), validateBody(updateSquadSchema), squadsController.update);
router.patch("/:id", forbidRole("admin"), validateBody(updateSquadSchema), squadsController.update);
router.delete("/:id", forbidRole("admin"), squadsController.delete);

export default router;
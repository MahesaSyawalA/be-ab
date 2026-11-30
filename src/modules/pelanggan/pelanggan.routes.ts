import { Router } from "express";
import { pelangganController } from "./pelanggan.controller.ts";
import { createPelangganSchema, updatePelangganSchema } from "./pelanggan.validation.ts";
import { validateBody } from "../../common/middleware/validate-body.ts";
import { uploadSingle } from "../../common/middleware/upload-file.ts";
import { forbidRole } from "../../common/middleware/require-role.ts";

const router = Router();

router.post("/", forbidRole("admin"), uploadSingle("file"), validateBody(createPelangganSchema), pelangganController.create);
router.get("/", pelangganController.getAll);
router.get("/:id", pelangganController.getById);
router.put("/:id", forbidRole("admin"), uploadSingle("file"), validateBody(updatePelangganSchema, { requireBodyOrFile: true }), pelangganController.update);
router.patch("/:id", forbidRole("admin"), uploadSingle("file"), validateBody(updatePelangganSchema, { requireBodyOrFile: true }), pelangganController.update);
router.delete("/:id", forbidRole("admin"), pelangganController.delete);

export default router;

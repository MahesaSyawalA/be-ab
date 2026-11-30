import { Router } from "express";
import { buktiKunjunganController } from "./bukti-kunjungan.controller.ts";
import { createBuktiKunjunganSchema, updateBuktiKunjunganSchema } from "./bukti-kunjungan.validation.ts";
import { validateBody } from "../../common/middleware/validate-body.ts";
import { buktiKunjunganUpload } from "./bukti-kunjungan.upload.ts";
import { forbidRole } from "../../common/middleware/require-role.ts";

const router = Router();

router.get("/", buktiKunjunganController.getAll);
router.get("/:id", buktiKunjunganController.getById);
router.delete("/:id", forbidRole("admin"), buktiKunjunganController.delete);
router.patch("/:id", forbidRole("admin"), buktiKunjunganUpload, validateBody(updateBuktiKunjunganSchema, { requireBodyOrFile: true }), buktiKunjunganController.update);
router.post("/",  forbidRole("admin"), buktiKunjunganUpload, validateBody(createBuktiKunjunganSchema), buktiKunjunganController.create);
router.put("/:id", forbidRole("admin"), buktiKunjunganUpload, validateBody(updateBuktiKunjunganSchema, { requireBodyOrFile: true }), buktiKunjunganController.update);

export default router;

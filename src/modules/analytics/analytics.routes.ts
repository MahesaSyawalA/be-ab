import { Router } from "express";
import { analyticsController } from "./analytics.controller.ts";
import { requireRole } from "../../common/middleware/require-role.ts";

const router = Router();

router.use(requireRole("sales_manager", "director", "admin"));
router.get("/siklus-penjualan", analyticsController.siklusPenjualan);
router.get("/performa-sales", analyticsController.performaSales);
router.get("/top-spenders", analyticsController.topSpenders);
router.get("/kunjungan-per-outlet", analyticsController.kunjunganPerOutlet);
router.get("/sales-closing-outlet", analyticsController.salesClosingOutlet);
router.get("/rekap-outlet-kunjungan-closing", analyticsController.rekapOutletKunjunganClosing);

export default router;

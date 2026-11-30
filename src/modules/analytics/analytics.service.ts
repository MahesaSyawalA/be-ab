import { cycleDays } from "../../common/utils/sales-cycle.ts";
import { hitungNilaiRevenue, type PoRevenue } from "../../common/utils/nilai-revenue.ts";
import { analyticsRepository as repo } from "./analytics.repository.ts";
import type {
  AnalyticsFilters,
  KunjunganClosingOutletItem,
  KunjunganPerOutletItem,
  LaporanOutletKunjunganClosingItem,
  OutletSalesKunjunganSummary,
  PerformaSales,
  PerformaSalesItem,
  RekapOutletKunjunganClosingResponse,
  SalesTopClosingOutletItem,
  SiklusPenjualan,
  TopSpenderItem,
} from "./analytics.types.ts";

const MS_PER_DAY = 86_400_000;

export const sumMoney = (values: number[]): number =>
  values.reduce((acc, v) => acc + Math.round(v * 100), 0) / 100;

const round1 = (n: number) => Math.round(n * 10) / 10;

export const roiPersen = (revenue: number, biaya: number | null): number | null =>
  biaya && biaya > 0 ? round1(((revenue - biaya) / biaya) * 100) : null;

export const periodMonths = (f: Pick<AnalyticsFilters, "from" | "to">): number =>
  Math.max(1, (f.to.getTime() - f.from.getTime()) / MS_PER_DAY / 30);

export function revenueDalamPeriode<
  T extends { status: string; tahap: { jenis_tahap: string }; purchase_order: PoRevenue[] },
>(tikets: T[], f: Pick<AnalyticsFilters, "from" | "to">): { tiket: T; nilai: number }[] {
  return tikets.flatMap((tiket) => {
    const r = hitungNilaiRevenue(tiket.status, tiket.tahap.jenis_tahap, tiket.purchase_order);
    return r && r.tanggal >= f.from && r.tanggal < f.to ? [{ tiket, nilai: r.nilai }] : [];
  });
}

function groupValues<T>(rows: T[], key: (r: T) => string, value: (r: T) => number): Map<string, number[]> {
  const map = new Map<string, number[]>();
  for (const r of rows) {
    const k = key(r);
    map.set(k, [...(map.get(k) ?? []), value(r)]);
  }
  return map;
}

export const analyticsService = {
  async siklusPenjualan(f: AnalyticsFilters): Promise<SiklusPenjualan> {
    const tikets = await repo.getClosedTikets(f);
    const items = tikets.flatMap((t) => {
      const durasi = cycleDays(
        t.riwayat_tahap.map((r) => ({ jenis_tahap: r.tahap_tujuan.jenis_tahap, waktu_pindah: r.waktu_pindah })),
        t.tanggal_penawaran_awal,
        t.tanggal_closing,
      );
      return durasi === null
        ? []
        : [
            {
              id_tiket: t.id_tiket,
              judul: t.judul,
              nama_outlet: t.pelanggan.nama_outlet,
              nama_sales: t.user.nama,
              tanggal_penawaran_awal: t.tanggal_penawaran_awal,
              tanggal_closing: t.tanggal_closing,
              durasi_hari: durasi,
            },
          ];
    });
    const hari = items.map((i) => i.durasi_hari);
    return {
      jumlah_tiket: items.length,
      rata_rata_hari: hari.length ? round1(hari.reduce((a, b) => a + b, 0) / hari.length) : null,
      tercepat_hari: hari.length ? Math.min(...hari) : null,
      terlama_hari: hari.length ? Math.max(...hari) : null,
      items: items.sort((a, b) => b.durasi_hari - a.durasi_hari),
    };
  },

  async performaSales(f: AnalyticsFilters): Promise<PerformaSales> {
    const [sales, visits, revenues, won] = await Promise.all([
      repo.getSales(f),
      repo.getVisits(f),
      repo.getRevenueTikets(f),
      repo.getWonCounts(f),
    ]);
    const kunjungan = groupValues(visits, (v) => v.id_user, () => 1);
    const rows = revenueDalamPeriode(revenues, f);
    const revenue = groupValues(rows, (r) => r.tiket.id_user, (r) => r.nilai);
    const wonBy = new Map(won.map((w) => [w.id_user, w._count._all]));
    const months = periodMonths(f);

    const items: PerformaSalesItem[] = sales.map((s) => {
      const jumlah = kunjungan.get(s.id_user)?.length ?? 0;
      const rev = sumMoney(revenue.get(s.id_user) ?? []);
      const biaya = s.biaya_bulanan === null ? null : Math.round(s.biaya_bulanan * months * 100) / 100;
      return {
        id_user: s.id_user,
        nama: s.nama,
        jumlah_kunjungan: jumlah,
        jumlah_tiket_won: wonBy.get(s.id_user) ?? 0,
        revenue: rev,
        revenue_per_kunjungan: jumlah ? Math.round(rev / jumlah) : null,
        biaya,
        roi_persen: roiPersen(rev, biaya),
      };
    });

    const totalRevenue = sumMoney(rows.map((r) => r.nilai));
    const withBiaya = items.filter((i) => i.biaya !== null);
    const totalBiaya = withBiaya.length ? sumMoney(withBiaya.map((i) => i.biaya as number)) : null;
    const revenueWithBiaya = sumMoney(withBiaya.map((i) => i.revenue));
    return {
      ringkasan: {
        total_revenue: totalRevenue,
        total_kunjungan: items.reduce((a, i) => a + i.jumlah_kunjungan, 0),
        total_biaya: totalBiaya,
        roi_persen: roiPersen(revenueWithBiaya, totalBiaya),
      },
      items: items.sort((a, b) => b.revenue - a.revenue),
    };
  },

  async topSpenders(f: AnalyticsFilters, limit: number): Promise<TopSpenderItem[]> {
    const rows = revenueDalamPeriode(await repo.getRevenueTikets(f), f);
    const byPelanggan = new Map<string, { info: TopSpenderItem; nilai: number[] }>();
    for (const { tiket, nilai } of rows) {
      const p = tiket.pelanggan;
      const cur = byPelanggan.get(p.id_pelanggan) ?? {
        info: {
          id_pelanggan: p.id_pelanggan,
          nama_outlet: p.nama_outlet,
          tipe_outlet: p.tipe_outlet,
          jumlah_po: 0,
          total_nilai_po: 0,
        },
        nilai: [],
      };
      cur.info.jumlah_po += 1;
      cur.nilai.push(nilai);
      byPelanggan.set(p.id_pelanggan, cur);
    }
    return [...byPelanggan.values()]
      .map(({ info, nilai }) => ({ ...info, total_nilai_po: sumMoney(nilai) }))
      .sort((a, b) => b.total_nilai_po - a.total_nilai_po)
      .slice(0, limit);
  },

  async kunjunganPerOutlet(f: AnalyticsFilters): Promise<KunjunganPerOutletItem[]> {
    const [pelangganList, revenueRows] = await Promise.all([
      repo.getAllPelangganWithStats(f),
      revenueDalamPeriode(await repo.getRevenueTikets(f), f),
    ]);

    const revByPelanggan = new Map<string, number[]>();
    for (const { tiket, nilai } of revenueRows) {
      const id = tiket.pelanggan.id_pelanggan;
      revByPelanggan.set(id, [...(revByPelanggan.get(id) ?? []), nilai]);
    }

    const items: KunjunganPerOutletItem[] = pelangganList.map((p) => {
      let total_kunjungan = 0;
      for (const t of p.tiket) {
        total_kunjungan += t.aktivitas.length;
      }

      return {
        id_pelanggan: p.id_pelanggan,
        nama_outlet: p.nama_outlet,
        tipe_outlet: p.tipe_outlet,
        alamat: p.alamat,
        total_kunjungan,
        jumlah_tiket: p.tiket.length,
        total_revenue: sumMoney(revByPelanggan.get(p.id_pelanggan) ?? []),
      };
    });

    return items.sort((a, b) => b.total_kunjungan - a.total_kunjungan);
  },

  async salesClosingOutlet(f: AnalyticsFilters): Promise<SalesTopClosingOutletItem[]> {
    const [salesList, wonTikets, visits, revenueRows] = await Promise.all([
      repo.getSales(f),
      repo.getWonTiketsWithDetails(f),
      repo.getVisits(f),
      revenueDalamPeriode(await repo.getRevenueTikets(f), f),
    ]);

    const revByTiket = new Map<string, number>();
    for (const { tiket, nilai } of revenueRows) {
      revByTiket.set(tiket.id_tiket, nilai);
    }

    const visitsBySalesAndOutlet = new Map<string, Map<string, { count: number; info: { id_pelanggan: string; nama_outlet: string; tipe_outlet: string } }>>();
    for (const v of visits) {
      const salesId = v.id_user;
      const p = v.tiket?.pelanggan;
      if (!p) continue;

      if (!visitsBySalesAndOutlet.has(salesId)) {
        visitsBySalesAndOutlet.set(salesId, new Map());
      }
      const outletMap = visitsBySalesAndOutlet.get(salesId)!;
      const existing = outletMap.get(p.id_pelanggan) ?? { count: 0, info: p };
      existing.count += 1;
      outletMap.set(p.id_pelanggan, existing);
    }

    const wonBySales = new Map<string, typeof wonTikets>();
    for (const wt of wonTikets) {
      const salesId = wt.id_user;
      wonBySales.set(salesId, [...(wonBySales.get(salesId) ?? []), wt]);
    }

    return salesList.map((s) => {
      const myWon = wonBySales.get(s.id_user) ?? [];
      const outletVisitsMap = visitsBySalesAndOutlet.get(s.id_user);

      let outletTerbanyak: SalesTopClosingOutletItem["outlet_terbanyak_dikunjungi"] = null;
      let maxVisit = -1;
      let totalKunjungan = 0;

      if (outletVisitsMap) {
        for (const [_, data] of outletVisitsMap.entries()) {
          totalKunjungan += data.count;
          if (data.count > maxVisit) {
            maxVisit = data.count;
            outletTerbanyak = {
              id_pelanggan: data.info.id_pelanggan,
              nama_outlet: data.info.nama_outlet,
              tipe_outlet: data.info.tipe_outlet,
              jumlah_kunjungan: data.count,
            };
          }
        }
      }

      const outletClosingMap = new Map<string, KunjunganClosingOutletItem>();
      let totalRev = 0;

      for (const wt of myWon) {
        const p = wt.pelanggan;
        const rev = revByTiket.get(wt.id_tiket) ?? 0;
        totalRev += rev;

        const visitCount = outletVisitsMap?.get(p.id_pelanggan)?.count ?? 0;
        const cur = outletClosingMap.get(p.id_pelanggan) ?? {
          id_pelanggan: p.id_pelanggan,
          nama_outlet: p.nama_outlet,
          tipe_outlet: p.tipe_outlet,
          alamat: p.alamat,
          jumlah_tiket_closing: 0,
          total_kunjungan: visitCount,
          total_revenue: 0,
        };
        cur.jumlah_tiket_closing += 1;
        cur.total_revenue += rev;
        outletClosingMap.set(p.id_pelanggan, cur);
      }

      const daftarOutletClosing = [...outletClosingMap.values()].sort(
        (a, b) => b.total_kunjungan - a.total_kunjungan || b.jumlah_tiket_closing - a.jumlah_tiket_closing,
      );

      return {
        id_user: s.id_user,
        nama_sales: s.nama,
        id_squad: s.id_squad,
        nama_squad: s.squad?.nama_squad ?? null,
        total_tiket_closing: myWon.length,
        total_revenue: sumMoney([totalRev]),
        total_kunjungan: totalKunjungan,
        outlet_terbanyak_dikunjungi: outletTerbanyak,
        daftar_outlet_closing: daftarOutletClosing,
      };
    }).sort((a, b) => b.total_tiket_closing - a.total_tiket_closing || b.total_revenue - a.total_revenue);
  },

  async rekapOutletKunjunganClosing(f: AnalyticsFilters): Promise<RekapOutletKunjunganClosingResponse> {
    const [pelangganList, visits, wonTikets, revenueRows, salesList] = await Promise.all([
      repo.getAllPelangganWithStats(f),
      repo.getVisits(f),
      repo.getWonTiketsWithDetails(f),
      revenueDalamPeriode(await repo.getRevenueTikets(f), f),
      repo.getSales(f),
    ]);

    const salesNameMap = new Map(salesList.map((s) => [s.id_user, s.nama]));

    const revByTiket = new Map<string, number>();
    for (const { tiket, nilai } of revenueRows) {
      revByTiket.set(tiket.id_tiket, nilai);
    }

    const visitsByOutletAndSales = new Map<string, Map<string, number>>();
    for (const v of visits) {
      const p = v.tiket?.pelanggan;
      if (!p) continue;
      const outletId = p.id_pelanggan;
      if (!visitsByOutletAndSales.has(outletId)) {
        visitsByOutletAndSales.set(outletId, new Map());
      }
      const sMap = visitsByOutletAndSales.get(outletId)!;
      sMap.set(v.id_user, (sMap.get(v.id_user) ?? 0) + 1);
    }

    const closingByOutletAndSales = new Map<string, Map<string, { count: number; rev: number }>>();
    for (const wt of wonTikets) {
      const outletId = wt.pelanggan.id_pelanggan;
      const salesId = wt.id_user;
      const rev = revByTiket.get(wt.id_tiket) ?? 0;

      if (!closingByOutletAndSales.has(outletId)) {
        closingByOutletAndSales.set(outletId, new Map());
      }
      const sMap = closingByOutletAndSales.get(outletId)!;
      const cur = sMap.get(salesId) ?? { count: 0, rev: 0 };
      cur.count += 1;
      cur.rev += rev;
      sMap.set(salesId, cur);
    }

    let grandTotalKunjungan = 0;
    let grandTotalClosing = 0;
    let grandTotalRevenue = 0;

    const items: LaporanOutletKunjunganClosingItem[] = pelangganList.map((p) => {
      const outletId = p.id_pelanggan;
      const visitSalesMap = visitsByOutletAndSales.get(outletId) ?? new Map();
      const closingSalesMap = closingByOutletAndSales.get(outletId) ?? new Map();

      const allSalesIds = new Set([...visitSalesMap.keys(), ...closingSalesMap.keys()]);
      const daftarSales: OutletSalesKunjunganSummary[] = [];

      let outletKunjungan = 0;
      let outletClosing = 0;
      let outletRev = 0;

      let salesPalingKunjung: LaporanOutletKunjunganClosingItem["sales_paling_sering_kunjung"] = null;
      let maxKunjungan = -1;

      let salesPalingClosing: LaporanOutletKunjunganClosingItem["sales_paling_banyak_closing"] = null;
      let maxClosingCount = -1;
      let maxClosingRev = -1;

      for (const salesId of allSalesIds) {
        const kCount = visitSalesMap.get(salesId) ?? 0;
        const cData = closingSalesMap.get(salesId) ?? { count: 0, rev: 0 };
        const namaSales = salesNameMap.get(salesId) ?? "Unknown Sales";

        outletKunjungan += kCount;
        outletClosing += cData.count;
        outletRev += cData.rev;

        if (kCount > maxKunjungan) {
          maxKunjungan = kCount;
          salesPalingKunjung = {
            id_user: salesId,
            nama_sales: namaSales,
            jumlah_kunjungan: kCount,
          };
        }

        if (cData.count > maxClosingCount || (cData.count === maxClosingCount && cData.rev > maxClosingRev)) {
          maxClosingCount = cData.count;
          maxClosingRev = cData.rev;
          salesPalingClosing = {
            id_user: salesId,
            nama_sales: namaSales,
            jumlah_tiket_closing: cData.count,
            total_revenue: cData.rev,
          };
        }

        daftarSales.push({
          id_user: salesId,
          nama_sales: namaSales,
          jumlah_kunjungan: kCount,
          jumlah_tiket_closing: cData.count,
          total_revenue: cData.rev,
        });
      }

      grandTotalKunjungan += outletKunjungan;
      grandTotalClosing += outletClosing;
      grandTotalRevenue += outletRev;

      daftarSales.sort((a, b) => b.jumlah_tiket_closing - a.jumlah_tiket_closing || b.jumlah_kunjungan - a.jumlah_kunjungan);

      return {
        id_pelanggan: p.id_pelanggan,
        nama_outlet: p.nama_outlet,
        tipe_outlet: p.tipe_outlet,
        alamat: p.alamat,
        total_kunjungan: outletKunjungan,
        total_tiket_closing: outletClosing,
        total_revenue_closing: sumMoney([outletRev]),
        sales_paling_sering_kunjung: maxKunjungan > 0 ? salesPalingKunjung : null,
        sales_paling_banyak_closing: maxClosingCount > 0 ? salesPalingClosing : null,
        daftar_sales: daftarSales,
      };
    });

    items.sort((a, b) => b.total_tiket_closing - a.total_tiket_closing || b.total_kunjungan - a.total_kunjungan || b.total_revenue_closing - a.total_revenue_closing);

    return {
      ringkasan: {
        total_outlet: items.length,
        total_kunjungan: grandTotalKunjungan,
        total_tiket_closing: grandTotalClosing,
        total_revenue_closing: sumMoney([grandTotalRevenue]),
      },
      items,
    };
  },
};

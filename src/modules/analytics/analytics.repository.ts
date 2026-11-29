import { prisma } from "../../config/prisma.ts";
import type { Prisma } from "@prisma/client";
import type { AnalyticsFilters } from "./analytics.types.ts";

const range = (f: AnalyticsFilters) => ({ gte: f.from, lt: f.to });

const salesWhere = (f: AnalyticsFilters): Prisma.UserWhereInput => ({
  id_user: f.id_user,
  id_squad: f.id_squad,
});

const tiketWhere = (f: AnalyticsFilters): Prisma.TiketWhereInput => ({
  user: salesWhere(f),
  ...(f.tipe_outlet && { pelanggan: { tipe_outlet: { contains: f.tipe_outlet } } }),
});

export const analyticsRepository = {
  getClosedTikets(f: AnalyticsFilters) {
    return prisma.tiket.findMany({
      where: { ...tiketWhere(f), status: "won", tanggal_closing: range(f) },
      include: {
        user: { select: { nama: true } },
        pelanggan: { select: { nama_outlet: true } },
        riwayat_tahap: { include: { tahap_tujuan: { select: { jenis_tahap: true } } } },
      },
    });
  },

  getSales(f: AnalyticsFilters) {
    return prisma.user.findMany({
      where: { ...salesWhere(f), role: "sales", is_active: true },
      select: {
        id_user: true,
        nama: true,
        biaya_bulanan: true,
        id_squad: true,
        squad: { select: { nama_squad: true } },
      },
      orderBy: { nama: "asc" },
    });
  },

  getVisits(f: AnalyticsFilters) {
    return prisma.aktivitas.findMany({
      where: {
        tanggal: range(f),
        tiket: tiketWhere(f),
        OR: [
          { jenis_kegiatan: "visit" },
          { bukti_kunjungan: { some: {} } },
        ],
      },
      select: {
        id_aktivitas: true,
        id_user: true,
        id_tiket: true,
        tiket: {
          select: {
            id_pelanggan: true,
            id_user: true,
            pelanggan: {
              select: {
                id_pelanggan: true,
                nama_outlet: true,
                tipe_outlet: true,
                alamat: true,
              },
            },
          },
        },
      },
    });
  },

  getWonCounts(f: AnalyticsFilters) {
    return prisma.tiket.groupBy({
      by: ["id_user"],
      where: { ...tiketWhere(f), status: "won", tanggal_closing: range(f) },
      _count: { _all: true },
    });
  },

  getRevenueTikets(f: AnalyticsFilters) {
    return prisma.tiket.findMany({
      where: { ...tiketWhere(f), status: { not: "lost" }, tahap: { jenis_tahap: { in: ["po", "revenue"] } } },
      select: {
        id_tiket: true,
        id_user: true,
        status: true,
        tahap: { select: { jenis_tahap: true } },
        purchase_order: true,
        pelanggan: { select: { id_pelanggan: true, nama_outlet: true, tipe_outlet: true, alamat: true } },
      },
    });
  },

  getAllPelangganWithStats(f: AnalyticsFilters) {
    return prisma.pelanggan.findMany({
      where: f.tipe_outlet ? { tipe_outlet: { contains: f.tipe_outlet } } : undefined,
      select: {
        id_pelanggan: true,
        nama_outlet: true,
        tipe_outlet: true,
        alamat: true,
        tiket: {
          where: tiketWhere(f),
          select: {
            id_tiket: true,
            id_user: true,
            status: true,
            tahap: { select: { jenis_tahap: true } },
            purchase_order: true,
            aktivitas: {
              where: {
                tanggal: range(f),
                OR: [
                  { jenis_kegiatan: "visit" },
                  { bukti_kunjungan: { some: {} } },
                ],
              },
              select: { id_aktivitas: true },
            },
          },
        },
      },
      orderBy: { nama_outlet: "asc" },
    });
  },

  getWonTiketsWithDetails(f: AnalyticsFilters) {
    return prisma.tiket.findMany({
      where: { ...tiketWhere(f), status: "won", tanggal_closing: range(f) },
      select: {
        id_tiket: true,
        id_user: true,
        id_pelanggan: true,
        judul: true,
        status: true,
        tahap: { select: { jenis_tahap: true } },
        purchase_order: true,
        user: {
          select: {
            id_user: true,
            nama: true,
            id_squad: true,
            squad: { select: { nama_squad: true } },
          },
        },
        pelanggan: {
          select: {
            id_pelanggan: true,
            nama_outlet: true,
            tipe_outlet: true,
            alamat: true,
          },
        },
      },
    });
  },
};

import { describe, expect, it, vi } from "vitest";

vi.mock("../../config/prisma.ts", () => ({ prisma: {} }));

const { rentangGeserUrutan } = await import("./tahap-kanban.repository.ts");

describe("rentangGeserUrutan", () => {
  it("kolom baru: semua urutan >= baru naik satu", () => {
    expect(rentangGeserUrutan(null, 3)).toEqual({ gte: 3, delta: 1 });
  });

  it("pindah ke atas (5 ke 2): urutan 2..4 naik satu", () => {
    expect(rentangGeserUrutan(5, 2)).toEqual({ gte: 2, lte: 4, delta: 1 });
  });

  it("pindah ke bawah (2 ke 5): urutan 3..5 turun satu", () => {
    expect(rentangGeserUrutan(2, 5)).toEqual({ gte: 3, lte: 5, delta: -1 });
  });

  it("urutan tidak berubah: tidak ada yang digeser", () => {
    expect(rentangGeserUrutan(4, 4)).toBeNull();
  });
});

const { urutanTerkunci } = await import("./tahap-kanban.repository.ts");

describe("urutanTerkunci", () => {
  const base = { maxUrutan: 7, revenueUrutan: 7 };

  it("revenue baru selalu ditaruh paling akhir", () => {
    expect(urutanTerkunci({ ...base, diminta: 2, isRevenue: true, revenueUrutan: null, urutanLama: null })).toBe(8);
  });

  it("revenue yang di-update tetap paling akhir", () => {
    expect(urutanTerkunci({ ...base, diminta: 3, isRevenue: true, revenueUrutan: null, urutanLama: 7 })).toBe(7);
  });

  it("kolom baru setelah revenue dipaksa tepat sebelum revenue", () => {
    expect(urutanTerkunci({ ...base, diminta: 9, isRevenue: false, urutanLama: null })).toBe(7);
  });

  it("kolom lama dipindah ke posisi revenue dibatasi satu sebelum revenue", () => {
    expect(urutanTerkunci({ ...base, diminta: 7, isRevenue: false, urutanLama: 2 })).toBe(6);
  });

  it("kolom biasa sebelum revenue tidak diubah", () => {
    expect(urutanTerkunci({ ...base, diminta: 3, isRevenue: false, urutanLama: null })).toBe(3);
  });

  it("tanpa kolom revenue, urutan diminta dipakai apa adanya", () => {
    expect(urutanTerkunci({ ...base, diminta: 10, isRevenue: false, revenueUrutan: null, urutanLama: null })).toBe(10);
  });
});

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

import assert from "node:assert/strict";
import { test } from "node:test";
import { hasilPaginasi, halamanEfektif } from "../src/lib/table-params.ts";

const config = { kunciCari: [], perHalaman: 3 };
const params = { q: "", urut: null, arah: "asc", hal: 4, status: "", filter: {}, detail: null };

test("clamps requested page to final database page", () => {
  assert.equal(halamanEfektif(8, params, config), 3);
  assert.deepEqual(hasilPaginasi(["last", "row"], 8, params, config), {
    baris: ["last", "row"],
    total: 8,
    halaman: 3,
    jumlahHalaman: 3,
    mulai: 7,
    akhir: 8,
  });
});

test("empty database result keeps page one and zero row bounds", () => {
  assert.deepEqual(hasilPaginasi([], 0, params, config), {
    baris: [],
    total: 0,
    halaman: 1,
    jumlahHalaman: 1,
    mulai: 0,
    akhir: 0,
  });
});

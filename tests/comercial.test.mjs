import test from "node:test";
import assert from "node:assert/strict";

import {
  resolverModalidad,
  nombreModalidad
} from "../lib/comercial.mjs";

const casos = [
  [null, false, "stock"],
  [null, true, "make_to_order"],
  ["stock", false, "stock"],
  ["make_to_order", true, "make_to_order"],
  ["scheduled", true, "scheduled"],
  ["make_to_order", true, "make_to_order"]
];

for (const [mode, anterior, esperado] of casos) {
  test("Modalidad: " + mode + " / " + anterior, () => {
    assert.equal(
      resolverModalidad(mode, anterior),
      esperado
    );
  });
}

test("Nombre de entrega programada", () => {
  assert.equal(
    nombreModalidad("scheduled"),
    "Entrega programada (sábado)"
  );
});


import { disponibilidadVariante } from "../lib/comercial.mjs";

test("Stock limitado a existencias", () => {
  assert.equal(disponibilidadVariante({
    saleMode: "stock", stock: 3
  }).max, 3);
});

test("Stock agotado no permite comprar", () => {
  assert.equal(disponibilidadVariante({
    saleMode: "stock", stock: 0
  }).max, 0);
});

test("Encargo exclusivo aunque exista stock", () => {
  assert.equal(disponibilidadVariante({
    saleMode: "make_to_order", stock: 10
  }).tipo, "encargo");
});

test("Calendario inactivo no admite compras", () => {
  assert.equal(disponibilidadVariante({
    saleMode: "scheduled", stock: 10,
    scheduleActive: false
  }).max, 0);
});

test("Calendario activo permite encargos", () => {
  assert.equal(disponibilidadVariante({
    saleMode: "scheduled",
    scheduleActive: true,
    productionDate: "2026-12-12"
  }).tipo, "programado");
});

test("Calendario activo sin fecha no permite comprar", () => {
  assert.equal(disponibilidadVariante({
    saleMode: "scheduled",
    scheduleActive: true
  }).max, 0);
});

test("Modalidad encargo admite cantidades adicionales", () => {
  assert.equal(disponibilidadVariante({
    saleMode: "make_to_order", stock: 2
  }).max, 20);
});

test("Compatibilidad con productos anteriores", () => {
  assert.equal(disponibilidadVariante({
    saleMode: null, porPedido: false, stock: 5
  }).max, 5);
});

test("Limite anterior de compra por variante", () => {
  assert.equal(disponibilidadVariante({
    saleMode: "stock", stock: 100
  }).max, 20);
});

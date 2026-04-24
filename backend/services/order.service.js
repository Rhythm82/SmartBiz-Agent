import mongoose from "mongoose";
import Inventory from "../models/Inventory.js";
import Order from "../models/Order.js";
import { calculateBill } from "./billing.service.js";

/* ---------------- NORMALIZERS ---------------- */

function normalizeName(name = "") {
  return String(name).toLowerCase().trim();
}

function normalizeUnit(unit) {
  if (!unit) return null;
  const u = String(unit).toLowerCase().trim();

  if (["liter", "litre", "ltr", "l"].includes(u)) return "l";
  if (["kilogram", "kilograms", "kg", "kgs"].includes(u)) return "kg";
  if (["gram", "grams", "g"].includes(u)) return "g";
  if (["milliliter", "millilitre", "ml"].includes(u)) return "ml";
  if (["pcs", "pc", "piece", "pieces"].includes(u)) return "pcs";

  return u;
}

function escapeRegex(str = "") {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/* ---------------- QUANTITY CONVERSION ---------------- */
// Supports: kg<->g and l<->ml. Otherwise requires same unit.
function convertQuantity(quantity, aiUnit, inventoryUnit) {
  if (!aiUnit || !inventoryUnit) return null;

  const q = Number(quantity);
  if (!Number.isFinite(q) || q <= 0) return null;

  const from = normalizeUnit(aiUnit);
  const to = normalizeUnit(inventoryUnit);
  if (!from || !to) return null;

  if (from === to) return q;

  // weight conversions
  if (from === "g" && to === "kg") return q / 1000;
  if (from === "kg" && to === "g") return q * 1000;

  // volume conversions
  if (from === "ml" && to === "l") return q / 1000;
  if (from === "l" && to === "ml") return q * 1000;

  return null;
}

/* ---------------- SMART INVENTORY FINDER ---------------- */
async function findInventorySmart(ownerId, itemName, session) {
  const normalized = normalizeName(itemName);
  const escaped = escapeRegex(normalized);

  // match with optional spaces + ignore case
  const exact = { $regex: `^\\s*${escaped}\\s*$`, $options: "i" };

  let inv = await Inventory.findOne({ ownerId, itemName: exact }).session(session);
  if (inv) return inv;

  // singular/plural swap
  const altName = normalized.endsWith("s") ? normalized.slice(0, -1) : normalized + "s";
  const altEsc = escapeRegex(altName);
  const alt = { $regex: `^\\s*${altEsc}\\s*$`, $options: "i" };

  inv = await Inventory.findOne({ ownerId, itemName: alt }).session(session);
  return inv;
}

/* ---------------- MAIN ORDER FUNCTION ---------------- */
export async function placeOrderFromAI({ ownerId, customerId, aiItems }) {
  if (!ownerId || !customerId) return { ok: false, message: "Missing ownerId/customerId" };
  if (!Array.isArray(aiItems) || aiItems.length === 0) return { ok: false, message: "No items found in order" };

  const requested = aiItems
    .map((it) => ({
      name: normalizeName(it.name),
      quantity: Number(it.quantity),
      unit: normalizeUnit(it.unit)
    }))
    .filter((it) => it.name && Number.isFinite(it.quantity) && it.quantity > 0);

  if (requested.length === 0) return { ok: false, message: "Order items invalid" };

  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    const billInput = [];
    const missing = [];
    const insufficient = [];
    const unitMismatch = [];

    for (const reqItem of requested) {
      const inv = await findInventorySmart(ownerId, reqItem.name, session);

      if (!inv) {
        missing.push(reqItem.name);
        continue;
      }

      const invUnit = normalizeUnit(inv.unit) || inv.unit;

      // Convert quantity to inventory unit
      const qtyInInvUnit = convertQuantity(reqItem.quantity, reqItem.unit, invUnit);

      // If AI sent a unit but conversion failed → unit mismatch
      if (qtyInInvUnit === null && reqItem.unit) {
        unitMismatch.push(`${reqItem.name} (${reqItem.unit} vs ${invUnit})`);
        continue;
      }

      // If unit not sent → assume inventory unit
      const finalQty = qtyInInvUnit === null ? reqItem.quantity : qtyInInvUnit;

      if (inv.stock < finalQty) {
        insufficient.push({
          name: inv.itemName,
          available: inv.stock,
          requested: finalQty,
          unit: invUnit
        });
        continue;
      }

      inv.stock -= finalQty;
      await inv.save({ session });

      billInput.push({
        name: inv.itemName,
        quantity: finalQty,
        unit: invUnit,
        price: inv.pricePerUnit,
        gstPercent: inv.gstPercent
      });
    }

    if (billInput.length === 0) {
      await session.abortTransaction();
      return {
        ok: false,
        message: "No order items could be placed",
        missing,
        insufficient,
        unitMismatch
      };
    }

    const bill = calculateBill(billInput);

    const [order] = await Order.create(
      [
        {
          ownerId,
          customer: customerId,
          items: bill.items,
          subTotal: bill.subTotal,
          gstTotal: bill.gstTotal,
          grandTotal: bill.grandTotal,
          status: "placed"
        }
      ],
      { session }
    );

    await session.commitTransaction();

    return { ok: true, order, missing, insufficient, unitMismatch };
  } catch (e) {
    await session.abortTransaction();
    return { ok: false, message: "Order failed", error: e.message };
  } finally {
    session.endSession();
  }
}

// services/billing.service.js

export function calculateBill(items = []) {
  // items: [{ name, quantity, unit, price, gstPercent }]
  const billItems = items.map((it) => {
    const quantity = Number(it.quantity) || 0;
    const price = Number(it.price) || 0;
    const gstPercent = Number(it.gstPercent) || 0;

    const subTotal = quantity * price;
    const gstAmount = (subTotal * gstPercent) / 100;
    const total = subTotal + gstAmount;

    return {
      name: it.name,
      quantity,
      unit: it.unit,
      price,
      gstPercent,
      gstAmount,
      subTotal,
      total,
    };
  });

  const subTotal = billItems.reduce((s, x) => s + (x.subTotal || 0), 0);
  const gstTotal = billItems.reduce((s, x) => s + (x.gstAmount || 0), 0);
  const grandTotal = subTotal + gstTotal;

  return { items: billItems, subTotal, gstTotal, grandTotal };
}

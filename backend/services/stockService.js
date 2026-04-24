import fs from "fs";
import path from "path";

const stockPath = path.join(process.cwd(), "db/stock.json");

export function checkStock(items) {
  const stock = JSON.parse(fs.readFileSync(stockPath));

  for (const item of items) {
    if (!stock[item.name] || stock[item.name].stock <= 0) {
      return { ok: false, item: item.name };
    }
  }

  return { ok: true };
}

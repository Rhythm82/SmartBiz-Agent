import dotenv from "dotenv";
import connectDB from "../config/db.js";
import Inventory from "../models/Inventory.js";

dotenv.config();

const OWNER_ID = process.env.DEMO_OWNER_ID;

if (!OWNER_ID) {
  console.error("❌ DEMO_OWNER_ID missing");
  process.exit(1);
}

async function seedInventory() {
  try {
    await connectDB(); // 🔥 USE SAME DB CONNECTION
    console.log("👤 Seeding inventory for owner:", OWNER_ID);

    await Inventory.deleteMany({ ownerId: OWNER_ID });

    await Inventory.insertMany([
      {
        ownerId: OWNER_ID,
        itemName: "rice",
        unit: "kg",
        pricePerUnit: 60,
        gstPercent: 5,
        stock: 500,
      },
      {
        ownerId: OWNER_ID,
        itemName: "atta",
        unit: "kg",
        pricePerUnit: 52,
        gstPercent: 5,
        stock: 400,
      },
      {
        ownerId: OWNER_ID,
        itemName: "oil",
        unit: "l",
        pricePerUnit: 140,
        gstPercent: 5,
        stock: 200,
      },
      {
        ownerId: OWNER_ID,
        itemName: "milk",
        unit: "l",
        pricePerUnit: 55,
        gstPercent: 0,
        stock: 150,
      },
      {
        ownerId: OWNER_ID,
        itemName: "salt",
        unit: "kg",
        pricePerUnit: 20,
        gstPercent: 0,
        stock: 600,
      },
      {
        ownerId: OWNER_ID,
        itemName: "tea",
        unit: "kg",
        pricePerUnit: 480,
        gstPercent: 5,
        stock: 90,
      },
      {
        ownerId: OWNER_ID,
        itemName: "coffee",
        unit: "kg",
        pricePerUnit: 650,
        gstPercent: 5,
        stock: 70,
      },
      {
        ownerId: OWNER_ID,
        itemName: "turmeric powder",
        unit: "kg",
        pricePerUnit: 260,
        gstPercent: 5,
        stock: 120,
      },
      {
        ownerId: OWNER_ID,
        itemName: "chilli powder",
        unit: "kg",
        pricePerUnit: 300,
        gstPercent: 5,
        stock: 100,
      },
      {
        ownerId: OWNER_ID,
        itemName: "eggs",
        unit: "pcs",
        pricePerUnit: 6,
        gstPercent: 0,
        stock: 500,
      },

      // EASY / LAZY SNACKS (5–6 ITEMS)
      {
        ownerId: OWNER_ID,
        itemName: "biscuits",
        unit: "pcs",
        pricePerUnit: 10,
        gstPercent: 18,
        stock: 600,
      },
      {
        ownerId: OWNER_ID,
        itemName: "instant noodles",
        unit: "pcs",
        pricePerUnit: 14,
        gstPercent: 18,
        stock: 400,
      },
      {
        ownerId: OWNER_ID,
        itemName: "chips",
        unit: "pcs",
        pricePerUnit: 20,
        gstPercent: 18,
        stock: 350,
      },
      {
        ownerId: OWNER_ID,
        itemName: "chocolate",
        unit: "pcs",
        pricePerUnit: 25,
        gstPercent: 18,
        stock: 300,
      },
      {
        ownerId: OWNER_ID,
        itemName: "namkeen",
        unit: "kg",
        pricePerUnit: 160,
        gstPercent: 12,
        stock: 120,
      },
      {
        ownerId: OWNER_ID,
        itemName: "bread",
        unit: "pcs",
        pricePerUnit: 40,
        gstPercent: 0,
        stock: 200,
      },
      {
        ownerId: OWNER_ID,
        itemName: "potato",
        unit: "kg",
        pricePerUnit: 25,
        gstPercent: 0,
        stock: 500,
      },
      {
        ownerId: OWNER_ID,
        itemName: "onion",
        unit: "kg",
        pricePerUnit: 30,
        gstPercent: 0,
        stock: 450,
      },
      {
        ownerId: OWNER_ID,
        itemName: "tomato",
        unit: "kg",
        pricePerUnit: 28,
        gstPercent: 0,
        stock: 400,
      },
    ]);

    console.log("✅ Inventory seeded successfully");
    process.exit(0);
  } catch (err) {
    console.error("❌ Seeding failed:", err.message);
    process.exit(1);
  }
}

seedInventory();

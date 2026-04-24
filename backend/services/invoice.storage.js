import mongoose from "mongoose";
import { GridFSBucket } from "mongodb";

/**
 * Uses MongoDB GridFS via mongoose connection.
 * Make sure connectDB() runs before calling this.
 */
function getBucket() {
  if (!mongoose.connection?.db) {
    throw new Error("MongoDB not connected (mongoose.connection.db missing)");
  }
  return new GridFSBucket(mongoose.connection.db, { bucketName: "invoices" });
}

export function saveInvoiceToGridFS({ buffer, filename, metadata = {} }) {
  return new Promise((resolve, reject) => {
    try {
      const bucket = getBucket();

      const uploadStream = bucket.openUploadStream(filename, {
        contentType: "application/pdf",
        metadata,
      });

      uploadStream.on("finish", () => {
        // ✅ THIS is the GridFS file id (ObjectId)
        resolve(uploadStream.id);
      });

      uploadStream.on("error", reject);

      uploadStream.end(buffer);
    } catch (err) {
      reject(err);
    }
  });
}


export async function readInvoiceFromGridFS(gridFsId) {
  try {
    if (!gridFsId) return null;

    const db = mongoose.connection.db;
    const bucket = new GridFSBucket(db);

    const chunks = [];
    await new Promise((resolve, reject) => {
      bucket
        .openDownloadStream(new mongoose.Types.ObjectId(gridFsId))
        .on("data", (d) => chunks.push(d))
        .on("error", reject)
        .on("end", resolve);
    });

    return Buffer.concat(chunks);
  } catch {
    return null;
  }
}
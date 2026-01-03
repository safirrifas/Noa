import { Router } from "express";
import { storagePut } from "./storage";
import { nanoid } from "nanoid";

export const uploadRouter = Router();

// Simple upload endpoint for files
uploadRouter.post("/upload", async (req, res) => {
  try {
    // Check if file exists in request
    if (!req.body || typeof req.body !== "object") {
      return res.status(400).json({ error: "No file provided" });
    }

    // For multipart/form-data, you'd need multer or similar
    // For now, we'll handle base64 or buffer data
    const fileData = req.body.file;
    const fileName = req.body.fileName || `file-${nanoid()}.bin`;
    const contentType = req.body.contentType || "application/octet-stream";

    if (!fileData) {
      return res.status(400).json({ error: "No file data provided" });
    }

    // Convert base64 to buffer if needed
    let buffer: Buffer;
    if (typeof fileData === "string") {
      // Assume base64
      buffer = Buffer.from(fileData, "base64");
    } else if (Buffer.isBuffer(fileData)) {
      buffer = fileData;
    } else {
      return res.status(400).json({ error: "Invalid file data format" });
    }

    // Generate unique key
    const fileKey = `uploads/${nanoid()}/${fileName}`;

    // Upload to S3
    const result = await storagePut(fileKey, buffer, contentType);

    return res.json({
      success: true,
      url: result.url,
      key: result.key,
    });
  } catch (error) {
    console.error("Upload error:", error);
    return res.status(500).json({
      error: "Upload failed",
      message: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

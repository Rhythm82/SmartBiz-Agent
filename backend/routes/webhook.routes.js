import express from "express";
import {
  verifyWebhook,
  receiveMessage
} from "../controllers/webhook.controller.js";

const router = express.Router();

router.get("/", verifyWebhook);   // Meta verification
router.post("/", receiveMessage); // Incoming messages

export default router;

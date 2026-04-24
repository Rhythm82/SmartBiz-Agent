import express from "express";
import authMiddleware from "../middlewares/auth.middlewares.js";
import { handleVoiceCommand } from "../controllers/voice.controller.js";

const router = express.Router();

// POST /api/voice/command
router.post("/command", authMiddleware, handleVoiceCommand);

export default router;

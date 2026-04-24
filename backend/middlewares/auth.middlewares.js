import jwt from "jsonwebtoken";
import Owner from "../models/Owner.js";

const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    // token missing
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Not authorized" });
    }

    const token = authHeader.split(" ")[1];

    // verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // attach owner to request
    req.owner = await Owner.findById(decoded.id).select("-password");

    if (!req.owner) {
      return res.status(401).json({ message: "Owner not found" });
    }

    next();
  } catch (err) {
    return res.status(401).json({ message: "Token invalid or expired" });
  }
};

export default authMiddleware;

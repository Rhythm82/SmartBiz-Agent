import jwt from "jsonwebtoken";

export const generateToken = (ownerId) => {
  return jwt.sign(
    { id: ownerId },
    process.env.JWT_SECRET,
    { expiresIn: "24h" } // 👈 auto logout after 24h
  );
};

import bcrypt from "bcryptjs";
import Owner from "../models/Owner.js";
import { generateToken } from "../services/auth.service.js";

/**
 * SIGNUP
 */
export const signup = async (req, res) => {
  try {
    const {
      ownerName,
      businessCategory,
      email,
      phone,
      address,
      password,
    } = req.body;

    // check existing owner
    const exists = await Owner.findOne({ email });
    if (exists) {
      return res.status(400).json({ message: "Email already registered" });
    }

    // hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    const owner = await Owner.create({
      ownerName,
      businessCategory,
      email,
      phone,
      address,
      password: hashedPassword,
    });

    const token = generateToken(owner._id);

    res.status(201).json({
      token,
      owner: {
        id: owner._id,
        ownerName: owner.ownerName,
        email: owner.email,
      },
    });
  } catch (err) {
    console.error("Signup error:", err);
    res.status(500).json({ message: err.message || "Signup failed" });
  }
};

/**
 * LOGIN
 */
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // 1. find owner & include password
    const owner = await Owner.findOne({ email }).select("+password");
    if (!owner) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    // 2. compare password
    const isMatch = await bcrypt.compare(password, owner.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    // 3. generate token
    const token = generateToken(owner._id);

    res.status(200).json({
      token,
      owner: {
        id: owner._id,
        ownerName: owner.ownerName,
        email: owner.email,
      },
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ message: err.message || "Login failed" });
  }
};

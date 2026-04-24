export const validateSignup = (req, res, next) => {
  const { ownerName, email, password } = req.body;

  if (!ownerName || !email || !password) {
    return res.status(400).json({ message: "Required fields missing" });
  }
  next();
};

export const validateLogin = (req, res, next) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: "Email and password required" });
  }
  next();
};

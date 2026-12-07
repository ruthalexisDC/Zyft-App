
const CLIENT_ORIGINS =
  process.env.NODE_ENV === "production"
    ? new Set([
        "https://zyft-app-five.vercel.app",
      ])
    : new Set([
        "http://localhost:5173",
        "http://localhost:5174",
        "https://localhost:5173",
        "https://localhost:5174",
      ]);

const verifyOrigin = (req, res, next) => {
  const origin = req.get("Origin");

  if (!origin || !CLIENT_ORIGINS.has(origin)) {
    return res.status(403).json({
      success: false,
      message: "Request origin not allowed",
    });
  }

  return next();
};

export default verifyOrigin;


import jwt from "jsonwebtoken";

export const generateAccessToken = (userId, sessionId) => {
  return jwt.sign(
    {
      userId: userId.toString(),
      sessionId: sessionId.toString(),
    },
    process.env.JWT_SECRET,
    {
      expiresIn: "15m",
      algorithm: "HS256",
    }
  );
};

export const generateRefreshToken = (userId, sessionId) => {
  return jwt.sign(
    {
      userId: userId.toString(),
      sessionId: sessionId.toString(),
    },
    process.env.REFRESH_TOKEN_SECRET,
    {
      expiresIn: "30d",
      algorithm: "HS256",
    }
  );
};

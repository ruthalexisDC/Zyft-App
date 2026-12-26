
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

import User from "../models/User.js";
import Session from "../models/Session.js";
import { sendError } from "../utils/apiResponse.js";

const auth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith("Bearer ")) {
      return sendError(res, {
        statusCode: 401,
        message: "No authentication token provided",
      });
    }

    const parts = authHeader.split(" ");

    if (parts.length !== 2 || !parts[1]?.trim()) {
      return sendError(res, {
        statusCode: 401,
        message: "Invalid authentication token",
      });
    }

    const token = parts[1].trim();

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET,
      {
        algorithms: ["HS256"],
      }
    );

    if (
      !decoded?.userId ||
      !decoded?.sessionId ||
      !mongoose.isValidObjectId(decoded.userId) ||
      !mongoose.isValidObjectId(decoded.sessionId)
    ) {
      return sendError(res, {
        statusCode: 401,
        message: "Invalid authentication token",
      });
    }

    // Confirm that this specific device session is still active.
    const activeSession = await Session.exists({
      _id: decoded.sessionId,
      userId: decoded.userId,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    });

    if (!activeSession) {
      return sendError(res, {
        statusCode: 401,
        message: "Your session is no longer active. Please log in again.",
      });
    }

    const user = await User.findById(decoded.userId)
      .select("-password");

    if (!user) {
      return sendError(res, {
        statusCode: 401,
        message: "User associated with this token no longer exists",
      });
    }

    req.user = user;
    req.sessionId = decoded.sessionId;

    return next();

  } catch (err) {
    if (
      err.name === "JsonWebTokenError" ||
      err.name === "TokenExpiredError" ||
      err.name === "NotBeforeError"
    ) {
      return sendError(res, {
        statusCode: 401,
        message: "Invalid or expired authentication token",
      });
    }

    return next(err);
  }
};

export default auth;

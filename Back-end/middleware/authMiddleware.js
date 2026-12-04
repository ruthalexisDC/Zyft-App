
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../models/User.js";
import { sendError } from "../utils/apiResponse.js";

const auth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    // Check Authorization header
    if (!authHeader?.startsWith("Bearer ")) {
      return sendError(res, {
        statusCode: 401,
        message: "No authentication token provided",
      });
    }

    // Extract exactly one Bearer token
    const parts = authHeader.split(" ");

    if (
      parts.length !== 2 ||
      !parts[1]?.trim()
    ) {
      return sendError(res, {
        statusCode: 401,
        message: "Invalid authentication token",
      });
    }

    const token = parts[1].trim();

    // Verify access token using the expected algorithm
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET,
      {
        algorithms: ["HS256"],
      }
    );

    // Validate token payload
    if (
      !decoded?.userId ||
      !mongoose.isValidObjectId(decoded.userId)
    ) {
      return sendError(res, {
        statusCode: 401,
        message: "Invalid authentication token",
      });
    }

    // Find authenticated user
    const user = await User.findById(decoded.userId)
      .select("-password");

    // Token is valid, but user no longer exists
    if (!user) {
      return sendError(res, {
        statusCode: 401,
        message: "User associated with this token no longer exists",
      });
    }

    // Attach authenticated user
    req.user = user;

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

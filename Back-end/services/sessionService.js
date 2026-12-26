
import mongoose from "mongoose";
import crypto from "crypto";

import User from "../models/User.js";
import Session from "../models/Session.js";
import { generateRefreshToken } from "../utils/generateToken.js";

const MAX_ACTIVE_SESSIONS = 10;
const REFRESH_TOKEN_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000;

export const hashRefreshToken = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");

// Create a session and enforce the per-user device limit.
export const createSession = async (userId, deviceName = "Unknown device") => {
  const sessionId = new mongoose.Types.ObjectId();
  const refreshToken = generateRefreshToken(userId, sessionId);
  const refreshTokenHash = hashRefreshToken(refreshToken);

  const now = new Date();
  const expiresAt = new Date(
    now.getTime() + REFRESH_TOKEN_LIFETIME_MS
  );

  const mongoSession = await mongoose.startSession();

  try {
    await mongoSession.withTransaction(async () => {
      // Serialize session creation for this user.
      const user = await User.findByIdAndUpdate(
        userId,
        { $inc: { sessionMutationVersion: 1 } },
        { new: true, session: mongoSession }
      );

      if (!user) {
        throw new Error("User not found while creating session");
      }

      // Mark expired sessions as revoked.
      await Session.updateMany(
        {
          userId,
          revokedAt: null,
          expiresAt: { $lte: now },
        },
        {
          $set: { revokedAt: now },
        },
        { session: mongoSession }
      );

      const activeSessions = await Session.find({
        userId,
        revokedAt: null,
        expiresAt: { $gt: now },
      })
        .sort({ createdAt: 1, _id: 1 })
        .select("_id")
        .session(mongoSession);

      // Make room for the new session if the account is at its limit.
      const excessCount =
        activeSessions.length - MAX_ACTIVE_SESSIONS + 1;

      if (excessCount > 0) {
        const sessionsToRevoke = activeSessions
          .slice(0, excessCount)
          .map((session) => session._id);

        await Session.updateMany(
          {
            _id: { $in: sessionsToRevoke },
            userId,
            revokedAt: null,
          },
          {
            $set: { revokedAt: now },
          },
          { session: mongoSession }
        );
      }

      await Session.create(
        [
          {
            _id: sessionId,
            userId,
            refreshTokenHash,
            deviceName,
            createdAt: now,
            lastUsedAt: now,
            expiresAt,
          },
        ],
        { session: mongoSession }
      );
    });

    return { sessionId, refreshToken };
  } finally {
    await mongoSession.endSession();
  }
};

// Rotate the refresh token for exactly one active session.
export const rotateSessionToken = async (
  userId,
  sessionId,
  currentTokenHash
) => {
  if (
    !mongoose.isValidObjectId(userId) ||
    !mongoose.isValidObjectId(sessionId)
  ) {
    return null;
  }

  const now = new Date();

  const newRefreshToken = generateRefreshToken(userId, sessionId);
  const newTokenHash = hashRefreshToken(newRefreshToken);

  const result = await Session.updateOne(
    {
      _id: sessionId,
      userId,
      refreshTokenHash: currentTokenHash,
      revokedAt: null,
      expiresAt: { $gt: now },
    },
    {
      $set: {
        refreshTokenHash: newTokenHash,
        lastUsedAt: now,
      },
    }
  );

  if (result.modifiedCount !== 1) {
    return null;
  }

  return newRefreshToken;
};

// Revoke one device session.
export const revokeSession = async (userId, sessionId) => {
  if (
    !mongoose.isValidObjectId(userId) ||
    !mongoose.isValidObjectId(sessionId)
  ) {
    return false;
  }

  const result = await Session.updateOne(
    {
      _id: sessionId,
      userId,
      revokedAt: null,
    },
    {
      $set: { revokedAt: new Date() },
    }
  );

  return result.modifiedCount === 1;
};

// Revoke every session belonging to an account.
export const revokeAllSessions = async (userId) => {
  if (!mongoose.isValidObjectId(userId)) {
    return 0;
  }

  const now = new Date();
  const mongoSession = await mongoose.startSession();

  try {
    let revokedCount = 0;

    await mongoSession.withTransaction(async () => {
      // Serialize this operation with session creation.
      const user = await User.findByIdAndUpdate(
        userId,
        { $inc: { sessionMutationVersion: 1 } },
        { new: true, session: mongoSession }
      );

      if (!user) {
        throw new Error("User not found while revoking sessions");
      }

      const result = await Session.updateMany(
        {
          userId,
          revokedAt: null,
        },
        {
          $set: { revokedAt: now },
        },
        { session: mongoSession }
      );

      revokedCount = result.modifiedCount;
    });

    return revokedCount;
  } finally {
    await mongoSession.endSession();
  }
};
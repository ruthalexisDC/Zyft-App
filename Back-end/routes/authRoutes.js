
import express from "express";
import mongoose from "mongoose";
import passport from "passport";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import rateLimit from "express-rate-limit";

import User from "../models/User.js";
import Session from "../models/Session.js";

import { sendEmail } from "../utils/sendEmails.js";
import { validate } from "../middleware/validate.js";

import {
  registerSchema,
  loginSchema,
  exchangeSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  verifyEmailSchema,
  sendVerifyEmailSchema,
} from "../validators/authValidators.js";

import { generateAccessToken } from "../utils/generateToken.js";
import { sendSuccess, sendError } from "../utils/apiResponse.js";

import {
  setRefreshTokenCookie as sendRefreshTokenCookie,
  clearRefreshTokenCookie,
  getRefreshTokenFromCookie,
} from "../utils/cookies.js";

import {
  createSession,
  rotateSessionToken,
  revokeSession,
  hashRefreshToken,
} from "../services/sessionService.js";

import { asyncHandler } from "../utils/asyncHandler.js";
import auth from "../middleware/authMiddleware.js";
import verifyOrigin from "../middleware/verifyOrigin.js";

const router = express.Router();

const CLIENT_URL =
  process.env.CLIENT_URL || "http://localhost:5173";

// ======================================================
// SESSION / COOKIE HELPERS
// ======================================================

const setRefreshTokenCookie = async (res, user, req) => {
  const userAgent = req?.get("user-agent") || "Unknown device";
  const deviceName = userAgent.slice(0, 100);

  const { sessionId, refreshToken } = await createSession(
    user._id,
    deviceName
  );

  sendRefreshTokenCookie(res, refreshToken);

  return sessionId;
};

// ======================================================
// RATE LIMITERS
// ======================================================

const rateLimitHandler = (message) => {
  return (req, res) => {
    return sendError(res, {
      statusCode: 429,
      message,
    });
  };
};

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitHandler(
    "Too many login attempts. Please try again in 15 minutes."
  ),
});

const verifySendLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitHandler(
    "Too many verification attempts. Try again later."
  ),
});

const verifyConfirmLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitHandler(
    "Too many verification attempts. Try again later."
  ),
});

const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitHandler(
    "Too many accounts created from this IP. Please try again later."
  ),
});

const forgotPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitHandler(
    "Too many password reset requests. Please try again in 15 minutes."
  ),
});

const resetPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitHandler(
    "Too many attempts. Please try again in 15 minutes."
  ),
});

// ======================================================
// OAUTH EXCHANGE CODES
// ======================================================

const oauthExchangeCodes = new Map();

const OAUTH_CODE_TTL_MS = 60 * 1000;

const createExchangeCode = (token) => {
  const code = crypto.randomBytes(32).toString("hex");

  oauthExchangeCodes.set(code, {
    token,
    expires: Date.now() + OAUTH_CODE_TTL_MS,
  });

  return code;
};

setInterval(() => {
  const now = Date.now();

  for (const [code, entry] of oauthExchangeCodes) {
    if (entry.expires < now) {
      oauthExchangeCodes.delete(code);
    }
  }
}, 5 * 60 * 1000).unref();

// ======================================================
// OAUTH SUCCESS HANDLER
// ======================================================

const authSuccess = async (req, res) => {
  try {
    const user = req.user;

    if (!user) {
      return res.redirect(
        `${CLIENT_URL}/login?error=authentication_failed`
      );
    }

    // Create an independent device session.
    const sessionId = await setRefreshTokenCookie(
      res,
      user,
      req
    );

    // Create a session-aware access token.
    const accessToken = generateAccessToken(
      user._id,
      sessionId
    );

    // Create a one-time exchange code.
    const code = createExchangeCode(accessToken);

    return res.redirect(
      `${CLIENT_URL}/oauth/callback?code=${code}`
    );
  } catch (error) {
    console.error("OAuth authentication error:", error);

    return res.redirect(
      `${CLIENT_URL}/login?error=authentication_failed`
    );
  }
};

// ======================================================
// OAUTH EXCHANGE
// ======================================================

router.post(
  "/exchange",
  verifyOrigin,
  validate(exchangeSchema),
  (req, res) => {
    const { code } = req.body;

    const entry = oauthExchangeCodes.get(code);

    oauthExchangeCodes.delete(code);

    if (!entry || entry.expires < Date.now()) {
      return sendError(res, {
        statusCode: 400,
        message: "Invalid or expired code",
      });
    }

    return sendSuccess(res, {
      statusCode: 200,
      message: "OAuth authentication successful",
      data: {
        token: entry.token,
      },
    });
  }
);

// ======================================================
// GOOGLE OAUTH
// ======================================================

router.get(
  "/google",
  passport.authenticate("google", {
    scope: ["profile", "email"],
    prompt: "select_account",
    session: true,
  })
);

router.get(
  "/google/callback",
  passport.authenticate("google", {
    failureRedirect: `${CLIENT_URL}/login?error=google_failed`,
    session: true,
  }),
  authSuccess
);

// ======================================================
// FACEBOOK OAUTH
// ======================================================

router.get(
  "/facebook",
  passport.authenticate("facebook", {
    scope: ["public_profile", "email"],
    authType: "reauthenticate",
  })
);

router.get(
  "/facebook/callback",
  passport.authenticate("facebook", {
    failureRedirect: `${CLIENT_URL}/login?error=facebook_failed`,
    session: true,
  }),
  authSuccess
);

// ======================================================
// EMAIL REGISTRATION
// ======================================================

router.post(
  "/register/email",
  verifyOrigin,
  registerLimiter,
  validate(registerSchema),
  asyncHandler(async (req, res) => {
    const { name, email, password } = req.body;

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return sendError(res, {
        statusCode: 409,
        message: "Email already registered",
      });
    }

    const baseHandle = name
      .toLowerCase()
      .replace(/\s+/g, "")
      .replace(/[^a-z0-9_]/g, "");

    if (!baseHandle) {
      return sendError(res, {
        statusCode: 400,
        message: "Please provide a valid name",
      });
    }

    let handle = baseHandle;
    let handleExists = await User.findOne({ handle });

    let attempts = 0;
    const maxAttempts = 10;

    while (handleExists && attempts < maxAttempts) {
      const randomNumber =
        Math.floor(Math.random() * 9000) + 1000;

      handle = `${baseHandle}${randomNumber}`;

      handleExists = await User.findOne({ handle });

      attempts++;
    }

    if (handleExists) {
      return sendError(res, {
        statusCode: 500,
        message:
          "Unable to generate a unique handle. Please try again.",
      });
    }

    const user = await User.create({
      name,
      email,
      password,
      handle,
      authProvider: "local",
      isVerified: false,
      onboardingComplete: false,
    });

    const sessionId = await setRefreshTokenCookie(
      res,
      user,
      req
    );

    const accessToken = generateAccessToken(
      user._id,
      sessionId
    );

    return sendSuccess(res, {
      statusCode: 201,
      message: "Account created successfully",
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          handle: user.handle,
          avatar: user.avatar,
          isVerified: user.isVerified,
          onboardingComplete: user.onboardingComplete,
          token: accessToken,
        },
      },
    });
  })
);

// ======================================================
// EMAIL LOGIN
// ======================================================

router.post(
  "/login",
  verifyOrigin,
  loginLimiter,
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select(
      "+password"
    );
      console.log("[LOGIN DEBUG]", {
  emailFound: Boolean(user),
  emailNormalized: email === email.trim().toLowerCase(),
  passwordProvided: typeof password === "string" && password.length > 0,
  passwordLength: typeof password === "string" ? password.length : null,
  passwordHashLooksBcrypt:
    typeof user?.password === "string" &&
    /^\$2[aby]\$12\$/.test(user.password),
  passwordHashLength: user?.password?.length ?? null,
});

    if (!user) {
      return sendError(res, {
        statusCode: 401,
        message: "Invalid email or password",
      });
    }

    const authProvider = user.authProvider || "local";

    // OAuth accounts can also use email/password
    // if a password has been configured.
    if (!user.password) {
      return sendError(res, {
        statusCode: 400,
        message: `Please log in with ${authProvider}`,
      });
    }

    const isMatch = await bcrypt.compare(
      password,
      user.password
    );

     console.log("[LOGIN DEBUG] Password matched:", isMatch);

    if (!isMatch) {
      return sendError(res, {
        statusCode: 401,
        message: "Invalid email or password",
      });
    }

    const sessionId = await setRefreshTokenCookie(
      res,
      user,
      req
    );

    const accessToken = generateAccessToken(
      user._id,
      sessionId
    );

    return sendSuccess(res, {
      statusCode: 200,
      message: "Login successful",
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          handle: user.handle,
          avatar: user.avatar,
          isVerified: user.isVerified,
          authProvider: user.authProvider,
          onboardingComplete: user.onboardingComplete,
          token: accessToken,
        },
      },
    });
  })
);

// ======================================================
// GET CURRENT USER
// ======================================================

router.get(
  "/me",
  auth,
  asyncHandler(async (req, res) => {
    const user = req.user;

    return sendSuccess(res, {
      statusCode: 200,
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          handle: user.handle,
          avatar: user.avatar,
          bio: user.bio,

          authProvider: user.authProvider,
          isVerified: user.isVerified,
          onboardingComplete: user.onboardingComplete,

          isPrivate: user.isPrivate,

          isOnline: user.isOnline,
          lastSeen: user.lastSeen,
          showActiveStatus: user.show_active_status,

          notificationPreferences:
            user.notificationPreferences,

          streakCount: user.streakCount,
          lastWorkout: user.lastWorkout,
          focus: user.focus,
          level: user.level,

          workoutSplit: user.workoutSplit,

          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
        },
      },
    });
  })
);

// ======================================================
// FORGOT PASSWORD
// ======================================================

router.post(
  "/forgot-password",
  verifyOrigin,
  forgotPasswordLimiter,
  validate(forgotPasswordSchema),
  asyncHandler(async (req, res) => {
    const { email } = req.body;

    const user = await User.findOne({ email });

    // Prevent email enumeration.
    if (!user) {
      return sendSuccess(res, {
        statusCode: 200,
        message:
          "If an account exists, a reset link has been sent",
      });
    }

    const resetToken = crypto
      .randomBytes(32)
      .toString("hex");

    const hashedToken = crypto
      .createHash("sha256")
      .update(resetToken)
      .digest("hex");

    user.resetPasswordToken = hashedToken;
    user.resetPasswordExpires =
      new Date(Date.now() + 30 * 60 * 1000);

    await user.save({
      validateBeforeSave: false,
    });

    const resetUrl =
      `${CLIENT_URL}/reset-password?token=${resetToken}`;

    const message = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #8b5cf6;">Password Reset Request</h2>
        <p>Hello,</p>
        <p>You requested a password reset for your Zyft account.</p>
        <p>Click the button below to reset your password. This link expires in 30 minutes.</p>
        <a href="${resetUrl}" style="display: inline-block; background: linear-gradient(to right, #8b5cf6, #6366f1); color: white; padding: 14px 28px; text-decoration: none; border-radius: 12px; margin: 20px 0; font-weight: 600;">
          Reset Password
        </a>
        <p>Or copy this link:</p>
        <p style="word-break: break-all; color: #666;">${resetUrl}</p>
        <p style="color: #999; font-size: 12px; margin-top: 30px;">
          If you didn't request this, ignore this email. Your password is safe.
        </p>
      </div>
    `;

    try {
      await sendEmail({
        to: user.email,
        subject: "Zyft - Password Reset Request",
        html: message,
      });
    } catch (emailError) {
      console.error(
        "Reset email send failed:",
        emailError
      );

      user.resetPasswordToken = undefined;
      user.resetPasswordExpires = undefined;

      await user.save({
        validateBeforeSave: false,
      });

      return sendError(res, {
        statusCode: 500,
        message:
          "Failed to send email. Please try again later.",
      });
    }

    if (process.env.NODE_ENV === "development") {
      console.log("\n");
      console.log(
        "╔════════════════════════════════════════════════════════════╗"
      );
      console.log(
        "║          PASSWORD RESET LINK (DEV MODE)                    ║"
      );
      console.log(
        "╠════════════════════════════════════════════════════════════╣"
      );
      console.log(`  Email: ${email}`);
      console.log(`  URL:   ${resetUrl}`);
      console.log(
        "╚════════════════════════════════════════════════════════════╝"
      );
      console.log("\n");

      return sendSuccess(res, {
        statusCode: 200,
        message: "Reset link sent to your email",
        data: {
          devToken: resetToken,
          devUrl: resetUrl,
        },
      });
    }

      return sendSuccess(res, {
      statusCode: 200,
      message: "If an account exists, a reset link has been sent",
    });
  })
);

// ======================================================
// RESET PASSWORD
// ======================================================

router.post(
  "/reset-password",
  verifyOrigin,
  resetPasswordLimiter,
  validate(resetPasswordSchema),
  asyncHandler(async (req, res) => {
    const { token: resetToken, newPassword } = req.body;

    const hashedToken = crypto
      .createHash("sha256")
      .update(resetToken)
      .digest("hex");

    const mongoSession = await mongoose.startSession();

    let resetUser = null;
    let resetTokenInvalid = false;

    try {
      await mongoSession.withTransaction(async () => {
        resetTokenInvalid = false;

        // Atomically claim the single-use reset token.
        const claimedUser = await User.findOneAndUpdate(
          {
            resetPasswordToken: hashedToken,
            resetPasswordExpires: {
              $gt: new Date(),
            },
          },
          {
            $unset: {
              resetPasswordToken: "",
              resetPasswordExpires: "",
            },
          },
          {
            new: true,
            session: mongoSession,
          }
        );

        if (!claimedUser) {
          resetTokenInvalid = true;
          throw new Error("INVALID_RESET_TOKEN");
        }

        // Set the new password. Mongoose pre-save hook hashes it.
        claimedUser.password = newPassword;

        await claimedUser.save({
          session: mongoSession,
        });

        // Serialize against concurrent session creation.
        const updatedUser = await User.findByIdAndUpdate(
          claimedUser._id,
          {
            $inc: {
              sessionMutationVersion: 1,
            },
          },
          {
            new: true,
            session: mongoSession,
          }
        );

        if (!updatedUser) {
          throw new Error(
            "User not found while resetting password"
          );
        }

        // Revoke every existing device session.
        await Session.updateMany(
          {
            userId: claimedUser._id,
            revokedAt: null,
          },
          {
            $set: {
              revokedAt: new Date(),
            },
          },
          {
            session: mongoSession,
          }
        );

        resetUser = claimedUser;
      });
    } catch (error) {
      if (
        resetTokenInvalid &&
        error.message === "INVALID_RESET_TOKEN"
      ) {
        return sendError(res, {
          statusCode: 400,
          message: "Invalid or expired reset token",
        });
      }

      throw error;
    } finally {
      await mongoSession.endSession();
    }

    if (!resetUser) {
      throw new Error(
        "Password reset transaction completed without a user"
      );
    }

    // Create a new session after the transaction commits.
    const sessionId = await setRefreshTokenCookie(
      res,
      resetUser,
      req
    );

    const accessToken = generateAccessToken(
      resetUser._id,
      sessionId
    );

    return sendSuccess(res, {
      statusCode: 200,
      message: "Password reset successful",
      data: {
        token: accessToken,
        user: {
          id: resetUser._id,
          name: resetUser.name,
          email: resetUser.email,
          avatar: resetUser.avatar,
        },
      },
    });
  })
);

// ======================================================
// SEND EMAIL VERIFICATION
// ======================================================

router.post(
  "/verify-email",
  verifySendLimiter,
  auth,
  validate(sendVerifyEmailSchema),
  asyncHandler(async (req, res) => {
    const user = req.user;

    if (user.isVerified) {
      return sendError(res, {
        statusCode: 400,
        message: "Email already verified",
      });
    }

    const verifyToken = crypto
      .randomBytes(32)
      .toString("hex");

    const hashedToken = crypto
      .createHash("sha256")
      .update(verifyToken)
      .digest("hex");

    user.emailVerifyToken = hashedToken;
    user.emailVerifyExpires =
      new Date(Date.now() + 30 * 60 * 1000);

    await user.save({
      validateBeforeSave: false,
    });

    const verifyUrl =
      `${CLIENT_URL}/verify-email/confirm?token=${verifyToken}`;

    const message = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #8b5cf6;">Verify Your Email</h2>
        <p>Hello ${user.name},</p>
        <p>Click the button below to verify your Zyft account. This link expires in 30 minutes.</p>
        <a href="${verifyUrl}" style="display: inline-block; background: linear-gradient(to right, #8b5cf6, #6366f1); color: white; padding: 14px 28px; text-decoration: none; border-radius: 12px; margin: 20px 0; font-weight: 600;">
          Verify Email
        </a>
        <p>Or copy this link:</p>
        <p style="word-break: break-all; color: #666;">${verifyUrl}</p>
        <p style="color: #999; font-size: 12px; margin-top: 30px;">
          If you didn't request this, you can safely ignore this email.
        </p>
      </div>
    `;

    try {
      await sendEmail({
        to: user.email,
        subject: "Zyft - Verify Your Email",
        html: message,
      });
    } catch (emailError) {
      console.error(
        "Verification email send failed:",
        emailError
      );

      user.emailVerifyToken = undefined;
      user.emailVerifyExpires = undefined;

      await user.save({
        validateBeforeSave: false,
      });

      return sendError(res, {
        statusCode: 500,
        message:
          "Failed to send verification email. Please try again later.",
      });
    }

    return sendSuccess(res, {
      statusCode: 200,
      message: "Verification link sent",
    });
  })
);

// ======================================================
// CONFIRM EMAIL VERIFICATION
// ======================================================

router.post(
  "/verify-email/confirm",
  verifyOrigin,
  verifyConfirmLimiter,
  validate(verifyEmailSchema),
  asyncHandler(async (req, res) => {
    const { token: verifyToken } = req.body;

    const hashedToken = crypto
      .createHash("sha256")
      .update(verifyToken)
      .digest("hex");

    const user = await User.findOne({
      emailVerifyToken: hashedToken,
      emailVerifyExpires: {
        $gt: new Date(),
      },
    });

    if (!user) {
      return sendError(res, {
        statusCode: 400,
        message: "Invalid or expired verification link",
      });
    }

    user.isVerified = true;
    user.emailVerifyToken = undefined;
    user.emailVerifyExpires = undefined;

    await user.save();

    return sendSuccess(res, {
      statusCode: 200,
      message: "Email verified successfully",
    });
  })
);

// ======================================================
// REFRESH ACCESS TOKEN
// ======================================================

router.post(
  "/refresh",
  verifyOrigin,
  asyncHandler(async (req, res) => {
    const refreshToken = getRefreshTokenFromCookie(req);

    if (!refreshToken) {
      return sendError(res, {
        statusCode: 401,
        message: "Refresh token is required",
      });
    }

    let decoded;

    try {
      decoded = jwt.verify(
        refreshToken,
        process.env.REFRESH_TOKEN_SECRET,
        {
          algorithms: ["HS256"],
        }
      );
    } catch {
      clearRefreshTokenCookie(res);

      return sendError(res, {
        statusCode: 401,
        message: "Invalid or expired refresh token",
      });
    }

    if (
      !decoded?.userId ||
      !decoded?.sessionId ||
      !mongoose.isValidObjectId(decoded.userId) ||
      !mongoose.isValidObjectId(decoded.sessionId)
    ) {
      clearRefreshTokenCookie(res);

      return sendError(res, {
        statusCode: 401,
        message: "Invalid refresh token",
      });
    }

    const newRefreshToken = await rotateSessionToken(
      decoded.userId,
      decoded.sessionId,
      hashRefreshToken(refreshToken)
    );

    if (!newRefreshToken) {
      clearRefreshTokenCookie(res);

      return sendError(res, {
        statusCode: 401,
        message: "Invalid or expired refresh token",
      });
    }

    const accessToken = generateAccessToken(
      decoded.userId,
      decoded.sessionId
    );

    sendRefreshTokenCookie(res, newRefreshToken);

    return sendSuccess(res, {
      statusCode: 200,
      message: "Access token refreshed",
      data: {
        token: accessToken,
      },
    });
  })
);

// ======================================================
// LOGOUT — REVOKE CURRENT DEVICE SESSION ONLY
// ======================================================

router.post(
  "/logout",
  verifyOrigin,
  async (req, res) => {
    try {
      const refreshToken = getRefreshTokenFromCookie(req);

      let sessionRevoked = false;

      // Prefer the refresh token to identify the current session.
      if (
        refreshToken &&
        typeof refreshToken === "string"
      ) {
        try {
          const decoded = jwt.verify(
            refreshToken,
            process.env.REFRESH_TOKEN_SECRET,
            {
              algorithms: ["HS256"],
            }
          );

          if (
            decoded?.userId &&
            decoded?.sessionId &&
            mongoose.isValidObjectId(decoded.userId) &&
            mongoose.isValidObjectId(decoded.sessionId)
          ) {
            sessionRevoked = await revokeSession(
              decoded.userId,
              decoded.sessionId
            );
          }
        } catch {
          // Fall back to the access token.
        }
      }

      // Use the access token if the refresh token could not
      // identify an active session.
      if (!sessionRevoked) {
        const authHeader = req.headers.authorization;

        if (authHeader?.startsWith("Bearer ")) {
          const parts = authHeader.split(" ");

          if (
            parts.length === 2 &&
            parts[1]?.trim()
          ) {
            try {
              const decoded = jwt.verify(
                parts[1].trim(),
                process.env.JWT_SECRET,
                {
                  algorithms: ["HS256"],
                }
              );

              if (
                decoded?.userId &&
                decoded?.sessionId &&
                mongoose.isValidObjectId(decoded.userId) &&
                mongoose.isValidObjectId(decoded.sessionId)
              ) {
                await revokeSession(
                  decoded.userId,
                  decoded.sessionId
                );
              }
            } catch {
              // Invalid or expired access token.
            }
          }
        }
      }
    } catch (error) {
      console.error("Logout cleanup failed:", error);
    }

    clearRefreshTokenCookie(res);

    return sendSuccess(res, {
      statusCode: 200,
      message: "Logged out",
    });
  }
);

export default router;

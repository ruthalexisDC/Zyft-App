
// utils/cookies.js

const isProduction = process.env.NODE_ENV === "production";

export const REFRESH_COOKIE_NAME = "refreshToken";

export const refreshCookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: isProduction ? "none" : "lax",
  path: "/api/v1/auth",
  maxAge: 30 * 24 * 60 * 60 * 1000,
};

// Set the raw refresh token as an HTTP-only cookie.
export const setRefreshTokenCookie = (res, refreshToken) => {
  res.cookie(
    REFRESH_COOKIE_NAME,
    refreshToken,
    refreshCookieOptions
  );
};

// Clear the cookie using matching options.
export const clearRefreshTokenCookie = (res) => {
  const clearOptions = { ...refreshCookieOptions };
  delete clearOptions.maxAge;

  res.clearCookie(REFRESH_COOKIE_NAME, clearOptions);
};

// Retrieve the refresh token from the request cookie.
export const getRefreshTokenFromCookie = (req) => {
  return req.cookies?.[REFRESH_COOKIE_NAME];
};

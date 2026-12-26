// Back-end/config/passport.js
import './loadEnv.js';

import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { Strategy as FacebookStrategy } from 'passport-facebook';
import User from '../models/User.js';


const generateHandle = async (name) => {
  let handle = (name || 'user').toLowerCase().replace(/\s+/g, '');
  let handleExists = await User.findOne({ handle });
  while (handleExists) {
    handle = `${handle}${Math.floor(Math.random() * 1000)}`;
    handleExists = await User.findOne({ handle });
  }
  return handle;
};

export function initPassport() {
  // ========== GOOGLE STRATEGY ==========
 passport.use(
  'google',
  new GoogleStrategy(
   {
  clientID: process.env.GOOGLE_CLIENT_ID,
  clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  callbackURL: process.env.GOOGLE_CALLBACK_URL,
  prompt: "select_account",
  state: true,
},
    async (accessToken, refreshToken, profile, done) => {
      try {
        const {
          id: googleId,
          displayName: name,
          emails,
          photos,
        } = profile;

        const email = emails?.[0]?.value;
        const picture = photos?.[0]?.value;

        let user = await User.findOne({ googleId });

        if (!user) {
          user = await User.findOne({ email });

          if (user) {
            user.googleId = googleId;
            await user.save();
          } else {
            const handle = await generateHandle(name);

            user = await User.create({
              name,
              email,
              handle,
              googleId,
              avatar: picture,
              authProvider: "google",
              isVerified: true,
              onboardingComplete: false,
            });
          }
        }

        return done(null, user);
      } catch {
        return done(null, null);
      }
    }
  )
);
  // ========== FACEBOOK STRATEGY ==========
 // Facebook Strategy
passport.use('facebook', new FacebookStrategy({
  clientID: process.env.FACEBOOK_APP_ID,
  clientSecret: process.env.FACEBOOK_APP_SECRET,
  callbackURL: process.env.FACEBOOK_CALLBACK_URL,
  profileFields: ['id', 'displayName', 'photos', 'email'],
  state: true,
}, async (accessToken, refreshToken, profile, done) => {
  try {
    const { id: facebookId, displayName: name, emails } = profile;
    const email = emails?.[0]?.value || `${facebookId}@facebook.placeholder`;

    // ✅ FIX: Use access token to get the REAL picture URL from Graph API
    // This returns the actual CDN URL instead of a silhouette
    let avatarUrl = null;
    try {
      const picRes = await fetch(
        `https://graph.facebook.com/v18.0/${facebookId}/picture?type=large&redirect=false&access_token=${accessToken}`
      );
      const picData = await picRes.json();
      // picData.data.url contains the real image URL
      avatarUrl = picData.data?.url || picData.url;
    } catch {
      // Fallback to the basic endpoint if the Graph API call fails
      avatarUrl = `https://graph.facebook.com/${facebookId}/picture?type=large`;
    }

    let user = await User.findOne({ facebookId });
    if (!user) {
      user = await User.findOne({ email });
      if (user) {
        user.facebookId = facebookId;
        user.avatar = avatarUrl;
        await user.save();
      } else {
        const handle = await generateHandle(name);
        user = await User.create({
          name,
          email,
          handle,
          facebookId,
          avatar: avatarUrl,
          authProvider: 'facebook',
          isVerified: true,
          onboardingComplete: false,
        });
      }
    } else {
      // Update avatar on every login to refresh the URL if needed
      user.avatar = avatarUrl;
      await user.save();
    }
    done(null, user);
  } catch {
    done(null, null);
  }
}));
}

passport.serializeUser((user, done) => done(null, user._id));
passport.deserializeUser(async (id, done) => {
  try {
    const user = await User.findById(id);
    done(null, user);
  } catch {
    done(null, null);
  }
});

export default passport;
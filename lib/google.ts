import "server-only";

/** Needs a Google OAuth client in Supabase Auth. The button stays hidden until it is set up. */
export const googleEnabled = () => process.env.GOOGLE_SIGN_IN === "true";

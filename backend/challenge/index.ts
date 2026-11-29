// Supabase Edge Function `vortex-challenge` in the shared HentMinBil project (verify_jwt=false).
// Public submissions are protected by Turnstile and quotas; admin JWTs are verified in handler.
import { createHandler } from './handler.mjs';
const env = Deno.env.toObject();
// Reuse the site's existing contact-form Resend/Turnstile secrets (VORTEX_*) unless CHALLENGE_* are set.
env.CHALLENGE_ORIGIN ??= 'https://vortexlabs.no';
env.CHALLENGE_RESEND_KEY ??= env.VORTEX_RESEND_API_KEY;
env.CHALLENGE_FROM ??= env.VORTEX_FRA_EPOST;
env.CHALLENGE_TURNSTILE_SECRET ??= env.VORTEX_TURNSTILE_PRODUCTION_SECRET_KEY;
env.CHALLENGE_CONTROLLER_EMAIL ??= 'broren81@gmail.com';
// Call fetch through a wrapper so the runtime never sees a detached `this`.
Deno.serve(createHandler(env, (url, init) => fetch(url, init)));

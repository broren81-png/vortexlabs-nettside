// Supabase Edge Function entry. Deploy as a SEPARATE function only after approval.
// verify_jwt=false is needed for public submissions; admin JWTs are verified in handler.
import { createHandler } from './handler.mjs';
Deno.serve(createHandler(Deno.env.toObject()));

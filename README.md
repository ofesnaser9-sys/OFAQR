# OFAQR
Local: `npm install` then `npm run dev` (Node 18+). Copy .env.example to .env (required: the site is locked without it).

Online:
1. Supabase: new project, SQL Editor, run supabase/schema.sql once.
2. Upload the project to GitHub, import in Vercel (Vite).
3. Vercel environment variables: VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY (public key only), then redeploy.
4. Supabase Authentication > URL Configuration: set Site URL to the Vercel address.

Editable codes work only when created on the online address.

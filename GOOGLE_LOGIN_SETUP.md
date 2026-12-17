# Google Login setup

Status (16 October 2026): client implemented; public Supabase Auth settings report `external.google = false`. Real Google login is blocked until the project owner configures the provider. No Dashboard settings, SQL or deployment were changed.

1. In Google Cloud, configure the OAuth consent screen and create a Web application OAuth client. Add your game origins, including `http://127.0.0.1:4174` for this local demo. If the consent screen is in Testing, add the intended test users.
2. Add this authorized redirect URI in Google Cloud: `https://urkimjcqsfidxwnnrclc.supabase.co/auth/v1/callback`.
3. In Supabase Authentication → Sign In / Providers → Google, enable Google and enter the Client ID and Client Secret. Keep the secret in the Dashboard only, never in source or chat.
4. In Supabase Authentication → URL Configuration → Redirect URLs allow `http://127.0.0.1:4174/login.html` and the real deployed site's `login.html` callback. Include the callback query pattern if required by your allow-list: `http://127.0.0.1:4174/login.html**`. If using the dist preview, also allow its `/dist/login.html` callback. Set Site URL to the correct game site.
5. Test the Google button, cancellation, first-time profile/tutorial, existing account, logout and subsequent login. The callback uses `?oauth=google`, with an optional safe `next` page. Never share callback tokens.

The browser SDK uses the project's existing URL session detection. Successful Google login continues through the same profile creation and tutorial/lobby routing as password login. The game never asks for the Google password.

Official guide: https://supabase.com/docs/guides/auth/social-login/auth-google

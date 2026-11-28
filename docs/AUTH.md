# Authentication

Email and password. Passwords: argon2id. Access token: HS256 JWT, 15 minutes, sent as `Authorization: Bearer`, kept in memory only. Refresh token: random, stored as a SHA-256 hash, httpOnly cookie on `/auth`, rotated on every use. Reusing a spent token revokes all sessions of that user, except inside a short grace window (`REFRESH_REUSE_GRACE_SECONDS`) that covers two tabs or a retry racing each other.
The frontend persists only the profile (`redux-persist`, whitelist `auth.user` and `theme`) and restores the token from the cookie at startup.

Google sign-in is a documented stub: `GET /auth/google` returns 501. To add it, register an OAuth client, add the callback route in `AuthController`, and map the Google profile to a user in `UsersService`. The frontend button is disabled until then.

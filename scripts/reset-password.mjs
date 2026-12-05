// Usage (inside Docker):  docker compose exec app node scripts/reset-password.mjs <username> <new-password>
// Resets a user's password and re-activates the account.
import bcrypt from "bcryptjs";
import postgres from "postgres";

const [username, password] = process.argv.slice(2);
if (!username || !password || password.length < 8) {
  console.log("Usage: node scripts/reset-password.mjs <username> <new-password (8+ characters)>");
  process.exit(1);
}
const sql = postgres(process.env.DATABASE_URL, { max: 1 });
const rows = await sql`update users set password_hash = ${bcrypt.hashSync(password, 12)}, active = true where username = ${username.toLowerCase()} returning id`;
console.log(rows.length ? `Password reset for "${username}".` : `No user named "${username}". Existing users: ${(await sql`select username from users`).map((r) => r.username).join(", ")}`);
await sql.end();

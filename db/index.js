const { Pool } = require("pg");

const connectionString =
  process.env.DATABASE_URL ||
  "postgresql://postgres:12345@localhost:5432/wt_lab10";

const pool = new Pool({
  connectionString,
  ssl: process.env.DATABASE_URL
    ? { rejectUnauthorized: false }
    : false,
});

async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS public."Players" (
      "Id" SERIAL PRIMARY KEY,
      "Nickname" VARCHAR(100) NOT NULL,
      "Role" VARCHAR(50) NOT NULL,
      "Rating" INTEGER NOT NULL,
      "IsActive" BOOLEAN NOT NULL DEFAULT TRUE
    );
  `);

  const { rows } = await pool.query('SELECT COUNT(*)::int AS count FROM public."Players";');
  if (rows[0].count === 0) {
    await pool.query(`
      INSERT INTO public."Players" ("Nickname", "Role", "Rating", "IsActive")
      VALUES
        ('Shadow', 'Sniper', 2100, TRUE),
        ('Vortex', 'Support', 1850, TRUE),
        ('Kira', 'Tank', 1620, FALSE);
    `);
  }
}

initDb()
  .then(() => console.log("Database initialized"))
  .catch((err) => console.error("Database init error:", err));

module.exports = pool;
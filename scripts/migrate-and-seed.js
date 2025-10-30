const fs = require("fs");
const path = require("path");
const pool = require("./db");
require("dotenv").config();

async function runSqlFile(connection, filePath) {
  const content = fs.readFileSync(filePath, "utf8");
  await connection.query(content);
  console.log(`Executed ${path.basename(filePath)}`);
}

async function main() {
  const connection = await pool.getConnection();

  try {
    const dbDir = path.join(__dirname, "..", "db");
    await runSqlFile(connection, path.join(dbDir, "schema.sql"));
    await runSqlFile(connection, path.join(dbDir, "seed.sql"));

    console.log("All SQL files applied");
  } catch (err) {
    console.error("Migration/Seed failed:", err);
    process.exitCode = 1;
  } finally {
    connection.release();
    await pool.end();
  }
}

main();

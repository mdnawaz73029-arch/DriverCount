const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  user: process.env.POSTGRES_USER,
  host: process.env.POSTGRES_HOST,
  database: process.env.POSTGRES__DATABASE,
  password: process.env.POSTGRES_PASSWORD,
  port: process.env.POSTGRES_PORT ? Number(process.env.POSTGRES_PORT) : undefined,
});

const recordDriverOnlineCount = async () => {
  let client;
  try {
    client = await pool.connect();
    const { rows } = await client.query(`
      SELECT DISTINCT driver_id
      FROM shifts
      WHERE status = 'ACTIVE'
        AND availability = 'AVAILABLE'
        AND start_date = CURRENT_DATE
        AND driver_id IS NOT NULL
    `);

    const driverIds = rows
      .map((row) => Number(row.driver_id))
      .filter((id) => Number.isFinite(id));
    const count = driverIds.length;
    const recordedAt = new Date();

    await client.query(
      `INSERT INTO driver_online_counts (driver_ids, count, date_time, created_at, updated_at)
       VALUES ($1, $2, $3, NOW(), NOW())`,
      [driverIds, count, recordedAt]
    );

    console.log(`Stored ${count} online drivers at ${recordedAt.toISOString()}`);
  } catch (error) {
    console.error('Error recording driver online count:', error);
  } finally {
    if (client) {
      client.release();
    }
    await pool.end();
  }
};

recordDriverOnlineCount();

module.exports = { recordDriverOnlineCount };

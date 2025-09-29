const { Pool } = require('pg');

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'Agent',
  password: 'Huzaifa@123',
  port: 5432,
});

// Test connection
async function testConnection() {
  try {
    const res = await pool.query('SELECT NOW()');
    console.log('Connected to PostgreSQL at', res.rows[0].now);
  } catch (err) {
    console.error('Error connecting to PostgreSQL', err);
  }
}
testConnection();

// 1. Create table
async function createTable() {
  const query = `
    CREATE TABLE IF NOT EXISTS agent_traces (
      uid SERIAL PRIMARY KEY,
      traces JSONB NOT NULL
    );
  `;
  try {
    await pool.query(query);
    console.log('Table created successfully');
  } catch (err) {
    console.error('Error creating table:', err);
    throw err;
  }
}
// createTable()

async function addData(jsonObject) {
  const query = `INSERT INTO agent_traces (traces) VALUES ($1) RETURNING *`;
  try {
    const result = await pool.query(query, [jsonObject]);
    return result.rows[0]; 
  } catch (err) {
    console.error('Error inserting data:', err);
    throw err;
  }
}

async function getData(uid) {
  const query = `SELECT * FROM agent_traces WHERE uid = $1`;
  try {
    const result = await pool.query(query, [uid]);
    return result.rows[0];
  } catch (err) {
    console.error('Error fetching data:', err);
    throw err;
  }
}

async function getAllAgentTraces() {
  const query = `SELECT * FROM agent_traces`
  try {
    const result = await pool.query(query);
    return result.rows;
  } catch (err) {
    console.error('Error fetching data:', err);
    throw err;
  }
}

module.exports = {
  pool,
  createTable,
  addData,
  getData,
  getAllAgentTraces
};

let express = require("express");
let path = require("path");
const cors = require("cors")

let app = express();
app.use(cors())
app.use(express.json())
const {Pool} = require('pg')
require('dotenv').config()
const { DATABASE_URL } = process.env

const pool = new Pool({
  connectionString: DATABASE_URL,
  ssl: {
    require: true,
  }
})

async function getPostgresVersion() {
  const client = await pool.connect()
  try {
    const response = await client.query('SELECT version()')
    console.log(response.rows[0])
  } finally {
    client.release()
  }
}

getPostgresVersion()

app.get("/", function (req, res) {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.post('/posts', async (req, res) => {
  const client = await pool.connect()
  try {
    const data = {
      title: req.body.title,
      content: req.body.content,
      author: req.body.author,
      created_at: new Date().toISOString()
    }
    const query = `INSERT INTO posts (title, content, author, created_at) VALUES ($1, $2, $3, $4) RETURNING id`
    const params = [data.title, data.content, data.author, data.created_at]

    const result = await client.query(query, params)
    data.id = result.row[0].id

    console.log(`Post created successfully with ID: ${data.id}`)
    res.json({"status": "success", "data": data, "message": "Post created successfully"})
  } catch (error) {
    console.error(error)
    res.status(500).json({"error": error})
  } finally {
    client.release()
  }
})

// Error pages catch all
app.use((req, res) => {
  res.status(404).sendFile(path.join(__dirname + "404.html"));
});

app.listen(3000, () => {
  console.log("App is listening on port 3000");
});

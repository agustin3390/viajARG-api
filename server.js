import express from 'express'
import cors from 'cors'
import db from './db.js'
import cercanos from './cercanos.js'
import colectivos from './colectivos.js'
import transporte from './transporte.js'


const app = express()
const PUERTO = process.env.PORT || 3001

app.use(cors({ origin: 'http://localhost:5173' }))

app.get('/api/lugares', async (req, res) => {
  const { categoria } = req.query
  let sql = 'SELECT * FROM lugares'
  const valores = []

  if (categoria) {
    sql += ' WHERE categoria = ?'
    valores.push(categoria)
  }

  const [lugares] = await db.execute(`${sql} ORDER BY id`, valores)
  res.json(lugares)
})

app.get('/api/lugares/:id', async (req, res) => {
  const [lugares] = await db.execute('SELECT * FROM lugares WHERE id = ?', [req.params.id])

  if (lugares.length === 0) {
    return res.status(404).json({ error: 'Lugar no encontrado' })
  }

  res.json(lugares[0])
})

app.get('/api/cercanos', cercanos)

app.get('/api/colectivos', colectivos)

app.get('/api/transporte', transporte)


app.use((error, req, res, next) => {
  console.error(error)
  res.status(500).json({ error: 'Error del servidor' })
})

app.listen(PUERTO, () => {
  console.log(`API en http://localhost:${PUERTO}`)
})
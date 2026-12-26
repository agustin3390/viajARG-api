import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import cercanos from './cercanos.js'
import colectivos from './colectivos.js'
import transporte from './transporte.js'

const app = express()
const PUERTO = process.env.PORT || 3001
const ORIGEN = process.env.ORIGEN || 'http://localhost:5173'

app.use(cors({ origin: ORIGEN }))
app.get('/api/salud', (req, res) => res.json({ ok: true }))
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
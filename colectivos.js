function metros(a, b) {
  const rad = Math.PI / 180
  const x = (b.lon - a.lon) * rad * Math.cos(((a.lat + b.lat) / 2) * rad)
  const y = (b.lat - a.lat) * rad
  return Math.round(Math.hypot(x, y) * 6371000)
}

function masCercana(paradas, punto) {
  let mejor = { indice: -1, distancia: Infinity }
  paradas.forEach((p, indice) => {
    const distancia = metros(p, punto)
    if (distancia < mejor.distancia) mejor = { indice, distancia }
  })
  return mejor
}

export default async function colectivos(req, res) {
  const nombres = ['lat', 'lon', 'destLat', 'destLon']
  const [lat, lon, destLat, destLon] = nombres.map((n) => Number(req.query[n]))
  if (nombres.some((n) => !req.query[n]) || ![lat, lon, destLat, destLon].every(Number.isFinite)) {
    return res.status(400).json({ error: 'Faltan coordenadas' })
  }

  try {
    const consulta = `[out:json][timeout:60];
      rel(around:500,${lat},${lon})["route"="bus"];
      rel._(around:500,${destLat},${destLon});
      out geom;`
    const respuesta = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      headers: { 'User-Agent': 'ViajARG (proyecto de aprendizaje)' },
      body: new URLSearchParams({ data: consulta }),
    })
    if (!respuesta.ok) throw new Error(`Overpass respondió ${respuesta.status}`)
    const { elements } = await respuesta.json()

    const lineas = new Map()
    for (const ruta of elements) {
      const paradas = ruta.members
        .filter((m) => /^(stop|platform)/.test(m.role))
        .map((m) => (m.type === 'node' ? m : m.geometry?.[0]))
        .filter(Boolean)

      const subida = masCercana(paradas, { lat, lon })
      const bajada = masCercana(paradas, { lat: destLat, lon: destLon })
      const hayParadas = subida.distancia <= 600 && bajada.distancia <= 600
      if (hayParadas && subida.indice >= bajada.indice) continue // va en sentido contrario

      const linea = ruta.tags.ref ?? ruta.tags.name
      const nueva = {
        linea,
        caminarSubida: hayParadas ? subida.distancia : null,
        caminarBajada: hayParadas ? bajada.distancia : null,
      }
      if (!lineas.has(linea) || nueva.caminarSubida !== null) lineas.set(linea, nueva)
    }
    res.json([...lineas.values()])
  } catch (error) {
    console.error(error)
    res.status(502).json({ error: 'No se pudieron buscar colectivos' })
  }
}
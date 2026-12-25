const filtros = {
  restaurante: '["amenity"~"^(restaurant|cafe)$"]',
  actividad: '["tourism"~"^(museum|attraction|viewpoint)$"]',
  hospedaje: '["tourism"~"^(hotel|hostel|guest_house|chalet|camp_site)$"]',
}

const puntos = (t) =>
  (t.wikidata || t.wikipedia ? 3 : 0) +
  (t.website || t['contact:website'] ? 1 : 0) +
  (t.phone || t['contact:phone'] ? 1 : 0) +
  (t.opening_hours ? 1 : 0)

export default async function cercanos(req, res) {
  const { categoria } = req.query
  const lat = Number(req.query.lat)
  const lon = Number(req.query.lon)
  if (!filtros[categoria] || !req.query.lat || !req.query.lon || !Number.isFinite(lat) || !Number.isFinite(lon)) {
    return res.status(400).json({ error: 'Faltan categoria, lat o lon' })
  }

  try {
    const consulta = `[out:json][timeout:25];nwr(around:2000,${lat},${lon})${filtros[categoria]}["name"];out center;`
    const respuesta = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      headers: { 'User-Agent': 'ViajARG (proyecto de aprendizaje)' },
      body: new URLSearchParams({ data: consulta }),
    })
    if (!respuesta.ok) throw new Error(`Overpass respondió ${respuesta.status}`)
    const { elements } = await respuesta.json()

    const lugares = elements
      .sort((a, b) => puntos(b.tags) - puntos(a.tags))
      .slice(0, 20)
      .map((e) => ({
        id: `${e.type}-${e.id}`,
        nombre: e.tags.name,
        direccion: [e.tags['addr:street'], e.tags['addr:housenumber']].filter(Boolean).join(' '),
        latitud: e.center?.lat ?? e.lat,
        longitud: e.center?.lon ?? e.lon,
      }))
    res.json(lugares)
  } catch (error) {
    console.error(error)
    res.status(502).json({ error: 'No se pudieron buscar lugares' })
  }
}
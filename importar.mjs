import { writeFileSync } from 'node:fs'

const barrios = ['San Nicolás', 'Recoleta', 'Palermo', 'San Telmo']
const maximo = 2 // por categoría y por barrio

const sql = (texto) => `'${String(texto).replaceAll('\\', '\\\\').replaceAll("'", "''")}'`

function clasificar(t) {
  if (t.amenity === 'restaurant') return ['restaurante', 'Restaurante']
  if (t.amenity === 'theatre') return ['actividad', 'Teatro']
  if (t.tourism === 'museum') return ['actividad', 'Museo']
  if (t.tourism === 'hotel') return ['hospedaje', 'Hotel']
  if (t.tourism === 'hostel') return ['hospedaje', 'Hostel']
}

const filas = []

for (const barrio of barrios) {
  console.log(`Buscando en ${barrio}...`)
  const consulta = `
    [out:json][timeout:60];
    area["name"="Ciudad Autónoma de Buenos Aires"]->.caba;
    rel(area.caba)["boundary"="administrative"]["name"="${barrio}"];
    map_to_area->.barrio;
    (
      nwr(area.barrio)["amenity"~"^(restaurant|theatre)$"]["name"]["addr:street"]["addr:housenumber"];
      nwr(area.barrio)["tourism"~"^(museum|hotel|hostel)$"]["name"]["addr:street"]["addr:housenumber"];
    );
    out center;
  `
  const respuesta = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    headers: { 'User-Agent': 'ViajARG (proyecto de aprendizaje)' },
    body: new URLSearchParams({ data: consulta }),
  })
  if (!respuesta.ok) {
    console.log(`No se pudo consultar ${barrio}: error ${respuesta.status}`)
    continue
  }

  const { elements } = await respuesta.json()
  const cantidad = {}

  for (const e of elements) {
    const [categoria, tipo] = clasificar(e.tags) ?? []
    if (!categoria || (cantidad[categoria] ?? 0) >= maximo) continue
    cantidad[categoria] = (cantidad[categoria] ?? 0) + 1

    const direccion = `${e.tags['addr:street']} ${e.tags['addr:housenumber']}`
    const { lat, lon } = e.center ?? e
    filas.push(
      `(${sql(categoria)}, ${sql(e.tags.name)}, ${sql(barrio)}, ${sql(tipo)}, '', ${sql(direccion)}, ${lat}, ${lon})`
    )
  }

  await new Promise((listo) => setTimeout(listo, 5000))
}

if (filas.length) {
  writeFileSync(
    'lugares-ejemplo.sql',
    `USE viajarg;\nINSERT INTO lugares (categoria, nombre, barrio, tipo, precio, direccion, latitud, longitud) VALUES\n${filas.join(',\n')};\n`
  )
}
console.log(`${filas.length} lugares encontrados`)
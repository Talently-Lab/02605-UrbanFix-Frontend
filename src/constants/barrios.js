// Los 48 barrios oficiales de CABA (zona del MVP), escritos igual que en el catálogo de Backend (D-038).
// Los formularios que envían barrios usan GET /barrios y sus ids; esta lista la usan el mock y el campo
// "Ubicación" del cliente.
export const BARRIOS_CABA = [
  'Agronomía',
  'Almagro',
  'Balvanera',
  'Barracas',
  'Belgrano',
  'Boedo',
  'Caballito',
  'Chacarita',
  'Coghlan',
  'Colegiales',
  'Constitución',
  'Flores',
  'Floresta',
  'La Boca',
  'La Paternal',
  'Liniers',
  'Mataderos',
  'Monte Castro',
  'Monserrat',
  'Nueva Pompeya',
  'Núñez',
  'Palermo',
  'Parque Avellaneda',
  'Parque Chacabuco',
  'Parque Chas',
  'Parque Patricios',
  'Puerto Madero',
  'Recoleta',
  'Retiro',
  'Saavedra',
  'San Cristóbal',
  'San Nicolás',
  'San Telmo',
  'Vélez Sarsfield',
  'Versalles',
  'Villa Crespo',
  'Villa del Parque',
  'Villa Devoto',
  'Villa General Mitre',
  'Villa Lugano',
  'Villa Luro',
  'Villa Ortúzar',
  'Villa Pueyrredón',
  'Villa Real',
  'Villa Riachuelo',
  'Villa Santa Rita',
  'Villa Soldati',
  'Villa Urquiza',
]

// Devuelve el barrio con su escritura oficial si coincide (sin importar mayúsculas ni tildes), o null.
const normalizar = (texto) =>
  texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .trim()
    .toLowerCase()

export const buscarBarrio = (texto) => BARRIOS_CABA.find((barrio) => normalizar(barrio) === normalizar(texto)) ?? null

// Lo mismo, en el catálogo de GET /barrios: devuelve { id, name } o null.
export const buscarEnCatalogo = (barrios, texto) =>
  barrios.find((b) => normalizar(b.name) === normalizar(texto)) ?? null

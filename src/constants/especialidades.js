import iconoAlbanileria from '../assets/iconos/icono-oficio-albanileria.svg'
import iconoCerrajeria from '../assets/iconos/icono-oficio-cerrajeria.svg'
import iconoElectricidad from '../assets/iconos/icono-oficio-electricidad.svg'
import iconoGas from '../assets/iconos/icono-oficio-gas.svg'
import iconoPlomeria from '../assets/iconos/icono-oficio-plomeria.svg'

// Categorías de servicio confirmadas por el equipo (códigos del contrato de la API).
// Orden y textos del Figma; los íconos son los de la entrega de UX/UI.
export const ESPECIALIDADES = [
  { value: 'ELECTRICITY', label: 'Electricidad', icono: iconoElectricidad },
  { value: 'PLUMBING', label: 'Plomería', icono: iconoPlomeria },
  { value: 'GAS', label: 'Gasista', icono: iconoGas },
  { value: 'MASONRY', label: 'Albañilería', icono: iconoAlbanileria },
  { value: 'LOCKSMITH', label: 'Cerrajería', icono: iconoCerrajeria },
]

export const getEspecialidadLabel = (value) =>
  ESPECIALIDADES.find((especialidad) => especialidad.value === value)?.label ?? value

// Especialidades que exigen matrícula (D-016).
export const MATRICULAS = {
  ELECTRICITY: 'Matrícula de electricista',
  GAS: 'Matrícula de gasista',
}

// "Cerrajería y Gasista", "Electricidad, Plomería y Gasista"
export const listarEspecialidades = (codigos = []) => unirConY(codigos.map(getEspecialidadLabel))

export const unirConY = (items) =>
  items.length <= 1 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} y ${items.at(-1)}`

// Texto debajo de los chips de "Crear solicitud" (Figma C2). Solo el de Electricidad está en el Figma;
// los demás son provisorios hasta que UX/UI los defina.
export const DESCRIPCION_SERVICIO = {
  ELECTRICITY: 'Problemas de electricidad, enchufes, iluminación e instalaciones eléctricas.',
  PLUMBING: 'Pérdidas de agua, canillas, inodoros, desagües y cañerías.',
  GAS: 'Instalación y revisión de artefactos a gas, conexiones y pérdidas.',
  MASONRY: 'Arreglos de paredes, revoques, pisos, humedad y pequeñas obras.',
  LOCKSMITH: 'Aperturas de puertas y cambio de cerraduras o bombines.',
}

/** Desenho e esmalte de cada pin, em uma área de 100 por 100. Usado na página e na mesa 3D. */
export const PIN_ART: Record<string, { color: string; ink: string; d: string }> = {
  aula: { color: '#c8143c', ink: '#fff', d: 'M40 30L72 50L40 70Z' },
  traco: { color: '#cfe3ea', ink: '#3a0d24', d: 'M26 62C34 30 46 30 48 48C50 66 62 66 74 36' },
  notas: { color: '#f3c79b', ink: '#3a0d24', d: 'M32 34H68M32 50H68M32 66H54' },
  peca: { color: '#f7b4c6', ink: '#3a0d24', d: 'M50 26L72 42L63 72H37L28 42ZM28 42H72M37 72L50 42L63 72' },
  quiz: { color: '#3a0d24', ink: '#fff', d: 'M30 52L44 66L71 36' },
  memoria: { color: '#dccbee', ink: '#3a0d24', d: 'M30 36H58V74H30ZM42 36V26H70V64H58' },
  mira: { color: '#bcdccb', ink: '#3a0d24', d: 'M50 24V38M50 62V76M24 50H38M62 50H76M66 50A16 16 0 1 1 34 50A16 16 0 1 1 66 50' },
  semana: { color: '#ff9d8f', ink: '#3a0d24', d: 'M50 22V30M50 70V78M22 50H30M70 50H78M30 30L36 36M64 64L70 70M70 30L64 36M36 64L30 70M61 50A11 11 0 1 1 39 50A11 11 0 1 1 61 50' },
};

/**
 * Khmer copy for the public model catalog. Descriptions come from the live
 * catalog as short multiplier notes ("Credits x0.5"); any other description is
 * published by the admin and is left as written.
 */
export const CAPABILITY_LABELS_KM: Record<string, string> = {
  Reasoning: 'ការវែកញែក',
  Vision: 'មើលឃើញរូបភាព',
  Tools: 'ឧបករណ៍',
  'Tool calling': 'ការហៅឧបករណ៍',
  'Text generation': 'បង្កើតអត្ថបទ',
  Text: 'អត្ថបទ',
}

export function capabilityKm(label: string): string {
  return CAPABILITY_LABELS_KM[label] ?? label
}

export function modelDescriptionKm(description: string | null): string | null {
  if (description == null) return null
  const match = /^credits\s*[x×]\s*(.+)$/i.exec(description.trim())
  if (match) return `ឥណទាន x${match[1]}`
  return description
}

export function modelFallbackDescriptionKm(name: string): string {
  return `បង្កើតដោយ ${name} តាមរយៈ API បង្ហោះរបស់ Rayu ដែលត្រូវគ្នានឹង OpenAI។`
}

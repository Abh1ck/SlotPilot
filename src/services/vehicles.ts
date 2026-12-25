export type Vehicle = {
  id: string
  nickname: string
  type: string
  manufacturer: string
  model: string
  registration: string
  colour: string
  dimensions: string
}
export function sample(type: string): Vehicle {
  return {
    id: type,
    type,
    nickname: 'Demo ' + type,
    manufacturer: 'Sample',
    model: 'City',
    registration: 'DEMO-' + type.toUpperCase(),
    colour: 'Silver',
    dimensions: '',
  }
}
export function upsert<T extends { id: string }>(items: T[], item: T) {
  return [...items.filter((i) => i.id !== item.id), item]
}

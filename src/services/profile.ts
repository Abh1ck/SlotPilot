import { sample } from './vehicles.ts'
export const profile = {
  name: 'Demo driver',
  phone: '',
  email: '',
  photo: '',
  alerts: true,
  location: false,
  budget: 300,
  priority: 'Best match',
  seconds: 120,
  defaultId: 'Car',
}
export const garage = ['Car', 'Two-wheeler', 'SUV'].map(sample)

import type { Parking, Query, Point } from '../types'
export interface RecommendationEngine {
  recommend(
    query: Query,
    origin: Point,
    options: Parking[],
  ): Promise<
    Array<{
      parking: Parking
      estimatedAvailability: number
      reasons: string[]
      backupIds: string[]
    }>
  >
}

export interface FitnessProfileRecord {
  id: string
  name: string
  age: number
  heightCm: number
  weightKg: number
  goal: string
}

export interface WorkoutRecord {
  id: string
  name: string
  category: string
  durationMinutes: number
  completedAt?: string
}

export interface MealRecord {
  id: string
  name: string
  mealType: 'Breakfast' | 'Lunch' | 'Dinner' | 'Snack'
  calories: number
  proteinGrams: number
  carbohydratesGrams: number
  fatGrams: number
}

// Implement this contract with Firestore when remote persistence is introduced.
export interface FitnessDataService {
  getProfile(userId: string): Promise<FitnessProfileRecord | null>
  saveProfile(userId: string, profile: FitnessProfileRecord): Promise<void>
  listWorkouts(userId: string): Promise<WorkoutRecord[]>
  saveWorkout(userId: string, workout: WorkoutRecord): Promise<void>
  deleteWorkout(userId: string, workoutId: string): Promise<void>
  listMeals(userId: string, date: string): Promise<MealRecord[]>
  saveMeal(userId: string, meal: MealRecord): Promise<void>
  deleteMeal(userId: string, mealId: string): Promise<void>
}

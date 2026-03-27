export interface UserStats {
  streak: number;
  lastCheckIn: string | null;
  isSubscribed: boolean;
}

export interface DailyTask {
  id: string;
  title: string;
  completed: boolean;
  type: 'circadian' | 'nutrition' | 'movement';
}

export interface FoodInfo {
  name: string;
  ancestralRating: number; // 1-10
  description: string;
  benefits: string[];
}

export interface ExerciseInfo {
  name: string;
  type: string;
  description: string;
  primalContext: string;
}

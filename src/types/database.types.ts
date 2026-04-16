export type UserRole = 'super_admin' | 'admin' | 'gestor' | 'colaborador'
export type ItemType = 'boolean' | 'text' | 'photo'
export type TaskStatus = 'pending' | 'in_progress' | 'completed' | 'approved' | 'rejected'

export interface Company {
  id: string
  name: string
  active: boolean
  created_at: string
  updated_at: string
}

export interface UserProfile {
  id: string
  company_id: string
  unit_id: string | null
  sector_id: string | null
  role: UserRole
  full_name: string
  active: boolean
  created_at: string
  updated_at: string
}

export interface Unit {
  id: string
  company_id: string
  name: string
  location: string | null
  created_at: string
  updated_at: string
}

export interface Sector {
  id: string
  company_id: string
  unit_id: string
  name: string
  created_at: string
  updated_at: string
}

export type RecurrencePattern = 'none' | 'daily' | 'weekly' | 'monthly'
export type GoalStatus = 'active' | 'completed' | 'cancelled'

export interface TaskAssignment {
  id: string
  company_id: string
  template_id: string
  assigned_user_id: string | null
  assigned_sector_id: string | null
  created_by: string | null
  deadline: string | null
  active: boolean
  recurrence_pattern: RecurrencePattern
  next_run_at: string | null
  last_run_at: string | null
  created_at: string
}

export interface Goal {
  id: string
  company_id: string
  title: string
  description: string | null
  target_date: string | null
  status: GoalStatus
  created_by: string | null
  created_at: string
  updated_at: string
}

export interface GoalParticipant {
  id: string
  goal_id: string
  user_id: string | null
  sector_id: string | null
  company_wide: boolean
}

export interface GoalUpdate {
  id: string
  goal_id: string
  user_id: string
  progress_percentage: number | null
  observation: string | null
  created_at: string
}

export interface GoalItem {
  id: string
  goal_id: string
  title: string
  description: string | null
  type: ItemType
  is_mandatory: boolean
  order_index: number
  created_at: string
  updated_at?: string
}

export interface GoalItemCompletion {
  id: string
  goal_item_id: string
  completed_by: string
  answer_boolean: boolean | null
  answer_text: string | null
  evidence_url: string | null
  observation: string | null
  completed_at: string
}

export interface PerformanceScore {
  id: string
  company_id: string
  sector_id: string | null
  user_id: string | null
  eval_date: string
  total_tasks: number
  completed_tasks: number
  average_score: number
  quality_score: number
  sla_score: number
  volume_score: number
  final_score: number
  created_at: string
  updated_at: string
}

# Database Structure

The project relies heavily on PostgreSQL (managed via Supabase). 
The data schema encompasses the domain of operational checklists for different organizational sectors.

## Core Entities

### Hierarchy
- **Companies**: Root tenant for the B2B SaaS architecture (`company_id` is present on most tables for Row Level Security filtering).
- **Units**: Physical or logical subdivision of a company (e.g., branches or distinct locations).
- **Sectors**: Functional subdivisions located globally or within specific units.

### Users & Roles
- **UserProfile**: Extends the default Supabase `auth.users` through triggers.
- **Roles**: `super_admin`, `admin`, `gestor`, `colaborador`
Role permissions define the extent of visibility and creation rights in the platform.

### Checklists & Tasks
- **TaskAssignment & TaskStatus**: Represents the assigned template that must be executed. Tasks can recur (`daily`, `weekly`, `monthly`).
- **Goal / GoalItem**: A structured set of objectives with varying item types (`boolean`, `text`, `photo`). Goal logic dictates when elements are `active`, `completed`, or `cancelled`.
- **ItemType**: Forms the basis of checklist interaction (a step can be passing a check, typing context, or attaching photo evidence).

### Performance Evaluation
- **PerformanceScore**: Extracted metrics based on the completion timings (SLA), volume, and quality of checklist answers. Contains `average_score`, `quality_score`, `sla_score`, etc.

## Realtime Features
- Select tables such as `task_runs` (derived logic or materialized views) broadcast changes via Supabase channel triggers, allowing real-time dashboard reflections.

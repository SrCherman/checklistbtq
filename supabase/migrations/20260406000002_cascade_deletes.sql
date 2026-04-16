-- Habilitar cascade delete para permitir exclusão de templates e programações com vínculos

-- 1. Task Runs vinculadas a Task Assignments
ALTER TABLE public.task_runs 
DROP CONSTRAINT IF EXISTS task_runs_assignment_id_fkey,
ADD CONSTRAINT task_runs_assignment_id_fkey 
  FOREIGN KEY (assignment_id) 
  REFERENCES public.task_assignments(id) 
  ON DELETE CASCADE;

-- 2. Task Runs vinculadas a Checklist Templates
ALTER TABLE public.task_runs 
DROP CONSTRAINT IF EXISTS task_runs_template_id_fkey,
ADD CONSTRAINT task_runs_template_id_fkey 
  FOREIGN KEY (template_id) 
  REFERENCES public.checklist_templates(id) 
  ON DELETE CASCADE;

-- 3. Task Run Items vinculadas a Task Runs
ALTER TABLE public.task_run_items 
DROP CONSTRAINT IF EXISTS task_run_items_task_run_id_fkey,
ADD CONSTRAINT task_run_items_task_run_id_fkey 
  FOREIGN KEY (task_run_id) 
  REFERENCES public.task_runs(id) 
  ON DELETE CASCADE;

-- 4. Task Evidences vinculadas a Task Run Items
ALTER TABLE public.task_evidences 
DROP CONSTRAINT IF EXISTS task_evidences_task_run_item_id_fkey,
ADD CONSTRAINT task_evidences_task_run_item_id_fkey 
  FOREIGN KEY (task_run_item_id) 
  REFERENCES public.task_run_items(id) 
  ON DELETE CASCADE;

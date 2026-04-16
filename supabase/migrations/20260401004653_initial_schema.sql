-- Enums
CREATE TYPE user_role AS ENUM ('super_admin', 'admin', 'gestor', 'colaborador');
CREATE TYPE item_type AS ENUM ('boolean', 'text', 'photo');
CREATE TYPE task_status AS ENUM ('pending', 'in_progress', 'completed', 'approved', 'rejected');

-- Companies
CREATE TABLE public.companies (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Units
CREATE TABLE public.units (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  location TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Sectors
CREATE TABLE public.sectors (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  unit_id UUID NOT NULL REFERENCES public.units(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- User Profiles
CREATE TABLE public.user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  company_id UUID REFERENCES public.companies(id) ON DELETE CASCADE,
  unit_id UUID REFERENCES public.units(id) ON DELETE SET NULL,
  sector_id UUID REFERENCES public.sectors(id) ON DELETE SET NULL,
  role user_role DEFAULT 'colaborador',
  full_name TEXT NOT NULL,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Checklist Templates
CREATE TABLE public.checklist_templates (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  created_by UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Checklist Template Items
CREATE TABLE public.checklist_template_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  template_id UUID NOT NULL REFERENCES public.checklist_templates(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  type item_type DEFAULT 'boolean',
  is_mandatory BOOLEAN DEFAULT true,
  max_score INTEGER DEFAULT 1,
  order_index INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Task Assignments
CREATE TABLE public.task_assignments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  template_id UUID NOT NULL REFERENCES public.checklist_templates(id) ON DELETE CASCADE,
  assigned_user_id UUID REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  assigned_sector_id UUID REFERENCES public.sectors(id) ON DELETE CASCADE,
  created_by UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  deadline TIMESTAMPTZ,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Task Runs (Executions)
CREATE TABLE public.task_runs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  assignment_id UUID REFERENCES public.task_assignments(id) ON DELETE SET NULL,
  template_id UUID NOT NULL REFERENCES public.checklist_templates(id),
  executed_by UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  status task_status DEFAULT 'pending',
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  reviewed_by UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  score INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Task Run Items (Answers)
CREATE TABLE public.task_run_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  task_run_id UUID NOT NULL REFERENCES public.task_runs(id) ON DELETE CASCADE,
  item_id UUID NOT NULL REFERENCES public.checklist_template_items(id) ON DELETE CASCADE,
  answer_boolean BOOLEAN,
  answer_text TEXT,
  observation TEXT,
  score_earned INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Task Evidences
CREATE TABLE public.task_evidences (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  task_run_item_id UUID NOT NULL REFERENCES public.task_run_items(id) ON DELETE CASCADE,
  uploaded_by UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  file_url TEXT NOT NULL,
  file_type TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Comments
CREATE TABLE public.comments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  task_run_id UUID NOT NULL REFERENCES public.task_runs(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Notifications
CREATE TABLE public.notifications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT,
  read BOOLEAN DEFAULT false,
  link_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Performance Scores (Aggregations)
CREATE TABLE public.performance_scores (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  sector_id UUID REFERENCES public.sectors(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  eval_date DATE NOT NULL,
  total_tasks INTEGER DEFAULT 0,
  completed_tasks INTEGER DEFAULT 0,
  average_score NUMERIC(5,2) DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Audit Logs
CREATE TABLE public.audit_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  target_table TEXT,
  target_id UUID,
  details JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-----------------------------------------------------
-- ROW LEVEL SECURITY (RLS) POLICIES
-----------------------------------------------------
-- Enable RLS on all tables
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.units ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sectors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.checklist_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.checklist_template_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_run_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_evidences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.performance_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Create helper function for RLS
CREATE OR REPLACE FUNCTION public.get_auth_user_company_id()
RETURNS UUID
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT company_id FROM public.user_profiles WHERE id = auth.uid() LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.get_auth_user_role()
RETURNS user_role
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT role FROM public.user_profiles WHERE id = auth.uid() LIMIT 1;
$$;

-- Global Policy: A super_admin bypasses RLS technically by a custom policy or we just assign permissions 
-- For MVP, we stick to multitenant isolation based on company_id where applicable

-- 1. COMPANIES
CREATE POLICY "Super admins can do all on companies" ON public.companies FOR ALL USING (get_auth_user_role() = 'super_admin');
CREATE POLICY "Users can view their own company" ON public.companies FOR SELECT USING (id = get_auth_user_company_id());

-- 2. ALL RELEVANT TABLES (Multitenant base isolation)

-- UNITS
CREATE POLICY "Admins can do all on units in their company" ON public.units FOR ALL USING (company_id = get_auth_user_company_id() AND get_auth_user_role() = 'admin');
CREATE POLICY "Users can view units in their company" ON public.units FOR SELECT USING (company_id = get_auth_user_company_id());

-- SECTORS
CREATE POLICY "Admins can do all on sectors in their company" ON public.sectors FOR ALL USING (company_id = get_auth_user_company_id() AND get_auth_user_role() = 'admin');
CREATE POLICY "Users can view sectors in their company" ON public.sectors FOR SELECT USING (company_id = get_auth_user_company_id());

-- USER_PROFILES
CREATE POLICY "Admins can do all on user_profiles in their company" ON public.user_profiles FOR ALL USING (company_id = get_auth_user_company_id() AND get_auth_user_role() IN ('admin', 'super_admin'));
CREATE POLICY "Gestores can view user_profiles in their company" ON public.user_profiles FOR SELECT USING (company_id = get_auth_user_company_id());
CREATE POLICY "Users can update their own profile" ON public.user_profiles FOR UPDATE USING (id = auth.uid());
CREATE POLICY "Users can view their own profile" ON public.user_profiles FOR SELECT USING (id = auth.uid());

-- CHECKLIST_TEMPLATES
CREATE POLICY "Admins/Gestores can modify templates" ON public.checklist_templates FOR ALL USING (company_id = get_auth_user_company_id() AND get_auth_user_role() IN ('admin', 'gestor'));
CREATE POLICY "Colaboradores can view templates" ON public.checklist_templates FOR SELECT USING (company_id = get_auth_user_company_id());

-- CHECKLIST_TEMPLATE_ITEMS
CREATE POLICY "Admins/Gestores can modify template items" ON public.checklist_template_items FOR ALL USING (
    EXISTS (SELECT 1 FROM public.checklist_templates t WHERE t.id = checklist_template_items.template_id AND t.company_id = get_auth_user_company_id() AND get_auth_user_role() IN ('admin', 'gestor'))
);
CREATE POLICY "Colaboradores can view template items" ON public.checklist_template_items FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.checklist_templates t WHERE t.id = checklist_template_items.template_id AND t.company_id = get_auth_user_company_id())
);

-- TASK_ASSIGNMENTS
CREATE POLICY "Admins/Gestores can manage assignments" ON public.task_assignments FOR ALL USING (company_id = get_auth_user_company_id() AND get_auth_user_role() IN ('admin', 'gestor'));
CREATE POLICY "Colaboradores can view their assignments" ON public.task_assignments FOR SELECT USING (
    company_id = get_auth_user_company_id() AND 
    (assigned_user_id = auth.uid() OR assigned_sector_id = (SELECT sector_id FROM public.user_profiles WHERE id = auth.uid()))
);

-- TASK_RUNS
CREATE POLICY "Admins/Gestores can manage and view all runs" ON public.task_runs FOR ALL USING (company_id = get_auth_user_company_id() AND get_auth_user_role() IN ('admin', 'gestor'));
CREATE POLICY "Colaboradores can manage their own runs" ON public.task_runs FOR ALL USING (
    company_id = get_auth_user_company_id() AND executed_by = auth.uid()
);
CREATE POLICY "Colaboradores can view sector runs" ON public.task_runs FOR SELECT USING (
    company_id = get_auth_user_company_id() AND 
    EXISTS (SELECT 1 FROM public.task_assignments a WHERE a.id = task_runs.assignment_id AND a.assigned_sector_id = (SELECT sector_id FROM public.user_profiles WHERE id = auth.uid()))
);

-- TASK_RUN_ITEMS
CREATE POLICY "Admins/Gestores can view all run items" ON public.task_run_items FOR ALL USING (
    EXISTS (SELECT 1 FROM public.task_runs r WHERE r.id = task_run_items.task_run_id AND r.company_id = get_auth_user_company_id() AND get_auth_user_role() IN ('admin', 'gestor'))
);
CREATE POLICY "Colaboradores can manage their own run items" ON public.task_run_items FOR ALL USING (
    EXISTS (SELECT 1 FROM public.task_runs r WHERE r.id = task_run_items.task_run_id AND r.executed_by = auth.uid())
);
CREATE POLICY "Colaboradores can view sector run items" ON public.task_run_items FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.task_runs r WHERE r.id = task_run_items.task_run_id AND r.company_id = get_auth_user_company_id()) 
);

-- TASK_EVIDENCES
CREATE POLICY "Company wide viewing for MVP for related entities" ON public.task_evidences FOR SELECT USING (company_id = get_auth_user_company_id());
CREATE POLICY "Users can create evidences for their runs" ON public.task_evidences FOR INSERT WITH CHECK (company_id = get_auth_user_company_id() AND uploaded_by = auth.uid());

-- COMMENTS
CREATE POLICY "Company wide viewing for comments" ON public.comments FOR SELECT USING (company_id = get_auth_user_company_id());
CREATE POLICY "Users can create comments" ON public.comments FOR INSERT WITH CHECK (company_id = get_auth_user_company_id() AND user_id = auth.uid());

-- NOTIFICATIONS
CREATE POLICY "Users manage their own notifications" ON public.notifications FOR ALL USING (user_id = auth.uid());

-----------------------------------------------------
-- TRIGGERS
-----------------------------------------------------

-- Trigger para automatizar "user_profiles" on auth.user signup
CREATE OR REPLACE FUNCTION public.handle_new_user() 
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_company_id UUID;
  v_role public.user_role;
  v_full_name TEXT;
BEGIN
  v_full_name := COALESCE(new.raw_user_meta_data->>'full_name', 'Sem Nome');
  
  BEGIN
    v_company_id := (new.raw_user_meta_data->>'company_id')::uuid;
  EXCEPTION WHEN OTHERS THEN
    v_company_id := NULL;
  END;
  
  BEGIN
    v_role := COALESCE((new.raw_user_meta_data->>'role')::public.user_role, 'colaborador'::public.user_role);
  EXCEPTION WHEN OTHERS THEN
    v_role := 'colaborador'::public.user_role;
  END;

  INSERT INTO public.user_profiles (id, full_name, company_id, role)
  VALUES (new.id, v_full_name, v_company_id, v_role);
  
  RETURN new;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- Updated_at trigger functionality
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_companies_updated_at BEFORE UPDATE ON public.companies FOR EACH ROW EXECUTE PROCEDURE public.set_updated_at();
CREATE TRIGGER set_user_profiles_updated_at BEFORE UPDATE ON public.user_profiles FOR EACH ROW EXECUTE PROCEDURE public.set_updated_at();
CREATE TRIGGER set_task_runs_updated_at BEFORE UPDATE ON public.task_runs FOR EACH ROW EXECUTE PROCEDURE public.set_updated_at();

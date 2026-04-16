-- Novos Enums
CREATE TYPE recurrence_pattern AS ENUM ('none', 'daily', 'weekly', 'monthly');
CREATE TYPE goal_status AS ENUM ('active', 'completed', 'cancelled');

-- Modificações na tabela de Atribuições de Tarefa (Task Assignments)
ALTER TABLE public.task_assignments 
  ADD COLUMN recurrence_pattern recurrence_pattern DEFAULT 'none',
  ADD COLUMN next_run_at TIMESTAMPTZ,
  ADD COLUMN last_run_at TIMESTAMPTZ;

-- Indice para facilitar as buscas da rotina do CRON
CREATE INDEX idx_task_assignments_next_run_at ON public.task_assignments(next_run_at) WHERE active = true;

-- Tabela Principal de Metas (Goals)
CREATE TABLE public.goals (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  target_date TIMESTAMPTZ,
  status goal_status DEFAULT 'active',
  created_by UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabela Auxiliar de Vínculo de Participantes
CREATE TABLE public.goal_participants (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  goal_id UUID NOT NULL REFERENCES public.goals(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  sector_id UUID REFERENCES public.sectors(id) ON DELETE CASCADE,
  company_wide BOOLEAN DEFAULT false,
  -- Garante que um registro ou aponta prum usuario, ou grupo, ou empresa
  CHECK (
    (company_wide IS TRUE AND user_id IS NULL AND sector_id IS NULL) OR
    (company_wide IS FALSE AND ((user_id IS NOT NULL) OR (sector_id IS NOT NULL)))
  )
);

-- Tabela de Atualizações/Progresso da Meta
CREATE TABLE public.goal_updates (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  goal_id UUID NOT NULL REFERENCES public.goals(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  progress_percentage INTEGER CHECK (progress_percentage >= 0 AND progress_percentage <= 100),
  observation TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-----------------------------------------------------
-- ROW LEVEL SECURITY (RLS) POLICIES PARA AS NOVAS TABELAS
-----------------------------------------------------
ALTER TABLE public.goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.goal_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.goal_updates ENABLE ROW LEVEL SECURITY;

-- 1. GOALS
-- Administradores e Gestores gerenciam as metas
CREATE POLICY "Admins/Gestores gerenciam metas da empresa" ON public.goals FOR ALL USING (
    company_id = get_auth_user_company_id() AND get_auth_user_role() IN ('admin', 'gestor')
);

-- Colaboradores podem ver metas onde seu user_id está linkado, OU seu setor, OU que são da empresa toda.
CREATE POLICY "Colaboradores veem metas participantes" ON public.goals FOR SELECT USING (
    company_id = get_auth_user_company_id() AND (
        get_auth_user_role() IN ('admin', 'gestor') OR
        EXISTS (
            SELECT 1 FROM public.goal_participants p 
            WHERE p.goal_id = goals.id AND (
                p.company_wide = true OR
                p.user_id = auth.uid() OR
                p.sector_id = (SELECT sector_id FROM public.user_profiles WHERE id = auth.uid())
            )
        )
    )
);

-- 2. GOAL_PARTICIPANTS
CREATE POLICY "Gestão vê participantes" ON public.goal_participants FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.goals g WHERE g.id = goal_participants.goal_id AND g.company_id = get_auth_user_company_id())
);
CREATE POLICY "Gestão cria participantes" ON public.goal_participants FOR ALL USING (
    get_auth_user_role() IN ('admin', 'gestor') AND
    EXISTS (SELECT 1 FROM public.goals g WHERE g.id = goal_participants.goal_id AND g.company_id = get_auth_user_company_id())
);

-- 3. GOAL_UPDATES
-- Todo mundo com acesso a ver a meta também pode ver seus updates
CREATE POLICY "Visibilidade do progresso de metas ativas" ON public.goal_updates FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.goals g WHERE g.id = goal_updates.goal_id AND g.company_id = get_auth_user_company_id())
);

-- Para lançar um progresso, tem que ser admin/gestor ou estar listado na meta
CREATE POLICY "Participantes criam novos logs de progresso" ON public.goal_updates FOR INSERT WITH CHECK (
    user_id = auth.uid() AND
    EXISTS (
        SELECT 1 FROM public.goals g WHERE g.id = goal_updates.goal_id AND g.company_id = get_auth_user_company_id()
    ) AND (
        get_auth_user_role() IN ('admin', 'gestor') OR
        EXISTS (
            SELECT 1 FROM public.goal_participants p 
            WHERE p.goal_id = goal_updates.goal_id AND (
                p.company_wide = true OR
                p.user_id = auth.uid() OR
                p.sector_id = (SELECT sector_id FROM public.user_profiles WHERE id = auth.uid())
            )
        )
    )
);

-- Trigger de Updated_at para Metas
CREATE TRIGGER set_goals_updated_at BEFORE UPDATE ON public.goals FOR EACH ROW EXECUTE PROCEDURE public.set_updated_at();

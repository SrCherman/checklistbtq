-- Goal Items (Subtarefas da Meta)
CREATE TABLE public.goal_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  goal_id UUID NOT NULL REFERENCES public.goals(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  type item_type DEFAULT 'boolean',
  is_mandatory BOOLEAN DEFAULT true,
  order_index INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Goal Item Completions (Respostas/Conclusões)
CREATE TABLE public.goal_item_completions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  goal_item_id UUID NOT NULL REFERENCES public.goal_items(id) ON DELETE CASCADE,
  completed_by UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  answer_boolean BOOLEAN,
  answer_text TEXT,
  evidence_url TEXT,
  observation TEXT,
  completed_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices para performance
CREATE INDEX idx_goal_items_goal_id ON public.goal_items(goal_id);
CREATE INDEX idx_goal_item_completions_item_id ON public.goal_item_completions(goal_item_id);
CREATE INDEX idx_goal_item_completions_completed_by ON public.goal_item_completions(completed_by);

-----------------------------------------------------
-- ROW LEVEL SECURITY (RLS) POLICIES
-----------------------------------------------------
ALTER TABLE public.goal_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.goal_item_completions ENABLE ROW LEVEL SECURITY;

-- GOAL_ITEMS
-- Todos com acesso à meta podem ver os itens
CREATE POLICY "Goal items visible to goal participants" ON public.goal_items FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.goals g WHERE g.id = goal_items.goal_id AND g.company_id = get_auth_user_company_id())
);

-- Apenas admins/gestores podem gerenciar itens (criar, editar, deletar)
CREATE POLICY "Admins/Gestores manage goal items" ON public.goal_items FOR ALL USING (
  EXISTS (SELECT 1 FROM public.goals g WHERE g.id = goal_items.goal_id AND g.company_id = get_auth_user_company_id())
  AND get_auth_user_role() IN ('admin', 'gestor')
);

-- GOAL_ITEM_COMPLETIONS
-- Participantes podem criar completions (marcar itens)
CREATE POLICY "Participants can mark items complete" ON public.goal_item_completions FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM public.goal_items gi
    JOIN public.goals g ON g.id = gi.goal_id
    WHERE gi.id = goal_item_completions.goal_item_id
    AND g.company_id = get_auth_user_company_id()
    AND EXISTS (SELECT 1 FROM public.goal_participants p WHERE p.goal_id = g.id AND (
      p.company_wide = true OR p.user_id = auth.uid() OR p.sector_id = (SELECT sector_id FROM public.user_profiles WHERE id = auth.uid())
    ))
  )
);

-- Participantes podem visualizar completions
CREATE POLICY "Participants can view completions" ON public.goal_item_completions FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.goal_items gi
    JOIN public.goals g ON g.id = gi.goal_id
    WHERE gi.id = goal_item_completions.goal_item_id
    AND g.company_id = get_auth_user_company_id()
  )
);

-- Usuários podem atualizar suas próprias completions
CREATE POLICY "Users can update own completions" ON public.goal_item_completions FOR UPDATE USING (
  completed_by = auth.uid() AND
  EXISTS (SELECT 1 FROM public.goal_items gi
    JOIN public.goals g ON g.id = gi.goal_id
    WHERE gi.id = goal_item_completions.goal_item_id
    AND g.company_id = get_auth_user_company_id()
  )
);

-- Trigger de updated_at
CREATE TRIGGER set_goal_items_updated_at BEFORE UPDATE ON public.goal_items FOR EACH ROW EXECUTE PROCEDURE public.set_updated_at();
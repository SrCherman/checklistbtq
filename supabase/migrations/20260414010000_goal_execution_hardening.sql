ALTER TABLE public.goal_items
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

CREATE UNIQUE INDEX IF NOT EXISTS idx_goal_item_completions_unique_user_item
  ON public.goal_item_completions(goal_item_id, completed_by);

DROP POLICY IF EXISTS "Goal items visible to goal participants" ON public.goal_items;
CREATE POLICY "Goal items visible to authorized goal users" ON public.goal_items FOR SELECT USING (
  EXISTS (
    SELECT 1
    FROM public.goals g
    WHERE g.id = goal_items.goal_id
      AND g.company_id = get_auth_user_company_id()
      AND (
        get_auth_user_role() IN ('admin', 'gestor', 'super_admin')
        OR EXISTS (
          SELECT 1
          FROM public.goal_participants p
          WHERE p.goal_id = g.id
            AND (
              p.company_wide = true
              OR p.user_id = auth.uid()
              OR p.sector_id = (SELECT sector_id FROM public.user_profiles WHERE id = auth.uid())
            )
        )
      )
  )
);

DROP POLICY IF EXISTS "Participants can mark items complete" ON public.goal_item_completions;
CREATE POLICY "Participants can mark items complete" ON public.goal_item_completions FOR INSERT WITH CHECK (
  completed_by = auth.uid()
  AND EXISTS (
    SELECT 1
    FROM public.goal_items gi
    JOIN public.goals g ON g.id = gi.goal_id
    WHERE gi.id = goal_item_completions.goal_item_id
      AND g.company_id = get_auth_user_company_id()
      AND (
        get_auth_user_role() IN ('admin', 'gestor', 'super_admin')
        OR EXISTS (
          SELECT 1
          FROM public.goal_participants p
          WHERE p.goal_id = g.id
            AND (
              p.company_wide = true
              OR p.user_id = auth.uid()
              OR p.sector_id = (SELECT sector_id FROM public.user_profiles WHERE id = auth.uid())
            )
        )
      )
  )
);

DROP POLICY IF EXISTS "Participants can view completions" ON public.goal_item_completions;
CREATE POLICY "Participants can view completions" ON public.goal_item_completions FOR SELECT USING (
  EXISTS (
    SELECT 1
    FROM public.goal_items gi
    JOIN public.goals g ON g.id = gi.goal_id
    WHERE gi.id = goal_item_completions.goal_item_id
      AND g.company_id = get_auth_user_company_id()
      AND (
        get_auth_user_role() IN ('admin', 'gestor', 'super_admin')
        OR EXISTS (
          SELECT 1
          FROM public.goal_participants p
          WHERE p.goal_id = g.id
            AND (
              p.company_wide = true
              OR p.user_id = auth.uid()
              OR p.sector_id = (SELECT sector_id FROM public.user_profiles WHERE id = auth.uid())
            )
        )
      )
  )
);

DROP POLICY IF EXISTS "Users can update own completions" ON public.goal_item_completions;
CREATE POLICY "Users can update own completions" ON public.goal_item_completions FOR UPDATE USING (
  completed_by = auth.uid()
  AND EXISTS (
    SELECT 1
    FROM public.goal_items gi
    JOIN public.goals g ON g.id = gi.goal_id
    WHERE gi.id = goal_item_completions.goal_item_id
      AND g.company_id = get_auth_user_company_id()
      AND (
        get_auth_user_role() IN ('admin', 'gestor', 'super_admin')
        OR EXISTS (
          SELECT 1
          FROM public.goal_participants p
          WHERE p.goal_id = g.id
            AND (
              p.company_wide = true
              OR p.user_id = auth.uid()
              OR p.sector_id = (SELECT sector_id FROM public.user_profiles WHERE id = auth.uid())
            )
        )
      )
  )
);

CREATE POLICY "Users keep ownership when updating completions" ON public.goal_item_completions FOR UPDATE WITH CHECK (
  completed_by = auth.uid()
);

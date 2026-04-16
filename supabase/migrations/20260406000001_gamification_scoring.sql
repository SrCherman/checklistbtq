-- Modificando Performance Scores para Algoritmo Multivariável

ALTER TABLE public.performance_scores 
  ADD COLUMN quality_score NUMERIC(5,2) DEFAULT 0,
  ADD COLUMN sla_score NUMERIC(5,2) DEFAULT 0,
  ADD COLUMN volume_score NUMERIC(5,2) DEFAULT 0,
  ADD COLUMN final_score INTEGER DEFAULT 0;

-- Indices para facilitar listagens de Ranking e Top Performers
CREATE INDEX idx_performance_scores_final ON public.performance_scores(company_id, eval_date, final_score DESC);
CREATE INDEX idx_performance_scores_quality ON public.performance_scores(company_id, eval_date, quality_score DESC);

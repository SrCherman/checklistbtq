-- Criando o bucket evidences
INSERT INTO storage.buckets (id, name, public) VALUES ('evidences', 'evidences', true)
ON CONFLICT DO NOTHING;

-- RLS para Storage Objects
-- Autenticados podem fazer upload
CREATE POLICY "Permitir upload de evidências autenticado" 
ON storage.objects FOR INSERT 
TO authenticated 
WITH CHECK (bucket_id = 'evidences');

CREATE POLICY "Permitir leitura universal das evidências" 
ON storage.objects FOR SELECT 
TO authenticated 
USING (bucket_id = 'evidences');

CREATE POLICY "Permitir delete das próprias evidências" 
ON storage.objects FOR DELETE 
TO authenticated 
USING (bucket_id = 'evidences' AND auth.uid() = owner);

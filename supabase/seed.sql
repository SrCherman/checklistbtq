-- Criamos a Empresa Base
INSERT INTO public.companies (id, name) VALUES ('22222222-2222-2222-2222-222222222222', 'CheckFlow Demo Corp') ON CONFLICT DO NOTHING;

-- Unidade e Setor de Exemplo
INSERT INTO public.units (id, company_id, name, location) VALUES ('33333333-3333-3333-3333-333333333333', '22222222-2222-2222-2222-222222222222', 'Matriz', 'São Paulo') ON CONFLICT DO NOTHING;
INSERT INTO public.sectors (id, company_id, unit_id, name) VALUES ('44444444-4444-4444-4444-444444444444', '22222222-2222-2222-2222-222222222222', '33333333-3333-3333-3333-333333333333', 'Recepção e Operação') ON CONFLICT DO NOTHING;

-- Template Fictício
-- User 11111 won't exist yet, but constraint might fail if we don't insert it.
-- We must insert admin via JS first! Or disable constraints initially.
-- Wait, the created_by field is a foreign key to user_profiles id.
-- So we should run the JS script AFTER db reset, but if the tables are seeded BEFORE the users exist, the foreign keys will fail!

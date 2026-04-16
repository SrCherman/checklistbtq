INSERT INTO auth.identities (id, user_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
VALUES 
(gen_random_uuid(), '11111111-1111-1111-1111-111111111111', 'email', '{"sub":"11111111-1111-1111-1111-111111111111", "email":"admin@checkflow.com"}', now(), now(), now()),
(gen_random_uuid(), '55555555-5555-5555-5555-555555555555', 'email', '{"sub":"55555555-5555-5555-5555-555555555555", "email":"colaborador@checkflow.com"}', now(), now(), now())
ON CONFLICT DO NOTHING;

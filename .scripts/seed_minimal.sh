#!/bin/bash
cd /var/www/checkflow

# Get keys
SECRET=$(npx supabase status 2>/dev/null | grep -i "secret" | awk '{print $NF}')
ANON=$(npx supabase status 2>/dev/null | grep -i "Publishable" | awk '{print $NF}')

# Create admin user via GoTrue Admin REST API
curl -s -X POST 'http://127.0.0.1:54321/auth/v1/admin/users' \
  -H "apikey: $SECRET" \
  -H "Authorization: Bearer $SECRET" \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@checkflow.com","password":"password123","email_confirm":true,"user_metadata":{"full_name":"Admin Sistema","role":"admin"}}' > /tmp/admin_result.json

cat /tmp/admin_result.json

# Test login
echo ""
echo "LOGIN_TEST:"
curl -s -X POST 'http://127.0.0.1:54321/auth/v1/token?grant_type=password' \
  -H "apikey: $ANON" \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@checkflow.com","password":"password123"}' > /tmp/login_result.json

cat /tmp/login_result.json

# Write env
cat > /var/www/checkflow/.env.local <<ENVEOF
NEXT_PUBLIC_SUPABASE_URL=http://76.13.164.201
NEXT_PUBLIC_SUPABASE_ANON_KEY=$ANON
SUPABASE_SERVICE_ROLE_KEY=$SECRET
ENVEOF

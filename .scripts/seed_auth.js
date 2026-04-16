const { createClient } = require('@supabase/supabase-js');
const supabaseUrl = 'http://127.0.0.1:54321';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'YOUR_SUPABASE_SERVICE_ROLE_KEY';
const supabase = createClient(supabaseUrl, supabaseKey);

async function run() {
  console.log('Iniciando seed JS...');
  
  const { data: usersData, error: err } = await supabase.auth.admin.listUsers();
  if (err) {
      console.log("Erro listando users:", err);
      return;
  }
  
  for (const u of (usersData?.users || [])) {
      await supabase.auth.admin.deleteUser(u.id);
  }

  console.log('Criando admin@checkflow.com...');
  const { data: d1, error: e1 } = await supabase.auth.admin.createUser({
    email: 'admin@checkflow.com',
    password: 'password123',
    email_confirm: true,
    user_metadata: { full_name: 'Admin Sistema', role: 'admin' }
  });
  if (e1) console.log("Admin Error:", e1);

  console.log('Criando colaborador@checkflow.com...');
  const { data: d2, error: e2 } = await supabase.auth.admin.createUser({
    email: 'colaborador@checkflow.com',
    password: 'password123',
    email_confirm: true,
    user_metadata: { full_name: 'João Colaborador', role: 'colaborador' }
  });
  if (e2) console.log("Colab Error:", e2);

  if (d1?.user) {
    await supabase.from('user_profiles').update({ company_id: '22222222-2222-2222-2222-222222222222' }).eq('id', d1.user.id);
  }
  if (d2?.user) {
    await supabase.from('user_profiles').update({ 
      company_id: '22222222-2222-2222-2222-222222222222',
      unit_id: '33333333-3333-3333-3333-333333333333',
      sector_id: '44444444-4444-4444-4444-444444444444' 
    }).eq('id', d2.user.id);
  }

  console.log('Concluído!');
}
run();

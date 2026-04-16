# CheckFlow SaaS - MVP

Este repositório contém o código inicial do MVP do **CheckFlow**, um SaaS focado na gestão rápida e baseada em checklists para a linha de frente operacional. Construído sobre Next.js 15, Supabase, Tailwind CSS e TypeScript.

## 🚀 Como Iniciar (Setup Local)

Para rodar o projeto localmente do zero de forma simples, acompanhe os itens descritos abaixo:

### 1. Inicie o Supabase Local Integrado

O CheckFlow utiliza toda a plataforma Supabase para banco de dados relacional (PostgreSQL), Auth, Realtime e Row Level Security (RLS). Certifique-se de ter instalado o Docker no Windows.

```bash
# Inicie a fundação do Supabase
npx supabase start

# O console vai exibir as chaves Anon e Service Role geradas. Guarde-as!
```

Caso os esquemas já não tenham sido migrados automaticamente, você pode forçar as migrações (Schema + RLS) e rodar o Seed de contas com os comandos de reset:

```bash
npx supabase db reset   # Dropa as tabelas limpas, Roda Migrações de novo e injeta supabase/seed.sql
```

### 2. Configure Variáveis de Ambiente

Crie um arquivo `.env.local` na raiz do seu projeto `CHECK LIST COLABORADORES` e adicione as URLs que o Supabase retornar:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGci...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGci...
```
*(Nota: a Service Role Key é usada restritamente via Server Actions no módulo de RH (`actions.ts`) para injetar convites ignorando o e-mail de confirmação para a conveniência do Administrador no MVP)*.

### 3. Instale Dependências e Rode Frontend

Se já não estão instalados:
```bash
npm install
npm run dev
```
Você poderá abrir o painel acessando `http://localhost:3000`.

### 4. Acesso de Teste (Seed Fictício já Injetado)
* **Conta Gestor/Admin:** `admin@checkflow.com` | Senha: `password123`
* **Conta Linha de Frente:** `colaborador@checkflow.com` | Senha: `password123`

---

## Estrutura Atual
A hierarquia segue as rigorosas restrições do App Router modular garantindo alto limite de escala e isolamento.

- **`/src/app/(auth)/login`**: Ponto de entrada protegido por middleware SSR nativo que valida cookies com jwt seguro.
- **`/src/app/(dashboard)`**:
  - `/units` e `/sectors`: Construção de Unidades/Tenant em profundidade. Onde o isolamento de dados multitenant começa e termina via `company_id`.
  - `/users`: Convidar equipe.
  - `/templates`: Visual Builder do modelo dos checklists dinâmicos com Array JSON-like em Postgres.
  - `/tasks`: O canal principal que liga Admin *dispatchando* as tasks até o *Player* iterativo que o colaborador preenche.
- **`/src/lib/supabase`**: Clientes Singleton SSR/Client-side de comunicação enxuta com Data Fetching nativo do Supabase. 

## Limitações deste MVP (Próximos Passos de Evolução V2)

1. **Storage de Evidências Limitado (Buckets)**: A lógica do Player (`[id]/TaskPlayer.tsx`) permite input visual, mas falta atar o frontend ao `multipart/form-data` e Storage Upload de fotos que exigirão regras específicas (Compressão no JS, limitação).
2. **Reagendamento Lógico Automático**: Não existem *CRON jobs* integrados nativamente configurados ainda, logo as *Tasks* na Caixa de Entrada são geradas mediante botão Atribuir, ou via trigger futuro (Edge Function agendada).

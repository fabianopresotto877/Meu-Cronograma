# Meu Cronograma

Agenda pessoal mobile-first construída com Next.js. A versão 2 mantém o modo local da primeira versão e adiciona sincronização opcional entre dispositivos, lembretes Web Push e um planejador semanal para reagendar tarefas atrasadas com rapidez.

## Funcionalidades

- Agenda de hoje com atividades por horário e sem horário.
- Modo Relógio circular de 24 horas com arcos coloridos, sobreposições em anéis e indicador do horário atual.
- Criação, edição, conclusão, arquivamento e categorias.
- Calendário mensal e semanal.
- Recorrências diárias, semanais ou por dias personalizados.
- Tema claro, escuro ou automático.
- Persistência offline-first em IndexedDB.
- Conta opcional com e-mail e senha via Supabase Auth.
- Sincronização em fila e atualização em tempo real via Supabase Realtime.
- Importação cuidadosa dos dados locais após o primeiro login.
- Exportação e importação de backup JSON.
- Lembretes por tarefa com Web Push.
- Planejamento semanal, tarefas atrasadas, reagendamento em lote e horários livres.
- Aviso antes de salvar horários sobrepostos.
- PWA instalável com cache offline básico.

## Tecnologias

- Next.js App Router, React, TypeScript e Tailwind CSS
- Lucide React e date-fns
- IndexedDB nativo como cache local
- Supabase Auth, Database, Realtime, Edge Functions, Cron, Vault e pg_net
- Web Push com VAPID
- ESLint e npm

## Requisitos locais

- Node.js 20.9 ou superior
- npm
- Projeto Supabase para habilitar contas, sincronização e notificações
- Supabase CLI para migrations e Edge Functions

O aplicativo continua funcionando localmente sem Supabase. Nesse modo, os dados ficam somente no navegador atual.

## Instalação

```bash
npm install
cp .env.example .env.local
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000).

## Variáveis de ambiente

Preencha `.env.local`:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
NEXT_PUBLIC_VAPID_PUBLIC_KEY=
VAPID_PRIVATE_KEY=
VAPID_SUBJECT=mailto:seu-email@exemplo.com
SUPABASE_SECRET_KEY=
SUPABASE_PROJECT_REF=
```

Somente variáveis com prefixo `NEXT_PUBLIC_` chegam ao navegador. Nunca exponha `VAPID_PRIVATE_KEY`, `SUPABASE_SECRET_KEY` ou a service role key no frontend.

## Configuração do Supabase

1. Crie um projeto no painel do Supabase.
2. Copie a URL e a chave publishable para `.env.local`.
3. No painel de Auth, habilite cadastro por e-mail e senha.
4. Configure a URL do site e URLs de redirecionamento para desenvolvimento e produção.
5. Instale a CLI, faça login e conecte o projeto:

```bash
npx supabase login
npx supabase link --project-ref SEU_PROJECT_REF
npx supabase db push
```

As migrations criam tabelas, constraints, trigger de perfil, RLS e publicação Realtime:

```text
supabase/migrations/202605310001_initial_v2.sql
supabase/migrations/202605310002_schedule_reminders.sql
supabase/migrations/202606010003_clock_view.sql
```

## Segurança e RLS

RLS está habilitado em todas as tabelas pessoais. Usuários só podem ler e alterar registros associados ao próprio `auth.uid()`. `notification_logs` não possui policy para clientes: somente a Edge Function com service role acessa os logs.

Exclusões usam `deleted_at`, evitando desaparecimento silencioso de dados durante sincronização offline.

## Migração dos dados locais

Após o primeiro login, o aplicativo detecta tarefas já salvas no IndexedDB e pergunta se devem ser importadas. Antes da importação:

- é possível exportar um backup JSON;
- IDs UUID existentes são preservados quando possível;
- categorias antigas da seed são convertidas para novos UUIDs;
- tarefas são enviadas por `upsert`, evitando duplicação;
- um backup temporário pré-migração permanece no IndexedDB;
- dados locais nunca são apagados automaticamente.

Nos ajustes também existem botões para exportar e importar backups JSON.

## Arquitetura offline-first

O IndexedDB continua sendo o cache local. Quando existe sessão:

1. A interface salva localmente e atualiza imediatamente.
2. A alteração entra na fila `syncQueue`.
3. A fila é enviada ao Supabase quando há conexão.
4. O cache local recebe o estado remoto atualizado.
5. Realtime atualiza outros dispositivos autenticados.

O indicador discreto mostra modo local, sincronizando, sincronizado, offline ou falha.

## Web Push e VAPID

Gere as chaves com:

```bash
npx web-push generate-vapid-keys
```

Use a chave pública em `NEXT_PUBLIC_VAPID_PUBLIC_KEY`. A chave privada fica somente nos secrets da Edge Function.

Implante a função:

```bash
npx supabase functions deploy send-task-reminders
npx supabase secrets set VAPID_PUBLIC_KEY=SUA_CHAVE_PUBLICA
npx supabase secrets set VAPID_PRIVATE_KEY=SUA_CHAVE_PRIVADA
npx supabase secrets set VAPID_SUBJECT=mailto:seu-email@exemplo.com
```

As variáveis `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` são disponibilizadas automaticamente para Edge Functions hospedadas pelo Supabase.

Teste manual:

```bash
npx supabase functions invoke send-task-reminders --body '{"source":"manual"}'
```

## Supabase Cron

A segunda migration habilita `pg_net`, `pg_cron` e Vault e cria a função de ativação do agendamento. Armazene os valores no Vault e então ative a execução a cada minuto pelo SQL Editor:

```sql
select vault.create_secret('https://SEU_PROJECT_REF.supabase.co', 'project_url');
select vault.create_secret('SUA_CHAVE_PUBLISHABLE_OU_ANON', 'project_publishable_key');
select public.schedule_task_reminders();
```

Para inspecionar execuções:

```sql
select * from cron.job;
select * from cron.job_run_details order by start_time desc limit 30;
select * from net._http_response order by created desc limit 30;
select * from public.notification_logs order by created_at desc limit 30;
```

## Notificações no celular

1. Publique o app com HTTPS.
2. Instale a PWA.
3. Entre na conta.
4. Abra **Ajustes > Notificações**.
5. Toque em **Ativar notificações** e aceite a permissão do sistema.
6. Crie uma atividade com horário e habilite o lembrete.

O pedido de permissão nunca é aberto automaticamente. Ao tocar na notificação, o aplicativo abre a agenda e destaca a tarefa correspondente.

## Testar sincronização em dois dispositivos

1. Publique a aplicação com as mesmas variáveis públicas.
2. Entre com a mesma conta no computador e no celular.
3. Importe os dados locais quando solicitado.
4. Crie uma tarefa no computador e confirme que ela aparece no celular.
5. Ative o modo avião no celular, edite uma tarefa e volte a conectar.
6. Confirme que o indicador muda de offline para sincronizando e sincronizado.
7. Marque uma ocorrência como concluída no celular e confira a atualização no computador.

## Planejamento semanal

Acesse **Planejar semana** pela tela Hoje quando existirem atrasos ou pelo Calendário. A tela permite:

- revisar resumo e progresso;
- selecionar tarefas atrasadas;
- mover em lote para hoje, amanhã ou outra data;
- concluir ou arquivar selecionadas após confirmação;
- buscar até três horários livres nos próximos sete dias;
- confirmar uma sugestão antes de reagendar.

Preferências de jornada, duração padrão, intervalo e dias ativos ficam em **Ajustes**.

## Modo Relógio

Na tela **Hoje** e no resumo de um dia do **Calendário**, alterne entre **Relógio** e **Lista**. A escolha fica salva no dispositivo e sincroniza com a conta quando o Supabase estiver configurado.

- Cada arco representa uma atividade com horário.
- A cor segue a categoria; tarefas sem categoria usam cinza.
- Sobreposições aparecem em anéis concêntricos.
- Atividades que atravessam a meia-noite são divididas visualmente em dois trechos.
- Horários iguais reservam 24 horas.
- Toque em um espaço vazio do mostrador para abrir uma nova atividade com horário aproximado.
- Ajustes do relógio ficam em **Ajustes > Modo relógio**.

## PWA

### Android

Abra a aplicação no Chrome e escolha **Instalar app** ou **Adicionar à tela inicial**.

### iPhone

Abra no Safari e escolha **Compartilhar > Adicionar à Tela de Início**.

Web Push no iPhone depende da PWA instalada e de uma versão compatível do iOS.

## Validação

```bash
npm run lint
npm run typecheck
npm run test
npm run build
npm run start
```

## Estrutura principal

```text
src/
  app/                 Rotas da agenda, auth e planejador
  components/          UI, tarefas, sync, ajustes e planejador
  hooks/               AuthProvider e ScheduleProvider
  lib/backup/          Exportação e importação JSON
  lib/notifications/   Inscrição Web Push
  lib/scheduling/      Atrasos, conflitos e horários livres
  lib/storage/         IndexedDB e repositórios
  lib/supabase/        Cliente e mapeadores
  lib/sync/            Fila e serviço de sincronização
supabase/
  migrations/          Schema, RLS e Cron
  functions/           Edge Function de lembretes
public/
  sw.js                Cache offline, push e clique em notificação
```

## Limitações conhecidas

- Recorrências continuam materializadas por 366 dias.
- A resolução automática de conflitos usa a versão remota mais recente após o envio; conflitos complexos ainda exigem revisão manual.
- O processamento de lembretes depende da disponibilidade do Cron e do navegador.
- O cache offline é básico e não pré-carrega todos os chunks possíveis.

## Problemas comuns

- **Contas indisponíveis:** confira `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
- **Notificações bloqueadas:** libere a permissão nas configurações do navegador ou sistema.
- **Push não chega:** confira HTTPS, PWA instalada, subscription em `push_subscriptions`, secrets VAPID e logs da Edge Function.
- **Sync não conclui:** confira conexão, migrations, RLS e a fila local no IndexedDB.
- **Cron não executa:** confira extensões, secrets no Vault e `cron.job_run_details`.

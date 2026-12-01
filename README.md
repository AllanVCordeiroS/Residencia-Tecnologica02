<p align="center">
  <img src="Squad05-Bevox/Residencia-Tecnologica02-main/public/bevox-logo-oficial.png" alt="BEVOX" width="300" />
</p>

# BEVOX — Plataforma de Gestão Corporativa

**Squad 05 | Residência Tecnológica — Porto Digital / Embarque Digital**

Protótipo acadêmico de uma plataforma B2B para gestão corporativa, conformidade regulatória e acompanhamento operacional de Centros de Distribuição de Bebidas (CDDs).

**Acesse a plataforma:** [https://bevox-demo.vercel.app](https://bevox-demo.vercel.app)

## Sumário

1. [Sobre o projeto](#1-sobre-o-projeto)
2. [Objetivos](#2-objetivos)
3. [Funcionalidades](#3-funcionalidades)
4. [Tecnologias](#4-tecnologias)
5. [Arquitetura](#5-arquitetura)
6. [Estrutura do projeto](#6-estrutura-do-projeto)
7. [Persistência de dados](#7-persistência-de-dados)
8. [Instalação e execução](#8-instalação-e-execução)
9. [Autenticação e segurança](#9-autenticação-e-segurança)
10. [Testes e contribuição](#10-testes-e-contribuição)
11. [Limitações e evolução](#11-limitações-e-evolução)
12. [Equipe e contexto acadêmico](#12-equipe-e-contexto-acadêmico)

## 1. Sobre o projeto

O BEVOX centraliza informações de unidades operacionais, documentos, licenças, tarefas, ocorrências, finanças e usuários em uma única interface. A proposta é substituir controles dispersos em planilhas por uma visão integrada, facilitando o acompanhamento de prazos, responsabilidades e indicadores gerenciais.

### 1.1. Contextualização do problema

Centros de Distribuição de Bebidas precisam acompanhar documentos como alvarás de funcionamento, licenças ambientais (CPRH), AVCB, laudos SPDA e licenças sanitárias. A perda de prazos pode acarretar multas, interrupções operacionais e custos imprevistos. A gestão descentralizada também dificulta a identificação de pendências e a tomada de decisão.

## 2. Objetivos

### 2.1. Objetivo geral

Desenvolver uma plataforma web que consolide informações corporativas e apoie a gestão preventiva de riscos regulatórios e operacionais em múltiplas unidades.

### 2.2. Objetivos específicos

- Centralizar documentos, licenças e informações das unidades.
- Acompanhar vencimentos, pendências e responsabilidades.
- Apoiar o gerenciamento de tarefas, ocorrências e lançamentos financeiros.
- Disponibilizar indicadores, relatórios e notificações.
- Demonstrar fluxos de autenticação, cadastro e perfis de acesso.
- Manter uma arquitetura modular, tipada e preparada para evolução.

## 3. Funcionalidades

| Módulo | Rota | Recursos contemplados no código |
|---|---|---|
| Dashboard Geral | `/dashboard` | Indicadores consolidados, gráficos, alertas, distribuição por unidade e tarefas recentes. |
| Gestão de Unidades | `/unidades` | Listagem, cadastro, edição, ações e exportação de informações. |
| Documentos | `/documentos` | Cadastro, consulta, edição, exclusão condicionada a vínculos, importação, anexos, metadados, validade e rascunhos. |
| Licenças e Alvarás | `/licencas` | Cadastro, acompanhamento de vigência, ações e vínculos com documentos. |
| Tarefas | `/tarefas` | Central de tarefas, criação, detalhes, responsáveis e acompanhamento de status. |
| Gestão Operacional | `/operacional` | Central de operações, registro de ocorrências e controle de status. |
| Gestão Financeira | `/financeiro` | Indicadores, lançamentos financeiros e ações sobre registros. |
| Relatórios e Indicadores | `/relatorios` | Visualizações gerenciais, evolução de indicadores e exportação. |
| Usuários e Permissões | `/usuarios` | Listagem, cadastro, edição, detalhes e matriz de permissões. |
| Configurações | `/configuracoes` | Dados da empresa, segurança, preferências, notificações, parâmetros financeiros, integrações e auditoria, ambiente de demonstração. |
| Notificações | `/notificacoes` | Central de notificações e gerenciamento de estados de leitura. |
| Autenticação | `/login`, `/cadastro` | Login, encerramento de sessão e solicitação de cadastro de colaborador. |

A interface conta ainda com navegação lateral, cabeçalho, componentes reutilizáveis e temas claro, escuro e conforme a preferência do sistema operacional.

### 3.1. Acompanhamento de validade documental

O serviço `src/services/documents.ts` calcula a validade a partir da data de vencimento: documentos vencidos recebem status `Vencido`; prazos de até 5 dias recebem sinalização crítica e de 6 a 30 dias recebem sinalização de atenção. Documentos sem data definida são apresentados com prazo indeterminado. Essas regras descrevem especificamente o serviço de documentos, não uma classificação universal dos demais módulos.

## 4. Tecnologias

| Tecnologia | Versão declarada | Finalidade |
|---|---|---|
| Node.js | 26.x | Ambiente de execução configurado no projeto. |
| Next.js | 16.4.6 | Framework web, App Router, layouts e Route Handlers. |
| React / React DOM | 19.2.8 | Construção das interfaces. |
| TypeScript | ^5 | Tipagem e contratos de dados. |
| Tailwind CSS | ^4 | Estilização e responsividade. |
| TanStack Query | ^5.107.1 | Consultas, mutações e cache de dados. |
| React Hook Form | ^7.91.0 | Gerenciamento de formulários. |
| Hook Form Resolvers | ^5.9.2 | Integração de validação aos formulários. |
| Zod | ^4.6.7 | Validação de dados e schemas. |
| Dexie.js | ^4.4.7 | Abstração e acesso ao IndexedDB. |
| IndexedDB | API do navegador | Persistência local de registros e anexos. |
| Recharts | ^3.10.1 | Gráficos e indicadores. |
| Lucide React | ^1.55.0 | Ícones da interface. |
| ESLint | ^9 | Análise estática. |
| tsx / fake-indexeddb | ^4.23.15 / ^6.2.8 | Execução de testes TypeScript e simulação do IndexedDB em testes. |

As versões acima correspondem ao `package.json`; o `package-lock.json` registra a resolução das dependências.

## 5. Arquitetura

A aplicação utiliza o App Router do Next.js e separa a interface, os serviços de domínio, a validação e a persistência local. A autenticação demonstrativa possui uma camada de servidor dentro do próprio Next.js, sem um backend independente.

### 5.1. Fluxo dos dados corporativos

```mermaid
flowchart TD
    A[Páginas e componentes React] --> B[Hooks e TanStack Query]
    B --> C[Serviços de domínio]
    C --> D[Schemas Zod e regras de negócio]
    D --> E[Repositórios e Dexie.js]
    E --> F[(IndexedDB no navegador)]
    F --> E
    E --> C
    C --> B
    B --> A
```

Fluxo representativo dos módulos que utilizam hooks de consulta; alguns componentes acessam diretamente os serviços.

### 5.2. Fluxo de autenticação

```mermaid
flowchart LR
    A[Login no navegador] --> B[Route Handler Next.js]
    B --> C[Validação de conta demonstrativa]
    C --> D[Sessão assinada no servidor]
    D --> E[Cookie HttpOnly]
    E --> F[Verificação de sessão nas rotas protegidas]
```

## 6. Estrutura do projeto

```text
Residencia-Tecnologica02-main/
├── README.md
└── Squad05-Bevox/
    └── Residencia-Tecnologica02-main/
        ├── public/             # Logos, imagens e arquivos estáticos
        ├── scripts/            # Testes e verificação de produção
        ├── src/
        │   ├── app/            # Rotas, layouts e endpoints de autenticação
        │   │   ├── (app)/      # Módulos da área corporativa
        │   │   ├── api/auth/   # Login, logout e sessão
        │   │   ├── cadastro/
        │   │   └── login/
        │   ├── components/     # Componentes de interface por módulo
        │   ├── config/         # Navegação e configurações
        │   ├── data/           # Dados iniciais e opções de formulários
        │   ├── hooks/          # Hooks e consultas/mutações
        │   ├── lib/            # Utilitários e regras auxiliares
        │   ├── mocks/          # Dados demonstrativos
        │   ├── providers/      # Contextos de autenticação e consultas
        │   ├── schemas/        # Schemas Zod compartilhados
        │   ├── server/auth/    # Lógica de autenticação no servidor
        │   ├── services/       # Serviços de domínio
        │   ├── storage/        # Banco local, repositórios, seed e backup
        │   ├── types/          # Tipos e interfaces TypeScript
        │   └── proxy.ts        # Controle de acesso às rotas
        ├── .env.example
        ├── .gitignore
        ├── package.json
        ├── package-lock.json
        └── next.config.ts
```

## 7. Persistência de dados

### 7.1. Banco local

O projeto utiliza IndexedDB por meio do Dexie.js. O banco `bevox-demo-edition` é inicializado no navegador com dados demonstrativos. Os serviços realizam operações de leitura e escrita, preservando registros entre recarregamentos da página no mesmo navegador e origem.

| Grupo | Tabelas |
|---|---|
| Cadastro | `units`, `users` |
| Conformidade | `documents`, `licenses` |
| Operações | `tasks`, `occurrences`, `finance` |
| Administração | `settings`, `notifications`, `audit` |
| Infraestrutura local | `attachments`, `counters`, `meta` |

### 7.2. Inicialização, anexos e backup

- `src/storage/seed.ts`: população inicial dos dados.
- `src/storage/initialize.ts`: inicialização e migração de documentos locais legados.
- `src/storage/attachments.ts`: armazenamento e acesso aos anexos.
- `src/storage/backup.ts`: exportação, validação e importação de backups e restauração do ambiente demonstrativo.
- `src/storage/repositories/records.ts`: operações compartilhadas de persistência.

Não é necessário instalar PostgreSQL, Prisma, Docker ou configurar Supabase para executar esta versão. Os dados corporativos não são sincronizados entre dispositivos. Limpar os dados do site pode apagar registros locais; exporte um backup antes de fazê-lo.

## 8. Instalação e execução

### 8.1. Pré-requisitos

- Git (para clonar o repositório).
- Node.js 26.x, conforme o campo `engines` do projeto.
- npm e navegador com IndexedDB habilitado.

### 8.2. Obter o projeto

```bash
git clone https://github.com/AllanVCordeiroS/Residencia-Tecnologica02.git
cd Residencia-Tecnologica02/Squad05-Bevox/Residencia-Tecnologica02-main
npm ci
```

Se utilizar o ZIP, extraia-o e abra no terminal a pasta interna que contém `package.json`.

### 8.3. Configurar a variável de ambiente

No PowerShell (Windows):

```powershell
Copy-Item .env.example .env.local
```

No Bash (Linux/macOS):

```bash
cp .env.example .env.local
```

Gere um segredo aleatório:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Cole o valor gerado no arquivo `.env.local`:

```dotenv
BEVOX_SESSION_SECRET=SUBSTITUA_PELO_SEGREDO_GERADO
```

O servidor exige um segredo de pelo menos 32 caracteres. Não publique o segredo nem o arquivo `.env.local` no GitHub.

### 8.4. Executar a aplicação

```bash
npm run dev
```

Acesse [http://localhost:3000](http://localhost:3000).

### 8.5. Executar em modo de produção

```bash
npm run build
npm run start
```

A plataforma está disponibilizada na Vercel no endereço informado: [https://bevox-demo.vercel.app](https://bevox-demo.vercel.app). Para configurar uma nova publicação, utilize a pasta interna do projeto como diretório raiz e defina `BEVOX_SESSION_SECRET` nas variáveis de ambiente do servidor.

## 9. Autenticação e segurança

### 9.1. Acesso demonstrativo

**Link de acesso:** [https://bevox-demo.vercel.app](https://bevox-demo.vercel.app)

| Campo | Valor |
|---|---|
| E-mail | `ricardo@adega.com.br` |
| Senha | `123456` |
| Perfil | Administrador Geral |

Essas credenciais são públicas e pertencem ao cenário acadêmico definido no código. Não utilize senhas reais nesse ambiente.

### 9.2. Implementação

- Route Handlers para login, logout e consulta de sessão.
- Sessões assinadas com HMAC-SHA256 e verificadas no servidor.
- Cookie HttpOnly e verificação de expiração da sessão.
- Perfis demonstrativos: Administrador Geral, Gestor de Unidade, Financeiro, Operacional e Colaborador.
- Solicitação de cadastro de colaborador com validação de dados e registro local de informações não secretas.

A autenticação utiliza contas demonstrativas predefinidas no servidor. Solicitações locais de cadastro e alterações de usuários não constituem provisionamento de novas contas de autenticação. O logout remove o cookie; tokens previamente copiados não possuem revogação centralizada nesta versão. A persistência local não oferece isolamento multiusuário equivalente ao de um banco remoto com autorização no servidor.

## 10. Testes e contribuição

| Comando | Finalidade |
|---|---|
| `npm run dev` | Executar em desenvolvimento. |
| `npm run build` | Gerar a compilação de produção. |
| `npm run start` | Iniciar a aplicação compilada. |
| `npm run lint` | Executar a análise estática. |
| `npm test` | Executar os testes automatizados encontrados em `src/`. |

O repositório contém testes relacionados à autenticação, armazenamento, cenários demonstrativos, usuários, licenças, finanças, relatórios, notificações e componentes de interface. O script `scripts/production-smoke.mjs` também está presente para verificações de produção.

### 10.1. Boas práticas

- Preservar a organização modular existente e os contratos TypeScript.
- Reutilizar componentes, serviços e schemas compartilhados.
- Manter segredos e arquivos de ambiente fora do versionamento.
- Executar lint, testes e build antes de enviar alterações para a branch principal.

## 11. Limitações e evolução

O BEVOX é um protótipo acadêmico funcional com dados demonstrativos e persistência local. Não é apresentado como um serviço SaaS pronto para produção. Não há integração configurada com PostgreSQL, Prisma ou Supabase nesta versão.

Possíveis evoluções incluem persistência remota compartilhada, autenticação com contas reais, autorização de operações no servidor, isolamento entre empresas e unidades, armazenamento remoto de anexos e integração com serviços externos. Essas melhorias são propostas futuras, não funcionalidades confirmadas.

## 12. Equipe e contexto acadêmico

### 12.1. Integrantes — Squad 05

- Allan Vinícius
- Arthur Santiago
- Breno Matheus
- Emanuelly Lapa
- Matheus Felipe
- Thays Fernanda

### 12.2. Residência Tecnológica

Projeto desenvolvido no âmbito da **Residência Tecnológica (Porto Digital / Embarque Digital)**, em parceria com a **Motiron Technologies**, como exercício de desenvolvimento de uma solução tecnológica voltada à gestão corporativa e à conformidade regulatória.

---

<p align="center">BEVOX • Squad 05 • Residência Tecnológica</p>

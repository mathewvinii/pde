# PDE - TRADE VISION — Documentação Arquitetural Enterprise

> Versão: 2.0 — Última atualização: 2026-05-15
> Revisão: Auditoria arquitetural final de documentação e governança

---

## Índice

1. [Separação Arquitetural de Entidades Críticas](#separação-arquitetural-de-entidades-críticas)
2. [Mapa Completo de Entidades](#mapa-completo-de-entidades)
3. [Sistema de Permissões — 3 Camadas](#sistema-de-permissões--3-camadas)
4. [Fluxos Operacionais Oficiais](#fluxos-operacionais-oficiais)
5. [Entidades Legadas](#entidades-legadas)
6. [Proteções Arquiteturais](#proteções-arquiteturais)
7. [Roadmap Técnico](#roadmap-técnico)

---

## Separação Arquitetural de Entidades Críticas

### ⚙️ `Criteria` — Camada OPERACIONAL de Execução FDS

| Atributo | Valor |
|---|---|
| **Domínio** | Execução operacional em campo |
| **Vínculo** | `fotografiaSucessoId` → `FotografiaSucesso` |
| **Consumida por** | `NovaAvaliacaoTrade`, `FDSCriteriosEditorModal`, `FotografiaDeSucesso` |
| **Momento de uso** | Durante avaliação FDS em campo |
| **Campo-chave** | `weight` (peso relativo para cálculo de score) |

**Propósito**: Define os itens que o avaliador executa durante uma visita a um Ponto de Venda. É a entidade consumida diretamente pela lógica de avaliação. Carregada sob demanda filtrada por `fotografiaSucessoId` específica da FDS do cliente selecionado.

**⛔ NÃO usar para**: configuração administrativa de canais, vínculo com `Canal`, pontuação absoluta.

---

### 🏛️ `Criterio` — Camada ADMINISTRATIVA de Configuração de Canais

| Atributo | Valor |
|---|---|
| **Domínio** | Configuração administrativa de canais |
| **Vínculo** | `canalId` → `Canal` |
| **Consumida por** | `CanaisEFDS`, `FDSEditorModal` |
| **Momento de uso** | Configuração administrativa da estrutura do canal |
| **Campo-chave** | `pontuacao` (pontuação absoluta por canal) |

**Propósito**: Define a estrutura administrativa dos canais de venda. Não representa execução operacional. É usada para compor e configurar canais, não para executar avaliações.

**⛔ NÃO usar para**: avaliações em campo, referência a `FotografiaSucesso`, consumo por lógica de score FDS.

---

### Diferenças essenciais entre `Criteria` e `Criterio`

| Aspecto | `Criteria` (operacional) | `Criterio` (administrativo) |
|---|---|---|
| Vínculo | `fotografiaSucessoId` | `canalId` |
| Pontuação | `weight` (peso relativo) | `pontuacao` (valor absoluto) |
| Momento | Execução em campo | Configuração administrativa |
| Interface | Avaliação FDS | Gestão de Canais |
| Obrigatoriedade | `imageRequired` (foto) | `obrigatorio` (presença) |
| Idioma dos campos | Inglês (title, weight, order) | Português (nome, pontuacao, ordem) |

> **Regra de ouro**: Se a tela é de avaliação → `Criteria`. Se a tela é de configuração de canal → `Criterio`.

---

## Mapa Completo de Entidades

### Entidades Operacionais (fluxo de avaliação)

| Entidade | Propósito | Entidades Relacionadas |
|---|---|---|
| `Evaluation` | Registro central de todas as avaliações | `Client`, `CustomForm` |
| `Criteria` | Itens executáveis da avaliação FDS | `FotografiaSucesso` |
| `FotografiaSucesso` | Programa FDS por canal+estado | `Canal` |
| `Client` | Ponto de Venda avaliado | `Revenda` |
| `Agenda` | Agendamento de visitas de promotores | `Client`, `Evaluation` |
| `RotaAssessment` | Metas de rotas para avaliadores | `CustomForm`, `User` |

### Entidades Administrativas (configuração)

| Entidade | Propósito | Entidades Relacionadas |
|---|---|---|
| `Criterio` | Critérios estruturais de canais | `Canal` |
| `Canal` | Tipos de canal de venda | — |
| `CustomForm` | Formulários de avaliação customizados | — |
| `TipoUsuario` | Perfis de usuário com permissões base | — |
| `Cargo` | Cargos disponíveis no sistema | — |
| `PrioritizationMatrix` | Categorias de priorização de PDVs | — |
| `Revenda` | Unidades distribuidoras | — |

### Entidades Organizacionais

| Entidade | Propósito |
|---|---|
| `User` | Usuários com permissões individuais |
| `AuditLog` | Logs de auditoria do sistema |
| `Notificacao` | Notificações internas |
| `Tarefa` | Tarefas operacionais |
| `PlanoAcao` | Planos de ação derivados de avaliações |

### Entidades de Inteligência de Mercado

| Entidade | Propósito |
|---|---|
| `Concorrente` | Concorrentes identificados |
| `ProdutoConcorrente` | Produtos da concorrência |
| `PrecoConcorrente` | Preços coletados da concorrência |
| `VisibilidadeConcorrente` | Visibilidade de concorrentes em campo |
| `ContratoConcorrente` | Contratos identificados com concorrentes |
| `InsightReport` | Relatórios de insights gerados por IA |

### Entidades de Materiais/Merchandising

| Entidade | Propósito |
|---|---|
| `MaterialMerch` | Catálogo de materiais de merchandising |
| `EstoqueRevenda` | Saldo de estoque por revenda |
| `EstoqueMovimentacao` | Movimentações de estoque |
| `SolicitacaoMaterial` | Solicitações de material |
| `SolicitacaoItem` | Itens de cada solicitação |

---

## Sistema de Permissões — 3 Camadas

```
┌─────────────────────────────────────────────────────────────┐
│              HIERARQUIA DE PERMISSÕES (ordem de avaliação)  │
├─────────────────────────────────────────────────────────────┤
│  1. role === 'admin'          → Acesso TOTAL, sobrescreve   │
│                                 todas as outras regras      │
├─────────────────────────────────────────────────────────────┤
│  2. User.permissoes           → Exceções INDIVIDUAIS        │
│                                 Sobrescreve TipoUsuario     │
├─────────────────────────────────────────────────────────────┤
│  3. TipoUsuario.permissoes    → Template do PERFIL BASE     │
│                                 Herdado por todos do tipo   │
├─────────────────────────────────────────────────────────────┤
│  4. fallback                  → LIBERA por padrão           │
│                                 (para não bloquear módulos  │
│                                  novos inadvertidamente)    │
└─────────────────────────────────────────────────────────────┘
```

### Responsabilidade de cada camada

**`TipoUsuario.permissoes`** — Perfil Base (Nível 3)
- Define o conjunto padrão para um grupo de usuários
- Exemplo: todos os Promotores têm `NovaAvaliacaoTrade.executar = true`
- Configurado na tela de Tipos de Usuário pelo admin

**`User.permissoes`** — Exceções Individuais (Nível 2)
- Sobrescreve o TipoUsuario para um usuário específico
- Exemplo: um Promotor específico pode ter `Dashboard.exportar = true`
- Configurado na tela de Usuários pelo admin

**`Revenda.permissoes_modulos`** — Escopo Organizacional (🚧 Roadmap)
- Habilitação de módulos por revenda
- **Status**: schema definido, implementação pendente no Layout
- Quando implementado, será o Nível 4 (verificado após TipoUsuario)

### Páginas sempre acessíveis (sem verificação)
- `Dashboard`, `Perfil`, `AlterarSenha`, `BoasPraticas`, `SincronizacaoPendente`

### Controle de acesso por Revenda (implementado)
- `Revenda.financialStatus === 'Bloqueado'` → suspende acesso de TODOS os usuários da revenda
- Verificado no Layout antes de renderizar qualquer conteúdo

---

## Fluxos Operacionais Oficiais

### Avaliação Trade/Promotor

```
NovaAvaliacaoTrade
  → Seleção de Client (PDV)
  → Busca FotografiaSucesso onde (canalNome = client.channel AND estado = client.state)
  → Carrega Criteria.filter({ fotografiaSucessoId: fds.id })   ← sob demanda
  → Execução da avaliação por pilar
  → Salva: Evaluation {
      evaluationType: "Trade" | "Promotor",
      criteria_results: [{ criteria_id, criteria_title, pillar, is_completed, image_url, weight }]
    }
```

### Avaliação Custom (Formulários/Rotas)

```
RotasDiversas
  → Seleção de CustomForm
  → Seleção de Client (PDV)
  → Preenchimento do formulário
  → Salva: Evaluation {
      evaluationType: "Custom",
      formId: customForm.id,
      formTitle: customForm.title,
      custom_form_responses: [{ questionId, question_text, answer, photoUrl, conditionalResponses }]
    }
```

> ⚠️ **Proteção**: Nunca salvar respostas Custom em `CustomFormResponse`. Esta entidade é legada.

---

## Entidades Legadas

### `CustomFormResponse` ⚠️ LEGADA

| Status | Detalhes |
|---|---|
| **Situação** | Mantida apenas para compatibilidade retroativa |
| **Registros** | Apenas testes iniciais de Mai/2025 |
| **Fluxo ativo** | `RotasDiversas` salva em `Evaluation.custom_form_responses` |
| **Ação** | NÃO criar novos registros. NÃO remover (preservar histórico). |
| **Substituta** | `Evaluation.custom_form_responses` |

---

## Proteções Arquiteturais

### Regras de gravação por entidade

| Entidade | ✅ Gravar quando | ⛔ Nunca gravar |
|---|---|---|
| `Criteria` | Criando/editando critérios de FDS | Critérios de configuração de Canal |
| `Criterio` | Configurando estrutura de Canal | Avaliações em campo |
| `Evaluation` | Qualquer avaliação (Trade/Custom/Promotor) | — (entidade central) |
| `Evaluation.custom_form_responses` | evaluationType = "Custom" | Trade/Promotor |
| `Evaluation.criteria_results` | evaluationType = "Trade" ou "Promotor" | Custom |
| `CustomFormResponse` | ⛔ NUNCA (legado) | Todos os novos fluxos |
| `AuditLog` | Logs de auditoria do sistema | Dentro de `Evaluation` |

### Proteções de referência cruzada

- `Criteria.fotografiaSucessoId` → nunca usar `canalId` aqui
- `Criterio.canalId` → nunca usar `fotografiaSucessoId` aqui
- `Evaluation.formId` → apenas quando `evaluationType = "Custom"`
- `Evaluation.criteria_results` → apenas quando `evaluationType = "Trade"` ou `"Promotor"`

### Proteções de entidades legadas

- Nenhuma tela nova deve importar ou consultar `CustomFormResponse`
- Relatórios e dashboards devem usar `Evaluation.custom_form_responses` como fonte
- Qualquer referência a `CustomFormResponse` em código novo é um erro arquitetural

---

## Roadmap Técnico

| Prioridade | Tarefa | Impacto |
|---|---|---|
| P1 | — | Sem pendências críticas |
| P2 | Implementar `Revenda.permissoes_modulos` no `hasPermission` do Layout | Controle de acesso por organização |
| P2 | Adicionar filtro de data padrão nos dashboards (ex: últimos 30 dias) | Performance de carregamento |
| P3 | Migrar leitura de `CustomFormResponse` legado para camada de compatibilidade | Isolamento do legado |
| P3 | Camada de sumarização de dados para contexto de IA | Qualidade dos insights |
| P4 | Depreciação formal e arquivamento de `CustomFormResponse` | Limpeza arquitetural |

---

## Convenções de Nomenclatura

| Padrão | Aplicação |
|---|---|
| Inglês, camelCase | Campos de entidades operacionais (`Evaluation`, `Criteria`, `Client`) |
| Português, camelCase | Campos de entidades administrativas (`Criterio`, `TipoUsuario`, `Cargo`) |
| `Id` sufixo | Referências a IDs de outras entidades (`fotografiaSucessoId`, `canalId`) |
| `Name` sufixo | Campos denormalizados de nome para exibição (`resaleName`, `clientName`) |
| `[LEGADO]` prefixo | Campos em entidades legadas — não usar em novos fluxos |

---

*Documento mantido pela equipe de arquitetura. Atualizar a cada mudança estrutural relevante.*
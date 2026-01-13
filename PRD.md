# PRD - Assistente de IA Pessoal (Second Assistant) - Fase 1 (MVP)

**Versão:** 1.0
**Data:** 2026-01-13
**Status:** Draft
**Autor:** Arquiteto de Software Sênior

---

## 1. Visão Geral

### 1.1 Elevator Pitch

> **Second Assistant** é um assistente de IA pessoal rodando localmente no terminal, capaz de lembrar de conversas passadas e executar comandos no seu computador. Pense em um ChatGPT com memória persistente e superpoderes de automação desktop - tudo começando com um CLI minimalista.

### 1.2 Problema que Resolve

- **Falta de Contexto Pessoal:** IAs comerciais não lembram conversas anteriores de forma persistente.
- **Switching Manual:** Abrir apps, rodar scripts e navegar no computador interrompe o fluxo de trabalho.
- **Zero Customização:** Ferramentas genéricas não se adaptam ao seu workflow específico.

### 1.3 Proposta de Valor (MVP)

Na Fase 1, o assistente será capaz de:

1. Manter conversas via CLI com memória de sessões anteriores.
2. Executar 3-5 comandos básicos do sistema (abrir VS Code, navegador, calculadora).
3. Responder perguntas contextualizadas baseadas no histórico de conversas.

---

## 2. Arquitetura Técnica (High-Level)

### 2.1 Diagrama de Componentes

```
┌─────────────────────────────────────────────────────────────┐
│                        CLI Interface                         │
│                    (readline / inquirer)                     │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                      Agent Orchestrator                      │
│          (Coordena memória, IA e execução de tools)         │
└──────┬────────────────────┬────────────────────┬────────────┘
       │                    │                    │
       ▼                    ▼                    ▼
┌─────────────┐    ┌──────────────┐    ┌──────────────────┐
│   Memory    │    │  AI Provider │    │   Tool Manager   │
│  Provider   │    │   (Claude/   │    │  (Executa ações  │
│ (JSON/SQLite)│   │    GPT-4)    │    │   do sistema)    │
└─────────────┘    └──────────────┘    └──────────────────┘
```

### 2.2 Gestão de Memória (MVP)

**Decisão de Arquitetura:** Começar com **JSON local** antes de migrar para vetores.

#### Por que JSON primeiro?

- **Simplicidade:** Zero dependências externas (SQLite, Postgres, ChromaDB).
- **Debug Fácil:** Você pode abrir o arquivo e ver exatamente o que foi salvo.
- **Suficiente para MVP:** 100-500 mensagens cabem tranquilamente em JSON.

#### Estrutura do `memory.json`

```json
{
  "conversations": [
    {
      "id": "uuid-v4",
      "timestamp": "2026-01-13T10:30:00Z",
      "role": "user",
      "content": "Qual é meu projeto principal?"
    },
    {
      "id": "uuid-v4",
      "timestamp": "2026-01-13T10:30:05Z",
      "role": "assistant",
      "content": "Seu projeto principal é o Second Assistant.."
    }
  ],
  "metadata": {
    "totalMessages": 2,
    "lastAccessed": "2026-01-13T10:30:05Z"
  }
}
```

#### Estratégia de Migração Futura

- **Fase 2:** Migrar para SQLite (quando precisar de queries complexas).
- **Fase 3:** Adicionar embeddings e busca vetorial (quando memória > 1000 msgs).

### 2.3 Integração com IA

**Decisão de Arquitetura:** Suporte multi-provider desde o início (OpenAI + Anthropic).

#### Bibliotecas Recomendadas

```bash
npm install @anthropic-ai/sdk openai zod
```

#### Por que essas libs?

- **SDKs Oficiais:** Mantidos pelas empresas, sempre atualizados.
- **Zod:** Validação de schemas (essencial para Tool Calling).
- **Abstração:** Criar interface `IAIProvider` para trocar providers facilmente.

#### Fluxo de Comunicação

1. Usuário envia mensagem → Agent recebe.
2. Agent busca últimas N mensagens da memória (contexto).
3. Agent envia para AI Provider (Claude/GPT) com histórico.
4. IA responde (texto ou tool call).
5. Agent salva resposta na memória.

### 2.4 Sistema de Tools (Automação Desktop)

**Decisão de Arquitetura:** Usar `child_process.spawn` + Tool Calling nativo da IA.

#### Como Funciona?

1. Você define tools no formato da API da IA (schema JSON).
2. IA decide quando chamar uma tool.
3. Seu código intercepta, executa via `spawn` e retorna resultado.

#### Exemplo de Tool Definition (Anthropic)

```typescript
{
  name: "open_application",
  description: "Abre uma aplicação no sistema operacional",
  input_schema: {
    type: "object",
    properties: {
      appName: {
        type: "string",
        enum: ["vscode", "chrome", "calculator"],
        description: "Nome da aplicação"
      }
    },
    required: ["appName"]
  }
}
```

#### Bibliotecas Auxiliares

```bash
npm install open  # Multiplataforma para abrir URLs/apps
```

---

## 3. Design de Classes (POO)

### 3.1 Arquitetura em Camadas

```
src/
├── core/
│   ├── Agent.ts              # Orquestrador principal
│   └── interfaces/
│       ├── IAIProvider.ts
│       ├── IMemoryProvider.ts
│       └── ITool.ts
├── providers/
│   ├── ai/
│   │   ├── ClaudeProvider.ts
│   │   └── OpenAIProvider.ts
│   └── memory/
│       └── JSONMemoryProvider.ts
├── tools/
│   ├── ToolManager.ts
│   └── implementations/
│       ├── OpenApplicationTool.ts
│       └── WebSearchTool.ts
├── cli/
│   └── CLI.ts
└── index.ts                   # Entry point
```

### 3.2 Interfaces Principais

#### 3.2.1 `IAIProvider.ts`

```typescript
export interface Message {
  role: "user" | "assistant" | "system";
  content: string;
  timestamp?: Date;
}

export interface ToolCall {
  name: string;
  arguments: Record<string, any>;
}

export interface AIResponse {
  content: string;
  toolCalls?: ToolCall[];
  finishReason: "stop" | "tool_use" | "length";
}

export interface IAIProvider {
  chat(messages: Message[], tools?: ToolDefinition[]): Promise<AIResponse>;
  getModelName(): string;
}
```

#### 3.2.2 `IMemoryProvider.ts`

```typescript
export interface IMemoryProvider {
  save(message: Message): Promise<void>;
  getRecent(limit: number): Promise<Message[]>;
  search(query: string): Promise<Message[]>; // Fase 2
  clear(): Promise<void>;
}
```

#### 3.2.3 `ITool.ts`

```typescript
export interface ToolDefinition {
  name: string;
  description: string;
  inputSchema: object; // JSON Schema
}

export interface ITool {
  getDefinition(): ToolDefinition;
  execute(args: Record<string, any>): Promise<string>;
}
```

### 3.3 Classes Principais

#### 3.3.1 `Agent.ts` (O Cérebro)

```typescript
export class Agent {
  constructor(
    private aiProvider: IAIProvider,
    private memory: IMemoryProvider,
    private toolManager: ToolManager
  ) {}

  async processMessage(userMessage: string): Promise<string> {
    // 1. Salvar mensagem do usuário
    await this.memory.save({ role: "user", content: userMessage });

    // 2. Buscar contexto (últimas 10 mensagens)
    const context = await this.memory.getRecent(10);

    // 3. Enviar para IA (com tools disponíveis)
    const response = await this.aiProvider.chat(
      context,
      this.toolManager.getAllToolDefinitions()
    );

    // 4. Se IA pediu tool, executar e re-processar
    if (response.toolCalls) {
      const toolResults = await this.toolManager.executeTools(
        response.toolCalls
      );
      // Re-enviar para IA com resultados...
    }

    // 5. Salvar resposta
    await this.memory.save({ role: "assistant", content: response.content });

    return response.content;
  }
}
```

#### 3.3.2 `ClaudeProvider.ts`

```typescript
import Anthropic from "@anthropic-ai/sdk";

export class ClaudeProvider implements IAIProvider {
  private client: Anthropic;

  constructor(apiKey: string) {
    this.client = new Anthropic({ apiKey });
  }

  async chat(
    messages: Message[],
    tools?: ToolDefinition[]
  ): Promise<AIResponse> {
    const response = await this.client.messages.create({
      model: "claude-sonnet-4-5-20250929",
      max_tokens: 1024,
      messages: messages.map((m) => ({ role: m.role, content: m.content })),
      tools: tools || [],
    });

    return {
      content: response.content[0].text,
      toolCalls: this.extractToolCalls(response),
      finishReason: response.stop_reason,
    };
  }

  getModelName(): string {
    return "Claude Sonnet 4.5";
  }
}
```

#### 3.3.3 `JSONMemoryProvider.ts`

```typescript
import fs from "fs/promises";

export class JSONMemoryProvider implements IMemoryProvider {
  constructor(private filePath: string) {}

  async save(message: Message): Promise<void> {
    const data = await this.load();
    data.conversations.push({
      ...message,
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
    });
    await fs.writeFile(this.filePath, JSON.stringify(data, null, 2));
  }

  async getRecent(limit: number): Promise<Message[]> {
    const data = await this.load();
    return data.conversations.slice(-limit);
  }

  private async load() {
    try {
      const content = await fs.readFile(this.filePath, "utf-8");
      return JSON.parse(content);
    } catch {
      return { conversations: [], metadata: {} };
    }
  }
}
```

#### 3.3.4 `OpenApplicationTool.ts`

```typescript
import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);

export class OpenApplicationTool implements ITool {
  getDefinition(): ToolDefinition {
    return {
      name: "open_application",
      description: "Abre aplicações no sistema",
      inputSchema: {
        type: "object",
        properties: {
          appName: {
            type: "string",
            enum: ["vscode", "chrome", "calculator"],
          },
        },
        required: ["appName"],
      },
    };
  }

  async execute(args: { appName: string }): Promise<string> {
    const commands: Record<string, string> = {
      vscode: "code",
      chrome:
        process.platform === "win32"
          ? "start chrome"
          : 'open -a "Google Chrome"',
      calculator: process.platform === "win32" ? "calc" : "open -a Calculator",
    };

    try {
      await execAsync(commands[args.appName]);
      return `✓ ${args.appName} aberto com sucesso`;
    } catch (error) {
      return `✗ Erro ao abrir ${args.appName}: ${error.message}`;
    }
  }
}
```

---

## 4. Roadmap de Implementação (Baby Steps)

### Milestone 1: Hello World com IA (Semana 1)

**Objetivo:** Fazer uma chamada básica para a API e receber resposta.

**Tasks:**

1. ✓ Criar projeto Node + TypeScript (`npm init` + `tsconfig.json`)
2. ✓ Instalar dependências: `@anthropic-ai/sdk` ou `openai`
3. ✓ Criar `.env` com API key
4. ✓ Criar `src/index.ts` com chamada simples:
   ```typescript
   const response = await client.messages.create({
     model: "claude-sonnet-4-5-20250929",
     max_tokens: 100,
     messages: [{ role: "user", content: "Olá!" }],
   });
   console.log(response.content[0].text);
   ```
5. ✓ Rodar com `ts-node src/index.ts`

**Critério de Sucesso:** Receber uma resposta da IA no console.

---

### Milestone 2: Memória Simples (Semana 2)

**Objetivo:** Salvar e recuperar mensagens de um arquivo JSON.

**Tasks:**

1. ✓ Criar interface `IMemoryProvider`
2. ✓ Implementar `JSONMemoryProvider` com métodos:
   - `save(message)`
   - `getRecent(limit)`
3. ✓ Criar arquivo `memory.json` na raiz do projeto
4. ✓ Testar salvando 5 mensagens e recuperando as últimas 3
5. ✓ Integrar com a chamada da IA (enviar histórico como contexto)

**Critério de Sucesso:** IA responde considerando mensagens anteriores.

---

### Milestone 3: Primeira Tool (Semana 3)

**Objetivo:** Fazer a IA abrir uma aplicação no sistema.

**Tasks:**

1. ✓ Criar interface `ITool`
2. ✓ Implementar `OpenApplicationTool` com suporte a 3 apps
3. ✓ Criar `ToolManager` para registrar tools
4. ✓ Adicionar lógica no Agent para:
   - Enviar tool definitions para a IA
   - Interceptar tool calls
   - Executar e retornar resultado
5. ✓ Testar com prompt: _"Abra o VS Code"_

**Critério de Sucesso:** IA identifica a intenção e executa a tool corretamente.

---

### Milestone 4: Loop de Conversa CLI (Semana 4)

**Objetivo:** Interface interativa no terminal.

**Tasks:**

1. ✓ Instalar `readline` (nativo) ou `inquirer`
2. ✓ Criar classe `CLI` com loop:
   ```typescript
   while (true) {
     const input = await prompt("Você: ");
     if (input === "exit") break;
     const response = await agent.processMessage(input);
     console.log(`J.A.R.V.I.S.: ${response}`);
   }
   ```
3. ✓ Adicionar comandos especiais:
   - `/clear` - Limpa memória
   - `/history` - Mostra últimas 10 msgs
   - `/help` - Lista comandos
4. ✓ Melhorar UX com cores (`chalk`) e loading spinners (`ora`)

**Critério de Sucesso:** Conversa fluida no terminal com memória persistente.

---

## 5. Definição de Sucesso do MVP

### 5.1 Critérios Funcionais

O MVP será considerado **completo** quando:

- [ ] **Conversa Contextualizada:** O assistente lembra das últimas 50 mensagens e responde de forma coerente.
- [ ] **Automação Básica:** Consegue executar com sucesso 3 comandos:
  1. Abrir VS Code
  2. Abrir Google Chrome
  3. Abrir Calculadora
- [ ] **Persistência:** Memória sobrevive a reinicializações do app.
- [ ] **Interface Usável:** CLI responsivo com tempo de resposta < 3s.

### 5.2 Critérios Técnicos

- [ ] **Código Limpo:** Seguir princípios SOLID (interfaces abstratas, classes focadas).
- [ ] **Tipagem Forte:** Zero `any` no código (exceto libs externas).
- [ ] **Error Handling:** Try-catch em operações críticas (I/O, API calls).
- [ ] **Testes Unitários:** Cobertura mínima de 80% (Jest).
- [ ] **Documentação:** README com setup e exemplos de uso.

### 5.3 Métricas de Sucesso

| Métrica                  | Alvo MVP     |
| ------------------------ | ------------ |
| Tempo de resposta médio  | < 3 segundos |
| Taxa de sucesso de tools | > 90%        |
| Memória consumida        | < 100 MB     |
| Linhas de código         | 500-800 LOC  |

---

## 6. Riscos e Mitigações

### 6.1 Riscos Técnicos

| Risco                                      | Impacto | Probabilidade | Mitigação                                                    |
| ------------------------------------------ | ------- | ------------- | ------------------------------------------------------------ |
| API da IA indisponível                     | Alto    | Baixa         | Implementar retry + fallback para provider alternativo       |
| Crescimento descontrolado do `memory.json` | Médio   | Alta          | Implementar rotação (manter últimas 500 msgs)                |
| Tool execution falha (permissões)          | Médio   | Média         | Adicionar validação de plataforma + mensagens de erro claras |
| Latência alta em chamadas de IA            | Médio   | Média         | Adicionar timeout + loading indicator                        |

### 6.2 Riscos de Escopo

- **Over-engineering:** Evitar adicionar features além das 3 tools MVP.
- **Paralisia de Análise:** Não gastar mais de 1 dia escolhendo entre OpenAI/Claude - escolha um e vá.

---

## 7. Dependências e Setup

### 7.1 Dependências Essenciais

```json
{
  "dependencies": {
    "@anthropic-ai/sdk": "^0.32.0",
    "dotenv": "^16.4.5",
    "zod": "^3.22.4",
    "chalk": "^5.3.0",
    "ora": "^8.0.1"
  },
  "devDependencies": {
    "@types/node": "^20.11.0",
    "typescript": "^5.3.3",
    "ts-node": "^10.9.2",
    "jest": "^29.7.0",
    "@types/jest": "^29.5.11"
  }
}
```

### 7.2 Configuração Inicial

```bash
# 1. Instalar dependências
npm install

# 2. Criar .env
echo "ANTHROPIC_API_KEY=sua-chave-aqui" > .env

# 3. Criar estrutura de pastas
mkdir -p src/{core/interfaces,providers/ai,providers/memory,tools/implementations,cli}

# 4. Rodar em modo dev
npm run dev
```

### 7.3 `.env.example`

```env
# API Keys
ANTHROPIC_API_KEY=sk-ant-xxx
OPENAI_API_KEY=sk-xxx

# Config
MEMORY_FILE_PATH=./data/memory.json
MAX_CONTEXT_MESSAGES=50
```

---

## 8. Próximos Passos (Pós-MVP)

### Fase 2 (Após validar MVP)

- [ ] Migrar memória para SQLite
- [ ] Adicionar 5 novas tools (rodar scripts, manipular arquivos)
- [ ] Interface Web (Electron ou Tauri)

### Fase 3 (Longo Prazo)

- [ ] Embeddings + busca semântica na memória
- [ ] Suporte a plugins de terceiros
- [ ] Sincronização multi-dispositivo

---

## 9. Referências Técnicas

### 9.1 Documentação Oficial

- [Anthropic SDK](https://docs.anthropic.com/en/api/client-sdks)
- [OpenAI Node SDK](https://github.com/openai/openai-node)
- [Node.js child_process](https://nodejs.org/api/child_process.html)

### 9.2 Inspirações de Arquitetura

- [LangChain.js](https://github.com/langchain-ai/langchainjs) - Patterns de agents
- [AutoGPT](https://github.com/Significant-Gravitas/AutoGPT) - Loop de decisão
- [Open Interpreter](https://github.com/KillianLucas/open-interpreter) - Execução local

---

## 10. Conclusão

Este PRD define um caminho claro e executável para construir o Second Assistant MVP em 4 semanas. O foco está em **validar a ideia rapidamente** sem se perder em otimizações prematuras.

**Princípios Guia:**

1. **Baby Steps:** Cada milestone entrega valor incremental.
2. **Clean Code:** Interfaces claras > Código inteligente.
3. **Pragmatismo:** JSON > Vector DB (por enquanto).

**Próxima Ação Imediata:**
→ Executar Milestone 1 (Hello World) e validar integração com a API da IA.

---

**Documento aprovado para implementação.** 🚀

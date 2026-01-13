# Second Assistant - Personal AI Assistant

> 🤖 Assistente de IA pessoal com memória persistente e automação desktop

## 🚀 Status do Projeto

**Fase Atual:** Milestone 1 - Hello World com IA ✅

## ✨ Features Implementadas

- ✅ Setup Node.js + TypeScript
- ✅ Integração com Anthropic Claude API
- ✅ Configuração de ambiente (.env)

## 📋 Próximas Features

- [ ] Memória persistente (JSON)
- [ ] Sistema de Tools (automação desktop)
- [ ] Interface CLI interativa

## 🛠️ Setup

### Pré-requisitos

- Node.js 18+
- NPM ou Yarn
- Chave da API Anthropic ([console.anthropic.com](https://console.anthropic.com/))

### Instalação

1. Clone o repositório
```bash
git clone https://github.com/armandomonteir-o/personal-ia-assistant.git
cd personal-ia-assistant
```

2. Instale as dependências
```bash
npm install
```

3. Configure as variáveis de ambiente
```bash
cp .env.example .env
# Edite .env e adicione sua ANTHROPIC_API_KEY
```

4. Execute o projeto
```bash
npm run dev
```

## 📦 Scripts Disponíveis

- `npm run dev` - Executa em modo desenvolvimento (ts-node)
- `npm run build` - Compila TypeScript para JavaScript
- `npm start` - Executa versão compilada
- `npm test` - Executa testes (em breve)

## 🏗️ Estrutura do Projeto

```
second-assistant/
├── src/
│   ├── core/           # Lógica principal do agent
│   ├── providers/      # Integrações (AI, Memory)
│   ├── tools/          # Ferramentas de automação
│   ├── cli/            # Interface CLI
│   └── index.ts        # Entry point
├── data/               # Arquivos de memória
├── .env                # Variáveis de ambiente
└── tsconfig.json       # Configuração TypeScript
```

## 📖 Referências

- [Product Requirements Document (PRD)](./PRD.md)
- [Anthropic API Documentation](https://docs.anthropic.com/)
- [Issues no GitHub](https://github.com/armandomonteir-o/personal-ia-assistant/issues)

## 📝 Licença

ISC

---

**Desenvolvido com ❤️ usando Claude Sonnet 4.5**

# OBI Tutor — Fundamentos de Python para o Ensino Médio

O OBI Tutor ajuda estudantes do 1º e do 2º ano do Ensino Médio a interpretar enunciados, prever a saída de trechos em Python e identificar erros em desafios inspirados na Olimpíada Brasileira de Informática (OBI). É um sistema tutor inteligente (STI) desenvolvido na Universidade Federal do Rio Grande do Norte (UFRN).

## Proposta

O sistema combina um **grafo de 10 conceitos e pré-requisitos**, um **modelo do aluno** com estimativas de domínio de 0 a 100 e um **modelo pedagógico** que decide quando recomendar prática, revisão ou outro tipo de ajuda.

O estudante pode alternar, na mesma sessão, entre:

- **Pergunte ao Tutor:** dúvidas sobre conceitos, trechos de código e resolução de problemas. As mensagens livres não alteram a pontuação.
- **Missões Interativas:** desafios objetivos de prever saídas, identificar bugs e completar código. Respostas verificadas por gabarito podem atualizar a pontuação.

A **Rota de Desbloqueio** oferece alternativas quando há dificuldade: pista, exemplo menor, explicação direta, outra missão ou pausa, conforme o contexto e a escolha do estudante.

## Demonstração integrada

![Tela inicial do OBI Tutor com um desafio de aquecimento e atalhos para o diagnóstico, a trilha e o chat](pages/screenshot/01-inicio.png)

- Início, Diagnóstico, Treinar para a OBI, Pergunte ao Tutor e Meu Progresso em React, TypeScript, TanStack Router e Vite.
- Trilha com dez conceitos e 39 questões do catálogo. São dez questões de diagnóstico, 26 missões regulares e três de reforço. A prática inclui listas, matrizes, pilhas, filas, dicionários e conjuntos.
- O backend Python valida o domínio, corrige as respostas, registra o desempenho e recomenda o próximo passo. O chat do Olimpio usa orientações locais e pode usar um LLM quando configurado.
- O progresso fica em memória no backend. O navegador guarda o histórico exibido no chat, e o backend conserva os turnos recentes de cada conversa. Os dois modos compartilham a sessão da aba.

Nos três perfis simulados, todos os conceitos ficaram dominados no cenário de acerto total, nenhum no cenário de erro total e apenas Condicionais no cenário misto. [Resultados das simulações](docs/testes-e-organizacao.md#3-cenários-simulados)

A demonstração pode ser reproduzida localmente em [http://127.0.0.1:8000](http://127.0.0.1:8000) após o build. [Sessão de estudo ilustrada](docs/visao-geral.md#5-uma-sessão-de-estudo) · [https://github.com/MariaCarolinass/obi-tutor](https://github.com/MariaCarolinass/obi-tutor)

## Documentação

| Arquivo | Finalidade |
| --- | --- |
| [`docs/visao-geral.md`](docs/visao-geral.md) | Requisitos, fluxo e arquitetura |
| [`docs/dominio-e-conteudo.md`](docs/dominio-e-conteudo.md) | Conceitos, grafo e preparação dos exercícios |
| [`docs/modelo-do-aluno.md`](docs/modelo-do-aluno.md) | Estado, pontuação, domínio e regras verificáveis |
| [`docs/modelo-pedagogico.md`](docs/modelo-pedagogico.md) | Estratégias de ajuda, dois modos e laços do tutor |
| [`docs/interface-e-fluxos.md`](docs/interface-e-fluxos.md) | Telas, rotas e comportamento da sessão |
| [`docs/testes-e-organizacao.md`](docs/testes-e-organizacao.md) | Frentes de trabalho, casos de teste e demonstração |
| [`docs/integracao.md`](docs/integracao.md) | Contrato entre domínio, modelo do aluno, tutor e frontend |
| [`AGENTS.md`](AGENTS.md) | Instruções para agentes de IA usados no desenvolvimento |

## Equipe

Maria Carolina, Erika e Endriw desenvolvem o OBI Tutor na UFRN. [Responsabilidades](docs/testes-e-organizacao.md#1-frentes-de-responsabilidade) · [Contribuições ao código](https://github.com/MariaCarolinass/obi-tutor/graphs/contributors)

## Desenvolvimento local

Use **Python 3.10+** e **Node.js 20.19+ na linha 20.x, ou 22.12+** com npm.

Para iniciar o backend, execute na raiz do repositório.

```bash
python3 -m obi_tutor.api
```

Em outro terminal, execute a partir da raiz.

```bash
cd frontend
npm ci
npm run dev
```

Abra o endereço exibido pelo Vite, normalmente [http://localhost:5173](http://localhost:5173). O Vite encaminha `/api` para o Python na porta 8000. O backend usa a biblioteca padrão do Python.

### Tutor com IA

Para usar o Claude Haiku 5.5, configure `OLIMPIO_TUTOR_OBI_KEY` no ambiente do backend ou em um arquivo `.env` na raiz do projeto. Se a chave estiver ausente ou a API falhar, o Olimpio usa orientações locais.

### Testes e build

Na raiz do repositório, execute em um ambiente virtual.

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m pytest
```

Em `frontend/`, execute.

```bash
npm test
npm run typecheck
npm run lint
npm run build
```

O teste de navegação inicia o backend Python em uma porta livre. Após o build, `python3 -m obi_tutor.api` serve a API e os arquivos de `frontend/dist/` em [http://127.0.0.1:8000](http://127.0.0.1:8000), incluindo o acesso direto a rotas como `/tutor` e `/missoes/MISS-C4-01`.

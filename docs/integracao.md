# Integração do OBI Tutor

A divisão a seguir documenta o contrato implementado para revisão do grupo. [Planejamento geral](https://github.com/MariaCarolinass/obi-tutor/issues/1) · [Integração e tutor](https://github.com/MariaCarolinass/obi-tutor/issues/5)

## Domínio, aluno e pedagogia

- **Domínio, Endriw.** `obi_tutor/dados/questoes.json` traz IDs únicos, `concept_id`, tipo, formato, dificuldade, enunciado, trecho opcional, alternativas com `id` e `texto`, gabarito, explicação e dicas. `obi_tutor/dados/conceitos.json` contém o grafo C1 a C10 usado em todas as telas. O servidor valida o grafo, as referências das questões e a distribuição declarada ao iniciar. [Issue #2](https://github.com/MariaCarolinass/obi-tutor/issues/2)
- **Modelo do aluno, Erika.** O fluxo web importa `ModeloAluno` de `obi_tutor.models.modelo_aluno`. O backend fornece à classe o ID da questão, o conceito, o tipo, a correção objetiva, o total de tentativas e o uso de ajuda. A interface recebe as pontuações, os acertos independentes e os estados calculados pela classe. A persistência JSON dos testes do pacote fica fora da sessão web. [Issue #3](https://github.com/MariaCarolinass/obi-tutor/issues/3)
- **Pedagogia e interface, Maria Carolina.** O backend calcula a recomendação, identifica pré-requisitos abaixo de 50, seleciona a orientação após um erro e disponibiliza quatro tipos de ajuda. O frontend apresenta o catálogo, o feedback e o estado oficial da sessão. [Issue #5](https://github.com/MariaCarolinass/obi-tutor/issues/5)

## API local

- **`POST /api/session`** cria uma sessão e retorna `id`, `catalog` e `state`. O catálogo público entrega `concepts`, `trainingMissions` e `diagnosticQuestions`. Gabaritos, explicações e dicas são lidos pelo servidor. A explicação é retornada no acerto ou quando a pessoa pede ajuda direta na missão.
- **`POST /api/session/action`** recebe o cabeçalho `X-Study-Session` com o ID e um `requestId` inteiro crescente por sessão. A resposta contém `state` e `result`. Reenviar a última solicitação com o mesmo ID e conteúdo devolve o mesmo resultado.
  - `action: "answer"` recebe `questionId` e `optionId` e devolve correção, pontos concedidos, indicação de revisão e feedback da missão quando aplicável. O campo de estado `diagnosticReview` só contém as alternativas e explicações para revisão depois de concluído o diagnóstico.
  - `action: "help"` recebe `questionId` e `kind` (`hint`, `simple`, `concept` ou `direct`) e devolve uma orientação. Antes da conclusão da missão, a ação registra uso de ajuda para a pontuação do item.
  - `action: "chat"` recebe `text` e `context`, que pode ser `geral`, `diagnostico` ou o ID de uma missão. O servidor valida o contexto, consulta os resultados do diagnóstico concluído ou o desafio do catálogo e guarda os turnos recentes por conversa na sessão. Clientes que enviam apenas `questionId` ainda podem indicar a missão em foco. O resultado pode indicar uma missão relacionada, oferecer outra atividade com `offerChange` ou oferecer o encerramento com `offerEnd`. A ação preserva a pontuação, as tentativas e o registro de ajuda, inclusive no contexto de missão.
  - `action: "report"` recebe `context`, `reason` (`conteudo`, `incorreto`, `tecnico` ou `outro`) e `description` de até 500 caracteres. A descrição é obrigatória em `outro`. O servidor valida os campos, registra um evento no log do backend e devolve `reportId`. O reenvio com o mesmo `requestId` reutiliza o protocolo.
- **`DELETE /api/session`** recebe `X-Study-Session` e encerra aquela sessão. A interface usa um identificador em memória da aba e abre outra sessão ao reiniciar ou recarregar. Sessões abandonadas expiram após duas horas sem atividade. O servidor local suporta até 256 sessões ativas.

Em `state.trainingProgress`, cada conceito tem os pontos conquistados na trilha (`points`) e o máximo que o catálogo de desafios permite (`maxPoints`), ambos limitados a 100. O cálculo usa as tentativas das missões e é independente do diagnóstico. `state.records` registra a pontuação oficial e o estado de domínio.

## Tutor e contingência

O chat da demonstração privada usa o Claude Haiku 5.5 (`claude-haiku-5-5`) pela API Messages da Anthropic. Configure `OLIMPIO_TUTOR_OBI_KEY` no ambiente do backend ou no `.env` ignorado pelo Git. A variável de ambiente tem precedência sobre o arquivo, mesmo quando definida como vazia. [API Messages](https://platform.claude.com/docs/en/api/messages/create)

O módulo `obi_tutor/tutor.py` seleciona o contexto da conversa e a resposta de contingência. O adaptador `obi_tutor/services/claude.py` lê a chave, envia a solicitação e extrai o texto retornado.

O adaptador envia a pergunta atual e até dois pares recentes de pergunta e resposta da mesma conversa. No chat aberto pela missão, pode enviar o enunciado e o código do desafio. No chat aberto pelo diagnóstico, envia as questões numeradas, os conceitos avaliados e o resultado de cada questão. O backend reconhece agradecimentos, confirmações de compreensão e observações sobre respostas longas e responde localmente. Use perguntas fictícias na apresentação. Se a chave estiver ausente ou se a API falhar, exceder o tempo limite ou devolver uma resposta vazia ou incompleta, o Olimpio usa uma orientação preparada.

## Segurança no chat

O aviso de IA aparece antes do histórico em todos os contextos do chat. O backend aplica um filtro local por padrões, em português, antes de enviar a mensagem ao Claude e antes de exibir a resposta externa. Mensagens bloqueadas ficam fora dos turnos do tutor. Uma resposta externa filtrada aciona a orientação local. As instruções ao Claude também pedem linguagem apropriada para adolescentes e restringem a conversa ao estudo.

**Reportar problema** envia a categoria, o contexto e a descrição digitada pelo aluno. O histórico da conversa e o identificador de sessão ficam fora do evento. A descrição fica no log da aplicação e não é enviada ao Claude. O formulário orienta a evitar dados pessoais, e o servidor rejeita formatos reconhecidos de contato, CPF e credenciais. Um texto livre ainda pode conter informações que o filtro não reconhece.

No serviço do OBI Tutor no painel do Render, abra **Logs** e procure por `Reporte do chat` ou pelo protocolo recebido pelo aluno. Para acompanhar bloqueios, procure por `Moderacao do chat`. O prazo de retenção dos logs depende do plano do workspace. [Logs no painel do Render](https://render.com/docs/logging)

O filtro por padrões tem cobertura limitada. Para disponibilizar o chat a menores, a organização precisa definir como verificar a idade do público, acompanhar e tratar reportes e atender às regras aplicáveis de proteção de crianças e privacidade. [Diretrizes da Anthropic para organizações que atendem menores](https://support.claude.com/en/articles/9307344-responsible-use-of-anthropic-s-models-guidelines-for-organizations-serving-minors)

## Validação antes da apresentação

Os testes de integração exercitam o catálogo e o grafo, os três perfis de estudante, o reenvio de resposta, os estados de domínio, a recomendação pedagógica e a contingência do provedor. A revisão pedagógica dos enunciados e gabaritos e o teste com uma credencial real do provedor fazem parte da validação da entrega. [Validação técnica](testes-e-organizacao.md#4-validação-técnica)

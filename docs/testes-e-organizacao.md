# Organização do trabalho, validação e apresentação

## 1. Frentes de responsabilidade

Endriw mantém domínio e conteúdo. Erika mantém o modelo do aluno. Maria Carolina mantém tutor, interface e integração. A revisão e a apresentação são coletivas. [Planejamento geral](https://github.com/MariaCarolinass/obi-tutor/issues/1)

| Frente | Atividades principais | Entrega verificável |
| --- | --- | --- |
| Domínio e conteúdo | Conferir C1-C10, dependências, questões, gabaritos e dicas | Grafo sem ciclos e catálogo de 39 itens |
| Modelo do aluno | Implementar notas, eventos, acertos independentes e testes | Regras de pontuação determinísticas com testes |
| Tutor e interface | Integrar os modos, Rota de Desbloqueio, LLM e painel | Fluxo interativo com estado compartilhado |
| Integração e validação | Conectar camadas, revisar mudanças, manter execução demonstrável | Aplicação que percorre o fluxo de ponta a ponta |
| Testes e apresentação | Executar perfis, registrar evidências e preparar relatório e demonstração | Resultados reproduzíveis e apresentação clara |

**Trabalho conjunto:** revisão de conceitos e gabaritos, teste exploratório com colegas e validação da experiência educacional. Um ponto focal deve integrar a versão final para evitar conflitos.

## 2. Ordem de execução

1. Validar grafo e catálogo de exercícios.
2. Construir modelo do aluno e testes de regras.
3. Implementar modelo pedagógico, recomendações e estados de ajuda.
4. Conectar o agente conversacional e interface.
5. Validar os modos, a transição entre eles e a sessão completa.

## 3. Cenários simulados

A equipe simulou três perfis com sessões novas pela API e o catálogo real. Os resultados abaixo usam a pontuação oficial de cada conceito do [grafo](dominio-e-conteudo.md#2-conceitos-e-pré-requisitos).

**Acerta tudo.** O perfil acertou o diagnóstico e todas as missões de primeira, sem ajuda. Os dez conceitos ficaram **Dominados**. C1, C2, C3 e C8 ficaram com **80 pontos** cada. C4, C5, C6, C7, C9 e C10 atingiram **100 pontos** cada. Com as missões concluídas, o tutor sugeriu retomar o primeiro desafio de Interpretação de enunciados para revisão.

**Erra tudo.** O perfil errou o diagnóstico e a primeira tentativa em cada missão. Os dez conceitos ficaram no estado **Inicial**, todos com **0 pontos**. Nas missões, o sistema orientou a revisão da alternativa escolhida e manteve a primeira missão de Interpretação de enunciados como sugestão de reforço.

**Misto.** O perfil errou o diagnóstico, acertou as três missões de Condicionais (C4) de primeira e as três de Laços (C5) após erro e dica. C4 ficou **Dominado**, com **75 pontos e três acertos independentes**. C5 ficou **Em progresso**, com **45 pontos e zero acertos independentes**. Os outros oito conceitos ficaram no estado **Inicial**, com **0 pontos**. O tutor sugeriu Interpretação de enunciados, o primeiro conceito com erro no diagnóstico e missão ainda pendente.

Os três perfis tiveram os estados e as recomendações esperados pelas regras do protótipo. Os testes verificam o comportamento do sistema em sessões simuladas. A avaliação de aprendizagem com estudantes permanece em aberto. [Teste dos três perfis](../tests/test_integracao.py)

## 4. Validação técnica

### Testes da demonstração

Na raiz, `python -m pytest` verifica o modelo do aluno e o contrato da API usando o catálogo real. Os testes incluem os três perfis, a primeira resposta do diagnóstico, a pontuação após erro ou dica, a recomendação com pré-requisito abaixo de 50, o reenvio de pedidos e a contingência simulada do tutor. [Testes de integração](../tests/test_integracao.py)

Em `frontend/`, `npm test` inicia um backend Python local em uma porta livre e exercita a navegação, a resolução de missões, a alternância de modos, o diagnóstico e o encerramento. `npm run typecheck`, `npm run lint` e `npm run build` verificam tipagem, código e empacotamento. [Ambiente e comandos](../README.md#desenvolvimento-local)

### Verificação no navegador

1. Em uma sessão nova, selecione **Começar pela trilha** no Início. Abra **Interpretação de enunciados**, conclua a primeira missão e volte ao Início. Confira se **Seu progresso nesta sessão** mostra uma missão concluída e se o link **Próximo desafio** abre a missão recomendada. No aquecimento, selecione uma opção e confira se o botão **X** fecha a resposta do Olimpio.
2. No Início, selecione **Fazer o diagnóstico**. Registre uma resposta, pause e retome. Confira se a questão seguinte está disponível. Ao concluir, confira o total de acertos e os dez resultados em **Seu nível por conceito**.
3. Na trilha, abra uma missão ainda não concluída, erre a resposta e peça uma pista. Pause, retome e acerte. Confira os 15 pontos e o registro de uso de ajuda.
4. No Início, abra **Conversar com o tutor**, envie uma pergunta ao Olimpio e confira **Meu Progresso**. Verifique se a nota se mantém e se a conversa aparece ao voltar ao chat.
5. Reabra a missão que já pontuou e acerte de novo. A pontuação deve permanecer igual.
6. Confirme **Reiniciar sessão** e verifique o retorno ao Início e a limpeza dos registros. Depois, confirme **Encerrar sessão** e abra uma nova sessão. Em uma tela estreita, confira também o acesso aos modos pelo menu recolhível.
7. Compare as respostas do Claude e da contingência local no chat geral, no diagnóstico concluído e em uma missão. Na missão dos 135 minutos, compare o acerto após uma pista pelo chat com o acerto após usar o botão **Quero uma dica**.

### Checklist de aceite do MVP

- [x] Grafo não possui ciclos ou pré-requisitos inválidos.
- [x] Cada questão possui ID único e gabarito correto.
- [x] Pedido de dica não concede nem retira pontos.
- [x] Conversa em Pergunte ao Tutor não altera domínio.
- [x] Acerto de primeira sem ajuda vale +25 na missão.
- [x] Acerto após dica vale +15.
- [x] Acerto após nova tentativa, sem dica, vale +10.
- [x] Acerto diagnóstico vale +30.
- [x] Nota permanece entre 0 e 100.
- [x] O mesmo item não pontua de novo.
- [x] Pelo menos dois acertos independentes são exigidos para domínio.
- [x] Um conceito com nota >= 70, mas sem acertos independentes suficientes, não aparece como dominado.
- [x] Pré-requisito abaixo de 50 gera sugestão de revisão, sem bloquear escolha.
- [x] Alteração de resultado modifica o painel ou grafo visivelmente.
- [x] Os dois modos compartilham o contexto na mesma sessão.
- [x] Pausa, troca de modo e encerramento não corrompem o estado.
- [x] A ausência da API tem um comportamento de contingência.
- [x] Nenhuma chave de API aparece no código ou nos arquivos versionados.

## 5. Evidências da experiência pedagógica

Registrar, sem afirmar causalidade: quantas missões foram concluídas, se o estudante continuou depois de errar, qual ajuda solicitou e se conseguiu mudar de estratégia. Essas observações não comprovam aprendizado duradouro nem aumento de motivação.

Para testes exploratórios, preferir colegas voluntários adultos. Testes com menores exigem as autorizações pertinentes.

## 6. Demonstração local

A sessão ilustrada percorre o diagnóstico, a escolha de uma missão, o feedback após erro, a ajuda do Olimpio e a atualização do conceito. Os comandos de instalação permitem reproduzir o fluxo no navegador. [Sessão de estudo](visao-geral.md#5-uma-sessão-de-estudo) · [Como executar](../README.md#desenvolvimento-local)

## 7. Critério de pronto

O MVP estará demonstrável quando for possível completar uma sessão que use os três modelos: selecionar um conceito, responder a um item verificável, receber ajuda apropriada, atualizar a pontuação e observar uma recomendação coerente com o grafo e as evidências registradas.

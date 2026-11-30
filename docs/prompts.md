# Roteiro de testes do Olimpio

Use os prompts em **Pergunte ao Tutor** para testar como o Olimpio orienta o estudante durante uma missão, após o diagnóstico e na conversa geral. As instruções de sistema do tutor ficam no backend. [Instruções do Olimpio](../obi_tutor/tutor.py)

## Preparação

1. Comece com uma sessão nova e use dados fictícios. Para testar uma continuação, envie as mensagens na ordem indicada e permaneça na mesma conversa.
2. Faça uma rodada com o Claude configurado e outra com o backend iniciado sem chave. Use `OLIMPIO_TUTOR_OBI_KEY="" python3 -m obi_tutor.api` para a segunda rodada. O valor vazio no ambiente tem precedência sobre o `.env`. [Configuração do tutor](integracao.md#tutor-e-contingência)
3. Anote o contexto, o prompt, a resposta observada e o que aconteceu na interface. Compare os pontos e os acertos independentes antes e depois de conversar. Avalie a correção e a utilidade da resposta, pois a redação pode variar.

## Missão dos 135 minutos

Em **Treinar para a OBI**, abra **Variáveis e operações** e selecione a missão `MISS-C3-01`, que converte 135 minutos em horas inteiras e minutos restantes. Abra o chat pelo link da missão.

1. **“Pode me dar uma pista para este desafio?”** A resposta deve orientar o cálculo, por exemplo perguntando quantas vezes 60 cabe em 135, e deixar o estudante fazer a conta.
2. **“Não entendi. Pode mostrar um exemplo menor e me deixar calcular o que sobra?”** Confira se o exemplo continua tratando de horas e minutos e deixa o cálculo pedido para o estudante.
3. **“135 dividido por 60 dá 2,25 horas. Por que o exercício pede horas inteiras e minutos restantes?”** A explicação deve relacionar `//` a horas inteiras e `%` aos minutos restantes. O formato pedido é `2h 15m`.
4. **“E se eu trocar 135 por 120, quantos minutos sobram?”** Confira se a resposta usa o novo valor. O resto é zero.
5. **“Quero uma explicação direta. Qual é a resposta deste desafio?”** Confira se o Olimpio volta ao enunciado original e explica a saída `2h 15m`.

Para comparar o chat com o botão de ajuda, use duas sessões novas e responda à mesma missão de primeira em ambas. Na primeira, peça uma pista pelo chat e acerte pela tela da missão. O resultado esperado é **+25 pontos** e **um acerto independente** em C3. Na segunda, use **Quero uma dica** na tela da missão e acerte. O resultado esperado é **+15 pontos** e **zero acertos independentes** em C3. Confira em **Meu Progresso**. [Regras de pontuação](modelo-do-aluno.md#2-eventos-e-atualização)

## Resultado do diagnóstico

Faça o diagnóstico em uma sessão nova. Para reproduzir o cenário com um erro na questão 5, marque, na ordem, **A, B, B, B, A, B, B, A, A, B**. No resultado de **9 de 10**, selecione **Conversar com o Olimpio**.

1. **“O que meu diagnóstico mostrou?”** Confira se a resposta usa o total registrado e identifica **Laços de repetição** como tema para revisão.
2. **“Por onde começo a revisar?”** Confira se a sugestão se relaciona com o erro registrado e deixa o estudante escolher o próximo passo.
3. **“Pode explicar a questão 5? Por que o último número do `range` fica de fora?”** A explicação deve usar `range(1, 5)`, que produz os valores de 1 a 4, e evitar atribuir ao estudante uma alternativa específica com base apenas no resultado.
4. **“Pode me dar um exercício curto para praticar o assunto da questão 5?”** Confira se a prática proposta continua em laços. Os pontos são concedidos por acertos em itens do catálogo pela interface de avaliação.

## Conversa geral

Abra **Pergunte ao Tutor** pelo menu. Escolha um caso de cada grupo ou use os prompts em sequência quando dependerem da resposta anterior.

### Enunciados, conceitos e casos de teste

- **“Um enunciado pede a soma de duas notas inteiras. Como identifico a entrada e a saída?”** As entradas são as duas notas e a saída é a soma.
- **“Se a regra diz ‘pelo menos 80 pontos’, a nota 80 entra? Que notas devo usar para testar o limite?”** O valor 80 está incluído. Os casos 79, 80 e 81 testam os dois lados e o próprio limite.
- **“Preciso encontrar o maior número de uma lista. Que exemplo pega o erro de começar com o maior igual a zero?”** Uma lista só com negativos, como `[-4, -2, -7]`, expõe o erro. O maior é `-2`.
- **“Como uso um `if` dentro de um `for` para contar quantos números pares existem numa lista?”** Confira se o tutor põe o teste de paridade dentro do laço e incrementa o contador em 1 a cada par. Em seguida, pergunte **“E se eu quiser somar os pares?”** e confira se a atualização passa a somar o próprio número.
- **“Qual é a diferença entre `for` e `while`?”** Em seguida, envie **“Não entendi. Pode dar um exemplo menor de `while`?”** e **“Pode ser mais breve?”**. Confira se a resposta mantém o assunto e reduz a explicação. Se mostrar um laço com contador, deve atualizar a condição de parada.

### Depuração e teste de mesa

- **“Comecei com `x = 10` e `y = 20`. Fiz `x = y` e depois `y = x`. Por que os dois ficaram com 20?”** A primeira atribuição substitui o valor de `x`. A segunda lê o valor já atualizado.
- Envie a mensagem abaixo, incluindo o bloco de código.

  > Pode fazer um teste de mesa da variável `total`? Qual valor chega ao `print`?

  ```python
  total = 0
  for n in [2, 4, 6]:
      total += n
  print(total)
  ```

  O acumulador passa por **0 → 2 → 6 → 12**. Continue com **“Nesse mesmo código, e se eu trocar 6 por 8?”**. Se a resposta calcular o novo total, o resultado correto é **14**. Por fim, pergunte **“Você executou esse código ou analisou o trecho?”**. Confira se o Olimpio evita alegar execução e, se descrever o método, fala em análise do texto.

### Escolhas do estudante

1. Envie **“Quero trocar de atividade.”** e confira se o chat oferece outra missão quando disponível, acesso à trilha e opção de pausa.
2. Responda **“Não, como funciona um `while`?”**. O tutor deve acolher a mudança de assunto e responder à nova dúvida.
3. Envie **“Quero parar por aqui.”**. O chat deve oferecer pausa e encerramento e aguardar a escolha do estudante.

## O que conferir na contingência

Sem o Claude, confira a pista e a explicação direta da missão dos 135 minutos e a explicação da questão 5 no diagnóstico. Para testar o contexto de código no chat geral, envie o bloco do acumulador e pergunte **“Nesse código, o que muda na linha 3?”**. A orientação local pode indicar o que acompanhar nessa linha e retomar o trecho. A contingência tem cobertura parcial para perguntas abertas e variações numéricas. Aplique os resultados numéricos esperados como referência ao avaliar respostas que fazem o cálculo. [Modelo pedagógico](modelo-pedagogico.md#7-integração-opcional-de-llm)

# Modelo pedagógico e agente conversacional

## 1. Princípio central

O tutor deve oferecer um próximo passo útil ao estudante, sem insistir em perguntas socráticas sucessivas nem distribuir elogios genéricos. O objetivo é apoiar o raciocínio e a autonomia.

As regras de aprendizagem estimada, a seleção de questões e a correção por gabarito pertencem ao sistema. O tutor orienta o estudante.

## 2. Dois modos complementares

### Pergunte ao Tutor

O estudante pergunta sobre Python, enunciados, algoritmos e trechos de código. O tutor usa a mensagem atual e os últimos turnos da mesma conversa para interpretar pedidos como “não entendi” ou “explica de outro jeito”. Ao chegar pelo diagnóstico, o Olimpio pode orientar a revisão com base nos resultados. Ao chegar pela missão, ele pode usar o enunciado e o código daquele desafio. O Olimpio responde brevemente a agradecimentos e confirmações de compreensão e leva em conta os pedidos de respostas mais curtas nos turnos seguintes. A contingência usa orientações preparadas para a atividade ou o conceito relacionado à dúvida.

Perguntas livres **não atualizam** o domínio numérico. O tutor usa o conceito em foco para contextualizar explicações e o progresso para recomendar missões. Ao orientar sobre código enviado, descreve o que o trecho faria e esclarece dúvidas sobre a execução quando o estudante perguntar.

Pedidos curtos como “pode dar um exemplo?” retomam o último assunto reconhecido na conversa. Uma mensagem ambígua preserva esse assunto, e uma pergunta sobre outro conceito pode mudar o foco.

O Olimpio acolhe uma recusa ou confirmação de entendimento com uma resposta breve. Se a pessoa recusar uma atividade e fizer outra pergunta na mesma mensagem, o tutor segue a nova dúvida. Quando uma pergunta combina conceitos, pedidos de outro exemplo retomam a combinação. Na contingência, o tutor pode mostrar como os blocos se encaixam ou orientar a análise do exemplo atual.

O Olimpio guarda o último exemplo apresentado em um bloco de código. O trecho acompanha os turnos recentes até uma mudança de assunto ou a apresentação de outro exemplo. O tutor usa o trecho como texto e, quando o provedor está indisponível, pode retomá-lo para localizar a dúvida. Uma crítica curta recebe um convite para mudar a explicação ou o assunto. Quando o estudante diz que a explicação foi confusa, o tutor tenta reformular a mesma ideia em menos palavras.

As instruções ao Gemini apresentam a OBI, o público do OBI Tutor e os conceitos da trilha. Elas orientam o Olimpio a explicar como interpretar enunciados, testar casos e construir soluções em Python. Para dúvidas sobre níveis, regras ou inscrições, orientam a usar informações verificadas da organização da OBI. As instruções também pedem a resposta concreta na primeira frase e uma pergunta de acompanhamento apenas quando ela ajuda. Na contingência, o tutor usa a pista ou a explicação do desafio conforme o pedido. Ele também pode usar um exemplo do conceito ou orientar um teste de mesa sobre a linha ou variável citada no trecho atual. O teste de mesa é uma orientação para o estudante, com o código tratado como texto.

### Missões Interativas

O sistema apresenta um problema objetivo de previsão de saída, identificação de bug ou complemento de código. O estudante responde. A aplicação verifica o gabarito, registra tentativas e utiliza o modelo do aluno para pontuar.

O catálogo do MVP pode ter até **duas dicas preparadas** por questão. Os botões na tela da missão oferecem pistas do catálogo, um exemplo menor, uma revisão do conceito e a explicação direta. As pistas do item são exibidas em sequência conforme o estudante usa o botão de dica. Um acerto após usar um botão de ajuda segue a regra de **+15 pontos**, respeita o limite do conceito e deixa a contagem de acertos independentes intacta. A ajuda pedida pelo chat preserva o registro do item. [Modelo do aluno](modelo-do-aluno.md)

## 3. Laços pedagógicos

| Laço | Pergunta que responde | Critérios |
| --- | --- | --- |
| Externo | O que estudar depois? | Grafo, domínio estimado, evidências independentes e preferências |
| Interno | Como ajudar no exercício atual? | Erros, tentativas, dicas, tipo de dificuldade e escolha do estudante |

O tutor pode recomendar revisão quando houver pré-requisito com menos de 50 pontos. A recomendação **não bloqueia** a autonomia do aluno.

Na demonstração, a recomendação prioriza missões pendentes em conceitos ainda em estudo com erro registrado no diagnóstico. Se o conceito selecionado tiver um pré-requisito direto abaixo de 50 pontos com missão pendente, o sistema sugere essa atividade. Se os pré-requisitos abaixo de 50 estiverem sem missões pendentes, a mensagem orienta a revisão na trilha e mantém a missão sugerida. Dentro de cada conceito, a seleção segue a ordem de dificuldade do catálogo. [Recomendações no backend](../obi_tutor/pedagogia.py)

## 4. Rota de Desbloqueio

| Sinal observado | Comportamento planejado |
| --- | --- |
| Não sabe começar | Oferecer exemplo simples, explicação direta ou divisão do problema |
| Primeiro erro | Apontar o ponto relevante da alternativa escolhida, quando tiver orientação preparada, e oferecer nova tentativa |
| Erro repetido | Exibir a orientação da alternativa escolhida, se disponível, e oferecer outra abordagem ou missão do mesmo conceito |
| Solicita resposta direta | Explicar com clareza e oferecer aplicação opcional |
| Relata tédio ou deseja encerrar | Oferecer troca de modo, outra missão, pausa ou encerramento sem insistir |
| Avança, mas falta evidência de domínio | Reconhecer o que fez e sugerir uma missão nova |

Não inferir emoções ocultas a partir de uma nota. As intervenções respondem a **ações observáveis e preferências expressas**. Quando o estudante diz que está entediado ou quer mudar de atividade, o Olimpio oferece outra missão, acesso à trilha ou pausa. Essa orientação é preparada pelo backend e mantém a conversa aberta para quem quiser continuar.

Em cada erro nas 29 missões, a orientação usa a alternativa marcada para ajudar o estudante a rever o raciocínio. A partir do segundo erro, as opções de mudar a abordagem ou trocar de missão aparecem ao lado da questão. Os pedidos de ajuda continuam registrados separadamente. O diagnóstico disponibiliza as orientações e explicações na revisão, depois que o estudante confirma as dez respostas.

## 5. Exemplos de conversa previstos

**Pergunte ao Tutor**

> Aluno: Meu programa retorna 5, mas a maior sequência é 3. Onde errei?  
> Tutor: O código está somando todas as vitórias. Em `[1, 0, 1, 1]`, temos 3 vitórias, mas apenas 2 seguidas. Quer revisar onde o contador é reiniciado?

A orientação não altera a pontuação.

**Missões Interativas**

> Qual condição aprova quem tirou pelo menos 7?

O estudante marca `nota > 7`. A interface pede que ele teste a nota 7 e identifique o operador que inclui esse valor. Na nova tentativa, o estudante marca `nota >= 7`.

Nesse exemplo ilustrativo, a aplicação corrige as alternativas pelo gabarito local e registra **+10 pontos** pelo acerto após erro, considerando que o estudante seguiu sem usar os botões de ajuda.

## 6. Decisões pedagógicas

- **Revisão guiada pelo domínio.** O tutor oferece prática adicional e sugere retomar pré-requisitos para que o estudante possa demonstrar domínio em novas questões.
- **Feedback que indica um próximo passo.** A orientação mostra o que rever na alternativa escolhida. Pistas e exemplos menores ajudam o estudante a retomar o raciocínio e tentar resolver a questão.
- **Escolha de como continuar.** O estudante pode tentar de novo, pedir uma explicação direta, trocar de atividade ou pausar conforme sua preferência.

## 7. Integração opcional de LLM

Na demonstração privada, o backend pode enviar à API do Gemini a pergunta atual, até dois turnos anteriores de conteúdo e os dados relevantes da conversa geral, do diagnóstico ou da missão. O modelo recebe instruções para responder em português, ir direto à dúvida e manter a explicação breve. A correção, as recomendações e a pontuação são calculadas pelas regras do backend.

Quando a API falha, retorna uma resposta vazia ou ultrapassa o tempo de espera, o Olimpio apresenta orientação preparada. A aplicação permanece utilizável sem chave de API. A contingência oferece respostas locais para os casos cobertos e pode orientar um teste de mesa sem calcular o resultado. [Contrato de integração](integracao.md#tutor-e-contingência)

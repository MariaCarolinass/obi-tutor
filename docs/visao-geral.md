# Visão geral e requisitos do MVP

## 1. Problema educacional

Quem começa a programar pode saber escrever um `if` e ainda ter dificuldade em traduzir “pelo menos 80” para uma condição ou em prever o que o programa imprime. No estudo individual, ver apenas que a resposta está errada dificulta identificar em que passo o raciocínio falhou. O OBI Tutor oferece feedback sobre a alternativa escolhida, ajuda sob demanda e uma trilha para revisar a base necessária.

## 2. Público e objetivos

**Público:** estudantes do 1º e 2º anos do Ensino Médio, com atividades introdutórias de Python inspiradas nas provas de programação da OBI. As séries escolares não são equivalentes aos níveis oficiais da competição.

**Objetivos verificáveis:**

1. Interpretar um enunciado e identificar entradas, saídas e casos de teste.
2. Aplicar condicionais, laços e contadores em trechos curtos de algoritmos.
3. Identificar uma falha lógica e justificar uma correção com base em exemplos.

## 3. Componentes do STI

| Componente | Responsabilidade | Evidência observável |
| --- | --- | --- |
| Modelo de domínio | Descrever o que ensinar e as dependências entre conceitos | Grafo C1 a C10 e catálogo de questões |
| Modelo do aluno | Registrar o desempenho observado por conceito | Nota 0 a 100, tentativas, dicas e acertos independentes |
| Modelo pedagógico | Recomendar estudo e decidir como ajudar na atividade atual | Revisão, nova missão, pista, exemplo e escolha do estudante |

O **laço externo** seleciona o próximo conceito ou exercício. O **laço interno** orienta o estudante durante o problema atual. Os dois utilizam o estado oficial do aluno, mas não delegam pontuação ao LLM.

## 4. Experiências

**Pergunte ao Tutor** oferece um chat com o Olimpio para tirar dúvidas de Python e explorar exemplos de preparação para a OBI. O tutor pode usar o resultado do diagnóstico ou o enunciado e o código de uma missão, conforme a entrada no chat. O LLM é opcional e o tutor tem orientações locais de contingência. A conversa não altera a pontuação.

**Missões Interativas** oferece diagnóstico opcional e desafios com gabarito local. A aplicação registra tentativas, oferece ajuda e concede pontos uma única vez por item.

O estudante pode alternar os modos na mesma sessão.

## 5. Uma sessão de estudo

1. No Início, abrir o diagnóstico opcional e responder às dez questões.
2. Consultar o resultado e a missão recomendada. Pela trilha, também é possível escolher Condicionais e conferir o pré-requisito de Variáveis.
3. Na missão ilustrada abaixo, escolher por que um código imprime “Prata” para 85 pontos. Ao errar, ler a orientação sobre a alternativa selecionada.
4. Pedir uma dica ou conversar com o Olimpio sobre a ordem das condições e voltar à missão para tentar de novo.
5. Após acertar, conferir os pontos e o estado de Condicionais em **Meu Progresso**. Seguir a próxima sugestão ou pausar.

![Missão de Condicionais com enunciado, trecho Python, alternativas e opções de ajuda](../pages/screenshot/07-missao-interativa.png)

*Missão Detetive de Bugs sobre a ordem das condições em Python.*

A pausa e a navegação preservam o progresso registrado enquanto a sessão estiver ativa. O estudante pode encerrar a sessão pelo menu ou pelo chat quando pedir para parar. [Interface e fluxos](interface-e-fluxos.md)

## 6. Arquitetura

- React, TypeScript, TanStack Router e Vite executam a interface no navegador.
- O servidor Python carrega e valida os conceitos, os pré-requisitos e o catálogo de 39 questões. O backend consulta o gabarito local e entrega à interface os dados necessários para cada tela.
- O modelo do aluno em Python registra respostas objetivas. O modelo pedagógico usa o estado do aluno e o grafo para recomendar revisão, prática ou avanço.
- O histórico exibido no chat fica na aba. A sessão em memória no servidor guarda os turnos recentes de cada conversa e sustenta a correção, o progresso e as recomendações. O fluxo web funciona sem banco de dados.
- O tutor usa a API de LLM quando configurada. Se o provedor estiver indisponível, o backend usa uma orientação local e preserva o fluxo de estudo.

[Contrato de integração](integracao.md)

## 7. Limites e continuidade

A estimativa por conceito não considera esquecimento e trata um acerto por chute como qualquer outro acerto nas mesmas condições. O tutor usa um catálogo fixo, analisa código como texto e mantém o progresso apenas durante a sessão. A resposta gerada no chat pode conter erros de Python. O gabarito local mantém a correção e o progresso independentes dessa resposta.

Uma próxima etapa é testar com voluntários adultos se o feedback ajuda a identificar a origem de um erro e se o estudante consegue resolver um item novo depois de usar a ajuda. [Cenários simulados e validação](testes-e-organizacao.md#3-cenários-simulados)

## Overview in English

OBI Tutor helps first- and second-year Brazilian high school students interpret programming problems, trace Python code, and diagnose errors. It combines an optional diagnostic quiz, practice tasks with local answer keys, a prerequisite graph, and a contextual chat tutor. In simulated sessions, all ten concepts reached mastery with all answers correct, zero did with all answers incorrect, and one did with mixed performance. These results verify the implemented rules.

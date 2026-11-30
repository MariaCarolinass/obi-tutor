import { spawn, type ChildProcess } from "node:child_process";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { getRouter } from "@/router";

let backend: ChildProcess;
beforeAll(async () => {
  const env = { ...process.env, OLIMPIO_TUTOR_OBI_KEY: "" };
  backend = spawn("python3", ["-m", "obi_tutor.api", "--port", "0"], { cwd: "..", env });
  const base = await new Promise<string>((resolve, reject) => {
    backend.on("error", reject);
    backend.on("exit", (code) => reject(new Error(`O backend de teste encerrou (${code}).`)));
    backend.stderr?.on("data", (error: Buffer) => {
      if (error.toString().includes("Traceback")) reject(new Error(error.toString()));
    });
    backend.stdout?.on("data", (output: Buffer) => {
      const address = output.toString().match(/http:\/\/127\.0\.0\.1:[0-9]+/)?.[0];
      if (address) resolve(address);
    });
  });
  const http = globalThis.fetch;
  vi.stubGlobal("fetch", (url: string, init?: RequestInit) => http(new URL(url, base), init));
});
afterAll(() => {
  backend?.kill();
  vi.unstubAllGlobals();
});

it("shows startup feedback while the initial study session is connecting", async () => {
  const fetchSession = globalThis.fetch;
  let resolveConnection!: () => void;
  const connection = new Promise<void>((resolve) => {
    resolveConnection = resolve;
  });
  const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementationOnce(async (url, init) => {
    await connection;
    return fetchSession(url, init);
  });

  try {
    const router = getRouter(createMemoryHistory({ initialEntries: ["/"] }));
    render(<RouterProvider router={router} />);
    expect(await screen.findByRole("heading", { name: "Conectando ao OBI Tutor…" })).toBeVisible();
    expect(screen.getByRole("status")).toHaveTextContent("Isso pode levar cerca de um minuto.");

    resolveConnection();
    expect(
      await screen.findByRole("heading", { name: "Treine para a OBI com seu tutor." }),
    ).toBeVisible();
    expect(screen.queryByText("Conectando ao OBI Tutor…")).not.toBeInTheDocument();
  } finally {
    resolveConnection();
    fetchMock.mockRestore();
  }
});

it("offers diagnostic from the home page and preserves learning and chat when navigating", async () => {
  const router = getRouter(createMemoryHistory({ initialEntries: ["/"] }));
  render(<RouterProvider router={router} />);

  expect(
    await screen.findByRole("heading", { name: "Treine para a OBI com seu tutor." }),
  ).toBeVisible();
  expect(screen.getByText("Olimpíada Brasileira de Informática", { exact: true })).toBeVisible();
  fireEvent.click(screen.getByRole("link", { name: /^Fazer o diagnóstico/ }));
  fireEvent.click(await screen.findByRole("button", { name: "Iniciar diagnóstico" }));
  fireEvent.click(screen.getByRole("radio", { name: /Recebe 1 medalha de ouro\./ }));
  fireEvent.click(screen.getByRole("button", { name: "Próxima questão" }));
  expect(await screen.findByText("Questão 2 de 10")).toBeVisible();

  const nav = screen.getByRole("navigation", { name: "Navegação principal" });
  fireEvent.click(within(nav).getByRole("link", { name: "Início" }));
  fireEvent.click(await screen.findByRole("link", { name: "Continuar de onde parei" }));
  expect(await screen.findByText("Questão 2 de 10")).toBeVisible();
  fireEvent.click(within(nav).getByRole("link", { name: "Início" }));
  fireEvent.click(await screen.findByRole("link", { name: "Conversar com o tutor" }));
  const chat = await screen.findByRole("log");
  expect(within(chat).getByText("Olimpio")).toBeVisible();
  expect(screen.getByText("Seu tutor para a OBI", { exact: true })).toBeVisible();
  expect(within(chat).getByText(/Sou o Olimpio.*provas de programação/)).toBeVisible();
  const question = "Como funciona uma lista?";
  fireEvent.change(screen.getByRole("textbox", { name: "Sua pergunta" }), {
    target: { value: question },
  });
  fireEvent.click(screen.getByRole("button", { name: "Enviar pergunta" }));
  expect(await within(chat).findByText(/Organize valores em listas/)).toBeVisible();

  fireEvent.click(within(nav).getByRole("link", { name: "Meu progresso" }));
  const c1 = await screen.findByRole("row", { name: /Interpretação de enunciados/ });
  expect(within(c1).getByText("30 pontos no conceito")).toBeVisible();
  expect(within(c1).getByText("Diagnóstico · acerto")).toBeVisible();
  expect(within(c1).getByRole("progressbar")).toHaveAttribute("value", "0");
  expect(within(c1).getByRole("progressbar")).toHaveAttribute("max", "50");
  expect(within(c1).getByText("Inicial")).toBeVisible();
  expect(within(c1).getByText("1 de 2", { exact: true })).toBeVisible();
  expect(within(c1).getByText(/40 pontos e 1 acerto de primeira, sem ajuda/)).toBeVisible();
  fireEvent.click(screen.getByText("Como a pontuação funciona?"));
  expect(screen.getByText("+30 pontos", { exact: true })).toBeVisible();
  expect(screen.getByText("+10 pontos", { exact: true })).toBeVisible();

  fireEvent.click(within(nav).getByRole("link", { name: "Pergunte ao tutor" }));
  expect(await screen.findByText(question)).toBeVisible();

  fireEvent.click(within(nav).getByRole("link", { name: "Meu progresso" }));
  const reading = await screen.findByRole("row", { name: /Interpretação de enunciados/ });
  fireEvent.click(within(reading).getByRole("link", { name: "Praticar" }));
  fireEvent.click(await screen.findByRole("radio", { name: /O código cobrou R\$ 4/ }));
  fireEvent.click(screen.getByRole("button", { name: "Verificar resposta" }));
  expect(
    await screen.findByText("Interpretação de enunciados passou de 30 para 55 pontos."),
  ).toBeVisible();
  expect(
    screen.getByText(/Você ganhou 25 pontos por acertar de primeira, sem ajuda/),
  ).toBeVisible();
  const feedback = screen.getByRole("status");
  fireEvent.click(within(feedback).getByRole("link", { name: "Ver meu progresso" }));
  const updated = await screen.findByRole("row", { name: /Interpretação de enunciados/ });
  expect(within(updated).getByText("55 pontos no conceito")).toBeVisible();
  expect(within(updated).getByRole("progressbar")).toHaveAttribute("value", "25");
  expect(within(updated).getByText("2 de 2", { exact: true })).toBeVisible();
  expect(within(updated).getByText("Para dominar, ainda precisa de 15 pontos.")).toBeVisible();
});

it("discloses AI use, hides blocked messages and acknowledges a report", async () => {
  const router = getRouter(createMemoryHistory({ initialEntries: ["/tutor"] }));
  render(<RouterProvider router={router} />);

  expect(await screen.findByText("Olimpio usa inteligência artificial.")).toBeVisible();
  const question = screen.getByRole("textbox", { name: "Sua pergunta" });
  expect(question).toHaveAccessibleDescription(/respostas podem conter erros/);
  const privateText = "Meu e-mail é aluno@example.com.";
  fireEvent.change(question, { target: { value: privateText } });
  fireEvent.click(screen.getByRole("button", { name: "Enviar pergunta" }));
  expect(await screen.findByText("Mensagem bloqueada pela moderação.")).toBeVisible();
  expect(screen.queryByText(privateText)).not.toBeInTheDocument();

  fireEvent.click(screen.getByText("Reportar problema"));
  fireEvent.change(screen.getByLabelText("Motivo do reporte"), { target: { value: "outro" } });
  const description = screen.getByRole("textbox", { name: /O que aconteceu\?/ });
  const submit = screen.getByRole("button", { name: "Enviar reporte" });
  expect(description).toBeRequired();
  expect(description).toHaveAccessibleDescription(/Evite incluir nomes/);
  expect(submit).toBeDisabled();
  fireEvent.change(description, { target: { value: "Contato: aluno@example.com." } });
  fireEvent.click(submit);
  expect(await screen.findByText(/Retire dados pessoais ou credenciais/)).toBeVisible();
  expect(description).toHaveValue("Contato: aluno@example.com.");
  fireEvent.change(description, { target: { value: "O botão não respondeu." } });
  fireEvent.click(submit);
  expect(await screen.findByText(/^Reporte recebido\. Protocolo [a-f0-9]{16}\.$/)).toBeVisible();
  expect(description).toHaveValue("");
});

it("shows the next recommendation and lets the student reset the session", async () => {
  const router = getRouter(createMemoryHistory({ initialEntries: ["/"] }));
  render(<RouterProvider router={router} />);

  fireEvent.click(await screen.findByRole("link", { name: "Começar pela trilha" }));
  const concept = await screen.findByRole("heading", { name: "Interpretação de enunciados" });
  fireEvent.click(
    within(concept.closest("article")!).getByRole("button", { name: "Ver desafios" }),
  );
  const activities = screen.getByRole("dialog", { name: "Interpretação de enunciados" });
  expect(within(activities).getByText(/Cada desafio tem uma questão/)).toBeVisible();
  fireEvent.click(within(activities).getAllByRole("link", { name: "Iniciar" })[0]!);
  expect(
    await screen.findByRole("heading", { name: "Detetive de Bugs · Enunciados · 1", level: 2 }),
  ).toBeVisible();
  expect(screen.getByRole("button", { name: "Preciso de uma dica" })).toBeVisible();
  expect(screen.getByRole("heading", { name: "Conte com o Olimpio" })).toBeVisible();
  fireEvent.click(screen.getAllByRole("radio")[0]!);
  fireEvent.click(screen.getByRole("button", { name: "Verificar resposta" }));
  expect(await screen.findByText(/Boa descoberta! \+25 pontos/)).toBeVisible();

  const nav = screen.getByRole("navigation", { name: "Navegação principal" });
  fireEvent.click(within(nav).getByRole("link", { name: "Início" }));
  const progress = await screen.findByRole("region", { name: "Seu progresso nesta sessão" });
  const nextMission = within(progress).getByRole("link", {
    name: "Próximo desafio · Complete o Código · Enunciados · 2",
  });
  expect(nextMission).toHaveAttribute("href", "/missoes/MISS-C1-02");
  expect(screen.getByRole("link", { name: "Começar pela trilha" })).toHaveAttribute(
    "href",
    "/trilha",
  );
  expect(screen.queryByText("Modo demonstração")).not.toBeInTheDocument();

  fireEvent.click(nextMission);
  expect(
    await screen.findByRole("heading", { name: "Complete o Código · Enunciados · 2", level: 2 }),
  ).toBeVisible();
  fireEvent.click(screen.getByRole("radio", { name: /x % 3 == 0 and x % 5 != 0/ }));
  fireEvent.click(screen.getByRole("button", { name: "Verificar resposta" }));
  const success = await screen.findByRole("status");
  fireEvent.click(within(success).getByRole("link", { name: "Ver meu progresso" }));
  const finished = await screen.findByRole("row", { name: /Interpretação de enunciados/ });
  expect(within(finished).getByText("50 de 50 pontos")).toBeVisible();
  expect(within(finished).getByRole("progressbar")).toHaveAttribute("value", "50");
  expect(within(finished).getByRole("progressbar")).toHaveAttribute("max", "50");
  expect(within(finished).getByText("Diagnóstico · sem resposta")).toBeVisible();
  expect(within(finished).getByText("50 pontos no conceito")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Reiniciar sessão" }));
  const dialog = screen.getByRole("dialog", { name: "Começar de novo?" });
  fireEvent.click(within(dialog).getByRole("button", { name: "Reiniciar sessão" }));
  expect(await screen.findByRole("link", { name: "Começar pela trilha" })).toBeVisible();
  expect(
    screen.queryByRole("region", { name: "Seu progresso nesta sessão" }),
  ).not.toBeInTheDocument();
});

it("shows the OBI guide and links to official rules, preparation and participation", async () => {
  const router = getRouter(createMemoryHistory({ initialEntries: ["/"] }));
  render(<RouterProvider router={router} />);

  const guide = await screen.findByRole("region", {
    name: "Como funciona a OBI para quem programa?",
  });
  expect(screen.queryByRole("link", { name: "Saiba como funciona a OBI" })).not.toBeInTheDocument();
  const project = screen.getByRole("region", { name: "Onde o OBI Tutor entra?" });
  expect(project).toBeVisible();
  expect(project.compareDocumentPosition(guide)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  expect(within(guide).getByRole("link", { name: /^Regulamento da OBI/ })).toHaveAttribute(
    "href",
    "https://olimpiada.ic.unicamp.br/info/regulamento/",
  );
  expect(
    within(guide).getByRole("link", { name: /^Pratique com provas anteriores/ }),
  ).toHaveAttribute("href", "https://olimpiada.ic.unicamp.br/pratique/");
  expect(within(guide).getByRole("link", { name: /^Como participar/ })).toHaveAttribute(
    "href",
    "https://olimpiada.ic.unicamp.br/info/como_participar_aluno/",
  );
});

it("guides the warmup with a hint and distinct feedback without starting a scored session", async () => {
  const router = getRouter(createMemoryHistory({ initialEntries: ["/"] }));
  render(<RouterProvider router={router} />);

  const options = await screen.findByRole("group", { name: "Qual número este código imprime?" });
  expect(screen.getByText("Vamos conferir juntos os pontos de três rodadas.")).toBeVisible();
  const reply = screen.getByRole("status");
  expect(reply).toBeEmptyDOMElement();

  fireEvent.click(screen.getByRole("button", { name: "Pedir uma pista" }));
  expect(within(reply).getByText("Olimpio")).toBeVisible();
  expect(reply).toHaveTextContent("Comece com total igual a 0");
  const feedback = [
    ["12", "12 é o último valor da lista"],
    ["13", "Ainda falta a última volta"],
    ["25", "O total começa em 0 e passa por 5, 13 e 25"],
  ] as const;
  for (const [value, message] of feedback) {
    const option = within(options).getByRole("button", { name: value });
    fireEvent.click(option);
    expect(reply).toHaveTextContent(message);
    const close = screen.getByRole("button", { name: "Fechar resposta do Olimpio" });
    fireEvent.click(close);
    expect(reply).toBeEmptyDOMElement();
    expect(close).not.toBeInTheDocument();
    expect(option).toHaveAttribute("aria-pressed", "true");
    expect(option).toHaveFocus();
    fireEvent.click(option);
    expect(reply).toHaveTextContent(message);
  }
  expect(screen.getByRole("link", { name: "Começar pela trilha" })).toBeVisible();
});

it("shows diagnostic feedback only after all answers are submitted", async () => {
  const router = getRouter(createMemoryHistory({ initialEntries: ["/diagnostico"] }));
  render(<RouterProvider router={router} />);

  fireEvent.click(await screen.findByRole("button", { name: "Iniciar diagnóstico" }));
  for (let index = 0; index < 10; index++) {
    await screen.findByText(`Questão ${index + 1} de 10`);
    expect(screen.queryByText("Revisar resposta")).not.toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("radio")[0]!);
    fireEvent.click(
      screen.getByRole("button", { name: index === 9 ? "Ver meu resultado" : "Próxima questão" }),
    );
  }

  const profile = await screen.findByRole("region", { name: "Seu nível por conceito" });
  const [reading, inputOutput] = within(profile).getAllByRole("listitem");
  expect(within(profile).getAllByRole("listitem")).toHaveLength(10);
  expect(reading).toHaveTextContent("Acerto no diagnóstico");
  expect(reading).toHaveTextContent("+30 pontos");
  expect(reading).toHaveTextContent("Inicial");
  expect(inputOutput).toHaveTextContent("Vale reforçar");
  expect(inputOutput).toHaveTextContent("Inicial");
  const review = within(inputOutput!).getByText("Revisar resposta");
  const feedback = within(inputOutput!).getByText(/input\(\) devolve texto/);
  expect(feedback).not.toBeVisible();
  fireEvent.click(review);
  expect(feedback).toBeVisible();
  expect(within(inputOutput!).getByText("Resposta correta")).toBeVisible();

  fireEvent.click(screen.getByRole("link", { name: "Conversar com o Olimpio" }));
  const chat = await screen.findByRole("log");
  expect(within(chat).getByText(/Sou o Olimpio.*questões no diagnóstico/)).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Por onde começo a revisar?" }));
  expect(
    await within(chat).findByText(/Podemos começar revisando entradas, saídas/i),
  ).toBeVisible();

  const nav = screen.getByRole("navigation", { name: "Navegação principal" });
  fireEvent.click(within(nav).getByRole("link", { name: "Pergunte ao tutor" }));
  await screen.findByText(/Sou o Olimpio.*provas de programação/);
  expect(screen.queryByText("Por onde começo a revisar?")).not.toBeInTheDocument();
  fireEvent.click(within(nav).getByRole("link", { name: "Início" }));
  expect(await screen.findByRole("link", { name: "Começar pela trilha" })).toBeVisible();
});

it("groups missions by difficulty and suggests the next unfinished mission in order", async () => {
  const router = getRouter(createMemoryHistory({ initialEntries: ["/trilha"] }));
  render(<RouterProvider router={router} />);

  const heading = await screen.findByRole("heading", { name: "Casos-limite e validação" });
  fireEvent.click(
    within(heading.closest("article")!).getByRole("button", { name: "Ver desafios" }),
  );
  const dialog = screen.getByRole("dialog", { name: "Casos-limite e validação" });
  const medium = within(dialog).getByRole("region", { name: "Dificuldade Médio" });
  const hard = within(dialog).getByRole("region", { name: "Dificuldade Difícil" });
  const mediumMissions = within(medium).getAllByRole("link", { name: "Iniciar" });
  expect(mediumMissions.map((link) => link.getAttribute("href"))).toEqual([
    "/missoes/MISS-C9-01",
    "/missoes/MISS-C9-03",
  ]);
  expect(within(hard).getByRole("link", { name: "Iniciar" })).toHaveAttribute(
    "href",
    "/missoes/MISS-C9-02",
  );

  fireEvent.click(mediumMissions[0]!);
  fireEvent.click(
    await screen.findByRole("radio", { name: /nenhum elemento da lista é maior que 0/ }),
  );
  fireEvent.click(screen.getByRole("button", { name: "Verificar resposta" }));
  expect(await screen.findByRole("link", { name: "Próxima missão" })).toHaveAttribute(
    "href",
    "/missoes/MISS-C9-03",
  );
});

it("redirects the old diagnostic URL into the single diagnostic flow", async () => {
  const router = getRouter(createMemoryHistory({ initialEntries: ["/missoes/diag-1"] }));
  render(<RouterProvider router={router} />);
  expect(await screen.findByRole("button", { name: "Iniciar diagnóstico" })).toBeVisible();
  expect(router.state.location.pathname).toBe("/diagnostico");
});

it("updates the feedback after choosing another wrong option and offers another mission", async () => {
  const router = getRouter(createMemoryHistory({ initialEntries: ["/missoes/MISS-C4-02"] }));
  render(<RouterProvider router={router} />);

  fireEvent.click(await screen.findByRole("radio", { name: /a < b \+ c or/ }));
  fireEvent.click(screen.getByRole("button", { name: "Verificar resposta" }));
  expect(await screen.findByText(/mesmo quando um lado falha/)).toBeVisible();

  fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
  fireEvent.click(screen.getByRole("radio", { name: /a <= b \+ c and/ }));
  fireEvent.click(screen.getByRole("button", { name: "Verificar resposta" }));
  expect(
    await screen.findByText(/A regra do enunciado permite que os dois valores sejam iguais/),
  ).toBeVisible();
  expect(screen.getByRole("link", { name: "Tentar outra missão" })).toBeVisible();

  fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
  fireEvent.click(screen.getByRole("radio", { name: /a < b \+ c and/ }));
  fireEvent.click(screen.getByRole("button", { name: "Verificar resposta" }));
  expect(await screen.findByText(/Boa descoberta! \+10 pontos/)).toBeVisible();
});

it("keeps mission help in the scoring session and lets the student end it", async () => {
  const router = getRouter(createMemoryHistory({ initialEntries: ["/missoes/MISS-C4-01"] }));
  render(<RouterProvider router={router} />);
  fireEvent.click(await screen.findByRole("button", { name: "Preciso de uma dica" }));
  expect(await screen.findByRole("heading", { name: "Uma pista para você" })).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Quero fazer uma pausa" }));
  fireEvent.click(screen.getByRole("button", { name: "Pausar atividade" }));
  expect(screen.getByRole("heading", { name: "Um respiro também faz parte." })).toBeVisible();
  const nav = screen.getByRole("navigation", { name: "Navegação principal" });
  fireEvent.click(within(nav).getByRole("link", { name: "Início" }));
  const resume = await screen.findByRole("link", { name: "Continuar de onde parei" });
  expect(resume).toHaveAttribute("href", "/missoes/MISS-C4-01");
  fireEvent.click(resume);
  await screen.findByRole("button", { name: "Preciso de uma dica" });
  fireEvent.click(screen.getAllByRole("radio")[0]!);
  fireEvent.click(screen.getByRole("button", { name: "Verificar resposta" }));
  expect(await screen.findByText(/Boa descoberta! \+15 pontos/)).toBeVisible();
  expect(screen.getByText(/passou de 0 para 15 pontos/)).toBeVisible();
  expect(screen.getByText(/Você ganhou 15 pontos por acertar após usar ajuda/)).toBeVisible();
  fireEvent.click(screen.getByRole("link", { name: "Conversar com o Olimpio" }));
  const chat = await screen.findByRole("log");
  expect(within(chat).getByText(/Detetive de Bugs.*Condicionais.*Em que parte/)).toBeVisible();
  const input = await screen.findByRole("textbox", { name: "Sua pergunta" });
  fireEvent.change(input, { target: { value: "Pode mostrar um exemplo menor?" } });
  fireEvent.click(screen.getByRole("button", { name: "Enviar pergunta" }));
  expect(await screen.findByText(/idade >= 16/)).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: /^Encerrar sessão$/ }));
  const dialog = screen.getByRole("dialog");
  fireEvent.click(within(dialog).getByRole("button", { name: "Encerrar sessão" }));
  expect(await screen.findByRole("heading", { name: "Sessão encerrada" })).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Iniciar nova sessão" }));
  expect(await screen.findByRole("link", { name: "Começar pela trilha" })).toBeVisible();
});

it("links to the current mission's tutor conversation after each wrong answer", async () => {
  const router = getRouter(createMemoryHistory({ initialEntries: ["/missoes/MISS-C4-02"] }));
  render(<RouterProvider router={router} />);

  const submitWrongAnswer = async (name: RegExp) => {
    fireEvent.click(await screen.findByRole("radio", { name }));
    fireEvent.click(screen.getByRole("button", { name: "Verificar resposta" }));
    const feedback = await screen.findByRole("status");
    const retry = within(feedback).getByRole("button", { name: "Tentar novamente" });
    const tutor = within(feedback).getByRole("link", { name: "Pergunte ao tutor" });
    expect(tutor).toHaveAttribute("href", "/tutor?contexto=MISS-C4-02");
    return { retry, tutor };
  };

  const first = await submitWrongAnswer(/a < b \+ c or/);
  fireEvent.click(first.retry);
  const second = await submitWrongAnswer(/a <= b \+ c and/);
  fireEvent.click(second.tutor);
  const chat = await screen.findByRole("log");
  expect(within(chat).getByText(/Complete o Código.*Condicionais.*Em que parte/)).toBeVisible();
});

it("offers a different mission when the student asks to switch activities", async () => {
  const router = getRouter(createMemoryHistory({ initialEntries: ["/missoes/MISS-C1-01"] }));
  render(<RouterProvider router={router} />);

  const answer = await screen.findByRole("radio", { name: /O código cobrou R\$ 4/ });
  fireEvent.click(answer);
  fireEvent.click(screen.getByRole("button", { name: "Verificar resposta" }));
  expect(await screen.findByText(/Boa descoberta! \+25 pontos/)).toBeVisible();
  fireEvent.click(screen.getByRole("link", { name: "Conversar com o Olimpio" }));
  fireEvent.change(await screen.findByRole("textbox", { name: "Sua pergunta" }), {
    target: { value: "Estou entediado." },
  });
  fireEvent.click(screen.getByRole("button", { name: "Enviar pergunta" }));

  const outraMissao = await screen.findByRole("link", { name: "Tentar outra missão" });
  expect(outraMissao).toHaveAttribute("href", "/missoes/MISS-C1-02");
  expect(screen.getByRole("link", { name: "Explorar a trilha" })).toHaveAttribute(
    "href",
    "/trilha",
  );
  expect(screen.getByRole("link", { name: "Pausar e voltar ao início" })).toHaveAttribute(
    "href",
    "/",
  );
  expect(router.state.location.pathname).toBe("/tutor");

  fireEvent.click(outraMissao);
  expect(
    await screen.findByRole("heading", { name: "Complete o Código · Enunciados · 2" }),
  ).toBeVisible();
  const nav = screen.getByRole("navigation", { name: "Navegação principal" });
  fireEvent.click(within(nav).getByRole("link", { name: "Meu progresso" }));
  const c1 = await screen.findByRole("row", { name: /Interpretação de enunciados/ });
  expect(within(c1).getByText("25 pontos no conceito")).toBeVisible();
});

it("shows the message immediately and queues the shortcuts while a reply is pending", async () => {
  const realFetch = globalThis.fetch;
  let finishFirstReply = () => {};
  const firstReply = new Promise<void>((resolve) => {
    finishFirstReply = resolve;
  });
  const questions: string[] = [];
  const intercepted = vi.spyOn(globalThis, "fetch").mockImplementation(async (url, options) => {
    const payload = JSON.parse(String(options?.body ?? "{}"));
    if (payload.action === "chat") {
      questions.push(payload.text);
      if (questions.length === 1) await firstReply;
    }
    return realFetch(url, options);
  });

  try {
    const router = getRouter(createMemoryHistory({ initialEntries: ["/tutor"] }));
    render(<RouterProvider router={router} />);

    const input = await screen.findByRole("textbox", { name: "Sua pergunta" });
    const log = screen.getByRole("log");
    fireEvent.change(input, { target: { value: "Como funciona um for?" } });
    fireEvent.click(screen.getByRole("button", { name: "Enviar pergunta" }));
    expect(within(log).getByText("Como funciona um for?")).toBeVisible();
    expect(within(log).getByText("Aguardando resposta…")).toBeVisible();
    expect(input).toHaveValue("");

    const example = screen.getByRole("button", { name: "Ver exemplo" });
    const rephrase = screen.getByRole("button", { name: "Explicar de outro jeito" });
    expect(example).toBeEnabled();
    expect(rephrase).toBeEnabled();
    fireEvent.click(example);
    fireEvent.click(rephrase);
    expect(within(log).getAllByText("Aguardando resposta…")).toHaveLength(3);
    expect(within(log).getByText("Pode explicar de outro jeito?")).toBeVisible();

    await waitFor(() => expect(questions).toHaveLength(1));
    finishFirstReply();
    await waitFor(() => expect(within(log).queryByText("Aguardando resposta…")).toBeNull());
    expect(questions).toEqual([
      "Como funciona um for?",
      "Pode mostrar um exemplo menor do conceito?",
      "Pode explicar de outro jeito?",
    ]);
    expect(within(log).getAllByText(/range\(2\)/)).toHaveLength(2);

    fireEvent.change(input, { target: { value: "Obrigado!" } });
    fireEvent.click(screen.getByRole("button", { name: "Enviar pergunta" }));
    expect(await within(log).findByText("De nada!")).toBeVisible();
  } finally {
    finishFirstReply();
    intercepted.mockRestore();
  }
});

import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, BookOpen, Send, Sparkles } from "lucide-react";
import tutorIllustration from "@/assets/obi-learning-red.webp";
import { PageHeading, TutorIcon } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import {
  tutorName,
  useLearning,
  type Message,
  type ReportReason,
} from "@/components/learning-context";
import { pageMeta } from "@/lib/page-meta";

export const Route = createFileRoute("/tutor")({
  validateSearch: (search): { contexto?: string } =>
    typeof search["contexto"] === "string" ? { contexto: search["contexto"] } : {},
  head: () =>
    pageMeta(
      "Pergunte ao tutor",
      "Converse com o tutor sobre condicionais, laços, listas e raciocínio em Python.",
    ),
  component: Tutor,
});
const suggestions = [
  "Como funciona uma estrutura if?",
  "Qual a diferença entre for e while?",
  "Você pode me explicar listas em Python?",
  "Como identificar erros no meu código?",
  "Pode mostrar um exemplo mais simples?",
];
const diagnosticSuggestions = ["O que meu diagnóstico mostrou?", "Por onde começo a revisar?"];
const missionSuggestions = [
  "Pode me dar uma pista para este desafio?",
  "Pode explicar o enunciado?",
];
const welcome = `Oi! Sou o ${tutorName}, seu tutor para a OBI. Posso ajudar você a praticar Python e se preparar para as provas de programação. Me conte o que você quer aprender ou em que parte travou. Podemos começar com um exemplo pequeno e pensar juntos no próximo passo.`;
const emptyConversation: Message[] = [];
const reportReasons: Record<ReportReason, string> = {
  conteudo: "Conteúdo inadequado ou preocupante",
  incorreto: "Informação incorreta",
  tecnico: "Problema técnico",
  outro: "Outro problema",
};
const reportDescriptionLimit = 500;

function Tutor() {
  const { contexto } = Route.useSearch();
  const { state, catalog } = useLearning();
  const mission = catalog.trainingMissions.find((m) => m.id === contexto);
  const diagnostic =
    contexto === "diagnostico" &&
    catalog.diagnosticQuestions.every((q) => state.diagnosticAnswers[q.id] !== undefined);
  const context = mission?.id ?? (diagnostic ? "diagnostico" : "geral");
  let greeting = welcome;
  if (mission) {
    greeting = `Oi! Sou o ${tutorName}, seu tutor para a OBI. Você veio do desafio “${mission.title}”. Em que parte você ficou com dúvida?`;
  } else if (diagnostic) {
    const questions = catalog.diagnosticQuestions;
    const correct = questions.filter((q) => state.diagnosticAnswers[q.id]).length;
    greeting = `Oi! Sou o ${tutorName}, seu tutor para a OBI. Você acertou ${correct} de ${questions.length} questões no diagnóstico. Ficou com dúvida em alguma questão? Podemos conversar sobre ela ou decidir por onde começar a revisar.`;
  }
  return (
    <TutorChat
      key={context}
      context={context}
      greeting={greeting}
      prompts={mission ? missionSuggestions : diagnostic ? diagnosticSuggestions : suggestions}
    />
  );
}

function TutorChat({
  context,
  greeting,
  prompts,
}: {
  context: string;
  greeting: string;
  prompts: string[];
}) {
  const { conversations, send, busy, end, state, report } = useLearning();
  const messages = conversations[context] ?? emptyConversation;
  const opening: Message = { role: "tutor", text: greeting, quiet: context !== "geral" };
  const [text, setText] = useState("");
  const [reportReason, setReportReason] = useState<ReportReason>("conteudo");
  const [reportDescription, setReportDescription] = useState("");
  const [reporting, setReporting] = useState(false);
  const [reportId, setReportId] = useState<string>();
  const [reportError, setReportError] = useState<string>();
  const history = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = history.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [messages]);
  const waiting = messages.some((message) => message.pendingId !== undefined);
  const latestReply =
    messages
      .filter(
        (message) =>
          message.role === "tutor" &&
          message.pendingId === undefined &&
          (!waiting || !message.quiet),
      )
      .at(-1) ?? opening;
  const submit = () => {
    if (send(text, context)) setText("");
  };
  const submitReport = async () => {
    const description = reportDescription.trim();
    if (reporting || (reportReason === "outro" && !description)) return;
    setReporting(true);
    setReportId(undefined);
    setReportError(undefined);
    const result = await report(context, reportReason, description);
    setReportId(result?.reportId);
    setReportError(result?.error);
    if (result?.reportId) setReportDescription("");
    setReporting(false);
  };
  return (
    <>
      <PageHeading
        eyebrow="PENSE JUNTO. DESCUBRA NO SEU RITMO."
        title="Toda boa ideia começa com uma pergunta."
        description="Pratique para a OBI. Tire dúvidas e explore exemplos em Python."
      />
      <div className="chat-layout">
        <section className="chat-main">
          <header className="chat-header">
            <TutorIcon />
            <div>
              <h3>{tutorName}</h3>
              <p>Seu tutor para a OBI</p>
            </div>
          </header>
          <p className="chat-ai-notice" id="chat-ai-notice">
            <strong>Olimpio usa inteligência artificial.</strong> As respostas podem conter erros.
            Use o chat para estudar Python e a OBI. Evite enviar dados pessoais.
          </p>
          <div
            className="messages"
            ref={history}
            role="log"
            aria-live="polite"
            aria-label="Histórico da conversa"
          >
            {[opening, ...messages].map((m, i) => (
              <div className={`message ${m.role}`} key={i}>
                {m.role === "tutor" && <TutorIcon />}
                <div className="message-body">
                  <small>{m.role === "tutor" ? tutorName : "Você"}</small>
                  <p role={m.pendingId !== undefined ? "status" : undefined}>{m.text}</p>
                </div>
              </div>
            ))}
          </div>
          {latestReply && !latestReply.quiet && (
            <div className="chat-context-actions" role="group" aria-label="Opções do tutor">
              {latestReply.offerEnd ? (
                <>
                  <Button disabled={busy} variant="outline" onClick={() => void end()}>
                    Encerrar sessão
                  </Button>
                  <Button variant="ghost" asChild>
                    <Link to="/">Pausar e voltar ao início</Link>
                  </Button>
                </>
              ) : latestReply.offerChange ? (
                <>
                  {latestReply.missionId && (
                    <Button variant="outline" size="sm" asChild>
                      <Link to="/missoes/$id" params={{ id: latestReply.missionId }}>
                        Tentar outra missão
                        <ArrowRight />
                      </Link>
                    </Button>
                  )}
                  <Button variant="outline" size="sm" asChild>
                    <Link to="/trilha">Explorar a trilha</Link>
                  </Button>
                  <Button variant="ghost" size="sm" asChild>
                    <Link to="/">Pausar e voltar ao início</Link>
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => send("Pode mostrar um exemplo menor do conceito?", context)}
                  >
                    Ver exemplo
                  </Button>
                  <Button variant="outline" size="sm" asChild>
                    <Link
                      to="/missoes/$id"
                      params={{ id: latestReply.missionId ?? state.recommendation.missionId }}
                    >
                      Resolver exercício
                      <ArrowRight />
                    </Link>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => send("Pode explicar de outro jeito?", context)}
                  >
                    Explicar de outro jeito
                  </Button>
                </>
              )}
            </div>
          )}
          <form
            className="chat-form"
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <textarea
              aria-label="Sua pergunta"
              aria-describedby="chat-ai-notice"
              placeholder="O que você gostaria de entender melhor?"
              maxLength={2000}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  submit();
                }
              }}
            />
            <Button type="submit" size="icon" disabled={!text.trim()} aria-label="Enviar pergunta">
              <Send />
            </Button>
          </form>
          <details className="chat-report">
            <summary>Reportar problema</summary>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void submitReport();
              }}
            >
              <p>A equipe do OBI Tutor receberá o motivo, a atividade e a sua descrição.</p>
              <label>
                Motivo do reporte
                <select
                  value={reportReason}
                  disabled={reporting}
                  onChange={(event) => setReportReason(event.target.value as ReportReason)}
                >
                  {Object.entries(reportReasons).map(([reason, label]) => (
                    <option key={reason} value={reason}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="chat-report-description">
                O que aconteceu? {reportReason === "outro" ? "(obrigatório)" : "(opcional)"}
                <textarea
                  value={reportDescription}
                  onChange={(event) => setReportDescription(event.target.value)}
                  maxLength={reportDescriptionLimit}
                  required={reportReason === "outro"}
                  disabled={reporting}
                  rows={3}
                  aria-describedby={
                    reportError ? "report-description-help report-error" : "report-description-help"
                  }
                  aria-invalid={!!reportError}
                  placeholder="Exemplo: o botão Enviar pergunta não respondeu."
                />
              </label>
              <p id="report-description-help">
                Até {reportDescriptionLimit} caracteres. Evite incluir nomes, contatos, senhas ou
                copiar a conversa.
              </p>
              {reportError && (
                <p id="report-error" role="alert">
                  {reportError}
                </p>
              )}
              <Button
                type="submit"
                variant="outline"
                size="sm"
                disabled={reporting || (reportReason === "outro" && !reportDescription.trim())}
              >
                {reporting ? "Enviando…" : "Enviar reporte"}
              </Button>
              {reportId && <p role="status">Reporte recebido. Protocolo {reportId}.</p>}
            </form>
          </details>
        </section>
        <aside className="chat-suggestions">
          <h3>
            <Sparkles size={15} className="inline mr-2 text-primary" />
            Por onde começar?
          </h3>
          {prompts.map((s) => (
            <Button variant="outline" key={s} onClick={() => send(s, context)}>
              <BookOpen />
              {s}
            </Button>
          ))}
          <p>
            Você pode pedir uma ajuda direta ou escolher uma abordagem diferente. A decisão de como
            aprender continua sendo sua.
          </p>
          <img
            className="chat-tutor-illustration"
            src={tutorIllustration}
            alt="Olimpio, o robô tutor, ao lado de um notebook com código"
            width={720}
            height={540}
            loading="lazy"
          />
        </aside>
      </div>
    </>
  );
}

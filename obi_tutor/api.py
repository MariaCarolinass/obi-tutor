import argparse
import json
import logging
import secrets
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Lock
from time import monotonic
from urllib.parse import urlsplit

from obi_tutor.dominio import Dominio
from obi_tutor.moderacao import contem_dados_no_reporte
from obi_tutor.sessao import Sessao


PASTA_FRONTEND = Path(__file__).resolve().parent.parent / "frontend" / "dist"
MOTIVOS_REPORTE = {"conteudo", "incorreto", "tecnico", "outro"}
LIMITE_DESCRICAO_REPORTE = 500
LOGGER = logging.getLogger(__name__)


class ServidorTutor(ThreadingHTTPServer):
    def __init__(self, endereco, pasta_frontend=PASTA_FRONTEND):
        self.dominio = Dominio()
        self.catalogo = self.dominio.catalogo_publico()
        self.sessoes = {}
        self.lock = Lock()
        super().__init__(endereco, partial(Handler, directory=pasta_frontend))

    def nova_sessao(self):
        with self.lock:
            agora = monotonic()
            self.sessoes = {
                id_: (sessao, ultimo_acesso)
                for id_, (sessao, ultimo_acesso) in self.sessoes.items()
                if agora - ultimo_acesso < 7200
            }
            if len(self.sessoes) >= 256:
                return None, None
            id_ = secrets.token_urlsafe(32)
            sessao = Sessao(id_, self.dominio)
            self.sessoes[id_] = (sessao, agora)
            return id_, sessao

    def buscar_sessao(self, id_):
        with self.lock:
            sessao, ultimo_acesso = self.sessoes.get(id_, (None, 0))
            agora = monotonic()
            if sessao is None or agora - ultimo_acesso >= 7200:
                self.sessoes.pop(id_, None)
                return None
            self.sessoes[id_] = (sessao, agora)
            return sessao


class Handler(SimpleHTTPRequestHandler):
    def _json(self, status, dados):
        corpo = json.dumps(dados, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(corpo)))
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(corpo)

    def _ler_json(self):
        tamanho = int(self.headers.get("Content-Length", 0))
        if not 0 < tamanho <= 24576:
            raise ValueError("Tamanho da solicitação inválido.")
        dados = json.loads(self.rfile.read(tamanho))
        if not isinstance(dados, dict):
            raise ValueError("A solicitação deve ser um objeto JSON.")
        return dados

    def _frontend(self, metodo):
        caminho = urlsplit(self.path).path
        if caminho == "/api" or caminho.startswith("/api/"):
            self._json(404, {"error": "Rota inexistente."})
            return
        if caminho in {"/", "/diagnostico", "/trilha", "/tutor", "/progresso", "/missoes", "/missoes/"} or caminho.startswith("/missoes/"):
            if not (Path(self.directory) / "index.html").is_file():
                self.send_error(503, "Execute o Vite ou gere frontend/dist.")
                return
            self.path = "/index.html"
        arquivo = Path(self.translate_path(self.path)).resolve()
        if not arquivo.is_relative_to(Path(self.directory).resolve()) or not arquivo.is_file():
            self.send_error(404)
            return
        metodo()

    def do_GET(self):
        self._frontend(super().do_GET)

    def do_HEAD(self):
        self._frontend(super().do_HEAD)

    def do_DELETE(self):
        if self.path != "/api/session":
            self._json(404, {"error": "Rota inexistente."})
            return
        id_ = self.headers.get("X-Study-Session")
        with self.server.lock:
            self.server.sessoes.pop(id_, None)
        self._json(200, {})

    def do_POST(self):
        if self.path == "/api/session":
            id_, sessao = self.server.nova_sessao()
            if sessao is None:
                self._json(503, {"error": "O tutor atingiu o limite de sessões ativas."})
                return
            self._json(201, {"id": id_, "catalog": self.server.catalogo, "state": sessao.estado()})
            return
        if self.path != "/api/session/action":
            self._json(404, {"error": "Rota inexistente."})
            return

        sessao = self.server.buscar_sessao(self.headers.get("X-Study-Session"))
        if sessao is None:
            self._json(410, {"error": "A sessão expirou. Recarregue a página para começar outra."})
            return
        try:
            dados = self._ler_json()
            pedido = dados.get("requestId")
            if type(pedido) is not int or pedido < 1:
                raise ValueError("Identificador da solicitação inválido.")
            with sessao.lock:
                anterior = sessao.ultimo_pedido
                if anterior and pedido == anterior[0]:
                    if dados != anterior[1]:
                        raise ValueError("Identificador já utilizado.")
                    resposta = anterior[2]
                elif anterior and pedido < anterior[0]:
                    raise ValueError("Solicitação anterior à última ação registrada.")
                else:
                    resultado = self._agir(sessao, dados)
                    resposta = {"state": sessao.estado(), "result": resultado}
                    sessao.ultimo_pedido = (pedido, dados, resposta)
        except (ValueError, KeyError, TypeError) as exc:
            mensagem = str(exc) if type(exc) is ValueError else "Dados da solicitação inválidos."
            self._json(400, {"error": mensagem})
            return
        self._json(200, resposta)

    def _agir(self, sessao, dados):
        dominio = sessao.dominio
        acao = dados.get("action")
        if acao == "chat":
            texto = dados.get("text")
            if not isinstance(texto, str) or not 0 < len(texto.strip()) <= 2000:
                raise ValueError("Digite uma pergunta de até 2000 caracteres.")
            contexto = dados.get("context", "geral")
            if not isinstance(contexto, str):
                raise ValueError("Contexto de conversa inválido.")
            resultado = sessao.conversar(texto.strip(), contexto, dados.get("questionId"))
            if origem := resultado.get("moderation"):
                LOGGER.warning("Moderacao do chat | origem=%s | contexto=%s", origem, contexto)
            return resultado

        if acao == "report":
            contexto = dados.get("context")
            motivo = dados.get("reason")
            if not isinstance(contexto, str):
                raise ValueError("Contexto de conversa inválido.")
            questao = dominio.questoes.get(contexto)
            if contexto not in {"geral", "diagnostico"} and (
                not questao or questao["tipo"] == "diagnostico"
            ):
                raise ValueError("Contexto de conversa desconhecido.")
            if not isinstance(motivo, str) or motivo not in MOTIVOS_REPORTE:
                raise ValueError("Motivo de reporte inválido.")
            if dados.keys() - {"action", "context", "reason", "description", "requestId"}:
                raise ValueError("Campos do reporte inválidos.")
            descricao = dados.get("description", "")
            if not isinstance(descricao, str) or len(descricao) > LIMITE_DESCRICAO_REPORTE:
                raise ValueError("A descrição deve ter até 500 caracteres.")
            descricao = " ".join(descricao.split())
            descricao = "".join(caractere for caractere in descricao if caractere.isprintable())
            if motivo == "outro" and not descricao:
                raise ValueError("Descreva o que aconteceu para enviar a opção Outro problema.")
            if contem_dados_no_reporte(descricao):
                raise ValueError("Retire dados pessoais ou credenciais da descrição e tente novamente.")
            protocolo = secrets.token_hex(8)
            registro = f"Reporte do chat | protocolo={protocolo} | contexto={contexto} | motivo={motivo}"
            if descricao:
                registro += f" | descricao={json.dumps(descricao, ensure_ascii=False)}"
            LOGGER.warning("%s", registro)
            return {"reportId": protocolo}

        questao = dominio.questoes.get(dados.get("questionId"))
        if questao is None:
            raise ValueError("Atividade desconhecida.")
        if acao == "answer":
            return sessao.responder(questao, dados.get("optionId"))
        if acao == "help":
            return sessao.ajudar(questao, dados.get("kind"))
        raise ValueError("Ação desconhecida.")


def main():
    parser = argparse.ArgumentParser(description="Servidor local do OBI Tutor")
    parser.add_argument("--port", type=int, default=8000)
    args = parser.parse_args()
    with ServidorTutor(("127.0.0.1", args.port)) as servidor:
        print(f"OBI Tutor em http://127.0.0.1:{servidor.server_port}", flush=True)
        try:
            servidor.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()

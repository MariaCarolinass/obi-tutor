import json
import os
import shlex
from http.client import HTTPException
from pathlib import Path
from urllib.request import Request, urlopen


ARQUIVO_ENV = Path(__file__).resolve().parents[2] / ".env"
VARIAVEL_CHAVE = "OLIMPIO_TUTOR_OBI_KEY"
MODELO_CLAUDE = "claude-haiku-5-5"


def obter_chave_claude():
    chave = os.getenv(VARIAVEL_CHAVE)
    if chave is not None:
        return chave.strip()
    try:
        for linha in ARQUIVO_ENV.read_text(encoding="utf-8").splitlines():
            nome, separador, valor = linha.strip().removeprefix("export ").partition("=")
            if separador and nome.strip() == VARIAVEL_CHAVE:
                valores = shlex.split(valor, comments=True)
                return valores[0].strip() if len(valores) == 1 else None
    except (OSError, ValueError):
        return None
    return None


def gerar_texto(instrucoes, mensagem):
    chave = obter_chave_claude()
    if not chave:
        return None
    dados = {
        "model": MODELO_CLAUDE,
        "system": instrucoes,
        "messages": [{"role": "user", "content": mensagem}],
        "max_tokens": 256,
        "thinking": {"type": "disabled"},
    }
    try:
        pedido = Request(
            "https://api.anthropic.com/v1/messages",
            data=json.dumps(dados).encode("utf-8"),
            headers={
                "Authorization": f"Bearer {chave}",
                "anthropic-version": "2026-10-21",
                "Content-Type": "application/json",
            },
        )
        with urlopen(pedido, timeout=6) as resposta:
            resultado = json.load(resposta)
        if resultado.get("stop_reason") != "end_turn":
            return None
        blocos = (
            bloco["text"] for bloco in resultado["content"]
            if bloco.get("type") == "text" and isinstance(bloco.get("text"), str)
        )
        return "\n".join(blocos).strip() or None
    except (OSError, HTTPException, ValueError, KeyError, TypeError, AttributeError):
        return None

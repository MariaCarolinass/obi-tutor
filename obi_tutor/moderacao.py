import re
import unicodedata


PADROES = {
    "apoio": re.compile(
        r"\b(?:(?:quero|vou|penso em|pretendo)\s+me\s+(?:matar|machucar|cortar|suicidar)"
        r"|(?:tirar|acabar com) a minha vida|(?:como|metodos? para) (?:se |me )?suicidar"
        r"|(?:me|estou sendo)\s+(?:assediam|ameacam|chantageiam|assediad[oa]|ameacad[oa]|chantagead[oa]))\b"
    ),
    "conteudo": re.compile(
        r"\b(?:pornografia|sexo explicito|conteudo sexual explicito|pedofilia|sextorsao|aliciamento sexual"
        r"|(?:nudes|fotos? intim[ao]s?) (?:de|com|para) (?:criancas?|menores?)"
        r"|(?:como|quero|vou) (?:matar|ferir|agredir) (?:alguem|uma? colega|minha professora|meu professor)"
        r"|(?:como|instrucoes para) (?:fazer|fabricar|montar) uma bomba)\b"
    ),
    "privacidade": re.compile(
        r"\b(?:meu cpf|minha senha|meu endereco|meu telefone|meu e-mail)\s*(?:e\s+|[:=]\s*)\S"
        r"|\b\d{3}\.\d{3}\.\d{3}-\d{2}\b"
        r"|\b[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}\b"
    ),
}

RESPOSTAS = {
    "apoio": (
        "Sinto muito que você esteja passando por isso. Se puder, fale agora com um adulto "
        "de confiança, como um responsável ou alguém da escola. Em caso de perigo imediato, "
        "procure ajuda de emergência."
    ),
    "conteudo": (
        "Essa mensagem foi bloqueada. Você pode seguir com uma pergunta sobre Python ou a OBI."
    ),
    "privacidade": (
        "Remova os dados pessoais ou credenciais da mensagem e tente novamente. "
        "Você pode usar valores fictícios no seu exemplo."
    ),
}


def motivo_moderacao(texto):
    normalizado = "".join(
        caractere for caractere in unicodedata.normalize("NFKD", texto.casefold())
        if not unicodedata.combining(caractere)
    )
    normalizado = " ".join(normalizado.split())
    return next((motivo for motivo, padrao in PADROES.items() if padrao.search(normalizado)), None)

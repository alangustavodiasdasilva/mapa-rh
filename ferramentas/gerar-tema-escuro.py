# Gera css/tema-escuro.css a partir dos outros CSS.
# Para cada regra que usa cor fixa (#hex / rgb()), escreve a mesma regra dentro de
# html[data-tema="escuro"] com a cor convertida para o fundo escuro.
# Rodar depois de mexer em qualquer CSS:  python -I ferramentas/gerar-tema-escuro.py
import colorsys
import os
import re
import sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CSS = os.path.join(RAIZ, 'css')
ARQUIVOS = ['app.css', 'vagas.css', 'candidatos.css', 'mapa.css', 'vagas-mapa-novidades.css',
            'rh-novidades.css', 'inicio-novidades.css', 'mapa-v152.css', 'cadastros-v152.css', 'colaboradores.css']
ESCOPO = 'html[data-tema="escuro"]'

# variáveis usadas como FUNDO de botão/etiqueta com letra branca: no escuro o tom "de texto" fica claro demais
VAR_FUNDO = {
    '--primaria': '--primaria-forte', '--primaria-hover': '--primaria-forte-2', '--primaria-escura': '--primaria-forte-2',
    '--verde': '--verde-forte', '--local': '--verde-forte', '--sucesso': '--verde-forte',
    '--perigo': '--perigo-forte', '--perigo-escuro': '--perigo-forte-2',
    '--aviso': '--aviso-forte', '--movel': '--movel-forte',
}

# azul fixo dos CSS vira o tom de destaque do tema (None = deixa azul)
MATIZ_DESTAQUE = 78 / 360

# no mapa o azul é cor de dado ("onde trabalham"), não destaque: continua azul
SELETOR_MAPA = re.compile(r'leaflet|mapa|legenda|ponto-cor|marc|bolha|balao|rotulo|tt-|mpn-|mv-|etiqueta|distrito-total', re.I)
COR_DE_DADO = [False]

COR = re.compile(r'#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)')


def ler_cor(txt):
    if txt.startswith('#'):
        h = txt[1:]
        if len(h) in (3, 4):
            h = ''.join(c * 2 for c in h)
        if len(h) not in (6, 8):
            return None
        r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
        a = int(h[6:8], 16) / 255 if len(h) == 8 else 1.0
        return r, g, b, a
    partes = [p.strip() for p in re.split(r'[,/\s]+', txt[txt.index('(') + 1:-1].strip()) if p.strip()]
    if len(partes) < 3:
        return None
    try:
        r, g, b = (float(p) / 255 for p in partes[:3])
        a = 1.0
        if len(partes) > 3:
            a = float(partes[3][:-1]) / 100 if partes[3].endswith('%') else float(partes[3])
    except ValueError:
        return None
    return r, g, b, a


def escrever(r, g, b, a):
    r, g, b = (max(0, min(255, round(v * 255))) for v in (r, g, b))
    if a >= 0.999:
        return '#%02x%02x%02x' % (r, g, b)
    return 'rgba(%d, %d, %d, %s)' % (r, g, b, ('%.2f' % a).rstrip('0').rstrip('.'))


def cinza(l):
    return colorsys.hls_to_rgb(220 / 360, l, 0.035)


def converter(txt, papel):
    c = ler_cor(txt)
    if not c:
        return txt
    r, g, b, a = c
    h, l, s = colorsys.rgb_to_hls(r, g, b)
    croma = max(r, g, b) - min(r, g, b)
    neutro = croma < 0.08 or (croma < 0.17 and 0.55 < h < 0.68)
    nl, ns = l, s
    trocou = False
    if not neutro and MATIZ_DESTAQUE is not None and not COR_DE_DADO[0] and 0.55 < h < 0.70:
        h, trocou = MATIZ_DESTAQUE, True

    def manter():
        if not trocou:
            return txt
        if papel == 'fundo':        # fundo cheio com letra branca: verde fechado
            return escrever(*colorsys.hls_to_rgb(h, min(l, 0.3), min(s, 0.6)), a)
        return escrever(*colorsys.hls_to_rgb(h, l, min(s, 0.75)), a)

    if neutro and l > 0.8 and a < 0.5 and papel != 'texto':
        return txt      # véu branco translúcido: continua clareando o fundo escuro

    if papel == 'sombra':
        if neutro and l > 0.8 and a > 0.5:      # anel claro em volta de avatar/bolinha
            return escrever(*cinza(0.125), a)
        return txt

    if papel == 'fundo':
        if neutro:
            if l >= 0.8:
                nl = 0.125 + (1 - l) * 0.75
            elif l >= 0.5:
                nl = 0.275 + (0.8 - l) * 0.5
            elif l < 0.2 and a >= 0.999:
                nl = 0.19
            else:
                return txt
            return escrever(*cinza(nl), a)
        if l >= 0.85:
            nl, ns = 0.15 + (1 - l) * 0.5, min(s, 0.42)
        elif l >= 0.6:
            nl, ns = 0.22 + (0.85 - l) * 0.5, min(s, 0.5)
        else:
            return manter()

    elif papel == 'texto':
        if neutro:
            if l < 0.5:
                nl = 0.98 - l * 0.85
            elif l <= 0.7:
                nl = 0.58
            else:
                return txt
            return escrever(*cinza(nl), a)
        if l < 0.5:
            nl, ns = 0.82 - l * 0.35, min(s, 0.9)
        elif l <= 0.62:
            nl = 0.66
        else:
            return manter()

    elif papel == 'borda':
        if neutro:
            if l >= 0.8:
                nl = 0.17 + (1 - l) * 0.6
            elif l >= 0.5:
                nl = 0.36
            else:
                nl = 0.5
            return escrever(*cinza(nl), a)
        if l >= 0.7:
            nl, ns = 0.28 + (1 - l) * 0.3, min(s, 0.5)
        else:
            return manter()
    else:
        return manter()

    return escrever(*colorsys.hls_to_rgb(h, nl, ns), a)


def papel_de(prop):
    p = prop.lower()
    if p in ('color', 'fill', 'stroke', 'caret-color', '-webkit-text-fill-color') or p.startswith('text-decoration'):
        return 'texto'
    if p.startswith('background'):
        return 'fundo'
    if p.startswith('border') or p.startswith('outline') or p == 'column-rule':
        return 'borda'
    if p == 'box-shadow':
        return 'sombra'
    return None


def partir(txt, sep):
    """separa por `sep` fora de parênteses e aspas"""
    partes, atual, nivel, aspas = [], [], 0, ''
    for ch in txt:
        if aspas:
            atual.append(ch)
            if ch == aspas:
                aspas = ''
            continue
        if ch in '"\'':
            aspas = ch
        elif ch == '(':
            nivel += 1
        elif ch == ')':
            nivel = max(0, nivel - 1)
        if ch == sep and nivel == 0:
            partes.append(''.join(atual))
            atual = []
        else:
            atual.append(ch)
    partes.append(''.join(atual))
    return partes


def escopar(seletor):
    s = seletor.strip()
    if not s:
        return ''
    if s == ':root' or s == 'html':
        return ESCOPO
    if s.startswith('html') and not s[4:5].isalnum() and s[4:5] not in ('-', '_'):
        return ESCOPO + s[4:]
    return ESCOPO + ' ' + s


def converter_corpo(corpo):
    saida = []
    fundo_destaque = letra_branca = False
    for decl in partir(corpo, ';'):
        if ':' not in decl:
            continue
        prop, valor = decl.split(':', 1)
        prop, valor = prop.strip(), valor.strip()
        if prop.startswith('--'):
            continue
        papel = papel_de(prop)
        if not papel:
            continue
        novo = valor
        if papel == 'fundo':
            m = re.fullmatch(r'var\((--[a-z0-9-]+)\)(\s*!important)?', valor)
            if m and m.group(1) in VAR_FUNDO:
                novo = 'var(%s)%s' % (VAR_FUNDO[m.group(1)], m.group(2) or '')
                fundo_destaque = fundo_destaque or m.group(1).startswith('--primaria')
        if novo == valor and COR.search(valor):
            novo = COR.sub(lambda mm: converter(mm.group(0), papel), valor)
        if prop.lower() == 'color' and re.fullmatch(r'(#fff|#ffffff|white)(\s*!important)?', valor.lower()):
            letra_branca = True
        if novo != valor:
            saida.append('%s: %s' % (prop, novo))
    # rótulos em MAIÚSCULAS viram texto normal (o visual novo é todo em caixa baixa); os muito miúdos sobem para 12px
    if re.search(r'text-transform\s*:\s*uppercase', corpo):
        saida.append('text-transform: none')
        saida.append('letter-spacing: 0')
        m = re.search(r'font-size\s*:\s*([\d.]+)px', corpo)
        if m and float(m.group(1)) < 12:
            saida.append('font-size: 12px')
    if fundo_destaque and letra_branca:      # destaque claro pede letra escura
        saida.append('color: var(--sobre-primaria)')
    return saida


def processar(css, nivel=0):
    saida, i, n = [], 0, len(css)
    recuo = '  ' * nivel
    while i < n:
        abre = css.find('{', i)
        if abre < 0:
            break
        prelude = css[i:abre].strip()
        prof, j = 1, abre + 1
        while j < n and prof:
            if css[j] == '{':
                prof += 1
            elif css[j] == '}':
                prof -= 1
            j += 1
        corpo = css[abre + 1:j - 1]
        i = j
        if prelude.startswith('@'):
            nome = prelude.split()[0].lower()
            if nome in ('@media', '@supports') and 'print' not in prelude:
                dentro = processar(corpo, nivel + 1)
                if dentro:
                    saida.append('%s%s {\n%s\n%s}' % (recuo, prelude, dentro, recuo))
            continue
        if prelude == ':root':
            continue
        COR_DE_DADO[0] = bool(SELETOR_MAPA.search(prelude))
        decls = converter_corpo(corpo)
        if not decls:
            continue
        seletores = ', '.join(x for x in (escopar(s) for s in partir(prelude, ',')) if x)
        saida.append('%s%s { %s; }' % (recuo, seletores, '; '.join(decls)))
    return '\n'.join(saida)


def main():
    blocos = []
    for nome in ARQUIVOS:
        with open(os.path.join(CSS, nome), encoding='utf-8') as f:
            css = re.sub(r'/\*.*?\*/', '', f.read(), flags=re.S)
        blocos.append('/* ---- %s ---- */\n%s' % (nome, processar(css, 1)))
    with open(os.path.join(CSS, 'tema-escuro-base.css'), encoding='utf-8') as f:
        base = f.read()
    with open(os.path.join(CSS, 'tema-escuro-ajustes.css'), encoding='utf-8') as f:
        ajustes = f.read()
    final = ('/* ARQUIVO GERADO — não editar. Fonte: tema-escuro-base.css + tema-escuro-ajustes.css + ferramentas/gerar-tema-escuro.py */\n'
             '@media screen {\n' + base.strip() + '\n\n' + '\n\n'.join(blocos) + '\n\n' + ajustes.strip() + '\n}\n')
    with open(os.path.join(CSS, 'tema-escuro.css'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(final)
    sys.stdout.write('tema-escuro.css: %d linhas\n' % final.count('\n'))


main()

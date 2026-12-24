#!/usr/bin/env python3
"""Monta os toques do SphexPay: moedas, caixa registradora e sininhos.

As fontes (sons/fontes/*.flac) são efeitos em domínio público, CC0 1.0, do pacote @fastmotion/sfx: uso comercial livre,
sem crédito obrigatório. Aqui elas são afinadas, combinadas e niveladas.

Uso: python3 scripts/sons.py   (precisa de numpy, scipy e ffmpeg)
Saída: sons/*.caf (avisos do iPhone), web/sons/*.mp3 (dentro do app) e web/toques-ondas.js (desenho da onda).

Os nomes dos arquivos são os códigos que o banco e o servidor aceitam; o nome que a pessoa vê fica em web/toques.js:
sphex = Pim, moeda = Moeda, gaviao = Giro, cofre = Caixa, cristal = Chuva, black = Pim-pim.
"""
import json, os, subprocess
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, fftconvolve, resample_poly, sosfilt

R = 44100
AQUI = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def filtro(x, tipo, f, ordem=2):
    return sosfilt(butter(ordem, f, tipo, fs=R, output='sos'), x)


def fonte(nome, tom=0.0, de=0.0, ate=None, some=0.03):
    """Lê uma fonte com volume normalizado. `tom` em semitons; `de` e `ate` em segundos, antes de afinar."""
    b = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(AQUI, 'sons', 'fontes', nome + '.flac'), '-ac', '1', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(b, np.float32).astype(float)
    x = x[int(de * R):None if ate is None else int(ate * R)].copy()
    if tom:
        x = resample_poly(x, 1000, int(round(1000 * 2 ** (tom / 12))))
    n = min(len(x), int(some * R))
    x[-n:] *= np.linspace(1, 0, n)
    if de:
        x[:64] *= np.linspace(0, 1, 64)
    return x / abs(x).max()


class Mesa:
    def __init__(s, dur):
        s.x = np.zeros((int(dur * R), 2))

    def poe(s, som, em=0.0, v=1.0, pan=0.0):
        i = int(em * R)
        som = som[:max(0, len(s.x) - i)]
        a = (pan + 1) * np.pi / 4
        s.x[i:i + len(som), 0] += som * v * np.cos(a) * 1.414
        s.x[i:i + len(som), 1] += som * v * np.sin(a) * 1.414


def sala(x, tam=0.55, v=0.10):
    """Um pouco de ambiente, para o som não ficar seco."""
    rng = np.random.default_rng(3)
    n = int(tam * R)
    r = rng.standard_normal((n, 2)) * np.exp(-np.arange(n) / R * 6.9 / tam)[:, None]
    r = filtro(filtro(r.T, 'low', 6500), 'high', 500).T
    r[:int(.006 * R)] = 0
    r /= np.sqrt((r ** 2).sum(0))
    return x + np.stack([fftconvolve(x[:, c], r[:, c])[:len(x)] for c in (0, 1)], 1) * v * 2.2


def fecha(x, alvo=-13.0):
    """Mesmo volume em todos, sem estourar e sem agudo que incomoda."""
    x = filtro(x.T, 'high', 180).T
    x = x * .55 + filtro(x.T, 'low', 7000).T * .45
    n = int(.08 * R)
    x[-n:] *= np.linspace(1, 0, n)[:, None]
    j = int(.25 * R)
    f = np.sqrt(max(np.convolve(x.mean(1) ** 2, np.ones(j) / j, 'valid')))
    x = np.tanh(x * 10 ** (alvo / 20) / f)
    return x * min(1.0, .92 / abs(x).max())


def pim(tom=0.0, metal=.30):
    """O "pim": o toque da moeda no comecinho e o sino limpo por baixo."""
    m = fonte('tone-ding-high', tom)
    t = fonte('money-coin-drop', tom * .5, 0, .16, .12)
    m[:len(t)] += t * metal
    return m


# código: (duração, montagem). Cada montagem devolve as batidas da vibração.
def sphex(m, cheio):
    m.poe(pim(3), 0, 1)
    if not cheio:
        return [(0, 'medio')]
    m.poe(pim(8), .13, .95, .25)
    m.poe(pim(15, .15), .27, .7, -.2)
    m.poe(fonte('shimmer-short-sparkle'), .28, .42)
    return [(0, 'medio'), (.13, 'medio'), (.27, 'forte')]


def moeda(m, cheio):
    m.poe(fonte('money-coin-drop'), 0, 1)
    if not cheio:
        return [(0, 'medio'), (.13, 'leve'), (.22, 'leve')]
    m.poe(fonte('money-coin-drop', 3), .24, .8, -.4)
    m.poe(fonte('money-coin-drop', -2), .43, .8, .4)
    m.poe(pim(3), .74, .85)
    return [(0, 'medio'), (.24, 'medio'), (.43, 'medio'), (.74, 'forte')]


def gaviao(m, cheio):
    if not cheio:
        m.poe(fonte('money-coin-spin', 0, .95), 0, 1)
        return [(0, 'leve'), (.3, 'leve'), (.5, 'leve'), (.75, 'medio')]
    m.poe(fonte('money-coin-spin', 0, .25), 0, 1)
    m.poe(pim(3), 1.5, .95)
    m.poe(pim(10, .1), 1.62, .6, .25)
    return [(0, 'leve'), (.3, 'leve'), (.6, 'leve'), (.9, 'leve'), (1.2, 'leve'), (1.5, 'forte')]


def cofre(m, cheio):
    m.poe(fonte('money-register'), 0, 1)
    if not cheio:
        return [(0, 'leve'), (.08, 'medio'), (.42, 'forte')]
    m.poe(fonte('money-coins-pour'), .46, .75, .1)
    m.poe(pim(3), 1.28, .7)
    return [(0, 'leve'), (.08, 'medio'), (.42, 'forte'), (.7, 'leve'), (.85, 'leve'), (1.28, 'medio')]


def cristal(m, cheio):
    m.poe(fonte('money-coins-pour'), 0, 1)
    if not cheio:
        m.poe(pim(3), .0, .45)
        return [(0, 'medio'), (.2, 'leve'), (.4, 'leve'), (.6, 'leve')]
    m.poe(fonte('money-coins-pour', 3), .45, .8, -.45)
    m.poe(fonte('money-coins-pour', -2), .85, .7, .45)
    for k, t in enumerate((3, 7, 10, 15)):
        m.poe(pim(t, .1), .9 + .11 * k, .5, -.3 + .2 * k)
    return [(0, 'medio'), (.25, 'leve'), (.5, 'leve'), (.9, 'medio'), (1.01, 'medio'), (1.12, 'medio'), (1.23, 'forte')]


def black(m, cheio):
    m.poe(pim(1), 0, .95, -.12)
    m.poe(pim(8), .12, 1, .12)
    if not cheio:
        return [(0, 'medio'), (.12, 'forte')]
    m.poe(pim(1), .42, .9, -.2)
    m.poe(pim(8), .54, .95, .2)
    m.poe(pim(13, .15), .66, .9)
    m.poe(fonte('shimmer-medium-soft'), .68, .4)
    return [(0, 'medio'), (.12, 'forte'), (.42, 'medio'), (.54, 'medio'), (.66, 'forte')]


def placa(m, _):
    m.poe(fonte('sting-bright-long'), 0, 1)
    m.poe(fonte('money-coins-pour'), .55, .4, -.3)
    m.poe(fonte('money-coins-pour', 2), 1.0, .3, .35)
    return [(0, 'leve'), (.2, 'leve'), (.4, 'medio'), (.6, 'forte'), (.8, 'medio'), (1.0, 'leve')]


def recorde(m, _):
    # sobe em escada, a registradora confirma e as moedas caem
    for k, t in enumerate((-4, 0, 3, 8)):
        m.poe(pim(t, .2), .13 * k, .8, -.3 + .2 * k)
    m.poe(fonte('money-register', 0, .07), .52, .85)
    m.poe(pim(15, .1), .56, .7)
    m.poe(fonte('money-coins-pour'), .78, .55, -.35)
    m.poe(fonte('money-coins-pour', 3), 1.15, .45, .35)
    m.poe(fonte('shimmer-medium-soft'), .7, .4)
    return [(0, 'leve'), (.13, 'leve'), (.26, 'medio'), (.39, 'medio'), (.56, 'forte'), (.9, 'leve'), (1.1, 'leve')]


DUR = {'sphex': (.95, 1.5), 'moeda': (.9, 1.7), 'gaviao': (1.2, 2.4), 'cofre': (1.05, 2.2), 'cristal': (1.25, 2.3), 'black': (1.0, 2.0), 'placa': (3.4, 3.4), 'recorde': (2.6, 2.6)}


def grava(nome, x):
    tmp = '/tmp/%s.wav' % nome
    wavfile.write(tmp, R, (np.clip(x, -1, 1) * 32767).astype(np.int16))
    # o recorde só toca com o app aberto: não precisa ir como som de aviso
    for saida, op in ((None if nome == 'recorde' else 'sons/%s.caf' % nome, ['-c:a', 'pcm_s16le']), ('web/sons/%s.mp3' % nome, ['-c:a', 'libmp3lame', '-b:a', '128k'])):
        if saida:
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, *op, os.path.join(AQUI, saida)], check=True)


if __name__ == '__main__':
    ondas = {}
    for f in (sphex, moeda, gaviao, cofre, cristal, black, placa, recorde):
        for cheio in ((True,) if f in (placa, recorde) else (False, True)):
            nome = f.__name__ + ('-alta' if cheio and f not in (placa, recorde) else '')
            m = Mesa(DUR[f.__name__][cheio])
            toque = f(m, cheio)
            x = fecha(sala(m.x))
            grava(nome, x)
            pt = np.array([np.sqrt((q ** 2).mean()) for q in np.array_split(x.mean(1), 44)])
            pt = (pt / pt.max()) ** .6
            ondas[nome] = {'d': round(len(x) / R, 2), 'v': [[a, b] for a, b in toque], 'o': [int(round(v * 99)) for v in pt]}
            print('%-13s %.2fs pico %.2f rms %.1f dB' % (nome, len(x) / R, abs(x).max(), 20 * np.log10(np.sqrt((x ** 2).mean()))))
    with open(os.path.join(AQUI, 'web', 'toques-ondas.js'), 'w') as a:
        a.write('// Gerado por scripts/sons.py: d = duração, v = batidas da vibração [segundo, força], o = desenho da onda (0 a 99).\nexport default ' + json.dumps(ondas, separators=(',', ':')) + '\n')

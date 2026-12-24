#!/usr/bin/env python3
"""Cria os toques do SphexPay do zero (síntese própria, nenhuma gravação de terceiros).

Uso: python3 scripts/sons.py   (precisa de numpy, scipy e ffmpeg)
Saída: sons/*.caf (avisos do iPhone), web/sons/*.mp3 (dentro do app) e web/toques-ondas.js (desenho da onda).
"""
import json, os, subprocess
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, fftconvolve

R = 44100
AQUI = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rng = np.random.default_rng(7)


class Mesa:
    def __init__(s, dur):
        s.x = np.zeros((int(dur * R), 2))

    def poe(s, som, em=0.0, v=1.0, pan=0.0):
        i = int(em * R)
        som = som[:max(0, len(s.x) - i)]
        a = (pan + 1) * np.pi / 4
        s.x[i:i + len(som), 0] += som * v * np.cos(a) * 1.414
        s.x[i:i + len(som), 1] += som * v * np.sin(a) * 1.414


def t(d):
    return np.arange(int(d * R)) / R


def ataque(x, a=0.002):
    n = max(2, int(a * R))
    x = x.copy()
    x[:n] *= 0.5 - 0.5 * np.cos(np.pi * np.arange(n) / n)
    return x


def fim(x, a=0.02):
    n = min(len(x), int(a * R))
    x = x.copy()
    x[-n:] *= np.linspace(1, 0, n)
    return x


def filtro(x, tipo, f, ordem=2):
    return sosfilt(butter(ordem, f, tipo, fs=R, output='sos'), x)


def modos(f, lista, d, a=0.001):
    """Corpo que vibra: cada modo com sua razão, força e tempo de queda."""
    x = t(d)
    s = sum(g * np.sin(2 * np.pi * f * r * x + rng.uniform(0, 0.4)) * np.exp(-x * 6.9 / q) for r, g, q in lista)
    return fim(ataque(s, a))


def nota(f, d, brilho=1.0):
    """Tecla de vidro e madeira: ataque macio, corpo redondo."""
    x = t(d)
    ind = 1.7 * brilho * np.exp(-x * 16)
    corpo = np.sin(2 * np.pi * f * x + ind * np.sin(2 * np.pi * f * 3.0 * x)) * np.exp(-x * 5.2 / d)
    ar = 0.22 * np.sin(2 * np.pi * f * 2.001 * x) * np.exp(-x * 7.5 / d)
    sino = 0.10 * brilho * np.sin(2 * np.pi * f * 4.02 * x) * np.exp(-x * 11 / d)
    return fim(ataque(corpo + ar + sino, 0.003), 0.05)


def ruido(d):
    return rng.standard_normal(int(d * R))


def sopro(d, f0, f1, f2, pico=0.45, q=0.55):
    """Ar passando: ruído com o centro que sobe e desce."""
    n = int(d * R)
    p = np.linspace(0, 1, n)
    centro = np.where(p < pico, f0 * (f1 / f0) ** (p / pico), f1 * (f2 / f1) ** ((p - pico) / (1 - pico)))
    # filtro de estado variável, que aceita frequência em movimento
    y = np.zeros(n)
    lo = ba = 0.0
    ent = ruido(d)
    g = 2 * np.sin(np.pi * np.minimum(centro, 7000) / R)
    for i in range(n):
        lo += g[i] * ba
        hi = ent[i] - lo - q * ba
        ba += g[i] * hi
        y[i] = ba
    env = np.where(p < pico, abs(np.sin(np.pi / 2 * p / pico)) ** 2.2, abs(np.cos(np.pi / 2 * (p - pico) / (1 - pico))) ** 1.8)
    return y * env * 0.5


def faiscas(d, n, f0=3200, f1=7600):
    m = np.zeros(int(d * R))
    for k in range(n):
        em = d * 0.7 * (k / n) ** 0.8 + rng.uniform(0, 0.02)
        f = ESC[rng.integers(0, len(ESC))]
        while f < f0:
            f *= 2
        g = fim(ataque(np.sin(2 * np.pi * min(f, f1) * t(0.28)) * np.exp(-t(0.28) * 20), 0.002))
        i = int(em * R)
        g = g[:max(0, len(m) - i)]
        m[i:i + len(g)] += g * rng.uniform(0.4, 1) * (1 - 0.6 * k / n)
    return m


ESC = [659.26, 739.99, 830.61, 987.77, 1108.73]  # mi maior, cinco notas
METAL = [(1, 1, .9), (2.756, .62, .62), (5.404, .38, .40), (8.933, .2, .22), (13.34, .1, .12)]
MOEDA = [(1, 1, .75), (1.007, .5, .7), (1.594, .55, .55), (2.14, .6, .5), (2.65, .35, .34), (3.41, .28, .24), (4.2, .14, .15)]
VIDRO = [(1, 1, 1.15), (1.0035, .5, 1.1), (2.32, .42, .55), (4.25, .22, .30), (6.63, .09, .16)]


def sala(x, tam=0.9, claro=5200, v=0.16):
    n = int(tam * R)
    r = np.stack([ruido(tam), ruido(tam)], 1) * np.exp(-np.arange(n) / R * 6.9 / tam)[:, None]
    r = filtro(filtro(r.T, 'low', claro), 'high', 280).T
    r[:int(.008 * R)] = 0
    r /= np.sqrt((r ** 2).sum(0))
    m = np.stack([fftconvolve(x[:, c], r[:, c])[:len(x)] for c in (0, 1)], 1)
    return x + m * v * 2.2


def fecha(x, alvo=-11.5):
    """Volume igual entre os toques, sem estourar no alto-falante do iPhone."""
    x = filtro(x.T, 'high', 60).T
    n = int(.02 * R)
    x[-n * 4:] *= np.linspace(1, 0, n * 4)[:, None]
    # volume medido nos 400 ms mais fortes, com menos peso para o grave que o iPhone quase não toca
    peso = filtro(x.T, 'high', 220).T.mean(1) ** 2
    j = int(.4 * R)
    f = np.sqrt(max(np.convolve(peso, np.ones(j) / j, 'valid')))
    x = x * 10 ** (alvo / 20) / f
    x = np.tanh(x * 1.05) / 1.05
    p = abs(x).max()
    return x * min(1.0, .93 / p)


# ---------------------------------------------------------------- os toques
def sphex(cheio):
    m = Mesa(2.9 if cheio else 1.25)
    m.poe(nota(659.26, .75), 0, .8, -.15)
    m.poe(nota(987.77, 1.0), .115, .9, .15)
    if not cheio:
        m.poe(faiscas(.7, 9), .2, .10, .1)
        return sala(m.x, .8), [(0, 'medio'), (.115, 'forte')]
    m.poe(nota(1318.5, 1.3), .235, .85, -.1)
    m.poe(nota(1661.2, 1.7), .40, .8, .2)
    for f, p in ((329.63, -.4), (493.88, .4), (659.26, 0)):
        x = t(2.1)
        m.poe(fim(np.sin(2 * np.pi * f * x + .5 * np.sin(2 * np.pi * f * 1.002 * x)) * (1 - np.exp(-x * 9)) * np.exp(-x * 2.4), .3), .38, .2, p)
    m.poe(faiscas(1.9, 26), .42, .11, -.2)
    return sala(m.x, 1.5, v=.2), [(0, 'medio'), (.115, 'medio'), (.235, 'medio'), (.40, 'forte')]


def gaviao(cheio):
    m = Mesa(2.5 if cheio else 1.3)
    if not cheio:
        m.poe(sopro(.30, 380, 2700, 900), 0, .75, -.35)
        m.poe(modos(1174.7, METAL, 1.0), .235, .55, .15)
        m.poe(modos(587.3, [(1, 1, .5), (2.0, .4, .3)], .7), .235, .3)
        return sala(m.x, .9), [(.1, 'leve'), (.235, 'forte')]
    for em, d, v, p in ((0, .30, .5, -.6), (.25, .27, .65, .5), (.47, .24, .8, -.3), (.65, .30, 1.0, .1)):
        m.poe(sopro(d, 330, 1900 + 900 * v, 760), em, v * .8, p)
    m.poe(modos(880, METAL, 1.6), .87, .6, .1)
    m.poe(modos(1318.5, METAL, 1.4), .95, .34, -.25)
    m.poe(modos(220, [(1, 1, .7), (2.0, .7, .5), (3.0, .35, .35)], 1.2), .87, .5)
    return sala(m.x, 1.5, v=.2), [(.12, 'leve'), (.36, 'leve'), (.57, 'medio'), (.87, 'forte')]


def clique(f=2600, v=1.0):
    d = .05
    return v * (modos(f, [(1, 1, .03), (1.83, .6, .02), (3.1, .4, .012)], d, .0004) + .5 * fim(filtro(ruido(d), 'high', 2500) * np.exp(-t(d) * 260)))


def tranca():
    d = .75
    x = t(d)
    corpo = modos(174, [(1, 1, .34), (1.52, .8, .28), (2.31, .7, .2), (3.62, .5, .14), (5.9, .35, .09), (9.4, .2, .05)], d, .0008)
    return corpo + .8 * fim(filtro(ruido(d), 'low', 1500) * np.exp(-x * 48))


def cofre(cheio):
    m = Mesa(2.4 if cheio else 1.15)
    if not cheio:
        m.poe(clique(2350), 0, .42, -.3)
        m.poe(clique(2750), .085, .5, .3)
        m.poe(tranca(), .19, .95)
        m.poe(modos(1046.5, METAL, .8), .20, .15, .2)
        return sala(m.x, .7, 3600, .2), [(0, 'leve'), (.085, 'leve'), (.19, 'forte')]
    em, passo = 0.0, .135
    toque = []
    for k in range(7):
        m.poe(clique(2200 + 90 * k), em, .34 + .03 * k, -.5 + k / 6)
        toque.append((round(em, 3), 'leve'))
        em += passo
        passo *= .84
    m.poe(tranca(), em, 1.0)
    toque.append((round(em, 3), 'forte'))
    # a porta anda: grave com harmônicos que o iPhone consegue tocar, mais o ar que sai
    d = 1.0
    x = t(d)
    f = 92 * (1.35 ** (x / d))
    fase = 2 * np.pi * np.cumsum(f) / R
    porta = sum(np.sin(fase * h + h) / h ** .7 for h in range(1, 8)) * np.sin(np.pi * x / d) ** 1.3
    m.poe(filtro(porta, 'low', 1300), em + .1, .13)
    m.poe(sopro(d, 240, 900, 380, .5), em + .1, .32, -.2)
    for k, fr in enumerate((1318.5, 1661.2, 1975.5)):
        m.poe(nota(fr, .9, .8), em + .42 + .085 * k, .30, -.3 + .3 * k)
    return sala(m.x, 1.3, 4200, .22), toque


def moeda(cheio):
    m = Mesa(2.6 if cheio else 1.15)
    m.poe(modos(2093, MOEDA, .9, .0005), 0, .75, -.1)
    m.poe(clique(4200), 0, .2)
    toque = [(0, 'medio')]
    # a moeda gira e cai cada vez mais rápido
    em, passo, n = (.42, .165, 26) if cheio else (.20, .115, 9)
    queda = .885 if cheio else .80
    for k in range(n):
        p = k / n
        m.poe(modos(2093 * (1 + .05 * p) * rng.uniform(.985, 1.015), MOEDA, .26, .0005), em, (.34 if cheio else .36) * (1 - .55 * p), .7 * np.sin(k * 1.9))
        if k < 7:
            toque.append((round(em, 3), 'leve'))
        em += max(.017, passo)
        passo *= queda
    m.poe(modos(1567, MOEDA, .7, .0005), em + .03, .42, 0)
    m.poe(clique(1500), em + .03, .3)
    toque.append((round(em + .03, 3), 'medio'))
    return sala(m.x, .7, 7000, .13), toque


def cristal(cheio):
    m = Mesa(2.9 if cheio else 1.3)
    if not cheio:
        m.poe(modos(1318.5, VIDRO, 1.2, .0015), 0, .7)
        m.poe(modos(1975.5, VIDRO, .9, .0015), .05, .16, .3)
        return sala(m.x, 1.1, 6500, .22), [(0, 'leve')]
    toque = []
    for k, (f, em) in enumerate(((1318.5, 0), (1661.2, .16), (1975.5, .32), (2637, .52))):
        m.poe(modos(f, [(a, b, c * 1.5) for a, b, c in VIDRO], 2.0, .0015), em, .55 - .06 * k, -.45 + .3 * k)
        toque.append((em, 'leve' if k < 3 else 'medio'))
    m.poe(faiscas(1.4, 12, 4200, 8200), .6, .05)
    return sala(m.x, 1.9, 6500, .28), toque


def impacto(d, forca=1.0):
    x = t(d)
    fase = 2 * np.pi * np.cumsum(43 + 105 * np.exp(-x * 13)) / R
    sub = np.tanh(2.6 * forca * np.sin(fase) * np.exp(-x * 4.2 / d))
    metal = sum(np.sin(2 * np.pi * f * x + 1.4 * np.sin(2 * np.pi * f * .5 * x)) * g for f, g in ((110, 1), (164.8, .8), (220.6, .7), (331, .5), (441, .3)))
    metal = filtro(np.tanh(metal * .9), 'low', 1900) * np.exp(-x * 5.5 / d)
    golpe = fim(filtro(ruido(d), 'low', 2600) * np.exp(-x * 34))
    return fim(ataque(.9 * sub + .55 * metal + .8 * golpe, .0015), .1)


def black(cheio):
    m = Mesa(2.8 if cheio else 1.25)
    if not cheio:
        m.poe(impacto(1.1), 0, .8)
        m.poe(modos(1760, METAL, .6), .004, .10, .2)
        return sala(m.x, .9, 2600, .2), [(0, 'forte')]
    d = .62
    x = t(d)
    sobe = filtro(ruido(d), 'high', 700) * (x / d) ** 3.2
    f = 110 * 4 ** (x / d)
    tom = np.sin(2 * np.pi * np.cumsum(f) / R) * (x / d) ** 2.4
    m.poe(fim(sobe * .4 + tom * .5, .006), 0, .5, -.1)
    m.poe(impacto(2.0, 1.2), .66, .95)
    m.poe(modos(1318.5, METAL, 1.6), .665, .13, .3)
    m.poe(modos(1975.5, VIDRO, 1.4), .72, .07, -.3)
    return sala(m.x, 1.8, 2800, .26), [(.2, 'leve'), (.42, 'medio'), (.66, 'forte'), (.8, 'medio')]


def placa(_):
    m = Mesa(4.2)
    toque = []
    for k, f in enumerate((329.63, 493.88, 659.26, 830.61, 987.77, 1318.5)):
        em = .11 * k
        m.poe(nota(f, 1.1), em, .55 + .04 * k, -.5 + .2 * k)
        toque.append((round(em, 3), 'leve' if k % 2 else 'medio'))
    x = t(3.2)
    for f, p in ((329.63, -.5), (415.3, .5), (493.88, -.2), (659.26, .3), (987.77, 0)):
        cordas = sum(np.sin(2 * np.pi * f * h * (1 + c) * x) / h ** 1.5 for h in (1, 2, 3, 4) for c in (-.0018, .0021))
        m.poe(fim(cordas * (1 - np.exp(-x * 7)) * np.exp(-x * 1.5), .5), .72, .085, p)
    m.poe(impacto(1.4), .72, .34)
    m.poe(nota(1661.2, 2.2), .74, .42, .2)
    m.poe(nota(1975.5, 2.4), .86, .36, -.2)
    m.poe(faiscas(2.6, 44), .8, .10)
    toque += [(.72, 'forte'), (.86, 'medio')]
    return sala(m.x, 2.1, 6000, .24), toque


def grava(nome, x):
    tmp = '/tmp/%s.wav' % nome
    wavfile.write(tmp, R, (np.clip(x, -1, 1) * 32767).astype(np.int16))
    for saida, op in (('sons/%s.caf' % nome, ['-c:a', 'pcm_s16le']), ('web/sons/%s.mp3' % nome, ['-c:a', 'libmp3lame', '-b:a', '128k'])):
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, *op, os.path.join(AQUI, saida)], check=True)


if __name__ == '__main__':
    ondas = {}
    lista = [(f.__name__ + s, f, c) for f in (sphex, gaviao, cofre, moeda, cristal, black) for s, c in (('', False), ('-alta', True))] + [('placa', placa, True)]
    for nome, f, cheio in lista:
        rng = np.random.default_rng(7)
        x, toque = f(cheio)
        x = fecha(x)
        grava(nome, x)
        n = 44
        pt = np.array([np.sqrt((q ** 2).mean()) for q in np.array_split(x.mean(1), n)])
        pt = (pt / pt.max()) ** .6
        ondas[nome] = {'d': round(len(x) / R, 2), 'v': [[a, b] for a, b in toque], 'o': [int(round(v * 99)) for v in pt]}
        r = 20 * np.log10(np.sqrt((x ** 2).mean()))
        print('%-14s %.2fs pico %.2f rms %.1f dB' % (nome, len(x) / R, abs(x).max(), r))
    with open(os.path.join(AQUI, 'web', 'toques-ondas.js'), 'w') as a:
        a.write('// Gerado por scripts/sons.py: d = duração, v = batidas da vibração [segundo, força], o = desenho da onda (0 a 99).\nexport default ' + json.dumps(ondas, separators=(',', ':')) + '\n')

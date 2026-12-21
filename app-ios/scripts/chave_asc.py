"""Grava a chave do App Store Connect em formato PEM para o xcodebuild. Nunca mostra o conteúdo."""
import os, re, sys, textwrap

v = os.environ.get('APP_STORE_CONNECT_PRIVATE_KEY', '').strip().strip('"\'')
origem = 'texto'
if v.startswith('@file:'):
    v, origem = open(os.path.expanduser(v[6:]), encoding='utf-8').read(), 'arquivo'
elif v.startswith('@env:'):
    v, origem = os.environ.get(v[5:], ''), 'variável'
corpo = re.sub(r'-----[A-Z ]+-----', '', v.replace('\\n', '\n').replace('\\r', ''))
corpo = re.sub(r'\s+', '', corpo)
if not re.fullmatch(r'[A-Za-z0-9+/]{150,400}={0,2}', corpo):
    sys.exit('Chave do App Store Connect em formato inesperado (origem: %s, %d caracteres).' % (origem, len(corpo)))
with os.fdopen(os.open(os.environ['CHAVE'], os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600), 'w') as f:
    f.write('-----BEGIN PRIVATE KEY-----\n' + '\n'.join(textwrap.wrap(corpo, 64)) + '\n-----END PRIVATE KEY-----\n')
print('Chave pronta (origem: %s).' % origem)

#!/usr/bin/env python3
"""Prepara o projeto do iPhone depois de `npx cap add ios` e `npx cap sync ios` (roda no Codemagic).

Cola o código nativo no app, cria a extensão de widgets/Ilha Dinâmica, põe ícones, permissões e versão.
"""
import json, os, plistlib, re, shutil, subprocess, sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IOS = os.path.join(RAIZ, 'ios', 'App')
APP = os.path.join(IOS, 'App')
EXT = os.path.join(IOS, 'SphexWidgets')
TIME = '22V5BQSQMQ'
GRUPO = TIME + '.br.com.sphexpay.compartilhado'
ALTERNATIVOS = ['Icone%d' % k for k in range(1, 8)]
if not os.path.isdir(APP):
    sys.exit('Projeto iOS não encontrado. Rode antes: npx cap add ios')


def le(*p):
    return open(os.path.join(RAIZ, *p), encoding='utf-8').read()


def grava(caminho, texto):
    os.makedirs(os.path.dirname(caminho), exist_ok=True)
    open(caminho, 'w', encoding='utf-8').write(texto)


def sem_imports(t):
    return '\n'.join(l for l in t.splitlines() if not l.startswith('import '))


# 1. código nativo do app
fontes = [le('nativo', f) for f in ('SphexAtividade.swift', 'SphexResumo.swift', 'SphexNative.swift')]
marca = '// ===== SphexPay ====='
ad = os.path.join(APP, 'AppDelegate.swift')
src = open(ad, encoding='utf-8').read()
if marca in src:
    sys.exit('Projeto já preparado. Apague a pasta ios e gere de novo.')
metodos = '''
    func application(_ application: UIApplication, didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data) {
        NotificationCenter.default.post(name: .capacitorDidRegisterForRemoteNotifications, object: deviceToken)
    }

    func application(_ application: UIApplication, didFailToRegisterForRemoteNotificationsWithError error: Error) {
        NotificationCenter.default.post(name: .capacitorDidFailToRegisterForRemoteNotifications, object: error)
    }
'''
src, n = re.subn(r'(class AppDelegate[^{]*\{)', lambda m: m.group(1) + metodos, src, count=1)
if n != 1:
    sys.exit('Classe AppDelegate não encontrada')
imports = {l for t in fontes for l in t.splitlines() if l.startswith('import ')}
src = '\n'.join(sorted(i for i in imports if i not in src.splitlines())) + '\n' + src
grava(ad, src + '\n' + marca + '\n' + '\n\n'.join(sem_imports(t).strip() for t in fontes) + '\n')

sb = os.path.join(APP, 'Base.lproj', 'Main.storyboard')
s = open(sb, encoding='utf-8').read()
s2 = s.replace('customClass="CAPBridgeViewController" customModule="Capacitor"',
               'customClass="SphexViewController" customModule="App" customModuleProvider="target"')
if s2 == s:
    sys.exit('Tela principal não encontrada no Main.storyboard')
grava(sb, s2)

# 2. permissões e textos
ip = os.path.join(APP, 'Info.plist')
with open(ip, 'rb') as f:
    pl = plistlib.load(f)
retrato = ['UIInterfaceOrientationPortrait']
pl.update({
    'CFBundleDevelopmentRegion': 'pt-BR',
    'CFBundleLocalizations': ['pt-BR'],
    'CFBundleDisplayName': 'SphexPay',
    'NSFaceIDUsageDescription': 'O SphexPay usa o Face ID para abrir o app e confirmar cobranças.',
    'ITSAppUsesNonExemptEncryption': False,
    'NSSupportsLiveActivities': True,
    'SphexGrupo': GRUPO,
    'UIStatusBarStyle': 'UIStatusBarStyleLightContent',
    'UIRequiredDeviceCapabilities': ['arm64'],
    'UISupportedInterfaceOrientations': retrato,
})
pl.pop('UISupportedInterfaceOrientations~ipad', None)
with open(ip, 'wb') as f:
    plistlib.dump(pl, f)

with open(os.path.join(APP, 'App.entitlements'), 'wb') as f:
    plistlib.dump({'aps-environment': 'production', 'keychain-access-groups': [TIME + '.br.com.sphexpay.app', GRUPO]}, f)
shutil.copy(os.path.join(RAIZ, 'nativo', 'PrivacyInfo.xcprivacy'), os.path.join(APP, 'PrivacyInfo.xcprivacy'))

# 3. ícones e tela de abertura preta
cat = os.path.join(APP, 'Assets.xcassets')
info = {'author': 'xcode', 'version': 1}
for nome in ['AppIcon'] + ALTERNATIVOS:
    d = os.path.join(cat, nome + '.appiconset')
    shutil.rmtree(d, ignore_errors=True)
    os.makedirs(d)
    shutil.copy(os.path.join(RAIZ, 'icones', nome + '.png'), os.path.join(d, nome + '.png'))
    grava(os.path.join(d, 'Contents.json'), json.dumps({'images': [{'filename': nome + '.png', 'idiom': 'universal', 'platform': 'ios', 'size': '1024x1024'}], 'info': info}))
shutil.rmtree(os.path.join(cat, 'Splash.imageset'), ignore_errors=True)
grava(os.path.join(APP, 'Base.lproj', 'LaunchScreen.storyboard'), '''<?xml version="1.0" encoding="UTF-8"?>
<document type="com.apple.InterfaceBuilder3.CocoaTouch.Storyboard.XIB" version="3.0" toolsVersion="21701" targetRuntime="iOS.CocoaTouch" propertyAccessControl="none" useAutolayout="YES" launchScreen="YES" useTraitCollections="YES" useSafeAreas="YES" colorMatched="YES" initialViewController="tela">
    <dependencies><plugIn identifier="com.apple.InterfaceBuilder.IBCocoaTouchPlugin" version="21678"/></dependencies>
    <scenes><scene sceneID="cena"><objects>
        <viewController id="tela" sceneMemberID="viewController">
            <view key="view" contentMode="scaleToFill" id="fundo">
                <rect key="frame" x="0.0" y="0.0" width="393" height="852"/>
                <autoresizingMask key="autoresizingMask" widthSizable="YES" heightSizable="YES"/>
                <color key="backgroundColor" white="0.0" alpha="1" colorSpace="custom" customColorSpace="genericGamma22GrayColorSpace"/>
            </view>
        </viewController>
        <placeholder placeholderIdentifier="IBFirstResponder" id="toque" sceneMemberID="firstResponder"/>
    </objects></scene></scenes>
</document>
''')

# 4. extensão: widgets e Ilha Dinâmica
os.makedirs(EXT, exist_ok=True)
w = [le('nativo', 'widget', 'SphexWidget.swift'), le('nativo', 'SphexAtividade.swift'), le('nativo', 'SphexResumo.swift')]
imports = sorted({l for t in w for l in t.splitlines() if l.startswith('import ')})
grava(os.path.join(EXT, 'SphexWidgets.swift'), '\n'.join(imports) + '\n' + '\n\n'.join(sem_imports(t).strip() for t in w) + '\n')
shutil.copy(os.path.join(RAIZ, 'nativo', 'widget', 'Info.plist'), os.path.join(EXT, 'Info.plist'))
with open(os.path.join(EXT, 'SphexWidgets.entitlements'), 'wb') as f:
    plistlib.dump({'keychain-access-groups': [GRUPO]}, f)
m = os.path.join(EXT, 'Assets.xcassets', 'Marca.imageset')
os.makedirs(m, exist_ok=True)
shutil.copy(os.path.join(RAIZ, 'icones', 'Marca.png'), os.path.join(m, 'Marca.png'))
grava(os.path.join(m, 'Contents.json'), json.dumps({'images': [{'filename': 'Marca.png', 'idiom': 'universal'}], 'info': info, 'properties': {'template-rendering-intent': 'template'}}))
grava(os.path.join(EXT, 'Assets.xcassets', 'Contents.json'), json.dumps({'info': info}))

# 5. projeto do Xcode
if subprocess.run(['ruby', '-e', "require 'xcodeproj'"], stderr=subprocess.DEVNULL).returncode != 0:
    subprocess.run(['gem', 'install', '--user-install', '--no-document', 'xcodeproj'], check=True)
subprocess.run(['ruby', os.path.join(RAIZ, 'scripts', 'projeto.rb'), os.path.join(IOS, 'App.xcodeproj'),
                le('versao.txt').strip(), os.environ.get('NUMERO_BUILD', '1'), ' '.join(ALTERNATIVOS)], check=True)
print('Projeto do iPhone pronto.')

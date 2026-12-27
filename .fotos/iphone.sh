#!/bin/bash
# As fotos no iPhone simulado: um aparelho novo por cena, o Safari dele abre a página, e a foto sai com a pergunta aberta. iphone.sh <pasta de saída> <pasta dos certificados>
SAIDA="$1"; CERTS="$2"
RT=$(xcrun simctl list runtimes -j | node -e 'const r=JSON.parse(require("fs").readFileSync(0)).runtimes.filter(x=>x.isAvailable&&x.platform==="iOS");r.sort((a,b)=>b.version.localeCompare(a.version,undefined,{numeric:true}));console.log(r[0].identifier)')
xcrun simctl list runtimes; echo "usa $RT"
cena() { # nome, corpo da pessoa
  curl -s -X POST -d "$2" http://127.0.0.1:54321/__pessoa > /dev/null
  for TIPO in iPhone-16e iPhone-14 iPhone-13 iPhone-12; do ID=$(xcrun simctl create "foto-$1" "com.apple.CoreSimulator.SimDeviceType.$TIPO" "$RT" 2>/dev/null) && break; done
  echo "$1: $TIPO $ID"; xcrun simctl bootstatus "$ID" -b | tail -2; xcrun simctl keychain "$ID" add-root-cert "$CERTS/raiz.pem"; xcrun simctl ui "$ID" appearance dark || true
  xcrun simctl status_bar "$ID" override --time 9:41 --batteryState charged --batteryLevel 100 --cellularBars 4 --wifiBars 3 || true
  # o Safari de um aparelho novo mostra uma dica dele na primeira página: abre outra antes, fecha, e só então a do site
  sleep 5; for V in 1 2; do xcrun simctl openurl "$ID" "https://www.usekineo.com/robots.txt" || true; sleep 20; xcrun simctl terminate "$ID" com.apple.mobilesafari || true; sleep 3; done
  xcrun simctl openurl "$ID" "https://www.usekineo.com/pricing" || { sleep 10; xcrun simctl openurl "$ID" "https://www.usekineo.com/pricing"; }
  for S in 20 35 50 70; do sleep 15; xcrun simctl io "$ID" screenshot "$SAIDA/$1-$S.png" > /dev/null 2>&1; done
  xcrun simctl shutdown "$ID"; xcrun simctl delete "$ID"
}
cena iphone-usou-75-de-150 '{"usou":75,"dias":20}'
cena iphone-usou-tudo '{"usou":150,"dias":20}'
cena iphone-mais-creditos-que-dias '{"usou":30,"dias":15}'

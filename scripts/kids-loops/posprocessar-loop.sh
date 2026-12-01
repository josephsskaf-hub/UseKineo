#!/usr/bin/env bash
# KINEO-LOOP-PERSONAGEM-0112 — pós-processamento do loop de 4 s do personagem (regra do doc do Gemini "11 · Vídeo em todas as telas", Parte 2):
# sem áudio (-an), 384×384, 24 fps, o último quadro (igual ao 1º, porque start = end) sai para o laço não dar micro-pausa, WebM VP9 + MP4 H.264
# +faststart, cada um até 350 KB (sobe o CRF até caber), e o pôster = o 1º quadro em WebP (até 25 KB).
# Uso (Git Bash, da raiz do repositório):
#   bash scripts/kids-loops/posprocessar-loop.sh <id> <arquivo-mestre.mp4>
#   ex.: bash scripts/kids-loops/posprocessar-loop.sh dino /c/kineo/_masters/kids-loops/dino-master.mp4
# Saída: public/kids-cartoon/loops/<id>.webm, <id>.mp4 e <id>-poster.webp (o mestre fica onde está; ele vai ao bucket, ver o LEIA-ME).
set -euo pipefail
id=${1:?id do personagem (ex.: dino)}
mestre=${2:?arquivo mestre (mp4 baixado da fal)}
[[ "$id" =~ ^[a-z]+$ ]] || { echo "id inválido: $id"; exit 2; }
[[ -f "$mestre" ]] || { echo "não achei $mestre"; exit 2; }
FFMPEG=${FFMPEG:-ffmpeg}; FFPROBE=${FFPROBE:-ffprobe}
LADO=${LADO:-384}; FPS=24; TETO_KB=${TETO_KB:-350}; TETO_POSTER_KB=25
saida=public/kids-cartoon/loops; mkdir -p "$saida"
tmp=$(mktemp -d)
# 1. normaliza: 24 fps, quadrado central, LADO px, sem áudio
"$FFMPEG" -v error -y -i "$mestre" -an -vf "fps=$FPS,crop='min(iw,ih)':'min(iw,ih)',scale=$LADO:$LADO:flags=lanczos,format=yuv420p" -c:v libx264 -crf 12 -preset veryfast "$tmp/norm.mp4"
n=$("$FFPROBE" -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames -of csv=p=0 "$tmp/norm.mp4")
quadros=$(( n > 2 ? n - 1 : n ))   # tira o último (igual ao 1º): o laço emenda sem repetir o quadro
echo "· $id: $n quadros a $FPS fps → $quadros no laço ($(awk "BEGIN{printf \"%.2f\", $quadros/$FPS}") s)"
kb() { echo $(( ($(stat -c %s "$1") + 1023) / 1024 )); }
# 2. WebM VP9 (1º no HTML)
crf=32
while :; do
  "$FFMPEG" -v error -y -i "$tmp/norm.mp4" -an -frames:v "$quadros" -c:v libvpx-vp9 -b:v 0 -crf "$crf" -row-mt 1 -deadline good -cpu-used 1 -pix_fmt yuv420p "$saida/$id.webm"
  t=$(kb "$saida/$id.webm"); [[ $t -le $TETO_KB || $crf -ge 50 ]] && break; crf=$((crf + 3))
done
echo "· $id.webm: ${t} KB (crf $crf)"
# 3. MP4 H.264 main + faststart (Safari/iOS)
crf=24
while :; do
  "$FFMPEG" -v error -y -i "$tmp/norm.mp4" -an -frames:v "$quadros" -c:v libx264 -profile:v main -preset slow -crf "$crf" -pix_fmt yuv420p -movflags +faststart "$saida/$id.mp4"
  t=$(kb "$saida/$id.mp4"); [[ $t -le $TETO_KB || $crf -ge 40 ]] && break; crf=$((crf + 2))
done
echo "· $id.mp4: ${t} KB (crf $crf)"
# 4. pôster = o 1º quadro exato, em WebP
q=82
while :; do
  "$FFMPEG" -v error -y -i "$tmp/norm.mp4" -frames:v 1 -c:v libwebp -quality "$q" "$saida/$id-poster.webp"
  t=$(kb "$saida/$id-poster.webp"); [[ $t -le $TETO_POSTER_KB || $q -le 40 ]] && break; q=$((q - 8))
done
echo "· $id-poster.webp: ${t} KB (qualidade $q)"
rm -rf "$tmp"
for f in "$saida/$id.webm" "$saida/$id.mp4"; do [[ $(kb "$f") -le $TETO_KB ]] || { echo "ATENÇÃO: $f passou de $TETO_KB KB — olhe antes de subir"; exit 1; }; done
echo "ok · $saida/$id.{webm,mp4} e $id-poster.webp"

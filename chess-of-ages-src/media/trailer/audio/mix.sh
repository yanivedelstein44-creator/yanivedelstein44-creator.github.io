#!/usr/bin/env bash
# מיקס הטריילר: שלושת חלקי המוזיקה וצלילי המשחק, בזמנים של החיתוכים ב-trailer.json. BOOM = שנייה של הפיצוץ
set -euo pipefail; cd "$(dirname "$0")"; B="${BOOM:-22.3}"; R=render; G=../../../audio/out
ms() { python3 -c "print(int(float('$1')*1000))"; }
ffmpeg -v error -y -i $R/music/journey.wav -i $R/music/below.wav -i $R/music/triumph.wav -i $G/whirlpool.ogg -i $G/atomic.ogg -i $R/sfx/rise.wav -i $R/sfx/hit.wav -i $G/mv_stone_1.ogg -i $G/take.ogg -i $G/win.ogg -i $G/bubble_1.ogg -i $R/sfx/whoo.wav \
 -filter_complex "
[0]atrim=0:17.6,afade=t=out:st=16.5:d=1.1[a];
[1]atrim=0:9,afade=t=in:d=0.5,afade=t=out:st=$(python3 -c "print($B-17.3-0.15)"):d=0.25,adelay=17300:all=1,volume=1.5[b];
[2]afade=t=out:st=5.0:d=1.0,atrim=0:6,adelay=24000:all=1[c];
[3]adelay=14900:all=1,volume=1.1[d];[4]adelay=$(ms $B):all=1,volume=1.5[e];
[5]adelay=$(python3 -c "print(int(($B-3.95)*1000))"):all=1,volume=0.16[f];
[6]asplit=2[h1][h2];[h1]adelay=24000:all=1,volume=0.6[h];[h2]adelay=26500:all=1,volume=0.7[i];
[7]asplit=3[m1][m2][m3];[m1]adelay=$(ms ${M1:-1.9}):all=1,volume=1.2[j];[m2]adelay=$(ms ${M2:-4.5}):all=1,volume=1.2[k];[m3]adelay=$(ms ${M3:-24.9}):all=1,volume=1[l];
[8]asplit=3[t1][t2][t3];[t1]adelay=$(ms ${T1:-10.7}):all=1,volume=1.1[n];[t2]adelay=$(ms ${T2:-12.2}):all=1,volume=1.1[o];[t3]adelay=$(ms ${T3:-13.7}):all=1,volume=1.1[p];
[9]adelay=$(ms ${W:-5.0}):all=1,volume=0.35[q];[10]adelay=$(ms 15.35):all=1,volume=0.9[r];[11]asplit=2[w1][w2];[w1]adelay=6000:all=1,volume=0.25[s];[w2]adelay=17000:all=1,volume=0.2[t];
[a][b][c][d][e][f][h][i][j][k][l][n][o][p][q][r][s][t]amix=inputs=18:normalize=0:duration=longest,aresample=48000,alimiter=limit=0.9,apad,atrim=0:30[z]" -map "[z]" -ac 2 -c:a pcm_s24le song.wav
ffmpeg -hide_banner -i song.wav -af ebur128=peak=true -f null - 2>&1 | grep -E "I:|Peak:" | tail -2

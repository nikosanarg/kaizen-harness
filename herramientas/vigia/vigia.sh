#!/usr/bin/env bash
# vigia.sh — escucha las líneas de trabajo de los frentes sin gastar contexto, y termina
# (despertando a quien coordina) cuando TODOS publicaron su cambio de cierre: un commit cuyo
# asunto empieza con "HANDOFF:" en la punta de su rama. Sólo usa git.
#
# Uso:   vigia.sh [-u] [-i SEGUNDOS] [-m MINUTOS] <repo>:<rama> [<repo>:<rama> ...]
#   <repo>  ruta a un clon con remoto "origin" (el repo donde el frente deja su feedback)
#   -u      termina con el primero que cierra, no con todos (sólo si integrarlo no puede
#           esperar: un frente del que dependen los demás, o un arreglo urgente)
#   -i      intervalo entre vueltas (default 90)
#   -m      tope de espera; al vencer sale con "SIN NOVEDAD" (default 110)
#
# Salida y código:
#   LISTO <repo> <rama> <sha> <asunto>   0  una línea por frente cerrado; sin -u, salen todas
#                                           juntas cuando cierra el último: integrar la tanda
#   SIN NOVEDAD ...                      3  venció el tope: dice cuáles cerraron y cuáles no;
#                                           revisar que los abiertos sigan vivos y relanzar
#   uso incorrecto                       2
set -u

INTERVALO=90
MAX_MIN=110
UNO=0
while getopts "ui:m:" o; do
  case $o in
    u) UNO=1 ;;
    i) INTERVALO=$OPTARG ;;
    m) MAX_MIN=$OPTARG ;;
    *) exit 2 ;;
  esac
done
shift $((OPTIND - 1))
if [ $# -lt 1 ]; then
  echo "uso: vigia.sh [-u] [-i SEGUNDOS] [-m MINUTOS] <repo>:<rama> [<repo>:<rama> ...]" >&2
  exit 2
fi

pares=("$@")
ultimo=()   # último sha visto por par (arrays indexados: anda con bash 3)
cerrado=()  # línea LISTO de cada par que ya cerró
fin=$(( $(date +%s) + MAX_MIN * 60 ))

while :; do
  i=0
  for par in "${pares[@]}"; do
    repo=${par%%:*}
    rama=${par#*:}
    sha=$(git -C "$repo" ls-remote origin "refs/heads/$rama" 2>/dev/null | cut -f1)
    if [ -n "$sha" ] && [ "${ultimo[$i]:-}" != "$sha" ]; then
      ultimo[$i]=$sha
      # Ref propia y sin FETCH_HEAD: no pisa lo que quien coordina esté haciendo en el clon.
      if git -C "$repo" fetch -q --no-write-fetch-head origin "+refs/heads/$rama:refs/vigia/$rama" 2>/dev/null; then
        asunto=$(git -C "$repo" log -1 --format=%s "refs/vigia/$rama")
        case $asunto in
          HANDOFF:*)
            cerrado[$i]="LISTO $repo $rama $sha $asunto"
            if [ "$UNO" -eq 1 ]; then echo "${cerrado[$i]}"; exit 0; fi ;;
          *) cerrado[$i]="" ;;
        esac
      fi
    fi
    i=$((i + 1))
  done
  listos=0
  abiertos=""
  j=0
  for par in "${pares[@]}"; do
    if [ -n "${cerrado[$j]:-}" ]; then listos=$((listos + 1)); else abiertos="$abiertos $par"; fi
    j=$((j + 1))
  done
  if [ "$listos" -eq "${#pares[@]}" ]; then
    j=0
    for par in "${pares[@]}"; do echo "${cerrado[$j]}"; j=$((j + 1)); done
    exit 0
  fi
  if [ "$(date +%s)" -ge "$fin" ]; then
    echo "SIN NOVEDAD tras $MAX_MIN min: $listos de ${#pares[@]} cerrados; siguen abiertos:$abiertos"
    exit 3
  fi
  sleep "$INTERVALO"
done

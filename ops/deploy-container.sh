#!/bin/sh
set -eu

image=$1
name=$2
port=$3
previous="$name-previous"

ready() {
    docker exec "$name" wget -q -T 2 -O /dev/null http://127.0.0.1/
}

image_id=$(docker image inspect --format '{{.Id}}' "$image")
current=$(docker container inspect --format \
    '{{.Image}}|{{.State.Running}}|{{range (index .HostConfig.PortBindings "80/tcp")}}{{.HostPort}}{{end}}' \
    "$name" 2>/dev/null || true)

if [ "$current" = "$image_id|true|$port" ] && ready; then
    printf 'UNCHANGED %s уже запущен из %s\n' "$name" "$image"
    exit 0
fi

if docker container inspect "$previous" >/dev/null 2>&1; then
    printf 'Сначала проверьте оставшийся резервный контейнер %s\n' "$previous" >&2
    exit 1
fi

restore_previous=false
if [ -n "$current" ]; then
    docker rename "$name" "$previous"
    if ! docker stop "$previous"; then
        docker rename "$previous" "$name"
        exit 1
    fi
    restore_previous=true
fi

if docker run --detach --name "$name" --restart unless-stopped --publish "$port:80" "$image"; then
    for attempt in 1 2 3 4 5 6 7 8 9 10; do
        if ready; then
            if [ "$restore_previous" = true ]; then
                docker rm "$previous" >/dev/null
            fi
            printf 'CHANGED %s запущен из %s\n' "$name" "$image"
            exit 0
        fi
        sleep 1
    done
fi

docker rm --force "$name" >/dev/null 2>&1 || true
if [ "$restore_previous" = true ]; then
    docker rename "$previous" "$name"
    docker start "$name"
fi
printf 'Контейнер %s не прошёл проверку запуска\n' "$name" >&2
exit 1

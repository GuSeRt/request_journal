# ПР4. Jenkins и Docker

`Dockerfile` и `Jenkinsfile` находятся в публичном репозитории. Jenkins
читает pipeline из GitHub по тегу `lab-4`. Первый этап явно получает тот же
исходный код через `checkout scm`. Затем Docker собирает образ на базе nginx,
запускает контейнер и проверяет страницу по HTTP.

## Запуск стенда

Из корня репозитория выполните:

```powershell
docker compose up -d --build --wait jenkins
docker compose exec -T jenkins cat /var/jenkins_home/secrets/lab-admin-password
```

Откройте [Jenkins](http://localhost:8180/), войдите как `student` с выведенным
паролем и запустите задание **practice-4** кнопкой **Build Now**. В консоли
сборки можно увидеть SHA Git, создание образа, запуск контейнера и HTTP-проверку.

Сайт открывается по адресу [http://localhost:8184/](http://localhost:8184/).
Для проверки контейнера через Docker CLI выполните:

```powershell
docker compose exec -T builder docker ps --filter name=request-journal-ci
```

Docker-демон в сервисе `builder` отделён от Docker Desktop. Jenkins
подключается к нему по сокету из общего тома. Тег образа включает короткий
SHA коммита и номер сборки. Скрипт `ops/deploy-container.sh` проверяет
готовность нового контейнера и возвращает предыдущий, если запуск не удался.

Если Docker Hub отвечает с тайм-аутом внутри `builder`, можно загрузить
базовый образ через Docker Desktop и передать его во внутренний демон:

```powershell
docker pull nginx:1.28-alpine
$base = Join-Path $env:TEMP 'request-journal-nginx-base.tar'
docker image save --output $base nginx:1.28-alpine
@'
import subprocess
import sys

with open(sys.argv[1], "rb") as archive:
    subprocess.run(
        ["docker", "compose", "exec", "-T", "builder", "docker", "image", "load"],
        stdin=archive,
        check=True,
    )
'@ | python - $base
```

После этого повторите запуск задания. Jenkins по-прежнему получает код
с GitHub и собирает новый образ по Dockerfile.

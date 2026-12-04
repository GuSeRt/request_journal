# ПР5. Доставка контейнера из Jenkins через Ansible

Задание `practice-5` загружает `Jenkinsfile` из GitHub по тегу `lab-5`.
После этапов ПР4 Jenkins сохраняет тот же образ в `request-journal.tar`
и запускает плейбук `ansible/deploy-image.yml` из полученного репозитория.

1. Ansible передаёт архив по SSH на сервис `server`.
2. Docker на сервере загружает образ командой `docker image load`.
3. Скрипт запускает контейнер `request-journal-remote` на внутреннем порту 8080.
4. Ansible и Jenkins проверяют HTTP-ответ с разных сторон соединения.

## Запуск стенда

Из корня репозитория выполните:

```powershell
docker compose up -d --build --wait jenkins
docker compose exec -T jenkins cat /var/jenkins_home/secrets/lab-admin-password
```

В [Jenkins](http://localhost:8180/) войдите как `student`. Найдите задание
**practice-5** и нажмите **Build Now**. После сборки приложение на сервере
открывается по адресу [http://localhost:8185/](http://localhost:8185/).

```powershell
docker compose exec -T server docker ps --filter name=request-journal-remote
$image = docker compose exec -T server docker inspect --format '{{.Config.Image}}' request-journal-remote
docker compose exec -T builder docker image inspect --format '{{.Id}}' $image
docker compose exec -T server docker image inspect --format '{{.Id}}' $image
```

Обе команды `image inspect` показывают один ID. На целевом Docker-демоне
образ восстанавливается из архива, поэтому серверу не нужен доступ к
реестру образов. Для повторной доставки того же архива Ansible пропускает
загрузку образа, если архив и образ уже есть, а скрипт сохраняет
работающий контейнер, если его конфигурация соответствует требуемой.

Подготовленный Linux-сервер вне стенда можно указать в собственном
inventory в группе `lab_server`. Серверу нужны SSH, Python и Docker.
При ручном вызове можно задать `app_image` и `image_archive` через
extra vars. Учебный стенд хранит ключи в томе Compose.

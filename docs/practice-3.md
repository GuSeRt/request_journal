# ПР3. Доставка файлов через Ansible

Linux-сервер в учебном стенде называется `server`. В нём заранее установлены
SSH, Python и nginx. Ansible запускается в отдельном контейнере и обращается
к серверу по SSH. Docker Compose готовит стенд и публикует HTTP-порт только
на локальном компьютере.

Из корня репозитория выполните:

```powershell
docker compose up -d --build --wait server
docker compose run --build --rm ansible
curl.exe -fsS -o NUL -w "%{http_code}" http://localhost:8183/
```

Сайт открывается по адресу [http://localhost:8183/](http://localhost:8183/).
При повторном запуске без изменений итог Ansible должен содержать `changed=0`.
Для остановки стенда выполните `docker compose stop`.

- `ansible/inventory.ini` содержит группу и имя целевого сервера.
- `ansible/deploy-site.yml` создаёт каталог, копирует HTML, CSS и два JS-файла
  из рабочей копии и проверяет каждый из них через HTTP.
- `ops/lab/site.conf` задаёт корневой каталог сайта `/srv/request-journal`
  и внутренний порт nginx 8081. Снаружи стенда используется порт 8183.

Для внешнего Linux-сервера подготовьте SSH-доступ, Python и nginx, укажите
сервер в группе `lab_server` собственного inventory и согласуйте
`site_root` и `site_url` с конфигурацией nginx. Для локального стенда
SSH-ключ генерируется при запуске и хранится в томе Compose.

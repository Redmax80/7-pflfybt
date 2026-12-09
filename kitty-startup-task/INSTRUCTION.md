# Котики в мир — инструкция по выполнению задания

## 1. Подготовьте инструменты

На Windows и macOS установите и запустите Docker Desktop. На Linux нужны Docker Engine и плагин Docker Compose v2. Для работы с ветками установите Git. Команды для Git можно выполнять в Git Bash, а при проверке из PowerShell используйте `curl.exe` вместо `curl`.

```bash
git --version
docker info
docker compose version
```

Для запуска готового проекта Node.js и Python на компьютере не нужны. Docker установит их в образы. Бэкенду нужен доступ к The Cat API, а браузеру — к адресу изображения из ответа API.

## 2. Слейте ветки в `main`

Если у вас готовый файл `kitty-startup-task.bundle`, перейдите в каталог с этим файлом и восстановите репозиторий командой ниже. После этого переходите к разделу 5.

```bash
git clone --branch main kitty-startup-task.bundle kitty-startup-task
cd kitty-startup-task
```

Если выполняете задание с нуля, клонируйте исходный репозиторий и изучите изменения по веткам.

```bash
git clone https://github.com/phys-dev/kitty-startup-task.git
cd kitty-startup-task
git switch main
git branch -r
git log --all --oneline --graph
git show origin/front_code:frontend.ts
git show origin/my_backend:backend.py
git show origin/writing_readme:README.md
```

Слейте ветки. В `writing_readme` лежит черновой план с конфликтующим `README.md`. Команда с `-X ours` сохраняет текст задания из `main` при разрешении конфликта и добавляет коммиты ветки в историю.

```bash
git merge --no-ff origin/front_code -m "Merge frontend branch"
git merge --no-ff origin/my_backend -m "Merge backend branch"
git merge --no-ff -X ours origin/writing_readme -m "Merge README branch and retain the assignment"
```

## 3. Разложите код и настройте приложения

```bash
mkdir frontend backend nginx
git mv frontend.ts index.jade package.json frontend/
git mv backend.py requirements.txt backend/
git mv frontend/index.jade frontend/index.pug
```

1. **Фронтенд.** В `frontend/package.json` укажите Express и Pug как рабочие зависимости, TypeScript и типы Express как зависимости сборки. Во фронтенде используйте `import express from "express"` и собирайте его командой `tsc --target es2022 --module node16 --strict --esModuleInterop --outDir dist frontend.ts`. Приложение слушает `0.0.0.0:3000`. Обработчик `/` запрашивает `http://backend:3001/cat_get` и передаёт полученный URL в шаблон `index.pug`. При ошибке он показывает сообщение и возвращает HTTP 502.
2. **Бэкенд.** В `backend/backend.py` сохраните Flask-маршрут `GET /cat_get`. Он запрашивает `https://api.thecatapi.com/v1/images/search` с тайм-аутом, возвращает URL первого изображения как `text/plain` либо HTTP 502 при ошибке. Укажите Flask, Requests и Gunicorn в `backend/requirements.txt`. В контейнере Gunicorn слушает `0.0.0.0:3001`.
3. **Зависимости.** Используйте версии из файлов готового решения. Если собираете `package.json` вручную и у вас установлен Node.js, создайте lock-файл командой `npm --prefix frontend install --package-lock-only`. Готовый `frontend/package-lock.json` уже входит в репозиторий.

## 4. Настройте Docker и Nginx

Добавьте три Dockerfile по образцу из решения.

- `frontend/Dockerfile` выполняет `npm ci`, компилирует TypeScript и переносит в итоговый образ JavaScript, шаблон и рабочие зависимости. Запускает `node frontend.js` на внутреннем порту 3000.
- `backend/Dockerfile` устанавливает зависимости из `requirements.txt` и запускает `gunicorn --bind 0.0.0.0:3001 --workers 2 backend:app`.
- `nginx/Dockerfile` копирует `default.conf` в `/etc/nginx/conf.d/default.conf`.

В `nginx/default.conf` настройте два маршрута.

```nginx
location /api/ {
    proxy_pass http://backend:3001/;
}

location / {
    proxy_pass http://frontend:3000;
}
```

Завершающий слеш в `proxy_pass` для `/api/` убирает префикс `/api/`. Так публичный запрос `/api/cat_get` приходит во Flask как `/cat_get`.

В корне создайте `compose.yaml`.

```yaml
services:
  backend:
    build: ./backend
    expose:
      - "3001"

  frontend:
    build: ./frontend
    expose:
      - "3000"
    depends_on:
      - backend

  nginx:
    build: ./nginx
    ports:
      - "80:80"
    depends_on:
      backend:
        condition: service_started
        restart: true
      frontend:
        condition: service_started
        restart: true
```

Compose автоматически создаёт сеть проекта и разрешает в ней имена `frontend` и `backend`. Поле `expose` объявляет внутренние порты. Доступ с хоста даёт только `ports`, которое указано для Nginx. Перед запуском убедитесь, что порт 80 на хосте свободен.

Если вы вручную повторили слияние и перенос файлов, но хотите взять готовый код и конфигурацию из файла решения, выполните команды ниже. Укажите путь к скачанному `kitty-startup-task.bundle`.

```bash
git fetch ../kitty-startup-task.bundle refs/heads/main
git restore --source FETCH_HEAD -- .gitignore README.md INSTRUCTION.md compose.yaml frontend backend nginx
```

## 5. Соберите и запустите

Выполните из каталога с `compose.yaml`.

```bash
docker compose config
docker compose build
docker compose up -d
docker compose ps
```

Все три сервиса должны быть в состоянии `Up`. Откройте [http://localhost](http://localhost) и убедитесь, что отображается изображение котика.

## 6. Проверьте критерии сдачи

```bash
curl --noproxy '*' -fsS http://localhost/
curl --noproxy '*' -fsS http://localhost/api/cat_get
docker compose ps
curl --noproxy '*' -sS --max-time 5 http://localhost:3001/cat_get
curl --noproxy '*' -sS --max-time 5 http://localhost:3000/
```

- Первый запрос возвращает HTML с тегом `img`.
- Второй возвращает HTTPS-адрес изображения обычным текстом.
- В `docker compose ps` только у Nginx есть привязка вроде `0.0.0.0:80->80/tcp`. Записи `3000/tcp` и `3001/tcp` обозначают внутренние порты.
- Запросы к `localhost:3001` и `localhost:3000` с хоста завершаются ошибкой подключения, если на этих портах отсутствуют другие приложения.

Проверьте запрос из контейнера фронтенда к бэкенду по имени сервиса.

```bash
docker compose exec -T frontend node -e 'fetch("http://backend:3001/cat_get").then(async r => { if (!r.ok) throw new Error(String(r.status)); console.log(await r.text()); })'
```

Если страница или API не открываются, проверьте состояние контейнеров и журнал.

```bash
docker compose ps -a
docker compose logs --tail=50 nginx frontend backend
```

HTTP 502 может означать, что внешний API недоступен. Проверьте журналы бэкенда и доступ к `api.thecatapi.com`. Ошибка `address already in use` при старте Nginx означает, что нужно освободить порт 80 на хосте.

## 7. Зафиксируйте и сдайте

Если выполняли шаги вручную, добавьте файлы проекта в коммит. Исключите локальные `node_modules/`, `dist/`, `__pycache__/` и `*.pyc` через `.gitignore`.

```bash
git add .gitignore README.md INSTRUCTION.md compose.yaml frontend backend nginx
git diff --cached --check
git commit -m "Integrate Kitty app and run it with Docker Compose"
```

Убедитесь, что в `git status --short --branch` появилась только строка с именем ветки, а в графе истории видны слияния.

```bash
git status --short --branch
git log --graph --oneline --all
```

Если сдаёте работу ссылкой на GitHub, укажите свой форк или репозиторий для сдачи и отправьте в него готовую `main`. Подставьте имя своего аккаунта и адрес нужного репозитория.

```bash
git remote add submission https://github.com/YOUR-USERNAME/kitty-startup-task.git
git push -u submission main
```

После проверки остановите проект командой `docker compose down`.

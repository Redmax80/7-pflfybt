# Котики в мир

Практическое задание по интеграции фронтенда и бэкенда и запуску проекта через Docker Compose.

```bash
docker compose build
docker compose up -d
```

- Фронтенд открывается на [http://localhost](http://localhost).
- API возвращает URL изображения по адресу [http://localhost/api/cat_get](http://localhost/api/cat_get).
- Nginx публикует порт 80. Фронтенд и бэкенд доступны внутри сети Compose по именам сервисов.

[Пошаговая инструкция по выполнению и проверке задания](INSTRUCTION.md)

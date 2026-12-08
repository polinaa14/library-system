# Система управления библиотечными ресурсами (прототип MVP)

Курсовая работа по дисциплине «Архитектура клиент-серверных приложений». Микросервисная архитектура: API Gateway (GraphQL) + 4 сервиса + MongoDB. Стек: TypeScript, Node.js 22, Express, Apollo Server, MongoDB, Docker, Kubernetes, Jenkins.

## Состав

| Компонент | Порт | Назначение | БД |
|---|---|---|---|
| gateway | 4000 | GraphQL API, проверка JWT и ролей, веб-клиент | — |
| user-service | 4001 | регистрация, вход, пользователи | users_db |
| catalog-service | 4002 | каталог книг, учёт экземпляров | catalog_db |
| loan-service | 4003 | выдача и возврат, штрафы, журнал событий | loans_db |
| report-service | 4004 | популярные книги, просрочки, сводка | — |

Контракт GraphQL — `schema.graphql`.

## Запуск (Docker Compose)

```bash
docker compose up --build -d
docker compose run --rm seed        # тестовые данные
docker compose ps                   # скриншот №1: все контейнеры Up/healthy
```

Откройте http://localhost:4000 (веб-клиент) и http://localhost:4000/graphql (песочница Apollo).

Тестовые учётные записи:
- библиотекарь: `librarian@library.local` / `Admin123!`
- читатель: `reader@library.local` / `Reader123!`

## Примеры запросов GraphQL

```graphql
mutation { login(email: "reader@library.local", password: "Reader123!") { token user { fullName role } } }
```
Токен передаётся в заголовке `Authorization: Bearer <token>`.

```graphql
query { books(query: "код") { id title authors availableCopies } }
mutation { borrowBook(bookId: "<id>") { id dueAt status } }
query { myLoans { bookTitle dueAt status fine } }
mutation { returnBook(loanId: "<id>") { status fine } }
query { summary { totalBooks totalLoans activeLoans overdueLoans } }   # только библиотекарь
```



## Тесты и проверка типов

```bash
cd loan-service && npm install && npm test      # бизнес-логика выдач (node:test)
cd report-service && npm install && npx tsx --test test/*.test.ts
cd <сервис> && npm run typecheck
```

## CI/CD
`Jenkinsfile`: Checkout → Install → Typecheck → Test → Build images → Push → Deploy (kubectl).
Реестр и креды (`registry-creds`, `kubeconfig`) настраиваются в Jenkins.

## Безопасность
Секреты в `docker-compose.yml` и `k8s/01-secret.yaml` — учебные. В реальной среде выносить в хранилище секретов.

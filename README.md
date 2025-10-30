# 🧩 Prueba Técnica – Sistema Distribuido (Customers / Orders / Lambda Orchestrator)

Este repositorio contiene un **sistema distribuido mínimo** compuesto por dos APIs independientes —**Customers API** y **Orders API**— y un **Lambda Orchestrator** que coordina la creación y confirmación de pedidos.  
Cada servicio es autónomo, documentado con **OpenAPI 3.0**, y se despliega en contenedores con **Docker Compose**.

---

## 🚀 Instalación y despliegue

### 1️⃣ Instalar dependencias

Cada servicio tiene sus propias dependencias Node.js:

```bash
cd customers-api && npm install
cd ../orders-api && npm install
cd ../lambda-orchestrator && npm install
```

### 2️⃣ Configurar variables de entorno

Cada carpeta contiene un archivo `.env.example`. Cópialo y ajusta los valores según tu entorno:

```bash
cp customers-api/.env.example customers-api/.env
cp orders-api/.env.example orders-api/.env
cp lambda-orchestrator/.env.example lambda-orchestrator/.env
```

### 3️⃣ Construir los contenedores

```bash
docker-compose build
```

### 4️⃣ Levantar los servicios

```bash
docker-compose up -d
```

### 5️⃣ Verificar estado

```bash
curl http://localhost:3001/health  # Customers API
curl http://localhost:3002/health  # Orders API
```

---

## ⚙️ Servicios

### 🧾 Customers API (`:3001`)

Servicio REST para **gestión de clientes**.  
Permite crear, actualizar, listar, buscar y eliminar clientes, además de un endpoint interno para consumo de otros servicios.

- **Documentación Swagger:**
  ```
  http://localhost:3001/docs
  ```

---

### 📦 Orders API (`:3002`)

Servicio REST para **gestión de productos y pedidos**.  
Valida clientes mediante el endpoint interno de Customers API y gestiona stock e idempotencia.

- **Documentación Swagger:**
  ```
  http://localhost:3002/docs
  ```

---

### ☁️ Lambda Orchestrator

Servicio **Serverless (Node 22)** que orquesta el flujo completo de creación y confirmación de pedidos.

- **Endpoint:**

  ```
  POST /orchestrator/create-and-confirm-order
  ```

- **Ejemplo de request:**

  ```json
  {
    "customer_id": 1,
    "items": [{ "product_id": 2, "qty": 3 }],
    "idempotency_key": "abc-123",
    "correlation_id": "req-789"
  }
  ```

- **Ejemplo de response (201):**

  ```json
  {
    "success": true,
    "correlationId": "req-789",
    "data": {
      "customer": { "id": 1, "name": "ACME", "email": "ops@acme.com" },
      "order": {
        "id": 101,
        "status": "CONFIRMED",
        "total_cents": 389700,
        "items": [
          {
            "product_id": 2,
            "qty": 3,
            "unit_price_cents": 129900,
            "subtotal_cents": 389700
          }
        ]
      }
    }
  }
  ```

- **Ejecución local con Serverless Offline:**
  ```bash
  cd lambda-orchestrator
  npm run dev
  # Prueba el endpoint
  curl -X POST http://localhost:3000/orchestrator/create-and-confirm-order     -H 'Content-Type: application/json'     -d '{"customer_id":1,"items":[{"product_id":1,"qty":2}],"idempotency_key":"abc-123"}'
  ```

---

## 🗄️ Base de datos

La base se inicializa automáticamente al levantar los contenedores.

Tablas incluidas:

- `customers(id, name, email, phone, created_at)`
- `products(id, sku, name, price_cents, stock, created_at)`
- `orders(id, customer_id, status, total_cents, created_at)`
- `order_items(id, order_id, product_id, qty, unit_price_cents, subtotal_cents)`
- `idempotency_keys(key, target_type, target_id, status, response_body, created_at, expires_at)`

Scripts:

```bash
db/schema.sql   # definición de tablas
db/seed.sql     # datos iniciales
```

---

📄 **Autor:** Andrea Soriano
📅 **Fecha:** Octubre 2025  
🛠️ **Stack:** Node.js 22 · Express · Serverless Framework · MySQL · Docker · Swagger UI

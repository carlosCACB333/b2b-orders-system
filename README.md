# B2B Orders System

Sistema de gestión de pedidos B2B basado en microservicios y orquestación mediante AWS Lambda.

---

## 🎯 Descripción General

Sistema empresarial para la gestión de pedidos B2B que permite:

- **Gestión de Clientes**: CRUD completo con validación de datos
- **Gestión de Productos**: Control de inventario y precios
- **Gestión de Órdenes**: Creación, confirmación y cancelación de pedidos
- **Orquestación**: Lambda function para procesos complejos de negocio
- **Idempotencia**: Manejo de operaciones idempotentes para prevenir duplicados
- **Trazabilidad**: Sistema de correlation ID para seguimiento de requests

---

## 🏗 Arquitectura

### Microservicios

El sistema está dividido en 3 componentes principales:

```
┌─────────────────────────────────────────────────────────────┐
│                    Lambda Orchestrator                       │
│              (AWS Lambda / Serverless Offline)               │
└────────────┬────────────────────────┬───────────────────────┘
             │                        │
             ▼                        ▼
    ┌────────────────┐      ┌────────────────────┐
    │  Customers API │      │    Orders API      │
    │   (Express)    │      │    (Express)       │
    └────────┬───────┘      └────────┬───────────┘
             │                        │
             └────────┬───────────────┘
                      ▼
              ┌───────────────┐
              │  MySQL DB     │
              └───────────────┘
```

### Componentes

1. **Customers API** (`customers-api/`)

   - Gestión de clientes
   - Soft delete de registros

2. **Orders API** (`orders-api/`)

   - Gestión de productos
   - Gestión de órdenes
   - Control de inventario
   - Validación de stock
   - Idempotencia en operaciones críticas

3. **Lambda Orchestrator** (`lambda-orchestrator/`)
   - Orquestación de procesos de negocio
   - Creación y confirmación automática de órdenes
   - Comunicación entre microservicios

---

## ✨ Principios y Buenas Prácticas

### 1. **Clean Architecture**

El código está organizado en capas con separación de responsabilidades:

```
Controllers → Services → Repositories → Database
```

- **Controllers**: Manejo de requests HTTP y responses
- **Services**: Lógica de negocio
- **Repositories**: Acceso a datos y queries
- **DTOs**: Validación y transformación de datos

### 2. **SOLID Principles**

- **Single Responsibility**: Cada clase tiene una única responsabilidad
- **Dependency Inversion**: Uso de inyección de dependencias con TypeDI
- **Interface Segregation**: Interfaces específicas por contexto

### 3. **Validation & Type Safety**

- **TypeScript** para type safety en tiempo de desarrollo
- **class-validator** para validación de DTOs
- **class-transformer** para transformación de datos
- Validación en capas (DTO → Service → Repository)

### 4. **Error Handling**

```typescript
// Excepciones personalizadas con códigos HTTP
throw new NotFoundException(`Customer with ID ${id} not found`);
throw new BadRequestException("Insufficient stock");
```

- Middleware centralizado de manejo de errores
- Excepciones tipadas por código HTTP
- Mensajes descriptivos de error

### 5. **Logging & Monitoring**

```typescript
// Winston logger con rotación de archivos
logger.info("Order created", { orderId, correlationId });
logger.error("Failed to process order", { error, correlationId });
```

- **Winston** para logging estructurado
- Archivos de log con rotación diaria
- Niveles de log separados (debug/error)
- Correlation ID para trazabilidad

### 6. **Database Best Practices**

- **Prisma ORM** para type-safe database access
- Migraciones versionadas
- Soft delete para registros históricos
- Transacciones para operaciones críticas
- Timestamps automáticos (createdAt/updatedAt)

### 7. **Idempotency**

```typescript
// Garantía de idempotencia en operaciones críticas
await executeWithIdempotency(idempotencyKey, "order_creation", async () => {
  return await createOrder(data);
});
```

- Keys de idempotencia con expiración
- Prevención de operaciones duplicadas
- Cache de respuestas exitosas

### 8. **API Design**

- RESTful API design
- Versionado de API (`/api/v1`)
- Respuestas consistentes con estructura estándar
- CORS configurado
- Health check endpoints

### 9. **Security**

- Autenticación con JWT
- Middleware de autenticación
- Validación de inputs
- Variables de entorno para secrets
- CORS habilitado con configuración

### 10. **DevOps & Deployment**

- **Docker** multi-stage builds
- **Docker Compose** para orquestación local
- Separación de entornos (dev/prod)
- Health checks en servicios
- Makefile para comandos comunes
- Serverless Framework para Lambda

---

## 🛠 Stack Tecnológico

### Backend

- **Node.js** con **TypeScript**
- **Express.js** - Framework web
- **Prisma** - ORM
- **TypeDI** - Dependency Injection
- **class-validator** - Validación
- **class-transformer** - Transformación de datos

### Database

- **MySQL 9.5**

### Testing

- **Vitest** - Testing framework

### DevOps

- **Docker** & **Docker Compose**
- **Serverless Framework** - AWS Lambda deployment
- **SWC** - Compilador rápido de TypeScript

### Logging & Monitoring

- **Winston** - Logging
- **Morgan** - HTTP request logging

### Security

- **JWT** - Autenticación
- **bcrypt** - Hashing de passwords
- **CORS** - Cross-Origin Resource Sharing

---

## 📁 Estructura del Proyecto

```
b2b-orders-system/
├── customers-api/              # Microservicio de Clientes
│   ├── prisma/
│   │   ├── schema.prisma      # Schema de base de datos
│   │   └── migrations/        # Migraciones de DB
│   ├── src/
│   │   ├── controllers/       # Controllers HTTP
│   │   ├── services/          # Lógica de negocio
│   │   ├── repositories/      # Acceso a datos
│   │   ├── dtos/              # Data Transfer Objects
│   │   ├── interfaces/        # TypeScript interfaces
│   │   ├── middlewares/       # Middlewares Express
│   │   ├── routes/            # Definición de rutas
│   │   ├── config/            # Configuración
│   │   └── utils/             # Utilidades
│   ├── test/                  # Tests unitarios
│   ├── Dockerfile             # Docker multi-stage
│   └── package.json
│
├── orders-api/                 # Microservicio de Órdenes
│   ├── prisma/
│   ├── src/
│   │   ├── clients/           # Clientes HTTP
│   │   ├── controllers/
│   │   ├── services/
│   │   ├── repositories/
│   │   └── ...
│   └── package.json
│
├── lambda-orchestrator/        # Lambda Orchestrator
│   ├── src/
│   │   ├── handler.js         # Lambda handlers
│   │   ├── clients/           # API clients
│   │   ├── exceptions/        # Error handling
│   │   └── config.js          # Configuración
│   ├── serverless.yml         # Serverless config
│   └── package.json
│
├── compose.yml                 # Docker Compose (desarrollo)
├── compose.prod.yml            # Docker Compose (producción)
├── makefile                    # Comandos comunes
└── README.md                   # Este archivo
```

---

## 📦 Requisitos Previos

### Software Necesario

- **Node.js** >= 18.x
- **npm** >= 9.x
- **Docker** >= 20.x
- **Docker Compose** >= 2.x
- **Make** (de no contar con él, ejecutar los comandos directamente definidos en el Makefile)

### Para Deployment en AWS

- **AWS CLI** configurado
- **Serverless Framework** CLI
- Credenciales de AWS con permisos apropiados

---

## ⚙️ Instalación y Configuración

### 1. Clonar el Repositorio

```bash
git clone <repository-url>
cd b2b-orders-system
```

### 2. Configurar Variables de Entorno

Renombrar `.env.example` a `.env`:

```bash
mv .env.example .env

```

---

## 🚀 Cómo Ejecutar

### Ejecutar Con Docker Compose (Makefile)

```bash
# Iniciar los microservicios en modo producción:
make up-prod

# Ejecutar el lambda localmente:
make lambda-up
```

#### Detener Servicios

```bash
make down

# Limpieza completa (incluye imágenes)
make clean


```

Esto levantara los microservicios en:

- Customers API: `http://localhost:3001`
- Orders API: `http://localhost:3002`
- Lambda Orchestrator: `http://localhost:3000`

En la carpeta docs se anexa la colección de Postman para probar las APIs.

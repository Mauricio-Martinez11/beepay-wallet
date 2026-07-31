# BeePay — mini billetera digital
## Funcionalidades

- Registro con nombre, email y contraseña.
- Autenticación mediante JWT.
- Contraseñas protegidas con bcrypt.
- Saldo inicial de Bs 1.000,00.
- Transferencias entre usuarios por email.
- Historial de movimientos enviados y recibidos.
- Validaciones de negocio ejecutadas en el backend.
- Transferencias atómicas con PostgreSQL.
- Estados de carga, éxito y error en el frontend.
- Cuatro tests de las reglas de transferencia.
- Inicio completo mediante Docker Compose.

## Stack

### Frontend

- React
- TypeScript
- Vite
- React Router
- Axios
- Tailwind CSS

### Backend

- Node.js
- Express
- TypeScript
- PostgreSQL
- JWT
- bcrypt
- dotenv
- Zod

### Herramientas adicionales

- Vitest y Supertest para los tests.
- Docker Compose.
- Nginx para servir el frontend dentro de Docker.

## Por qué elegí este stack

- Elegí React porque ya me siento cómodo trabajando con componentes y me ayuda a mantener cada parte de la interfaz separada y ordenada.
- Usé TypeScript tanto en frontend como en backend porque me ayuda a encontrar errores mas rapido y hace más fácil entender qué datos estoy usando.
- Elegí Vite porque es simple de configurar y permite levantar el frontend rápidamente durante el desarrollo.
- Para la API usé Node.js Express porque es directo, fácil de entender y me permite separar las rutas, validaciones y middleware sin complicar demasiado el proyecto.
- Elegí PostgreSQL por comodidad y, sobre todo, porque sus transacciones y bloqueos de filas ayudan a que una transferencia no deje los saldos inconsistentes.
- Usé JWT para identificar al usuario en las rutas protegidas sin tener que guardar sesiones en el servidor.
- Usé bcrypt para no guardar las contraseñas directamente en la base de datos.
- Agregué Zod para validar en el backend los datos que llegan desde el frontend y devolver mensajes claros cuando algo está mal.
- Finalmente, agregué Docker Compose para que se pueda levantar frontend, backend y PostgreSQL con un solo comando.

## Opción 1: levantar todo con Docker

### Requisitos

- Git.
- Docker Desktop abierto y funcionando.

### Comando

Desde la raíz del proyecto:

```powershell
docker-compose up
```

El primer inicio realiza automáticamente lo siguiente:

1. Descarga PostgreSQL 16.
2. Instala las dependencias del frontend y backend dentro de las imágenes.
3. Compila TypeScript.
4. Crea la base `beepay`.
5. Crea las tablas.
6. Ejecuta el seeder.
7. Levanta la API y el frontend.

Servicios disponibles:

| Servicio | Dirección |
|---|---|
| Frontend | `http://localhost:5173` |
| API | `http://localhost:3000` |
| Estado de la API | `http://localhost:3000/api/health` |
| PostgreSQL de Docker | `localhost:5433` |

PostgreSQL se expone en el puerto `5433` para no interferir con una instalación local que utilice el puerto `5432`.

### Detener Docker conservando la información

```powershell
docker-compose down
```

### Eliminar contenedores y datos de PostgreSQL

```powershell
docker-compose down -v
```

## Opción 2: levantar manualmente sin Docker

### Requisitos

- Node.js 22 recomendado.
- npm.
- PostgreSQL 14 o superior.

### 1. Instalar dependencias

Desde la raíz:

```powershell
npm install
npm run install:all
```

### 2. Crear los archivos de entorno

```powershell
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
```

Configurar `backend/.env`:

```env
PORT=3000
DATABASE_URL=postgresql://postgres:TU_PASSWORD@localhost:5432/beepay
JWT_SECRET=REEMPLAZAR_ESTO_POR_UNA_CLAVE
FRONTEND_URL=http://localhost:5173
```

El archivo `frontend/.env` debe contener:

```env
VITE_API_URL=http://localhost:3000/api
```

### 3. Crear la base

Ejecutar en PostgreSQL:

```sql
CREATE DATABASE beepay;
```

### 4. Crear tablas y usuarios demo

```powershell
npm run db:setup
npm run seed
```

### 5. Levantar frontend y backend juntos

```powershell
npm run dev
```

También se pueden levantar en dos terminales:

```powershell
npm run dev --prefix backend
```

```powershell
npm run dev --prefix frontend
```

Abrir `http://localhost:5173`.

No se deben ejecutar simultáneamente `npm run dev` y `docker-compose up`, porque ambos utilizan los puertos 3000 y 5173.

## Usuarios demo

| Nombre | Email | Contraseña |
|---|---|---|
| Mauricio Martinez | `mauri@gmail.com` | `ejemplo123` |
| Lucas | `lucas@gmail.com` | `ejemplo123` |

Ambos comienzan con Bs 1.000 Se puede iniciar sesión con Mauricio y transferir a `lucas@gmail.com`, o al revés.

El seeder está en `backend/src/database/seed.ts` y puede ejecutarse nuevamente sin duplicar usuarios.

## Tests de reglas de negocio

Los tests utilizan automáticamente una base separada llamada `beepay_test`. No modifican ni sobrescriben la base normal `beepay`.

No es necesario:

- Crear manualmente `beepay_test`.
- Crear un archivo `.env.test`.
- Modificar `backend/.env` para ejecutar las pruebas.
- Ejecutar `db:setup` o el seeder antes de los tests.

La única condición es que PostgreSQL esté encendido y que la conexión normal de `backend/.env` sea válida. Al ejecutar el comando, la configuración de Vitest realiza automáticamente lo siguiente:

1. Lee el usuario, contraseña, servidor y puerto desde `backend/.env`.
2. Cambia internamente el nombre `beepay` por `beepay_test`, sin modificar el archivo `.env`.
3. Crea `beepay_test` si todavía no existe.
4. Crea las tablas necesarias dentro de esa base.
5. Limpia únicamente las tablas de `beepay_test` antes de cada prueba.
6. Crea los usuarios temporales Mauricio y Lucas para cada caso.

El archivo `backend/.env.test.example` es opcional. Solo se utiliza si alguien quiere que los tests se conecten con otro usuario, contraseña, servidor o puerto. Para el funcionamiento normal no hay que copiarlo ni modificarlo.

### Ejecutar

```powershell
npm test --prefix backend
```

Se verifican cuatro casos:

1. Rechazo de un monto igual a cero sin alterar saldos.
2. Rechazo por saldo insuficiente.
3. Rechazo de una transferencia al mismo usuario.
4. Transferencia válida con actualización de ambos saldos y registro del movimiento.

Resultado esperado:

```text
Test Files  1 passed
Tests       4 passed
```

## Compilación

Para comprobar frontend y backend:

```powershell
npm run build
```

TypeScript genera las carpetas `dist`. Estas carpetas no se modifican manualmente ni se suben al repositorio.

## Endpoints

| Método | Ruta | Autenticación | Descripción |
|---|---|---|---|
| GET | `/api/health` | No | Comprueba que la API está disponible |
| POST | `/api/auth/register` | No | Registra un usuario y devuelve un JWT |
| POST | `/api/auth/login` | No | Valida las credenciales y devuelve un JWT |
| GET | `/api/me` | Bearer JWT | Devuelve el perfil y saldo del usuario autenticado |
| POST | `/api/transfers` | Bearer JWT | Ejecuta una transferencia |
| GET | `/api/transfers` | Bearer JWT | Devuelve el historial más reciente primero |

Ejemplo de transferencia:

```json
{
  "recipientEmail": "lucas@gmail.com",
  "amount": 125.50,
  "description": "Almuerzo"
}
```

El JWT debe enviarse en las rutas protegidas:

```http
Authorization: Bearer TOKEN
```

## Reglas de negocio

El backend valida que:

1. El monto sea mayor que cero y tenga hasta dos decimales.
2. El emisor tenga saldo suficiente.
3. El emisor y el receptor sean usuarios diferentes.
4. El email del destinatario exista.
5. La transferencia se complete totalmente o no modifique ningún saldo.

## Consistencia de las transferencias

El dinero se guarda como centavos enteros para evitar errores de coma flotante.

Cada transferencia utiliza una conexión específica y una transacción PostgreSQL:

```text
BEGIN
  bloquear al emisor con SELECT ... FOR UPDATE
  validar destinatario y saldo
  descontar al emisor
  acreditar al receptor
  registrar el movimiento
COMMIT
```

Si cualquier operación falla, se ejecuta `ROLLBACK` y PostgreSQL deshace todos los cambios.

La base también protege la información mediante restricciones:

- `balance_cents >= 0`
- `amount_cents > 0`
- `sender_id <> receiver_id`
- Email único por usuario.

## Decisiones técnicas

- Decidí dejar las reglas importantes en el backend porque las validaciones del frontend se pueden evitar fácilmente desde el navegador.
- Para manejar el dinero preferí guardar los montos en centavos. Así trabajo con números enteros y evito problemas con decimales.
- Las transferencias se hacen dentro de una transacción de PostgreSQL porque no quería que un error pudiera descontar dinero sin acreditarlo al otro usuario.
- Normalizo los emails a minúsculas para no tratar `USUARIO@email.com` y `usuario@email.com` como cuentas diferentes.
- Elegí bcrypt con costo 12 para proteger las contraseñas sin hacer que el registro y el login sean demasiado lentos.
- Hice que los JWT duren ocho horas porque me pareció un tiempo razonable para esta aplicación de demostración.
- Usé una sola tabla de transferencias y desde ahí armo los movimientos enviados y recibidos. Me pareció más simple que guardar el historial duplicado.
- Decidí mostrar en el frontend los mensajes que devuelve el backend para que el usuario entienda por qué falló una operación.

## Fuera de alcance

Preferí enfocarme en terminar bien las funciones principales de la billetera y no agregar cosas que el desafío no pedía:

- No agregué filtros ni paginación al historial porque para esta demo una lista simple era suficiente.


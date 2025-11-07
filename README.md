# 📅 Sistema de Reservas y Citas (MVP)

Este proyecto MVP (Producto Mínimo Viable) es una solución Full-Stack para **automatizar la gestión de citas de una PyME**, eliminando el caos de las reservas manuales por teléfono o mensaje.

## ✨ Valor y Optimización para el Cliente

Este sistema demuestra la capacidad de **transformar procesos caóticos en flujos automatizados y sin errores**, centrándose en el valor de negocio:

1.  **Reducción de Carga Administrativa (Automatización):** El front-end interactúa directamente con la base de datos de disponibilidad, liberando al personal de la PyME de la tediosa tarea de verificar horarios manualmente.
2.  **Experiencia de Usuario Mejorada (UX):** El cliente puede ver la disponibilidad en tiempo real, seleccionar las **3 variables clave** (Servicio, Fecha, Hora) de forma intuitiva, y recibir una confirmación inmediata, mejorando la confianza y la satisfacción.
3.  **Registro Centralizado y Fiable:** Todas las reservas se registran en una única fuente de verdad (Firestore), garantizando que no haya sobre-reservas ni errores humanos.

## 🛠️ Stack Tecnológico

| Componente | Tecnología | Propósito |
| :--- | :--- | :--- |
| **Front-end (UI)** | **React** con **Vite** y CSS puro. | Interfaz de usuario reactiva y manejo de estados. |
| **Persistencia/Disponibilidad** | **Google Cloud Firestore** (NoSQL). | Base de datos en tiempo real para **guardar la cita** y **verificar la disponibilidad** (reemplazando la consulta al Google Calendar API en el MVP). |
| **Automatización (Email)** | **Node.js + Express + Nodemailer**. | API *serverless* ligera que se encarga exclusivamente de la tarea de **envío de emails de confirmación** al cliente y notificación a la PyME. |

## 🚀 Funcionalidad Esencial (MVP)

1.  **Formulario Simplificado:** El cliente selecciona obligatoriamente:
    * **Servicio** (de una lista predefinida).
    * **Fecha** (evitando días pasados).
    * **Hora Disponible** (filtrada dinámicamente según la fecha y el servicio).
2.  **Verificación de Disponibilidad en Tiempo Real:** Al seleccionar la fecha, la aplicación consulta Firestore para obtener las citas ya tomadas y solo muestra las horas libres.
3.  **Confirmación de Doble Vía:** Una vez guardada la cita en Firestore, se dispara automáticamente la notificación:
    * Email de confirmación al cliente.
    * Email de notificación a la PyME.

## ⚙️ Cómo Ejecutar Localmente

**Requisitos:** Node.js (v18+), npm, y credenciales de Firebase.

### 1. Back-end (API de Emails)

```bash
# En booking-system-backend
npm install
# Asegúrate de tener tu archivo .env configurado con EMAIL_USER y EMAIL_PASS
node server.js
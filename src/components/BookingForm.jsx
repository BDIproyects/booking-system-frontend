import React, { useState, useEffect } from 'react';
import './BookingForm.css';
import { db } from '../firebase/config';
import { collection, getDocs, addDoc, query, where } from 'firebase/firestore'; // <-- Importamos métodos clave de Firestore

// --- DATOS DE LA PYME ---
const availableServices = [
  { id: 'corte', name: 'Corte de Cabello' },
  { id: 'tinte', name: 'Tinte y Mechas' },
  { id: 'masaje', name: 'Masaje Relajante' },
];

const availableTimes = [
  "09:00", "10:00", "11:00", "12:00",
  "14:00", "15:00", "16:00", "17:00"
];
// -----------------------

const BookingForm = () => {
  // ... [El estado (useState) se mantiene igual] ...
  const [selectedService, setSelectedService] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [statusMessage, setStatusMessage] = useState({ type: '', text: '' });
  const [filteredTimes, setFilteredTimes] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingTimes, setIsLoadingTimes] = useState(false);
  const [clientEmail, setClientEmail] = useState('');

  // Función para obtener las reservas del día y servicio seleccionado
  const fetchAvailableTimes = async () => {
    if (!selectedDate || !selectedService) {
      setFilteredTimes([]);
      return;
    }

    setIsLoadingTimes(true);
    setFilteredTimes([]); // Limpiamos para mostrar carga
    setSelectedTime(''); // Reiniciamos la hora

    try {
      // Crear una consulta para buscar reservas que coincidan con la fecha Y el servicio
      const q = query(
        collection(db, 'bookings'), // La colección se llamará 'bookings'
        where('date', '==', selectedDate),
        where('service', '==', selectedService)
      );

      const querySnapshot = await getDocs(q);
      const occupiedTimes = [];

      querySnapshot.forEach((doc) => {
        // Obtenemos solo el campo 'time' de la reserva
        occupiedTimes.push(doc.data().time);
      });

      // Filtramos los horarios disponibles
      const available = availableTimes.filter(
        (time) => !occupiedTimes.includes(time)
      );

      setFilteredTimes(available);

    } catch (error) {
      console.error("Error al obtener disponibilidad:", error);
      setStatusMessage({ type: 'error', text: 'Error al cargar horarios. Intenta de nuevo.' });
      setFilteredTimes([]);
    } finally {
      setIsLoadingTimes(false);
    }
  };

  // Efecto para llamar a la función de obtención de disponibilidad cuando cambian fecha/servicio
  useEffect(() => {
    fetchAvailableTimes();
  }, [selectedDate, selectedService]); // Dependencias: fecha y servicio


  // Handler para la RESERVA REAL
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!selectedService || !selectedDate || !selectedTime) {
      setStatusMessage({ type: 'error', text: 'Por favor, completa todas las selecciones.' });
      return;
    }

    setIsSubmitting(true);
    setStatusMessage({ type: '', text: '' });

    try {
      // Estructura del objeto de la reserva
      const bookingData = {
        service: selectedService,
        date: selectedDate,
        time: selectedTime,
        // En un proyecto real, se añadirían: nombreCliente, emailCliente, telefono, timestamp...
        createdAt: new Date().toISOString(),
      };

      // 1. Verificar si la hora se ocupó justo antes de enviar (Doble check)
      // Esto es una simplificación de seguridad, pero ayuda a evitar reservas simultáneas.
      const qCheck = query(
        collection(db, 'bookings'),
        where('date', '==', selectedDate),
        where('time', '==', selectedTime),
        where('service', '==', selectedService)
      );
      const checkSnapshot = await getDocs(qCheck);

      if (!checkSnapshot.empty) {
        throw new Error('Lo sentimos, el horario acaba de ser reservado.');
      }

      // 2. ENVIAR A FIRESTORE
      await addDoc(collection(db, 'bookings'), bookingData);

      // Simular el envío de email de confirmación (Paso 8: Nodemailer)

      setStatusMessage({
        type: 'success',
        text: `✅ ¡Reserva confirmada! Guardada en Firestore. Te esperamos el ${selectedDate} a las ${selectedTime}.`,
      });

      // Limpiar el formulario y forzar la recarga de disponibilidad
      setSelectedService('');
      setSelectedDate('');
      setSelectedTime('');
      // fetchAvailableTimes se ejecutará debido al cambio de estado, limpiando los horarios

    } catch (error) {
      console.error("Error al guardar reserva:", error);
      const msg = error.message.includes('reservado')
        ? error.message
        : 'Hubo un error al procesar tu reserva. Intenta de nuevo.';
      setStatusMessage({ type: 'error', text: msg });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Función para obtener la fecha mínima (Hoy)
  const getMinDate = () => {
    // ... [La lógica de getMinDate() se mantiene igual] ...
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };


  return (
    <div className="booking-card">
      <h2>📅 Sistema de Reservas</h2>
      <p>Selecciona tu servicio, fecha y hora.</p>

      <form onSubmit={handleSubmit}>
        {/* Los campos de Servicio y Fecha se mantienen iguales */}

        {/* Campo 1: Servicio */}
        <div className="form-group">
          <label htmlFor="service">Servicio:</label>
          <select
            id="service"
            value={selectedService}
            onChange={(e) => {
              setSelectedService(e.target.value);
            }}
            required
          >
            <option value="" disabled>Selecciona un servicio</option>
            {availableServices.map((service) => (
              <option key={service.id} value={service.id}>
                {service.name}
              </option>
            ))}
          </select>
        </div>

        {/* Campo 2: Fecha */}
        <div className="form-group">
          <label htmlFor="date">Fecha:</label>
          <input
            id="date"
            type="date"
            value={selectedDate}
            onChange={(e) => {
              setSelectedDate(e.target.value);
            }}
            min={getMinDate()}
            required
            disabled={!selectedService}
          />
        </div>

        {/* Campo 3: Email del Cliente (NUEVO CAMPO) */}
        <div className="form-group">
          <label htmlFor="email">Tu Email de Contacto:</label>
          <input
            id="email"
            type="email"
            placeholder="ejemplo@correo.com"
            value={clientEmail}
            onChange={(e) => setClientEmail(e.target.value)}
            required
            disabled={!selectedDate || !selectedService}
          />
        </div>

        {/* Campo 3: Hora */}
        <div className="form-group">
          <label htmlFor="time">Hora Disponible:</label>
          <select
            id="time"
            value={selectedTime}
            onChange={(e) => setSelectedTime(e.target.value)}
            required
            disabled={!selectedDate || isLoadingTimes || filteredTimes.length === 0}
          >
            <option value="" disabled>
              {
                isLoadingTimes
                ? 'Cargando disponibilidad...'
                : !selectedDate
                  ? 'Selecciona primero una fecha'
                  : filteredTimes.length === 0
                  ? 'No hay horarios disponibles'
                  : 'Selecciona una hora'
              }
            </option>
            {filteredTimes.map((time) => (
              <option key={time} value={time}>
                {time}
              </option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          className="submit-button"
          disabled={!selectedService || !selectedDate || !selectedTime || !clientEmail || isSubmitting}
        >
          {isSubmitting ? 'Procesando Reserva...' : 'Confirmar Reserva'}
        </button>
      </form>

      {/* Mensajes de estado */}
      {statusMessage.text && (
        <div className={statusMessage.type === 'success' ? 'success-message' : 'error-message'}>
          {statusMessage.text}
        </div>
      )}
    </div>
  );
};

export default BookingForm;
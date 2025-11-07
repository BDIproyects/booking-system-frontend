// src/components/BookingForm.jsx
import React, { useState, useEffect } from 'react';
import './BookingForm.css';
import { db } from '../firebase/config';
import { collection, getDocs, addDoc, query, where } from 'firebase/firestore'; 

const RENDER_PUBLIC_URL = import.meta.env.VITE_API_URL;
// ------------------------------------------------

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
  // Estado para las 4 variables clave
  const [selectedService, setSelectedService] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [clientEmail, setClientEmail] = useState(''); // <-- Nuevo estado para el Email

  // Estado para UI y Disponibilidad
  const [statusMessage, setStatusMessage] = useState({ type: '', text: '' });
  const [filteredTimes, setFilteredTimes] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingTimes, setIsLoadingTimes] = useState(false);

  const fetchAvailableTimes = async () => {
    if (!selectedDate || !selectedService) {
      setFilteredTimes([]);
      return;
    }

    setIsLoadingTimes(true);
    setFilteredTimes([]); 
    setSelectedTime(''); 

    try {
      const q = query(
        collection(db, 'bookings'),
        where('date', '==', selectedDate),
        where('service', '==', selectedService)
      );

      const querySnapshot = await getDocs(q);
      const occupiedTimes = [];
      querySnapshot.forEach((doc) => {
        occupiedTimes.push(doc.data().time);
      });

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

  useEffect(() => {
    fetchAvailableTimes();
  }, [selectedDate, selectedService]); 

  // Función para obtener la fecha mínima (Hoy)
  const getMinDate = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };


  // Handler para la RESERVA REAL
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!selectedService || !selectedDate || !selectedTime || !clientEmail) { // <-- Validación de Email
      setStatusMessage({ type: 'error', text: 'Por favor, completa todas las selecciones y tu email.' });
      return;
    }

    setIsSubmitting(true);
    setStatusMessage({ type: '', text: '' });

    try {
      const bookingData = {
        service: selectedService,
        date: selectedDate,
        time: selectedTime,
        clientEmail: clientEmail, // <-- GUARDAMOS el email en Firestore
        createdAt: new Date().toISOString(),
      };

      // 1. Doble Check de Disponibilidad antes de escribir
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

      // 3. LLAMAR AL BACK-END PARA ENVIAR EL CORREO
      const serviceName = availableServices.find(s => s.id === selectedService)?.name;
      
      const emailResponse = await fetch(`${RENDER_PUBLIC_URL}/api/send-confirmation`, {
          method: 'POST',
          headers: {
              'Content-Type': 'application/json',
          },
          body: JSON.stringify({
              date: selectedDate,
              time: selectedTime,
              serviceName: serviceName,
              clientEmail: clientEmail,
          }),
      });

      const emailResult = await emailResponse.json();

      // 4. Mostrar mensaje de éxito (o error de email)
      if (emailResult.success) {
          setStatusMessage({
              type: 'success',
              text: `✅ ¡Reserva confirmada! Recibirás un correo en ${clientEmail}.`,
          });
      } else {
          // Reserva guardada en Firestore, pero falló el email
          setStatusMessage({
              type: 'error',
              text: `⚠️ Reserva guardada, pero el envío de correo falló. Verifica las credenciales de la PyME.`,
          });
      }

      // Limpiar el formulario
      setSelectedService('');
      setSelectedDate('');
      setSelectedTime('');
      setClientEmail('');

    } catch (error) {
      console.error("Error al procesar reserva:", error);
      const msg = error.message.includes('reservado')
        ? error.message
        : 'Hubo un error al procesar tu reserva. Intenta de nuevo.';
      setStatusMessage({ type: 'error', text: msg });
    } finally {
      setIsSubmitting(false);
    }
  };


  return (
    <div className="booking-card">
      <h2>📅 Sistema de Reservas</h2>
      <p>Selecciona tu servicio, fecha y hora.</p>

      <form onSubmit={handleSubmit}>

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

        {/* Campo 3: Email del Cliente */}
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

        {/* Campo 4: Hora Disponible */}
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
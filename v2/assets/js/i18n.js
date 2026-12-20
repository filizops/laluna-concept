/* Strings that the scripts write into the page, in the three site languages. */
window.LALUNA_T = (() => {
  const S = {
    en: {
      menu: 'Menu', close: 'Close',
      bk: { sRoom: 'Room', sDates: 'Dates', sNights: n => n + (n === 1 ? ' night' : ' nights'), sGuests: 'Guests', sAcc: 'Accommodation, from', sMeals: 'Meals', sTax: 'Tax and service', sTotal: 'Estimated total, from',
      pickRoom: 'Choose a room to see an estimate', pickDates: 'Choose your dates', tooMany: m => `This room sleeps up to ${m} guests.`, kids: 'Cottages welcome guests aged 12 and over. Families with younger children are very welcome in the villas.',
      guests: (a, c) => a + (a === 1 ? ' adult' : ' adults') + (c ? ', ' + c + (c === 1 ? ' child' : ' children') : ''), undecided: 'Not decided yet', est: 'Indicative estimate from the published rates, before any seasonal changes. The hotel confirms the final rate.',
      subject: 'Booking request', labels: { room: 'Room', arrive: 'Arrival', depart: 'Departure', guests: 'Guests', meal: 'Meal plan', occasion: 'Special occasion', name: 'Name', email: 'Email', phone: 'Phone', message: 'Message' }, hello: 'Hello Laluna,', please: 'I would like to ask about the following stay:' },
      chooseDates: 'Choose your arrival and departure dates.',
      depAfter: 'Departure must be after arrival.',
      opening: 'Opening the booking page…',
      mailOpen: 'Your email app should open with the message ready to send. If it does not, write to ',
      enquiry: 'Enquiry', from: ' from ',
      phases: ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'],
      moonLine: (name, pct) => `Laluna means the moon. Tonight over Portici Bay: ${name.toLowerCase()}, ${pct}% lit.`,
      fullTonight: 'Tonight', fullTomorrow: 'Tomorrow',
      inDays: n => `in ${n} days`,
      locale: 'en-GB', hour12: true
    },
    it: {
      menu: 'Menu', close: 'Chiudi',
      bk: { sRoom: 'Camera', sDates: 'Date', sNights: n => n + (n === 1 ? ' notte' : ' notti'), sGuests: 'Ospiti', sAcc: 'Pernottamento, da', sMeals: 'Pasti', sTax: 'Tasse e servizio', sTotal: 'Totale stimato, da',
      pickRoom: 'Scegli una camera per vedere una stima', pickDates: 'Scegli le date', tooMany: m => `Questa camera ospita fino a ${m} persone.`, kids: 'I cottage accolgono ospiti dai 12 anni in su. Le famiglie con bambini più piccoli sono le benvenute nelle ville.',
      guests: (a, c) => a + (a === 1 ? ' adulto' : ' adulti') + (c ? ', ' + c + (c === 1 ? ' bambino' : ' bambini') : ''), undecided: 'Non ancora deciso', est: 'Stima indicativa dalle tariffe pubblicate, prima delle variazioni stagionali. L’hotel conferma la tariffa definitiva.',
      subject: 'Richiesta di prenotazione', labels: { room: 'Camera', arrive: 'Arrivo', depart: 'Partenza', guests: 'Ospiti', meal: 'Pasti', occasion: 'Occasione speciale', name: 'Nome', email: 'Email', phone: 'Telefono', message: 'Messaggio' }, hello: 'Buongiorno Laluna,', please: 'vorrei informazioni sul seguente soggiorno:' },
      chooseDates: 'Scegli le date di arrivo e partenza.',
      depAfter: 'La partenza deve essere dopo l’arrivo.',
      opening: 'Apro la pagina di prenotazione…',
      mailOpen: 'Si aprirà la tua app di posta con il messaggio pronto da inviare. Se non succede, scrivi a ',
      enquiry: 'Richiesta', from: ' da ',
      phases: ['Luna nuova', 'Luna crescente', 'Primo quarto', 'Gibbosa crescente', 'Luna piena', 'Gibbosa calante', 'Ultimo quarto', 'Luna calante'],
      moonLine: (name, pct) => `Laluna vuol dire la luna. Stanotte su Portici Bay: ${name.toLowerCase()}, ${pct}% illuminata.`,
      fullTonight: 'Stanotte', fullTomorrow: 'Domani',
      inDays: n => `tra ${n} giorni`,
      locale: 'it-IT', hour12: false
    },
    es: {
      menu: 'Menú', close: 'Cerrar',
      bk: { sRoom: 'Habitación', sDates: 'Fechas', sNights: n => n + (n === 1 ? ' noche' : ' noches'), sGuests: 'Huéspedes', sAcc: 'Alojamiento, desde', sMeals: 'Comidas', sTax: 'Impuestos y servicio', sTotal: 'Total estimado, desde',
      pickRoom: 'Elige una habitación para ver una estimación', pickDates: 'Elige tus fechas', tooMany: m => `Esta habitación admite hasta ${m} huéspedes.`, kids: 'Los cottages reciben huéspedes de 12 años en adelante. Las familias con niños más pequeños son muy bienvenidas en las villas.',
      guests: (a, c) => a + (a === 1 ? ' adulto' : ' adultos') + (c ? ', ' + c + (c === 1 ? ' niño' : ' niños') : ''), undecided: 'Aún sin decidir', est: 'Estimación orientativa con las tarifas publicadas, antes de cambios de temporada. El hotel confirma la tarifa final.',
      subject: 'Solicitud de reserva', labels: { room: 'Habitación', arrive: 'Llegada', depart: 'Salida', guests: 'Huéspedes', meal: 'Comidas', occasion: 'Ocasión especial', name: 'Nombre', email: 'Correo', phone: 'Teléfono', message: 'Mensaje' }, hello: 'Hola Laluna:', please: 'me gustaría consultar la siguiente estancia:' },
      chooseDates: 'Elige las fechas de llegada y salida.',
      depAfter: 'La salida debe ser posterior a la llegada.',
      opening: 'Abriendo la página de reservas…',
      mailOpen: 'Se abrirá tu aplicación de correo con el mensaje listo para enviar. Si no ocurre, escribe a ',
      enquiry: 'Consulta', from: ' de ',
      phases: ['Luna nueva', 'Luna creciente', 'Cuarto creciente', 'Gibosa creciente', 'Luna llena', 'Gibosa menguante', 'Cuarto menguante', 'Luna menguante'],
      moonLine: (name, pct) => `Laluna significa la luna. Esta noche sobre Portici Bay: ${name.toLowerCase()}, iluminada al ${pct}%.`,
      fullTonight: 'Esta noche', fullTomorrow: 'Mañana',
      inDays: n => `en ${n} días`,
      locale: 'es-ES', hour12: false
    }
  };
  const lang = (document.documentElement.lang || 'en').slice(0, 2);
  return S[lang] || S.en;
})();

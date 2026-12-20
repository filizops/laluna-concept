/* Strings that the scripts write into the page, in the three site languages. */
window.LALUNA_T = (() => {
  const S = {
    en: {
      menu: 'Menu', close: 'Close',
      chooseDates: 'Choose your arrival and departure dates.',
      depAfter: 'Departure must be after arrival.',
      opening: 'Opening the Laluna booking page in a new tab…',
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
      chooseDates: 'Scegli le date di arrivo e partenza.',
      depAfter: 'La partenza deve essere dopo l’arrivo.',
      opening: 'Apro la pagina di prenotazione di Laluna in una nuova scheda…',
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
      chooseDates: 'Elige las fechas de llegada y salida.',
      depAfter: 'La salida debe ser posterior a la llegada.',
      opening: 'Abriendo la página de reservas de Laluna en una nueva pestaña…',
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

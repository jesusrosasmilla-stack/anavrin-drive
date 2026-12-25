// Contenido del manual de uso: lo muestran la app (web/manual.js) y el PDF (tools/manual-pdf.mjs).
// Al cambiar un texto o una captura, ejecuta también "npm run manual" para rehacer el PDF.
// Cada función: para = para qué sirve, pasos = cómo se usa, ojo = ten en cuenta, fotos = cuántas capturas hay en manual/<id>-N.webp.
// Lo que va entre *asteriscos* sale en negrita. Aquí no van las funciones de administración: este archivo es público.

export const BASICO = {
  pasajero: ['Entra con Google o con tu celular.', 'Toca *¿A dónde vas?* y elige tu destino.', 'Elige el auto. El precio es cerrado.', 'Confirma dónde te recogen.', 'Revisa la placa y dile tu código de 4 dígitos al conductor cuando subas.', 'Al llegar, paga en efectivo y califica.'],
  conductor: ['Regístrate con tu celular y sube tus 12 fotos.', 'Espera la aprobación de ANAVRIN.', 'Toca *Conectarme* y deja la app abierta.', 'Acepta un pedido y ve por el pasajero.', 'Toca *Llegué* y escribe el código que te diga.', 'Toca *Finalizar viaje* y cobra en efectivo.']
};

export const CAPITULOS = [
  { app: 'pasajero', titulo: 'Empezar', sub: 'Entrar a la app, crear tu cuenta y conocer la pantalla principal.', temas: [
    { id: 'rol', titulo: 'Elegir pasajero o conductor', fotos: 1, para: 'Es la primera pantalla. Le dice a la app si vas a pedir viajes o a manejar.',
      pasos: ['Abre *drive.anavrinengineering.com* en tu celular.', 'Toca *Pasajero* o *Conductor*.', 'Más adelante puedes cambiar de rol desde tu cuenta.'], ojo: 'Cuando hay una versión nueva, la app muestra un aviso con el botón «Actualizar».' },
    { id: 'crear-cuenta', titulo: 'Crear tu cuenta de pasajero', fotos: 2, para: 'Guarda tu nombre, tus viajes y tus puntos.',
      pasos: ['Entra con Google, o con tu celular y el código de 6 dígitos que llega por SMS.', 'Escribe tu nombre y apellidos y acepta los términos.'], ojo: 'Tu cuenta queda activa al instante. Si entras con Google, el celular es opcional.' },
    { id: 'ubicacion', titulo: 'Permitir tu ubicación', fotos: 1, para: 'Permite que el conductor llegue justo a donde estás, sin que escribas tu dirección.',
      pasos: ['Toca el botón para activar la ubicación.', 'Acepta el permiso que muestra tu celular.'], ojo: 'Si no quieres dar permiso, puedes marcar el punto en el mapa o escribir la dirección.' },
    { id: 'demostracion', titulo: 'Ver la demostración', fotos: 2, para: 'Te enseña un viaje completo, como pasajero y como conductor, sin pedir un auto de verdad.',
      pasos: ['Toca *Ver demostración* en el inicio.', 'Avanza con *Siguiente* o salta con *Ir al viaje*.', 'Toca *Salir* cuando quieras.'], ojo: 'En la demostración no se envía ni se cobra nada.' },
    { id: 'inicio', titulo: 'Pantalla de inicio', fotos: 1, para: 'Es el punto de partida: ves el mapa, los autos cercanos y el cuadro para decir a dónde vas.',
      pasos: ['Toca *¿A dónde vas?* para pedir un viaje.', 'Con los botones del mapa acercas, vuelves a tu ubicación, ves la vista satelital o abres Google Maps.', 'Abajo están *Inicio*, *Servicios*, *Actividad* y *Cuenta*.', 'Sube o baja la hoja con el dedo para ver más mapa o más opciones.'] },
    { id: 'apariencia', titulo: 'Modo oscuro y modo claro', fotos: 1, para: 'Cambia los colores para que veas bien la pantalla de día o de noche.',
      pasos: ['Toca el botón de la luna o el sol sobre el mapa.', 'También está en *Cuenta*, en *Apariencia*: Automático, Claro u Oscuro.'], ojo: 'La app abre en oscuro si nunca lo has cambiado.' }
  ] },
  { app: 'pasajero', titulo: 'Pedir un viaje', sub: 'Decir a dónde vas, elegir el auto y confirmar dónde te recogen.', temas: [
    { id: 'planificar', titulo: 'Planificar el viaje', fotos: 1, para: 'Aquí indicas de dónde sales y a dónde vas.',
      pasos: ['Revisa el punto de recogida. Puedes cambiarlo.', 'Escribe tu destino, o elige casa, trabajo, un lugar guardado o uno reciente.', 'Toca la estrella de un lugar para guardarlo.'], ojo: 'Para ir a otra ciudad usa *Buscar en otra ciudad*.' },
    { id: 'buscar-direccion', titulo: 'Buscar una dirección', fotos: 1, para: 'Encuentra calles, negocios y lugares conocidos mientras escribes.',
      pasos: ['Escribe el nombre o la dirección.', 'Toca el resultado correcto. Se abren directamente los autos y precios.'], ojo: 'También puedes pegar coordenadas o un enlace largo de Google Maps. Los enlaces cortos no funcionan.' },
    { id: 'marcar-mapa', titulo: 'Marcar un punto en el mapa', fotos: 1, para: 'Sirve cuando el lugar no tiene una dirección clara o no sale en la búsqueda.',
      pasos: ['Toca *Establece la ubicación en el mapa*.', 'Mueve el mapa hasta que el pin quede en el lugar.', 'Confirma el punto.'] },
    { id: 'elegir-auto', titulo: 'Elegir el auto y ver el precio', fotos: 1, para: 'Compara los servicios con su precio, hora de llegada y capacidad.',
      pasos: ['Toca el servicio que prefieres.', 'Revisa el precio.', 'Toca *Elegir*.'], ojo: 'El precio es cerrado: se calcula por la distancia y no sube por el tráfico. Hoy se paga solo en efectivo. Yape, Plin y tarjeta aparecen como «Próximamente».' },
    { id: 'servicios', titulo: 'Los servicios, uno por uno', fotos: 1, para: 'La pestaña Servicios reúne todos los tipos de viaje. Toca uno y la app te lleva a elegir el destino.',
      tabla: [['Go', 'Viaje económico de todos los días.'], ['Prioridad', 'Para cuando tienes prisa.'], ['Confort', 'Auto más cómodo.'], ['Espera y Ahorra', 'Pagas menos si puedes esperar.'], ['Black', 'Servicio premium.'], ['XL', 'Hasta 6 pasajeros.'], ['Moto', 'Una persona, en moto.'], ['Mototaxi', 'Trayectos cortos en mototaxi.'], ['Pet', 'Viajes con tu mascota.'], ['Ella', 'Solo conductoras mujeres verificadas.'], ['Acceso', 'Para personas en silla de ruedas.'], ['Envíos Moto y Auto', 'Mandar o recibir paquetes. Por chat, dile al conductor quién lo recibe.']],
      ojo: 'Hoy el pedido llega a todos los conductores conectados de tu ciudad, sin separar por tipo de vehículo. «Ella» sí se filtra: solo llega a conductoras verificadas. Confirma por chat que el vehículo te sirve. Renta todavía no está disponible.' },
    { id: 'mas-opciones', titulo: 'Más opciones del viaje', fotos: 1, para: 'Ajusta el viaje a lo que necesitas antes de pedirlo.',
      pasos: ['Indica cuántos pasajeros van y si hay silla de ruedas.', 'Activa *Prefiero conductora mujer* si la quieres.', 'Elige el ambiente: silencio, conversar, música o aire frío.'], ojo: 'El ambiente y el número de pasajeros todavía no le llegan al conductor. Díselo por chat.' },
    { id: 'conductora', titulo: 'Conductora mujer', fotos: 2, para: 'El pedido llega solo a mujeres que ANAVRIN verificó, al mismo precio.',
      pasos: ['Activa *Prefiero conductora mujer*, o elige el servicio *Ella*.', 'Si en 1 minuto ninguna acepta, elige *Seguir esperando* o *Buscar con todos*.'] },
    { id: 'recogida', titulo: 'Confirmar dónde te recogen', fotos: 1, para: 'Evita que el conductor llegue a la puerta equivocada.',
      pasos: ['Mira el punto en el mapa antes de pedir.', 'Si no es correcto, muévelo.', 'Confirma y la app empieza a buscar.'], ojo: 'Si mueves el punto, el precio se calcula otra vez y lo vuelves a aceptar.' },
    { id: 'buscar-conductor', titulo: 'Buscar conductor', fotos: 2, para: 'Avisa a los conductores conectados y te muestra cómo va la búsqueda.',
      pasos: ['Espera mientras avanza la barra, hasta 3 minutos.', 'Si ya no quieres el viaje, cancela. No tiene costo.'] }
  ] },
  { app: 'pasajero', titulo: 'Tu conductor en camino', sub: 'Reconocer el auto correcto, hablar con el conductor y cancelar si hace falta.', temas: [
    { id: 'viaje', titulo: 'Pantalla del viaje', fotos: 1, para: 'Reúne todo lo importante: el auto en el mapa, cuánto falta, tu código, la placa y el conductor.',
      pasos: ['Sigue el auto en el mapa.', 'Compara la placa y el modelo antes de subir.', 'Toca la flecha para volver al inicio. El viaje sigue en una franja, con el botón *Ver viaje*.'] },
    { id: 'codigo', titulo: 'Código de 4 dígitos', fotos: 2, para: 'Asegura que subes al auto correcto. Sin tu código, el viaje no puede empezar.',
      pasos: ['Mira tu código en la pantalla del viaje.', 'Díselo al conductor cuando ya estés en el auto.', 'El conductor lo escribe y empieza el viaje.'], ojo: 'Cambia en cada viaje y solo tú lo ves. Tras 5 intentos fallidos se bloquea y puedes crear otro.' },
    { id: 'senal', titulo: 'Señal de encuentro', fotos: 2, para: 'Los dos celulares muestran el mismo lugar del Perú y el mismo color. Así se reconocen de lejos o de noche.',
      pasos: ['Toca *Tu señal* y levanta el celular.', 'El conductor abre *Mi señal*.', 'Si coinciden, es tu auto.'] },
    { id: 'datos-conductor', titulo: 'Datos del conductor', fotos: 1, para: 'Te deja revisar quién te recoge: nombre, foto, calificación, auto, color y placa.',
      pasos: ['Toca los datos de tu conductor.', 'Compara la placa con la del auto que llegó.'], ojo: 'Su foto y la de su auto salen solo si el conductor lo permitió.' },
    { id: 'chat', titulo: 'Chat con el conductor', fotos: 2, para: 'Para ponerse de acuerdo sin mostrar los números de teléfono.',
      pasos: ['Toca *Mensaje*.', 'Escribe o usa una respuesta rápida.', 'Con *+* mandas fotos o tu ubicación. También hay notas de voz.'], ojo: 'Ves cuándo leyó tu mensaje. El chat se cierra al terminar el viaje.' },
    { id: 'llamadas', titulo: 'Llamadas de voz y video', fotos: 2, para: 'Hablar con el conductor por internet, sin dar tu número.',
      pasos: ['Toca *Llamar*.', 'Durante la llamada puedes silenciar, encender la cámara o abrir el chat.', 'Si no puedes contestar, responde «Ahora no puedo, escríbeme».'] },
    { id: 'whatsapp', titulo: 'WhatsApp con el conductor', fotos: 1, para: 'Otra forma de escribirle, si prefieres usar WhatsApp.',
      pasos: ['Toca *WhatsApp* en la tarjeta del conductor.', 'La app abre la conversación.'], ojo: 'Solo funciona si el conductor lo activó. Al usar WhatsApp, el conductor verá tu número. Si no quieres eso, usa el chat de la app.' },
    { id: 'detalles', titulo: 'Detalles del viaje', fotos: 1, para: 'Junta en una sola hoja la ruta, el código, el precio y la forma de pago.',
      pasos: ['Toca los tres puntos junto al punto de recogida.', 'Desde ahí también puedes compartir o cancelar.'] },
    { id: 'avisos', titulo: 'Avisos del viaje', fotos: 1, para: 'Te recuerdan lo que toca hacer en cada momento: tener listo tu código y el efectivo, saber que el conductor está llegando o que ya llegó, ponerte el cinturón y conocer tu hora de llegada.',
      pasos: ['Acepta las notificaciones para recibirlos cuando salgas de la app.'], ojo: 'El celular puede pausarlos si la app queda mucho tiempo en segundo plano.' },
    { id: 'cancelar', titulo: 'Cancelar con motivo', fotos: 2, para: 'Termina el pedido y le cuenta a ANAVRIN qué pasó.',
      pasos: ['Toca *Cancelar viaje*.', 'Elige un motivo o toca *Omitir*.', 'Confirma.'], ojo: 'Puedes corregir el punto de recogida o buscar otro conductor al mismo precio. Solo se cancela antes de empezar el viaje.' }
  ] },
  { app: 'pasajero', titulo: 'Durante y al final del viaje', sub: 'Jugar, ganar viajes gratis, opinar y revisar tu historial.', temas: [
    { id: 'juego', titulo: 'Juego Ruta del Perú', fotos: 2, para: 'Hace más entretenido el viaje y te da puntos. Respondes preguntas sobre lugares del Perú.',
      pasos: ['Toca *Juega y gana* durante el viaje.', 'Mira la foto y elige tu respuesta.', 'Cada 5 aciertos ganas 50 puntos.'], ojo: 'Solo se juega con un viaje en curso. Hay hasta 30 preguntas por viaje y 600 puntos por día.' },
    { id: 'puntos', titulo: 'Puntos y viaje gratis', fotos: 2, para: 'Con 5,000 puntos pagas un viaje de hasta S/ 15.',
      pasos: ['Mira tu avance en tu tarjeta de puntos.', 'Al llegar a 5,000, elige usar el viaje gratis cuando pidas.'], ojo: 'Si el viaje cuesta más de S/ 15, pagas solo la diferencia. Si se cancela, recuperas los puntos.' },
    { id: 'comentar-auto', titulo: 'Comentar sobre el auto', fotos: 2, para: 'Avisa a ANAVRIN si el auto está limpio, huele bien y tiene buena temperatura.',
      pasos: ['Al minuto de viaje la app pregunta cómo está el auto.', 'Marca pulgar arriba o abajo.', 'Agrega un comentario si quieres.'], ojo: 'El conductor no lo ve. Se envía una vez por viaje.' },
    { id: 'llegada', titulo: 'Llegada y calificación', fotos: 2, para: 'Cierra el viaje, te recuerda cuánto pagar y te deja opinar del conductor.',
      pasos: ['Paga en efectivo el precio que ves.', 'Elige de 1 a 5 estrellas y las etiquetas que correspondan.', 'Envía tu calificación.'], ojo: 'La propina que elijas no se cobra en la app. Entrégala en efectivo.' },
    { id: 'actividad', titulo: 'Actividad', fotos: 1, para: 'Es tu historial: a dónde fuiste, cuándo y cuánto pagaste.',
      pasos: ['Toca *Actividad* en la barra de abajo.', 'Filtra por tipo de viaje.'] },
    { id: 'cuenta', titulo: 'Tu cuenta', fotos: 1, para: 'Reúne tus datos, tu calificación, tus puntos y los ajustes.',
      pasos: ['Vincula tu celular o tu Google.', 'Entra al centro de seguridad.', 'Cambia la apariencia.', 'Abre este *Manual de uso*.', 'Pásate a conductor, lee los documentos legales o cierra sesión.'] }
  ] },
  { app: 'pasajero', titulo: 'Seguridad', sub: 'Pedir ayuda, compartir tu viaje y dejar constancia de lo que pasó.', temas: [
    { id: 'seguridad', titulo: 'Botón Seguridad', fotos: 1, para: 'Pone toda la ayuda en un solo lugar, siempre a la vista sobre el mapa.',
      pasos: ['Toca *Seguridad* durante el viaje.', 'Elige: compartir el viaje, revisar conductor y placa, ver tus contactos, enviar SOS o llamar a la Policía (105).'] },
    { id: 'sos', titulo: 'Alerta SOS', fotos: 2, para: 'Manda tu ubicación y los datos del viaje al equipo de ANAVRIN cuando estás en peligro.',
      pasos: ['Toca *SOS*. Hay 5 segundos para cancelar, o toca *Enviar ya*.', 'Llama al 105 o escribe a tus contactos: el mensaje ya sale listo.', 'Toca *Estoy bien* cuando pase.'], ojo: 'No reemplaza al 105: llama primero, porque el equipo de ANAVRIN puede tardar en ver tu alerta. El conductor no se entera.' },
    { id: 'todo-bien', titulo: 'Pregunta «¿Todo bien?»', fotos: 1, para: 'Cuida tu ruta. Si el auto se aleja del camino o el viaje tarda demasiado, la app te pregunta si estás bien.',
      pasos: ['Responde que todo está bien, o pide ayuda.', 'Si no respondes en 90 segundos, la alerta se envía sola.'], ojo: 'Funciona con la app abierta. Puedes apagarla en el centro de seguridad.' },
    { id: 'contactos', titulo: 'Contactos de confianza', fotos: 1, para: 'Son las personas a las que avisas con un toque si usas SOS.',
      pasos: ['Entra a *Contactos de confianza*.', 'Escribe el nombre y el celular.', 'Toca *Agregar contacto*. Puedes tener hasta 3.'], ojo: 'El mensaje se abre escrito en WhatsApp o SMS, pero tú tocas Enviar. ANAVRIN ve sus números solo para llamarlos si hay una alerta.' },
    { id: 'compartir', titulo: 'Compartir el viaje en vivo', fotos: 2, para: 'Alguien de confianza ve por dónde vas, sin instalar la app.',
      pasos: ['Toca *Compartir*.', 'Elige *Con quien viaja* (incluye el código) o *Con otras personas*.', 'Envía el enlace.'], ojo: 'Se actualiza mientras tengas la app abierta y vence 30 minutos después del viaje. Puedes dejar de compartir cuando quieras.' },
    { id: 'centro-seguridad', titulo: 'Centro de seguridad', fotos: 1, para: 'Aquí dejas configurada tu seguridad antes de viajar.',
      pasos: ['Entra desde *Cuenta*.', 'Agrega tus contactos.', 'Enciende o apaga *Cuidar mi ruta* y *Grabar audio de noche*.', 'Revisa tus grabaciones y los consejos.'] },
    { id: 'grabar', titulo: 'Grabar audio del viaje', fotos: 2, para: 'Guarda lo que se escucha en el auto, por si necesitas una prueba.',
      pasos: ['Toca *Grabar audio* durante el viaje.', 'Elige a quién le enviarás el informe al llegar.', 'De 9 p. m. a 5 a. m. puede empezar sola, si lo activaste.'], ojo: 'El conductor recibe un aviso. Si el aviso no le llega, no se graba.' },
    { id: 'grabaciones', titulo: 'Mis grabaciones', fotos: 1, para: 'Aquí están tus audios. Quedan solo en tu celular.',
      pasos: ['Entra a *Mis grabaciones* en el centro de seguridad.', 'Elige *Escuchar*, *Guardar*, *Enviar* o *Borrar*.'], ojo: 'Se borran solas a los 7 días. Cada una dura hasta 4 horas. Guarda las que necesites conservar.' },
    { id: 'informe', titulo: 'Informe del viaje por WhatsApp', fotos: 2, para: 'Manda a tu persona de confianza un PDF con mapa, horas, conductor, placa, precio e incidentes.',
      pasos: ['Al llegar toca *Enviar informe del viaje*.', 'Toca *Enviar* y elige WhatsApp y a la persona.'], ojo: 'También va un video corto del recorrido y el audio, si grabaste. El último toque lo das tú. ANAVRIN no recibe el informe.' },
    { id: 'samu', titulo: 'Llamar al SAMU', fotos: 1, para: 'En una emergencia médica, te muestra el hospital más cercano y el botón para llamar al 106.',
      pasos: ['Entra a *Servicios* y toca *Salud*.', 'Toca *Llamar al SAMU 106*.'], ojo: 'Esta pantalla no pide un auto ni avisa al hospital. Llama siempre al 106.' }
  ] },
  { app: 'conductor', titulo: 'Para el conductor', sub: 'Registrarte, conectarte, recoger pasajeros y ganar.', temas: [
    { id: 'registro', titulo: 'Registro del conductor', fotos: 2, para: 'Crea la cuenta para manejar con ANAVRIN.',
      pasos: ['Verifica tu celular con el código del SMS. Es obligatorio.', 'Escribe tus datos, los del vehículo, la placa, tu DNI y tu licencia con su vencimiento.', 'Elige tu ciudad.'] },
    { id: 'documentos', titulo: 'Documentos y aprobación', fotos: 2, para: 'Permite a ANAVRIN comprobar quién maneja y con qué auto.',
      pasos: ['Sube 12 fotos: perfil, DNI y licencia por ambos lados, SOAT, tarjeta de propiedad, antecedentes y 4 del auto.', 'Envía y espera la aprobación.', 'Si te piden corregir, cambia lo indicado y envía otra vez.'], ojo: 'SOAT, tarjeta y antecedentes (máximo 3 meses) también pueden ir en PDF. Entra a la app para ver si te aprobaron: no llega SMS.' },
    { id: 'conectarse', titulo: 'Conectarse', fotos: 2, para: 'Avisa que estás disponible para recibir pedidos de tu ciudad.',
      pasos: ['Toca *Conectarme*.', 'Deja la app abierta mientras esperas.', 'Toca *Desconectarme* para descansar.'], ojo: 'ANAVRIN no cobra comisión: 0%. «Ganancias de hoy» vuelve a cero si cierras la app y la abres de nuevo.' },
    { id: 'opciones-conductor', titulo: 'Opciones del conductor', fotos: 1, para: 'Decides qué ve el pasajero y qué pedidos recibes.',
      pasos: ['*Recibir también WhatsApp*: el pasajero verá tu número.', '*Mostrar mi foto y la de mi auto*: te reconocen más rápido.', '*Soy conductora mujer*: recibes pedidos de quienes prefieren conductora. ANAVRIN lo verifica primero.'], ojo: '«Modo regreso a casa» todavía no filtra los viajes hacia tu destino.' },
    { id: 'pedido', titulo: 'Recibir un pedido', fotos: 1, para: 'Te muestra cuánto ganas, dónde recoges y a dónde vas antes de aceptar.',
      pasos: ['Mira el precio, la recogida y el destino.', 'Toca *Aceptar*, o la *X* para dejarlo pasar.'], ojo: 'El pedido es de quien acepta primero.' },
    { id: 'recoger', titulo: 'Recoger al pasajero', fotos: 2, para: 'Te guía hasta el pasajero y comprueba que sea la persona correcta.',
      pasos: ['Sigue la ruta hasta el punto de recogida.', 'Toca *Llegué*. El pasajero recibe un aviso.', 'Pide el código de 4 dígitos y escríbelo para empezar.'] },
    { id: 'terminar', titulo: 'Hacer y terminar el viaje', fotos: 2, para: 'Lleva al pasajero a su destino y registra lo que ganaste.',
      pasos: ['Sigue la ruta en el mapa.', 'Al llegar toca *Finalizar viaje*.', 'Cobra en efectivo el precio que ves.'] },
    { id: 'hablar-pasajero', titulo: 'Hablar con el pasajero', fotos: 1, para: 'Coordinas la recogida sin dar tu número.',
      pasos: ['Usa *Chat* para escribir, mandar fotos, voz o ubicación.', 'Usa *Llamar* para hablar por internet.', 'Usa *Mi señal* para que te reconozca.'], ojo: 'El botón 105 SOS del conductor llama directo a la Policía. No envía una alerta a ANAVRIN.' },
    { id: 'cobrar-gratis', titulo: 'Cobrar un viaje gratis', fotos: 2, para: 'El pasajero usó sus puntos y ANAVRIN te paga lo que el pasajero no paga.',
      pasos: ['El pedido te avisa que es un viaje gratis.', 'Haz el viaje normalmente.', 'Al final ves cuánto te paga ANAVRIN y cuánto cobras en efectivo, si hay diferencia.'] },
    { id: 'cancelar-calificar', titulo: 'Cancelar y calificar', fotos: 2, para: 'Cancelas si no puedes hacer el viaje, y al terminar opinas del pasajero.',
      pasos: ['Para cancelar, elige un motivo y confirma. Solo se puede antes de empezar.', 'Al finalizar, da de 1 a 5 estrellas al pasajero.'] }
  ] }
];
export const foto = (id, n) => 'manual/' + id + '-' + n + '.webp';

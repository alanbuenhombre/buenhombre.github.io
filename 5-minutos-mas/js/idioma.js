// Idioma del juego. Los textos se escriben en español en su sitio y aquí está su versión en inglés; lo que falte se lee en español.
// Orden para elegir: ?lang=en|es en el enlace, lo que la persona escogió antes (la misma llave del portafolio) y el idioma del navegador.
const LLAVE = 'portfolio-lang', vale = (l) => (l === 'es' || l === 'en' ? l : null);
const guardado = () => { try { return vale(localStorage.getItem(LLAVE)); } catch (e) { return null; } };
export const EN = (vale(new URLSearchParams(location.search).get('lang')) || guardado() || ((navigator.language || 'en').toLowerCase().startsWith('es') ? 'es' : 'en')) === 'en';
export function cambiar() { const l = EN ? 'es' : 'en', u = new URL(location.href); try { localStorage.setItem(LLAVE, l); u.searchParams.delete('lang'); } catch (e) { /* sin memoria: va en el enlace */ } if (guardado() !== l) u.searchParams.set('lang', l); if (u.href === location.href) location.reload(); else location.replace(u.href); }

const D = {
  // portada
  'Ya apagaron la luz. Tres vueltas más y a dormir.': 'Lights are out. Three more laps, then bed.', 'Carrera de carros de juguete': 'Toy car race',
  Nivel: 'Level', 'Elegir nivel': 'Choose a level', Carrito: 'Car', 'Ir al taller': 'Go to the workshop', Cargando: 'Loading', Correr: 'Race', 'No cargó. Recarga la página': 'It didn’t load. Reload the page',
  'El cuarto': 'The bedroom', 'La cocina': 'The kitchen', 'El baño': 'The bathroom', 'La sala': 'The living room', 'El pasillo': 'The hallway', 'El camión se escapó. Que no se entere nadie.': 'The truck got out. Nobody can know.',
  'En camino': 'On the way', ', en camino': ', on the way', ', cerrado': ', locked',
  Arrastra: 'Drag', girar: 'steer', 'Dos dedos': 'Two fingers', turbo: 'turbo', Botones: 'Buttons', 'turbo y derrape': 'turbo and drift', Espacio: 'Space', derrape: 'drift', freno: 'brake', sonido: 'sound',
  // tablero
  Vueltas: 'Laps', Vuelta: 'Lap', 'Tu récord': 'Your best', Tiempo: 'Time', Rivales: 'Rivals', Posición: 'Position', Navegación: 'Navigation', Puntos: 'Points', Velocidad: 'Speed', Derrape: 'Drift', Aire: 'Air', 'Última vuelta': 'Final lap', Tacómetro: 'Tachometer', Marcha: 'Gear', Pausa: 'Pause', Sonido: 'Sound', Silenciar: 'Mute', 'Activar sonido': 'Turn sound on',
  // taller
  Taller: 'Workshop', 'Carrito anterior': 'Previous car', 'Carrito siguiente': 'Next car', Elegir: 'Choose', Volver: 'Back', Cerrado: 'Locked', 'Abriendo…': 'Opening…', Aceleración: 'Acceleration', 'No abrió el taller. Intenta otra vez': 'The workshop didn’t open. Try again',
  Camión: 'Truck', Cupé: 'Coupe', Todoterreno: 'Off-roader', Volqueta: 'Dump truck',
  'El de siempre. Aguanta los golpes y no se queja.': 'The old faithful. Takes the hits and never complains.', 'El más rápido. Patina con solo mirarlo.': 'The fastest one. Slides if you so much as look at it.',
  'Sale disparado y no le importa el tapete.': 'Shoots off the line and doesn’t mind the carpet.', 'Lenta para arrancar. Con turbo, cuidado.': 'Slow to get going. With turbo, watch out.',
  // avisos de la carrera
  '¡Vas de primero!': 'You’re in first!', 'Pase cerca': 'Close pass', '¡Lo sacaste!': 'Knocked out!', Empujón: 'Shove', '¡Tremendo salto!': 'Huge jump!', 'Derrape de locura': 'Insane drift', 'Tremendo derrape': 'Huge drift', 'Buen derrape': 'Nice drift', '¡Demolición!': 'Demolition!', 'Bloques al aire': 'Blocks in the air', '¡Chuza!': 'Strike!', '¡Ojo con las bombas!': 'Watch the bombs!',
  // pausa, final y noche
  Seguir: 'Resume', Reiniciar: 'Restart', 'Siguiente nivel': 'Next level', 'Otra vez': 'Again', 'Ir a dormir': 'Go to sleep', 'Buenas noches…': 'Good night…', 'Toca para despertar': 'Tap to wake up', 'Llegaste de primero': 'You came in first', 'Llegaste de segundo': 'You came in second', 'Llegaste de tercero': 'You came in third', 'Llegaste de último': 'You came in last', '¡Ganaste!': 'You won!', Perdiste: 'You lost', 'Mejor vuelta': 'Best lap',
  // subtítulos de las frases en japonés
  '¿Estás… preparado?': 'Are you… ready?', 'Solo te quedan… cinco minutos.': 'You have… five minutes left.', 'De mamá… no se escapa nadie.': 'Nobody… escapes from mom.', 'Perdiste.': 'You lost.', '¿Otra vez…? ¿O a dormir?': 'Again…? Or off to bed?', 'A dormir. Ahora mismo.': 'Go to sleep. Right now.', 'Todavía no puedo… dormirme.': 'I can’t… fall asleep yet.', 'Subiste de nivel. …Magnífico.': 'You leveled up. …Magnificent.', 'Al siguiente nivel… Vamos.': 'To the next level… Let’s go.',
  // subtítulos de las onomatopeyas
  '¡Crunch!': 'Crunch!', '¡Trac!': 'Crack!', '¡Tras!': 'Clang!', '¡Tun!': 'Thud!', '¡Cocotazo!': 'Bonk!', '¡Tremendo golpe!': 'What a hit!', '¡Cataplum!': 'Kaboom!', '¡Adiós, llantas!': 'Goodbye, wheels!', '¡Buuum!': 'Booom!', '¡Boom!': 'Boom!', '¡Crac!': 'Crack!', '¡Cataplás!': 'Crash!', '¡Chas!': 'Smack!', '¡Pum!': 'Bam!', '¡Tan!': 'Clank!', '¡Toc!': 'Knock!', '¡Toma!': 'Take that!', '¡Tenga!': 'There you go!', '¡Zas!': 'Wham!', '¡Pácata!': 'Clatter!', 'Catacrac, catacrac…': 'Clatter, clatter…', '¡Fiuuum!': 'Whoosh!', '¡Ruuum!': 'Vroom!', '¡Ñiiic!': 'Screech!', '¡Boing!': 'Boing!', '¡Plof!': 'Plop!', '¡Cataplof!': 'Kerplop!', '¡Ruedan bombas!': 'Rolling bombs!', 'En sus marcas…': 'On your marks…', '¡Ya!': 'Go!', '¡Solo cinco minutos más!': 'Just five more minutes!', '¡Meta!': 'Finish!', '¡Lo logramos!': 'We did it!',
};
export const tr = (s) => (EN && D[s]) || s;
export const trTodo = (o) => { for (const k in o) o[k] = Array.isArray(o[k]) ? o[k].map(tr) : tr(o[k]); return o; };

// Lo que ya viene escrito en la página se traduce antes de que se vea.
document.documentElement.lang = EN ? 'en' : 'es';
if (EN) {
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const n = w.currentNode, s = n.data.trim(); if (D[s]) n.data = n.data.replace(s, D[s]); }
  for (const e of document.querySelectorAll('[aria-label]')) e.setAttribute('aria-label', tr(e.getAttribute('aria-label')));
}

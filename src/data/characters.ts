import { Character, CharacterArgument, CharacterCategory, DeckOption } from '../types/game';

export const DECK_LABELS: Record<DeckOption, { label: string; description: string }> = {
  mixed: {
    label: 'Mixto',
    description: 'Combina historia, cultura pop y roles de oficina.',
  },
  historical: {
    label: 'Figuras históricas',
    description: 'Genios, líderes y celebridades del pasado.',
  },
  fiction: {
    label: 'Ficción y cultura pop',
    description: 'Héroes, villanos y personajes icónicos.',
  },
  office: {
    label: 'Roles de oficina',
    description: 'Arquetipos del día a día laboral y videollamadas.',
  },
};

export const CATEGORY_BADGE_LABELS: Record<CharacterCategory, string> = {
  historical: 'Historia',
  fiction: 'Ficción',
  office: 'Oficina',
};

interface RawCharacter {
  id: string;
  name: string;
  title: string;
  ability: string;
  category: CharacterCategory;
  survivalArg: string;
  strategyArg: string;
  humorArg: string;
}

function makeCharacter(raw: RawCharacter): Character {
  const args: [CharacterArgument, CharacterArgument, CharacterArgument] = [
    { id: `${raw.id}-surv`, tag: 'Supervivencia', text: raw.survivalArg },
    { id: `${raw.id}-strat`, tag: 'Estrategia', text: raw.strategyArg },
    { id: `${raw.id}-humor`, tag: 'Humor', text: raw.humorArg },
  ];
  return {
    id: raw.id,
    name: raw.name,
    title: raw.title,
    ability: raw.ability,
    category: raw.category,
    arguments: args,
  };
}

const RAW_CHARACTERS: RawCharacter[] = [
  // ==========================================
  // FIGURAS HISTÓRICAS (16)
  // ==========================================
  {
    id: 'hist-davinci',
    name: 'Leonardo da Vinci',
    title: 'Polímata Renacentista',
    ability: 'Puede diseñar un motor con dos remos y un coco, pero tardará 4 años en entregarlo.',
    category: 'historical',
    survivalArg: 'Con dos remos y tela improviso una vela y un filtro solar de agua potable.',
    strategyArg: 'Si me tiran al agua, pierden al único ingeniero capaz de reparar el bote si se pincha.',
    humorArg: 'Además puedo pintar un retrato del naufragio que pagará las vacaciones de todos al volver.',
  },
  {
    id: 'hist-cleopatra',
    name: 'Cleopatra',
    title: 'Última Reina de Egipto',
    ability: 'Habla 9 idiomas y puede negociar un rescate diplomático con cualquier barco pirata.',
    category: 'historical',
    survivalArg: 'Conozco las rutas marítimas del Mediterráneo y sé orientarnos con el viento y el sol.',
    strategyArg: 'Hablo 9 idiomas: si nos cruza un barco extranjero o pirata, soy la única que negocia el rescate.',
    humorArg: 'Nadie en este bote tiene mejor presencia diplomática para conseguirnos camarotes VIP al llegar.',
  },
  {
    id: 'hist-einstein',
    name: 'Albert Einstein',
    title: 'Físico Teórico',
    ability: 'Demuestra matemáticamente que el tiempo en el bote es relativo; no sabe remar.',
    category: 'historical',
    survivalArg: 'Calculo con exactitud las corrientes y el peso ideal para que el bote no se vuelque.',
    strategyArg: 'Preservar la mente más brillante de la historia es una inversión lógica para la humanidad.',
    humorArg: 'Si me dejan aquí, demuestro que el hambre es relativa y el rescate ya ocurrió en otra dimensión.',
  },
  {
    id: 'hist-curie',
    name: 'Marie Curie',
    title: 'Pionera de la Radiactividad',
    ability: 'Brilla en la oscuridad, así que sirve como faro humano para los barcos de rescate.',
    category: 'historical',
    survivalArg: 'Sé purificar agua, desinfectar heridas y evitar infecciones en alta mar.',
    strategyArg: 'Dos premios Nobel a bordo garantizan que cualquier helicóptero de rescate venga a buscarnos.',
    humorArg: 'De noche brillo suavemente, así que ahorramos bengalas y funciono como faro incorporado.',
  },
  {
    id: 'hist-napoleon',
    name: 'Napoleón Bonaparte',
    title: 'Estratega Imperial',
    ability: 'Ocupa poquísimo espacio en el bote, aunque insiste en ser el capitán desde el minuto uno.',
    category: 'historical',
    survivalArg: 'Organizo turnos estrictos de remo, racionamiento y vigilancia para resistir semanas.',
    strategyArg: 'Peso menos y ocupo menos espacio que cualquiera aquí: soy el pasajero más eficiente.',
    humorArg: 'Sin un comandante firme, en diez minutos estarán discutiendo hacia qué lado queda el norte.',
  },
  {
    id: 'hist-frida',
    name: 'Frida Kahlo',
    title: 'Artista Icónica',
    ability: 'Convierte la angustia del naufragio en retratos tan valiosos que todos se harán ricos al volver.',
    category: 'historical',
    survivalArg: 'Tengo una resistencia física y emocional a toda prueba: nunca entro en pánico.',
    strategyArg: 'Mantengo la moral del grupo arriba y convierto esta crisis en una historia legendaria.',
    humorArg: 'Si sobrevivo, los derechos del documental y las pinturas nos jubilan a todos.',
  },
  {
    id: 'hist-tesla',
    name: 'Nikola Tesla',
    title: 'Inventor Visionario',
    ability: 'Promete generar Wi-Fi y corriente alterna usando medusas y electricidad estática.',
    category: 'historical',
    survivalArg: 'Construyo un transmisor de señales de emergencia con piezas de reloj y aluminio.',
    strategyArg: 'Si me echan, se quedan sin la única persona que entiende cómo hacer funcionar la radio.',
    humorArg: 'Estoy a cinco minutos de sacar señal inalámbrica usando dos baterías húmedas y una medusa.',
  },
  {
    id: 'hist-shakespeare',
    name: 'William Shakespeare',
    title: 'Dramaturgo Inglés',
    ability: 'Narra el naufragio en verso tan épico que nadie se aburrirá esperando el rescate.',
    category: 'historical',
    survivalArg: 'Mantengo despierta a la tripulación durante la noche para que nadie pierda el rumbo.',
    strategyArg: '¿De verdad quieren pasar a la historia como los villanos que echaron a Shakespeare al mar?',
    humorArg: 'Ser o no ser arrojado por la borda: promete que nadie se aburrirá mientras esperamos tierra.',
  },
  {
    id: 'hist-darwin',
    name: 'Charles Darwin',
    title: 'Naturalista Evolucionista',
    ability: 'Sabe exactamente qué peces son comestibles y justifica científicamente por qué debe sobrevivir.',
    category: 'historical',
    survivalArg: 'Identifico qué peces, algas y aves son seguros para comer y cuáles son venenosos.',
    strategyArg: 'Conozco las islas y corrientes oceánicas por experiencia directa en el Beagle.',
    humorArg: 'Por pura selección natural, dejar al autor de la evolución fuera del bote sería una ironía imperdonable.',
  },
  {
    id: 'hist-ada',
    name: 'Ada Lovelace',
    title: 'Primera Programadora',
    ability: 'Calcula la ruta óptima de las corrientes marinas de memoria y depura planes absurdos.',
    category: 'historical',
    survivalArg: 'Optimizo las raciones de agua y trazo la ruta matemática más corta hacia la costa.',
    strategyArg: 'Detecto en segundos los errores lógicos en las promesas exageradas de los demás.',
    humorArg: 'Sin mí nadie va a poder depurar el caos de este bote cuando empiece a llover.',
  },
  {
    id: 'hist-mozart',
    name: 'Wolfgang A. Mozart',
    title: 'Compositor Prodigio',
    ability: 'Mantiene el ritmo de los remos con sinfonías improvisadas usando cubetas vacías.',
    category: 'historical',
    survivalArg: 'Marco un compás constante para que todos remen sincronizados y dupliquen la velocidad.',
    strategyArg: 'Reduzco el estrés y evito motines manteniendo un ambiente ligero incluso en tormentas.',
    humorArg: '¿Prefieren cruzar el océano en silencio incómodo o con banda sonora en vivo?',
  },
  {
    id: 'hist-earhart',
    name: 'Amelia Earhart',
    title: 'Pionera de la Aviación',
    ability: 'Excelente navegando por las estrellas, aunque su historial encontrando islas es polémico.',
    category: 'historical',
    survivalArg: 'Domino la navegación astronómica, la lectura de mapas y las señales para aviones.',
    strategyArg: 'Sé exactamente a qué altura y en qué ángulo lanzar señales para que un avión nos vea.',
    humorArg: 'Esta vez prometo no perderme: ya aprendí a revisar el mapa dos veces antes de girar.',
  },
  {
    id: 'hist-socrates',
    name: 'Sócrates',
    title: 'Filósofo Griego',
    ability: 'Responde a cada acusación con otra pregunta hasta que todos olvidan por qué querían echarlo.',
    category: 'historical',
    survivalArg: 'Mantengo la calma y guío decisiones justas para evitar peleas destructivas en el bote.',
    strategyArg: 'Antes de votar por mí, pregúntense: ¿qué hace realmente valiosa a una persona en el mar?',
    humorArg: 'Solo sé que no sé remar, pero puedo hacer que quien me acuse dude de su propia existencia.',
  },
  {
    id: 'hist-marco',
    name: 'Marco Polo',
    title: 'Explorador Mercader',
    ability: 'Trae especias exóticas en los bolsillos para que el pescado crudo sepa a restaurante.',
    category: 'historical',
    survivalArg: 'He sobrevivido meses en rutas extremas y sé racionar recursos escasos sin fallar.',
    strategyArg: 'Conozco puertos, rutas comerciales y cómo negociar ayuda en cualquier costa.',
    humorArg: 'Traigo canela, pimienta y sal en el abrigo: conmigo el pescado crudo sabe a plato gourmet.',
  },
  {
    id: 'hist-galileo',
    name: 'Galileo Galilei',
    title: 'Astrónomo Rebelde',
    ability: 'Construye un telescopio con unos lentes de sol para avistar tierra antes que nadie.',
    category: 'historical',
    survivalArg: 'Leo las estrellas con precisión milimétrica para mantener un rumbo fijo toda la noche.',
    strategyArg: 'Improviso un catalejo con dos lentes para detectar barcos en el horizonte mucho antes.',
    humorArg: 'Y sin embargo... el bote se mueve, sobre todo si dejan a bordo al único que sabe hacia dónde.',
  },
  {
    id: 'hist-juandearco',
    name: 'Juana de Arco',
    title: 'Líder Inspiradora',
    ability: 'Tiene la moral al 200% y es capaz de motivar al grupo a remar contra un huracán.',
    category: 'historical',
    survivalArg: 'Tengo resistencia física y disciplina para cubrir los turnos más duros sin rendirme.',
    strategyArg: 'Cuando todos quieran tirar la toalla, soy quien mantiene unido al equipo hasta llegar.',
    humorArg: 'Con un discurso mío hasta las gaviotas se van a ofrecer voluntarias para empujar el bote.',
  },

  // ==========================================
  // FICCIÓN Y CULTURA POP (16)
  // ==========================================
  {
    id: 'fict-sherlock',
    name: 'Sherlock Holmes',
    title: 'Detective Consultor',
    ability: 'Deduce quién robó la última galleta solo observando las migas en la manga.',
    category: 'fiction',
    survivalArg: 'Analizo mareas, dirección del viento y desechos flotantes para calcular la distancia a tierra.',
    strategyArg: 'Detecto de inmediato quién está exagerando su utilidad para engañar al resto del bote.',
    humorArg: 'Elemental: si me arrojan al agua, jamás sabrán quién se comió la última barra de cereal.',
  },
  {
    id: 'fict-yoda',
    name: 'Maestro Yoda',
    title: 'Gran Maestro Jedi',
    ability: 'Pesa menos que una mochila y puede levitar el bote si no se queda dormido.',
    category: 'fiction',
    survivalArg: 'Casi no consumo agua ni comida y puedo impulsar el bote sin gastar energía física.',
    strategyArg: 'Peso menos que un remo: echarme no ahorra espacio ni flotabilidad en el bote.',
    humorArg: 'Echarme al mar, un grave error sería. Quién les dará consejos sabios y crípticos, si no.',
  },
  {
    id: 'fict-batman',
    name: 'Batman',
    title: 'Vigilante Multimillonario',
    ability: 'Siempre tiene un bati-repelente de tiburones en el cinturón y un plan para todo.',
    category: 'fiction',
    survivalArg: 'Mi cinturón trae bengalas, localizador satelital, cuerda y botiquín de trauma.',
    strategyArg: 'Ya tengo un plan de contingencia para tormentas, tiburones y falta de agua.',
    humorArg: 'Además soy multimillonario: si me ayudan a volver, les compro un yate nuevo a cada uno.',
  },
  {
    id: 'fict-hermione',
    name: 'Hermione Granger',
    title: 'Bruja Sobresaliente',
    ability: 'Trae una carpa, comida para un mes y una biblioteca entera dentro de su bolso pequeño.',
    category: 'fiction',
    survivalArg: 'En mi bolso tengo agua potable, botiquín, mantas secas y un manual de supervivencia marina.',
    strategyArg: 'Me preparé para este escenario antes de subir al barco; nadie más leyó el manual.',
    humorArg: 'Si me sacan del bote, me llevo el bolso y les toca sobrevivir con tres galletas húmedas.',
  },
  {
    id: 'fict-jack',
    name: 'Jack Sparrow',
    title: 'Capitán Pirata',
    ability: 'Su brújula no señala el norte, pero siempre apunta a lo que más necesita la tripulación.',
    category: 'fiction',
    survivalArg: 'He escapado de islas desiertas sin barcos ni suministros: conozco cada truco del mar.',
    strategyArg: 'Mi brújula apunta exactamente hacia la tierra firme o el barco de rescate más cercano.',
    humorArg: 'Soy el peor pirata del que han oído hablar... pero al menos SÍ han oído hablar de mí.',
  },
  {
    id: 'fict-gandalf',
    name: 'Gandalf el Gris',
    title: 'Mago Errante',
    ability: 'Puede llamar a unas águilas gigantes, pero solo al final cuando todo parezca perdido.',
    category: 'fiction',
    survivalArg: 'Mi bastón ilumina en la oscuridad total y mantiene alejados a los depredadores marinos.',
    strategyArg: 'Conozco cómo invocar rescate aéreo en el momento exacto en que sea indispensable.',
    humorArg: 'Un mago nunca llega tarde al rescate: llega precisamente cuando se acaba el drama.',
  },
  {
    id: 'fict-ironman',
    name: 'Tony Stark',
    title: 'Genio Filántropo',
    ability: 'Puede armar un satélite de rescate con un reloj inteligente y una lata de atún.',
    category: 'fiction',
    survivalArg: 'Armo una baliza GPS de largo alcance usando piezas de celular y energía solar.',
    strategyArg: 'Tengo satélites privados buscándome ahora mismo: quedarse conmigo es rescate asegurado.',
    humorArg: 'Construí una armadura en una cueva con chatarra; un bote inflable es pan comido.',
  },
  {
    id: 'fict-shrek',
    name: 'Shrek',
    title: 'Ogro del Pantano',
    ability: 'Asusta a los tiburones con un rugido y sabe preparar caldo nutritivo con algas.',
    category: 'fiction',
    survivalArg: 'Tengo fuerza para remar por cuatro personas seguidas y ahuyentar cualquier tiburón.',
    strategyArg: 'No me asusto ante nada y sé aprovechar cualquier recurso natural que encontremos.',
    humorArg: 'Los sobrevivientes son como las cebollas: tienen capas, y yo soy la más resistente.',
  },
  {
    id: 'fict-barbie',
    name: 'Barbie',
    title: 'Profesional Multidisciplinaria',
    ability: 'Ya fue bióloga marina, capitana de yate, médica y astronauta en ediciones anteriores.',
    category: 'fiction',
    survivalArg: 'Tengo experiencia real como médica, capitana de barco y bióloga marina: cubro 3 roles.',
    strategyArg: 'Soy el perfil más versátil del bote; reemplazo al resto en una sola plaza.',
    humorArg: 'Además mantengo el optimismo impecable incluso con humedad del 100%.',
  },
  {
    id: 'fict-dracula',
    name: 'Conde Drácula',
    title: 'Aristócrata Nocturno',
    ability: 'Puede transformarse en murciélago para buscar tierra firme, siempre que no haya sol.',
    category: 'fiction',
    survivalArg: 'Vuelo de noche para explorar el horizonte en kilómetros a la redonda y ubicar islas.',
    strategyArg: 'No necesito comida ni agua potable: cero consumo de las reservas del bote.',
    humorArg: 'Prometo portarme civilizado y respetar estrictamente el acuerdo de convivencia nocturna.',
  },
  {
    id: 'fict-bob',
    name: 'Bob Esponja',
    title: 'Cocinero Submarino',
    ability: 'Absorbe toda el agua que entre al bote y cocina cangreburgers bajo presión.',
    category: 'fiction',
    survivalArg: 'Si entra agua al bote, la absorbo al instante y nos mantengo secos y a flote.',
    strategyArg: 'Conozco el fondo marino y sé pescar y cocinar cualquier cosa comestible del océano.',
    humorArg: '¡Estoy listo! Y mi entusiasmo infinito evita que nadie caiga en la desesperación.',
  },
  {
    id: 'fict-gordon',
    name: 'Chef Gordon',
    title: 'Juez Culinario Implacable',
    ability: 'Convierte gaviotas y algas en alta cocina mientras grita que el plancton está crudo.',
    category: 'fiction',
    survivalArg: 'Sé preparar pescado, mariscos y algas de forma segura para evitar intoxicaciones.',
    strategyArg: 'Bajo presión máxima mantengo estándares impecables y pongo orden en segundos.',
    humorArg: 'Si me echan, van a comer algas crudas y tristes el resto de la semana.',
  },
  {
    id: 'fict-vader',
    name: 'Darth Vader',
    title: 'Señor Oscuro del Espacio',
    ability: 'Su respiración marca un ritmo constante para remar y mantiene una disciplina impecable.',
    category: 'fiction',
    survivalArg: 'Mi traje es hermético, resistente al agua y con sistemas de comunicación incorporados.',
    strategyArg: 'Mantengo la disciplina absoluta: nadie se atreverá a desperdiciar agua conmigo aquí.',
    humorArg: 'Encuentro su falta de fe en mi capacidad de remar... francamente perturbadora.',
  },
  {
    id: 'fict-mafalda',
    name: 'Mafalda',
    title: 'Pequeña Crítica Social',
    ability: 'Cuestiona con lucidez el sistema de votación del bote y se niega rotundamente a tomar sopa de mar.',
    category: 'fiction',
    survivalArg: 'Ocupo muy poco espacio y consumo raciones mínimas de agua y provisiones.',
    strategyArg: 'Hago las preguntas incómodas que destapan los argumentos flojos de los demás.',
    humorArg: '¿De verdad van a dejar en el mar a la única voz con sentido común de este bote?',
  },
  {
    id: 'fict-pikachu',
    name: 'Pikachu',
    title: 'Roedor Eléctrico',
    ability: 'Recarga el celular de todos al 100% para pedir ayuda, aunque existe un leve riesgo de chispazo.',
    category: 'fiction',
    survivalArg: 'Genero energía limpia para mantener encendidos celulares, linternas y la radio SOS.',
    strategyArg: 'Peso apenas 6 kilos y puedo ahuyentar tiburones con una descarga preventiva.',
    humorArg: 'Soy el único cargador portátil renovable y adorable a bordo.',
  },
  {
    id: 'fict-walle',
    name: 'WALL-E',
    title: 'Robot Compactador',
    ability: 'No consume agua ni comida y recicla basura flotante para parchar fugas del bote.',
    category: 'fiction',
    survivalArg: 'Funciono con energía solar, no bebo agua, no como y reparo fugas con plástico reciclado.',
    strategyArg: 'Soy literalmente cero carga para los recursos del bote y trabajo 24 horas sin cansarme.',
    humorArg: 'Si alguien vota por sacar a WALL-E al océano, perderá automáticamente la simpatía del grupo.',
  },

  // ==========================================
  // ROLES DE OFICINA (16)
  // ==========================================
  {
    id: 'off-scrum',
    name: 'El Scrum Master Zen',
    title: 'Facilitador Ágil Certificado',
    ability: 'Convierte el naufragio en un sprint de 2 semanas con dailies de 15 minutos bajo el sol.',
    category: 'office',
    survivalArg: 'Elimino bloqueos, divido tareas en pasos pequeños y evito que todos remen en círculos.',
    strategyArg: 'Convierto un grupo en pánico en un equipo coordinado con metas claras cada hora.',
    humorArg: 'Prometo que las reuniones de seguimiento en el bote durarán máximo 3 minutos de pie.',
  },
  {
    id: 'off-intern',
    name: 'El Becario Entusiasta',
    title: 'Practicante Full-Energy',
    ability: 'Rema 14 horas seguidas sin quejarse con tal de que le firmen la carta de recomendación.',
    category: 'office',
    survivalArg: 'Hago los turnos más pesados de remo, achique de agua y vigilancia nocturna sin protestar.',
    strategyArg: 'Tengo más energía que nadie aquí y ejecuto cualquier plan sin discutir jerarquías.',
    humorArg: 'Solo necesito sobrevivir para poder poner «gestión de crisis marítima» en mi hoja de vida.',
  },
  {
    id: 'off-it',
    name: 'La Leyenda de Soporte TI',
    title: 'Especialista en Milagros',
    ability: 'Arregla la radio de emergencia apagándola y volviéndola a encender con éxito garantizado.',
    category: 'office',
    survivalArg: 'Soy quien hace revivir la radio, los celulares mojados y la linterna cuando todo falla.',
    strategyArg: 'Si me echan al agua, nadie sabrá resolver el primer problema técnico que aparezca.',
    humorArg: '¿Ya probaron apagar y volver a encender el bote? Conmigo el rescate tiene ticket prioritario.',
  },
  {
    id: 'off-ceo',
    name: 'El CEO Visionario',
    title: 'Líder de Sinergias',
    ability: 'No sabe remar, pero tiene una presentación que explica por qué el bote es una startup.',
    category: 'office',
    survivalArg: 'Conecto recursos y mantengo la visión a largo plazo para no tomar decisiones impulsivas.',
    strategyArg: 'Tengo contactos directos para movilizar un rescate privado en cuanto haya señal.',
    humorArg: 'Esto no es un naufragio: es un pivote estratégico hacia un mercado azul sin competencia.',
  },
  {
    id: 'off-excel',
    name: 'La Gurú de Excel',
    title: 'Maestra de Tablas Dinámicas',
    ability: 'Calcula las raciones de agua al mililitro con un BUSCARV y detecta quién está comiendo de más.',
    category: 'office',
    survivalArg: 'Llevo el control exacto de raciones de agua, horas de sol y días estimados de reserva.',
    strategyArg: 'Detecto inconsistencias y desperdicios al instante para que los suministros duren el doble.',
    humorArg: 'Ya tengo un tablero mental con semáforo rojo para quien sugiera tirarme por la borda.',
  },
  {
    id: 'off-hr',
    name: 'El de Recursos Humanos',
    title: 'Especialista en Clima Laboral',
    ability: 'Organiza dinámicas de integración para que nadie se pelee mientras comparten un remo.',
    category: 'office',
    survivalArg: 'Evito conflictos internos y logro acuerdos cuando el cansancio y el hambre suben la tensión.',
    strategyArg: 'Sin mediación, el bote se divide en bandos y nadie colabora para llegar a tierra.',
    humorArg: 'Antes de votar por mí, recuerden quién aprueba las vacaciones cuando regresemos.',
  },
  {
    id: 'off-sales',
    name: 'La Estrella de Ventas',
    title: 'Cerradora de Tratos',
    ability: 'Es capaz de venderle el bote pinchado a un crucero de lujo y conseguir camarotes VIP gratis.',
    category: 'office',
    survivalArg: 'Cuando avistemos un barco, los convenzo en 30 segundos de detenerse y rescatarnos.',
    strategyArg: 'Sé negociar alianzas y sacar el mejor trato incluso en las peores condiciones.',
    humorArg: 'Puedo convencer hasta a un tiburón de que somos clientes frecuentes y no el almuerzo.',
  },
  {
    id: 'off-coffee',
    name: 'El Barista de la Oficina',
    title: 'Guardián de la Cafetera',
    ability: 'Trae un termo térmico con café de especialidad que mantiene despierta a toda la guardia nocturna.',
    category: 'office',
    survivalArg: 'Tengo un termo lleno de bebida caliente y sé improvisar infusiones seguras para el frío.',
    strategyArg: 'Mantengo alerta y de buen humor a quien hace guardia de madrugada para ver barcos.',
    humorArg: '¿En serio quieren enfrentar un naufragio sin cafeína? Piénsenlo dos veces.',
  },
  {
    id: 'off-legal',
    name: 'La Abogada Corporativa',
    title: 'Directora de Cumplimiento',
    ability: 'Redacta un contrato de supervivencia tan blindado que nadie puede tirarla por la borda sin demanda.',
    category: 'office',
    survivalArg: 'Establezco reglas claras y justas de uso del agua y turnos para proteger a todos por igual.',
    strategyArg: 'Reviso la letra pequeña de las promesas de los demás antes de que nos metan en problemas.',
    humorArg: 'Arrojarme al agua incumple la cláusula 4.2 del acuerdo de navegación y genera multa inmediata.',
  },
  {
    id: 'off-designer',
    name: 'El Diseñador Perfeccionista',
    title: 'Director Creativo UX',
    ability: 'Traza un S.O.S. con tipografía tan impecable que los aviones de rescate bajan solo a tomar foto.',
    category: 'office',
    survivalArg: 'Creo señales visuales de alto contraste imposibles de ignorar desde el aire o el mar.',
    strategyArg: 'Organizo el espacio físico del bote para que todo esté accesible, seguro y bien distribuido.',
    humorArg: 'Si dejan a otro dibujar el S.O.S., quedará desalineado y nadie lo va a tomar en serio.',
  },
  {
    id: 'off-pm',
    name: 'La Project Manager',
    title: 'Reina del Cronograma',
    ability: 'Asigna turnos de remo, vigilancia y pesca; si alguien se atrasa, lo marca en rojo en el tablero.',
    category: 'office',
    survivalArg: 'Coordino tiempos, responsables y prioridades para llegar a la costa antes de quedarnos sin agua.',
    strategyArg: 'Transformo buenas intenciones en un plan concreto con seguimiento real.',
    humorArg: 'Ya reduje el tiempo estimado de rescate un 20% solo recortando debates improductivos.',
  },
  {
    id: 'off-finance',
    name: 'El Auditor de Finanzas',
    title: 'Controlador de Presupuesto',
    ability: 'Ahorró tanto presupuesto que logró traer bengalas de repuesto y snacks escondidos.',
    category: 'office',
    survivalArg: 'Traigo raciones de emergencia reservadas y bengalas extra por precaución presupuestaria.',
    strategyArg: 'Evalúo el costo-beneficio de cada decisión para maximizar nuestras probabilidades.',
    humorArg: 'Mientras otros gastaban en lujos, yo guardé barritas energéticas impermeables.',
  },
  {
    id: 'off-muted',
    name: 'El de "Estás en Mute"',
    title: 'Veterano de Videollamadas',
    ability: 'Se comunica perfectamente por señas a larga distancia cuando la radio deja de funcionar.',
    category: 'office',
    survivalArg: 'Domino señales visuales a distancia para comunicarnos con barcos sin necesidad de radio.',
    strategyArg: 'Escucho todo con atención antes de hablar y detecto detalles que los demás pasan por alto.',
    humorArg: 'Puedo pasar horas sin interrumpir a nadie, lo cual en un bote pequeño vale oro.',
  },
  {
    id: 'off-calendar',
    name: 'La Reina del Calendario',
    title: 'Coordinadora Ejecutiva',
    ability: 'Consiguió agendar un espacio de 15 minutos con la Guardia Costera para el rescate.',
    category: 'office',
    survivalArg: 'Coordino ventanas de marea, horarios de paso de barcos y turnos de descanso sin choques.',
    strategyArg: 'Tengo la agenda exacta de cuándo pasan rutas comerciales cerca de esta zona.',
    humorArg: 'Ya bloqueé un espacio de 15 minutos con el barco de rescate; solo falta llegar puntuales.',
  },
  {
    id: 'off-remote',
    name: 'El Nómada Digital',
    title: 'Experto en Trabajo Remoto',
    ability: 'Trae cargador solar, filtro de agua portátil y sabe encontrar señal 4G en medio del Pacífico.',
    category: 'office',
    survivalArg: 'Mi mochila trae panel solar plegable, filtro purificador de agua y batería externa llena.',
    strategyArg: 'Estoy acostumbrado a resolver emergencias desde cualquier rincón del planeta.',
    humorArg: 'Ya he trabajado desde lugares con peor conexión y menos espacio que este bote.',
  },
  {
    id: 'off-friday',
    name: 'El del Deploy en Viernes',
    title: 'Desarrollador Temerario',
    ability: 'Está tan acostumbrado a apagar incendios en producción que un bote hundiéndose ni lo despeina.',
    category: 'office',
    survivalArg: 'Reacciono en segundos ante emergencias críticas sin congelarme por los nervios.',
    strategyArg: 'Improviso parches rápidos y funcionales cuando el plan original falla por completo.',
    humorArg: 'Un naufragio en mar abierto tiene menos presión que un despliegue fallido un viernes a las 5 p.m.',
  },
];

export const CHARACTERS: Character[] = RAW_CHARACTERS.map(makeCharacter);

const CHARACTERS_BY_ID = new Map(CHARACTERS.map((c) => [c.id, c]));

export function getCharacterById(id: string): Character | undefined {
  return CHARACTERS_BY_ID.get(id);
}

export function getCharactersByDeck(deck: DeckOption): Character[] {
  if (deck === 'mixed') {
    return [...CHARACTERS];
  }
  return CHARACTERS.filter((c) => c.category === deck);
}

export function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function drawUniqueCharacters(deck: DeckOption, count: number): Character[] {
  const pool = shuffleArray(getCharactersByDeck(deck));
  if (count <= pool.length) {
    return pool.slice(0, count);
  }
  const usedIds = new Set(pool.map((c) => c.id));
  const extras = shuffleArray(CHARACTERS.filter((c) => !usedIds.has(c.id)));
  return [...pool, ...extras].slice(0, count);
}

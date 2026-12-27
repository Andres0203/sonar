import type {Lesson,Option} from './curriculum';
export function listeningCue(f:number){
 if(f<60)return 'Subgrave: más sensación de vibración que de definición. Algunos altavoces pequeños no lo reproducen bien.';
 if(f<180)return 'Grave: peso y fundamento; escucha la diferencia entre cuerpo y retumbe.';
 if(f<320)return 'Grave medio: exceso puede hacer que una mezcla se sienta turbia.';
 if(f<600)return 'Medio bajo: zona de cuerpo, caja y resonancias de recintos; depende de la fuente.';
 if(f<1250)return 'Medio: presta atención al carácter nasal o a la proximidad de la voz.';
 if(f<3000)return 'Medio alto: definición y presencia; demasiado nivel puede sonar agresivo.';
 if(f<5000)return 'Presencia: contornos y ataque; un exceso puede producir dureza.';
 if(f<8000)return 'Agudo: consonantes, brillo y posible sibilancia.';
 return 'Agudo superior: aire y brillo. La audibilidad depende del oído y del dispositivo.';
}
const TIPS:Record<Lesson['kind'],string>={
 range:'Primero memoriza los extremos. Compara dos referencias seguidas y no intentes identificar una frecuencia exacta todavía.',
 exact:'Escucha el tono ancla, luego su vecino. Recuerda la altura relativa antes de intentar memorizar números.',
 eq:'Escucha A como punto de partida. Separa el cambio de timbre del cambio aparente de nivel; el RMS está igualado.',
 feedback:'Distingue la resonancia estrecha del sonido general; no confundas una frecuencia persistente con brillo de banda ancha.',
 dynamics:'Compara el primer golpe y la recuperación. Una señal más fuerte no necesariamente está menos comprimida.',
 space:'Escucha después del ataque: las reflexiones, las colas y las repeticiones ayudan a distinguir los efectos.',
 stereo:'Usa audífonos estéreo y escucha la posición, el centro y la anchura. No confundas amplitud con panorama.',
 foh:'Identifica primero el problema dominante, ajusta una variable y compara A/B antes de corregir una segunda.',
};
export function lessonCue(l:Lesson){return TIPS[l.kind]}
export function answerCue(l:Lesson,correct:Option){return l.kind==='range'||l.kind==='exact'?listeningCue(correct.reference):lessonCue(l)}

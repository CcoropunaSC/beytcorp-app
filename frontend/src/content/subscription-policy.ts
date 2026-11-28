/**
 * Política de suscripciones (texto del negocio, con las reglas que aplica la central). Si cambia
 * una regla del sistema, actualiza aquí el apartado correspondiente.
 */

import type { PolicySection } from '@/types/legal';

export type { PolicySection };

export const policyUpdatedOn = '2026-11-25';

export const subscriptionPolicy: readonly PolicySection[] = [
  {
    id: 'planes',
    title: '1. Planes y ciclos de facturación',
    paragraphs: [
      'Los clientes pueden contratar los planes disponibles (por ejemplo, Basic, Pro y Premium) bajo los ciclos de facturación habilitados:',
    ],
    items: ['Mensual.', 'Trimestral.', 'Semestral.', 'Anual.'],
    after: [
      'Cada combinación de plan y ciclo tiene un precio definido. Los ciclos de mayor duración pueden ofrecer un precio mensual equivalente menor que el ciclo mensual.',
      'El precio aplicable es el que el cliente aceptó al contratar o renovar la suscripción, de acuerdo con las condiciones comerciales vigentes para esa operación.',
      'Algunos planes pueden ofrecer una prueba gratuita por un número de días, una sola vez por cliente y solución. La prueba termina en su fecha, sin período de gracia; para continuar se contrata un plan. Durante la prueba, el cliente puede pasar a un plan superior pagado que empieza de inmediato; en ese caso la prueba termina ese día.',
    ],
  },
  {
    id: 'vigencia',
    title: '2. Vigencia de la suscripción',
    paragraphs: [
      'La suscripción habilita el uso del servicio durante el período contratado y pagado. La plataforma registra el plan contratado, el ciclo de facturación, la fecha de inicio y de vencimiento del período, el importe y el estado de la suscripción.',
      'El período empieza el día en que se registra la suscripción. El acceso al servicio está sujeto a la vigencia de la suscripción y a las condiciones de uso del producto.',
    ],
  },
  {
    id: 'renovaciones',
    title: '3. Renovaciones',
    subsections: [
      {
        id: 'renovacion-manual',
        title: '3.1. Renovación manual',
        paragraphs: [
          'Las suscripciones no se renuevan automáticamente. Para continuar usando el servicio después del vencimiento, el cliente debe solicitar la renovación y realizar el pago por los medios que la empresa tenga habilitados.',
          'La renovación se considera confirmada cuando la empresa verificó el pago y registró el nuevo período en la plataforma. Al renovar se puede elegir el plan y el ciclo.',
        ],
      },
      {
        id: 'sin-cobros-automaticos',
        title: '3.2. Sin cobros automáticos',
        paragraphs: [
          'La empresa no realiza cargos automáticos. Mientras la plataforma no cuente con una pasarela de pagos, el cliente es responsable de revisar la fecha de vencimiento y gestionar oportunamente su renovación. La plataforma puede mostrar avisos informativos, sin que su ausencia exima al cliente de esta responsabilidad.',
        ],
      },
      {
        id: 'gracia',
        title: '3.3. Período de gracia',
        paragraphs: [
          'Tras el vencimiento de un período pagado, el acceso se mantiene durante tres (3) días calendario de gracia para regularizar el pago. Al cuarto día, si no se registró la renovación, el acceso se suspende hasta que se regularice.',
          'El período de gracia no es una renovación ni amplía el período contratado: si se renueva durante la gracia, el nuevo período cuenta desde el día siguiente al vencimiento original. Si se renueva después de la suspensión, el nuevo período empieza el día en que se registra.',
        ],
      },
    ],
  },
  {
    id: 'cambios-de-plan',
    title: '4. Cambios de plan',
    subsections: [
      {
        id: 'upgrade',
        title: '4.1. Cambio a un plan superior',
        paragraphs: [
          'El cliente puede pasar a un plan superior durante la vigencia de su suscripción. El cambio se aplica de inmediato, una vez aceptado el importe y confirmado el pago, y conserva la fecha de vencimiento original y el ciclo vigente.',
          'El importe es la diferencia entre el valor del plan superior y el valor no consumido del plan actual, ambos por los días que quedan del período (incluido el día del cambio).',
          'Ejemplo: con un plan Basic anual, a mitad del período se pasa a Pro anual. Se calcula el valor de ambos planes por los días restantes y se paga la diferencia; el plan Pro rige hasta el vencimiento original.',
          'Si el importe calculado no resulta positivo, no se genera saldo a favor ni devolución: el cambio se acuerda y se aplica en la renovación. Durante el período de gracia no se cambia de plan: se renueva.',
        ],
      },
      {
        id: 'downgrade',
        title: '4.2. Cambio a un plan inferior',
        paragraphs: [
          'El cambio a un plan inferior no se aplica de inmediato: se aplica en la siguiente renovación, al precio vigente en ese momento. El cliente conserva su plan actual y sus funcionalidades hasta el vencimiento del período contratado.',
        ],
      },
    ],
  },
  {
    id: 'ciclos',
    title: '5. Cambios de ciclo de facturación',
    paragraphs: [
      'El cliente puede cambiar de ciclo (por ejemplo, de mensual a anual, o viceversa). El cambio se aplica en la siguiente renovación: el ciclo vigente se mantiene hasta su vencimiento y el nuevo comienza al confirmarse la renovación y su pago, con el precio vigente para el plan y ciclo elegidos. La solicitud no modifica por sí sola la fecha de vencimiento ni genera un cobro inmediato.',
    ],
  },
  {
    id: 'sin-devoluciones',
    title: '6. Sin cancelaciones, créditos ni devoluciones',
    paragraphs: [
      'La plataforma no contempla, como parte de su funcionamiento comercial ordinario, cancelaciones anticipadas a solicitud del cliente, saldos a favor ni devoluciones por períodos no utilizados. En consecuencia:',
    ],
    items: [
      'Las suscripciones se mantienen hasta el vencimiento del período contratado.',
      'Si el cliente no desea continuar, no solicita ni paga la siguiente renovación: el acceso termina al concluir la vigencia y el período de gracia.',
      'Los cambios de plan o de ciclo no generan saldos a favor.',
      'La empresa no convierte períodos no utilizados en dinero ni en créditos para futuras contrataciones.',
    ],
    after: [
      'Un período registrado por error puede anularse; en ese caso deja de figurar en el historial del cliente.',
      'Estas reglas describen la política comercial ordinaria y no limitan los derechos irrenunciables del consumidor conforme a la legislación aplicable. Los cobros indebidos, duplicados, incumplimientos del servicio y demás supuestos sujetos a una obligación legal de devolución o compensación se atienden conforme a la normativa vigente.',
    ],
  },
  {
    id: 'condiciones',
    title: '7. Condiciones para aplicar cambios',
    paragraphs: [
      'Toda solicitud de cambio debe realizarla el titular de la cuenta o una persona autorizada. Los cambios se aplican cuando la solicitud fue recibida y registrada, el cliente fue informado del precio y de la fecha de aplicación, se confirmó el pago cuando corresponde y la plataforma actualizó la suscripción. La empresa puede solicitar información adicional para verificar la titularidad de la cuenta o de la operación.',
    ],
  },
  {
    id: 'precios',
    title: '8. Precios y modificaciones comerciales',
    paragraphs: [
      'Los precios pueden actualizarse. Toda modificación se comunica al cliente por los canales de contacto de la empresa antes de aplicarse a una renovación, y el nuevo precio rige para los períodos que se contraten o renueven después. Un cambio de precio no modifica un período ya pagado.',
    ],
  },
  {
    id: 'aceptacion',
    title: '9. Aceptación de la política',
    paragraphs: [
      'La contratación o renovación de una suscripción implica que el cliente tuvo acceso a esta política y acepta las condiciones comerciales aplicables, sin perjuicio de los derechos que le reconozca la legislación vigente.',
    ],
  },
];

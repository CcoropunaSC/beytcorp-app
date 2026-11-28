/**
 * Política de privacidad y términos y condiciones: versión estándar y breve, pendiente de revisión
 * legal. El correo de contacto llega por parámetro (variable pública del sitio).
 */
import type { PolicySection } from '@/types/legal';
import { site } from './site';

export const legalUpdatedOn = '2026-11-27';

const PRIVACY: readonly PolicySection[] = [
  {
    id: 'responsable',
    title: '1. Responsable del tratamiento',
    paragraphs: [
      `${site.legalName} («Beytcorp») es responsable de los datos personales que recopila a través de este sitio, de su portal de clientes y de sus soluciones SaaS. Puedes escribirnos a {email}.`,
    ],
  },
  {
    id: 'datos',
    title: '2. Qué datos recopilamos',
    items: [
      'Datos de contacto que nos envías: nombre, correo, empresa y el contenido de tu mensaje.',
      'Datos de clientes: razón social o nombre, documento (RUC, DNI u otro), correo, teléfono y dirección, y los del usuario que administra la cuenta.',
      'Datos de la suscripción: plan, periodos, pagos declarados y comprobantes.',
      'Datos técnicos necesarios para operar y proteger el servicio: registros de acceso, dirección IP y cookies de sesión.',
    ],
  },
  {
    id: 'finalidad',
    title: '3. Para qué los usamos',
    items: [
      'Responder tus consultas y preparar cotizaciones.',
      'Gestionar tu suscripción, tus pagos, tu acceso y el soporte.',
      'Proteger la seguridad de las cuentas y del servicio.',
      'Cumplir obligaciones legales, contables y tributarias.',
      'Enviarte novedades comerciales, solo si nos das tu consentimiento; puedes retirarlo cuando quieras.',
    ],
    after: [
      'Tratamos tus datos con tu consentimiento, para ejecutar la relación contractual o para cumplir la ley. No vendemos tus datos personales.',
    ],
  },
  {
    id: 'compartir',
    title: '4. Con quién los compartimos',
    paragraphs: [
      'Con proveedores que nos prestan servicios por encargo (alojamiento en la nube, correo y herramientas de soporte), que solo pueden usarlos para ese fin y con medidas de seguridad adecuadas. Algunos pueden estar fuera del Perú. También con autoridades, cuando una norma o una orden lo exija.',
    ],
  },
  {
    id: 'conservacion',
    title: '5. Cuánto tiempo los conservamos',
    paragraphs: [
      'Mientras dure la relación contigo y, después, durante los plazos que exigen las normas aplicables o el tiempo necesario para atender reclamos. Luego los eliminamos o anonimizamos.',
    ],
  },
  {
    id: 'seguridad',
    title: '6. Seguridad',
    paragraphs: [
      'Aplicamos medidas técnicas y organizativas razonables: conexiones cifradas, contraseñas protegidas, acceso restringido y registro de las acciones relevantes.',
    ],
  },
  {
    id: 'derechos',
    title: '7. Tus derechos',
    paragraphs: [
      `Puedes solicitar el acceso, la rectificación, la cancelación o la oposición al tratamiento de tus datos, escribiendo a {email} desde el correo registrado o acreditando tu identidad. Si no quedas conforme con nuestra respuesta, puedes acudir a la Autoridad Nacional de Protección de Datos Personales.`,
    ],
  },
  {
    id: 'cookies',
    title: '8. Cookies',
    paragraphs: [
      'Usamos solo las cookies necesarias para iniciar sesión y mantener tu sesión segura en el portal y en la consola. No usamos cookies publicitarias.',
    ],
  },
  {
    id: 'cambios',
    title: '9. Cambios',
    paragraphs: [
      'Podemos actualizar esta política. Publicaremos aquí la versión vigente con su fecha. Esta política se rige por la Ley N.° 29733, Ley de Protección de Datos Personales, y su reglamento.',
    ],
  },
];

const TERMS: readonly PolicySection[] = [
  {
    id: 'aceptacion',
    title: '1. Aceptación',
    paragraphs: [
      `Estos términos regulan el uso del sitio, del portal de clientes y de las soluciones de ${site.legalName} («Beytcorp»). Al usarlos o al contratar un servicio, los aceptas.`,
    ],
  },
  {
    id: 'servicios',
    title: '2. Servicios',
    items: [
      'Desarrollo de software a medida y consultoría: se rigen además por la propuesta o el contrato que acordemos.',
      'Soluciones SaaS por suscripción: se rigen además por la Política de suscripciones.',
    ],
  },
  {
    id: 'cuentas',
    title: '3. Cuentas y acceso',
    paragraphs: [
      'El cliente entrega información veraz y mantiene la confidencialidad de sus credenciales. Es responsable de los usuarios que crea en cada solución y del uso que hagan de ella.',
    ],
  },
  {
    id: 'uso',
    title: '4. Uso aceptable',
    items: [
      'No usar los servicios para fines ilícitos ni para vulnerar derechos de terceros.',
      'No intentar acceder sin autorización, afectar la seguridad o la disponibilidad del servicio.',
      'No copiar, descompilar, revender ni sublicenciar el software sin autorización escrita.',
    ],
  },
  {
    id: 'pagos',
    title: '5. Precios y pagos',
    paragraphs: [
      'Los precios y los ciclos de cada plan se publican o se cotizan antes de contratar. No hay cargos automáticos: cada periodo se paga y se registra según la Política de suscripciones.',
    ],
  },
  {
    id: 'propiedad',
    title: '6. Propiedad intelectual y datos del cliente',
    paragraphs: [
      'El software, las marcas y los contenidos de Beytcorp son de su propiedad. La suscripción otorga una licencia de uso no exclusiva e intransferible mientras esté vigente. Los datos que el cliente registra en las soluciones le pertenecen; Beytcorp los trata solo para prestar el servicio, según la Política de privacidad.',
    ],
  },
  {
    id: 'disponibilidad',
    title: '7. Disponibilidad y soporte',
    paragraphs: [
      'Hacemos esfuerzos razonables para que los servicios estén disponibles y avisamos con anticipación los mantenimientos programados, pero no garantizamos un funcionamiento ininterrumpido o libre de errores.',
    ],
  },
  {
    id: 'responsabilidad',
    title: '8. Responsabilidad',
    paragraphs: [
      'En la medida que permita la ley, Beytcorp no responde por daños indirectos ni por lucro cesante, y su responsabilidad total se limita al monto pagado por el cliente por el servicio afectado en los tres (3) meses anteriores al hecho. Esto no limita los derechos irrenunciables del consumidor.',
    ],
  },
  {
    id: 'suspension',
    title: '9. Suspensión',
    paragraphs: [
      'El acceso puede suspenderse al vencer la suscripción sin renovación, según la Política de suscripciones, o ante un uso que incumpla estos términos.',
    ],
  },
  {
    id: 'ley',
    title: '10. Cambios y ley aplicable',
    paragraphs: [
      `Podemos actualizar estos términos y publicaremos aquí la versión vigente con su fecha. Se rigen por las leyes de la República del Perú. Para consultas o reclamos, escríbenos a {email}.`,
    ],
  },
];

const EMAIL = '{email}';

function withEmail(sections: readonly PolicySection[], email: string): readonly PolicySection[] {
  const fill = (texts?: readonly string[]) => texts?.map((t) => t.replaceAll(EMAIL, email));
  return sections.map((section) => ({
    ...section,
    paragraphs: fill(section.paragraphs),
    items: fill(section.items),
    after: fill(section.after),
  }));
}

export function privacyPolicy(email: string): readonly PolicySection[] {
  return withEmail(PRIVACY, email);
}

export function termsAndConditions(email: string): readonly PolicySection[] {
  return withEmail(TERMS, email);
}

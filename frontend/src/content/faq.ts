import type { FaqContent } from '@/types/content';

export const faq: FaqContent = {
  eyebrow: 'Preguntas frecuentes',
  title: 'Resolvemos tus dudas antes de empezar',
  description: 'Si no encuentras tu pregunta, escríbenos y te respondemos a la brevedad.',
  items: [
    {
      id: 'tiempos-de-entrega',
      question: '¿Cuánto tiempo toma un proyecto?',
      answer:
        'Depende del alcance. Un sistema a medida se planifica por etapas con entregas parciales cada pocas semanas; activar una solución SaaS toma solo unos días. Un tablero en Power BI o una automatización puntual suele tomar entre uno a tres meses. Siempre acordamos un cronograma antes de iniciar.',
    },
    {
      id: 'modelos-de-contratacion',
      question: '¿Qué modelos de contratación ofrecen?',
      answer:
        'Trabajamos por proyecto cerrado, con mantenimiento para evolucionar y dar soporte a una solución existente, o mediante licencia SaaS para usar nuestra plataforma en la nube.',
    },
    {
      id: 'soporte',
      question: '¿Brindan soporte después de la entrega?',
      answer:
        'Sí. Cada entrega incluye un periodo de garantía y puedes contratar un plan de mantenimiento para correcciones, mejoras y acompañamiento continuo.',
    },
    {
      id: 'propiedad',
      question: '¿De quién es el código y los datos?',
      answer:
        'En los proyectos a medida, el código desarrollado y los datos son de tu empresa. En la modalidad SaaS, los datos siguen siendo tuyos y puedes exportarlos cuando lo necesites.',
    },
    {
      id: 'seguridad',
      question: '¿Cómo protegen la información?',
      answer:
        'Aplicamos control de accesos por roles, conexiones cifradas, copias de seguridad y el principio de mínimo privilegio. Además, firmamos acuerdos de confidencialidad cuando el proyecto lo requiere.',
    },
  ],
};

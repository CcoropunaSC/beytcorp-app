import ArrowPathIcon from '@heroicons/react/24/outline/ArrowPathIcon';
import CloudIcon from '@heroicons/react/24/outline/CloudIcon';
import CodeBracketIcon from '@heroicons/react/24/outline/CodeBracketIcon';
import PresentationChartLineIcon from '@heroicons/react/24/outline/PresentationChartLineIcon';
import { ROUTES, SECTION_IDS } from '@/lib/constants';
import type { ServicesContent } from '@/types/content';

const contactHref = `#${SECTION_IDS.contact}`;

export const services: ServicesContent = {
  eyebrow: 'Servicios',
  title: 'Software que se adapta a tu negocio, no al revés',
  description:
    'Construimos el software que tu operación necesita y lo complementamos con plataformas listas, datos y automatización.',
  linkLabel: 'Conocer más',
  items: [
    {
      id: 'software-a-medida',
      title: 'Desarrollo de software a medida',
      description:
        'Diseñamos y desarrollamos sistemas web, aplicaciones internas y portales según tus procesos. Trabajamos con entregas por etapas y el código queda en propiedad de tu empresa.',
      icon: CodeBracketIcon,
      tone: 'primary',
      href: contactHref,
      featured: true,
      tags: [
        'Portales de clientes',
        'Integración con tus sistemas',
        'Sistemas de gestión internos',
      ],
    },
    {
      id: 'saas',
      title: 'Soluciones SaaS listas',
      description:
        'Plataformas en la nube listas para usar en tu rubro. Te registras, configuras los datos básicos y empiezas a trabajar en pocos días, con soporte y actualizaciones incluidas.',
      icon: CloudIcon,
      tone: 'primary',
      href: ROUTES.saas,
      tags: ['Activación en días', 'Pago mensual', 'Actualizaciones incluidas'],
    },
    {
      id: 'analisis-de-datos',
      title: 'Soluciones de inteligencia de negocios',
      description:
        'Reunimos los datos de tus sistemas en un almacén de datos (data warehouse) y los mostramos en tableros de Power BI con tus indicadores clave, para que la gerencia revise el negocio sin armar reportes a mano.',
      icon: PresentationChartLineIcon,
      tone: 'cyan',
      href: contactHref,
      tags: ['Data warehouse', 'Power BI', 'KPIs'],
    },
    {
      id: 'automatizacion',
      title: 'Automatización de procesos',
      description:
        'Conectamos tus sistemas y automatizamos tareas repetitivas con Power Automate. Cada flujo avisa cuando algo falla, para que nada quede sin atender.',
      icon: ArrowPathIcon,
      tone: 'violet',
      href: contactHref,
      tags: ['Power Automate', 'Integraciones', 'Alertas'],
    },
  ],
};

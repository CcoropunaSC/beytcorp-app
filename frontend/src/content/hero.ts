import BoltIcon from '@heroicons/react/24/outline/BoltIcon';
import ChartBarSquareIcon from '@heroicons/react/24/outline/ChartBarSquareIcon';
import CloudArrowUpIcon from '@heroicons/react/24/outline/CloudArrowUpIcon';
import CodeBracketSquareIcon from '@heroicons/react/24/outline/CodeBracketSquareIcon';
import { ROUTES, SECTION_IDS } from '@/lib/constants';
import type { HeroContent } from '@/types/content';

export const hero: HeroContent = {
  eyebrow: 'SOLUCIONES TECNOLÓGICAS PARA EMPRESAS',
  title: [
    { text: 'Impulsamos ' },
    { text: 'el crecimiento de tu empresa', highlight: true },
    { text: ' a través de la tecnología' },
  ],
  subtitle:
    'Creamos software a medida, plataformas SaaS, soluciones de inteligencia de negocios y automatización de procesos para optimizar la gestión de tu empresa.',
  primaryCta: { label: 'Cotiza tu proyecto', href: `#${SECTION_IDS.contact}` },
  secondaryCta: { label: 'Explorar soluciones SaaS', href: ROUTES.saas },
  stack: [
    'TypeScript',
    'React',
    'Next.js',
    'Node.js',
    'Python',
    'PostgreSQL',
    'Microsoft SQL Server',
    'Power BI',
    'Power Automate',
    'Power Apps',
    'APIs REST',
    'Docker',
    'Cloud',
  ],
  highlights: [
    {
      title: 'A medida',
      description: 'Diseñado sobre tu operación',
      icon: CodeBracketSquareIcon,
    },
    {
      title: 'Listo para usar',
      description: 'SaaS sin implementación',
      icon: CloudArrowUpIcon,
    },
    {
      title: 'Datos accionables',
      description: 'Tableros y Power BI',
      icon: ChartBarSquareIcon,
    },
    {
      title: 'Automatización',
      description: 'Menos trabajo manual',
      icon: BoltIcon,
    },
  ],
};

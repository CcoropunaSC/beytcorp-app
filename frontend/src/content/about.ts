import EyeIcon from '@heroicons/react/24/outline/EyeIcon';
import HandRaisedIcon from '@heroicons/react/24/outline/HandRaisedIcon';
import ShieldCheckIcon from '@heroicons/react/24/outline/ShieldCheckIcon';
import type { AboutContent } from '@/types/content';

export const about: AboutContent = {
  eyebrow: 'Nosotros',
  title: 'Equipo con experiencia en software, datos y operaciones.',
  description:
    'Beytcorp diseña y desarrolla software a medida y plataformas SaaS para empresas que necesitan ordenar sus procesos y tomar decisiones con sus datos.',
  paragraphs: [
    'Queremos que cada cliente pueda operar y ajustar sus sistemas con autonomía, y que siga contando con nosotros cuando necesite evolucionarlos.',
  ],
  values: [
    {
      id: 'cercania',
      title: 'Cercanía',
      description: 'Reuniones de avance periódicas y un solo contacto por proyecto.',
      icon: HandRaisedIcon,
      tone: 'emerald',
    },
    {
      id: 'calidad-tecnica',
      title: 'Calidad técnica',
      description: 'Código documentado, control de versiones y pruebas antes de cada entrega.',
      icon: ShieldCheckIcon,
      tone: 'primary',
    },
    {
      id: 'transparencia',
      title: 'Transparencia',
      description: 'Alcance, cronograma y costos por escrito, con avances visibles en cada etapa.',
      icon: EyeIcon,
      tone: 'amber',
    },
  ],
};

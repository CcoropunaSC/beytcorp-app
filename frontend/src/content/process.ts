import ClipboardDocumentListIcon from '@heroicons/react/24/outline/ClipboardDocumentListIcon';
import CubeTransparentIcon from '@heroicons/react/24/outline/CubeTransparentIcon';
import LifebuoyIcon from '@heroicons/react/24/outline/LifebuoyIcon';
import MagnifyingGlassIcon from '@heroicons/react/24/outline/MagnifyingGlassIcon';
import RocketLaunchIcon from '@heroicons/react/24/outline/RocketLaunchIcon';
import type { ProcessContent } from '@/types/content';

export const workProcess: ProcessContent = {
  eyebrow: 'Cómo trabajamos',
  title: 'Un proceso claro, de la idea a la operación',
  description: 'Etapas cortas y visibles para que siempre sepas en qué punto está tu proyecto.',
  steps: [
    {
      id: 'diagnostico',
      title: 'Diagnóstico',
      description: 'Entendemos tu operación, tus datos y el problema que quieres resolver.',
      icon: MagnifyingGlassIcon,
    },
    {
      id: 'propuesta',
      title: 'Propuesta',
      description: 'Definimos alcance, cronograma y costo por escrito antes de empezar.',
      icon: ClipboardDocumentListIcon,
    },
    {
      id: 'prototipo',
      title: 'Prototipo',
      description:
        'Construimos una versión inicial y la validamos contigo antes de completar el proyecto.',
      icon: CubeTransparentIcon,
    },
    {
      id: 'entrega',
      title: 'Entrega',
      description: 'Implementamos, probamos y capacitamos a tu equipo para usarla.',
      icon: RocketLaunchIcon,
    },
    {
      id: 'soporte',
      title: 'Soporte',
      description: 'Acompañamos la operación con mantenimiento y mejoras continuas.',
      icon: LifebuoyIcon,
    },
  ],
};

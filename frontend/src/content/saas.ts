import ArchiveBoxIcon from '@heroicons/react/24/outline/ArchiveBoxIcon';
import BellAlertIcon from '@heroicons/react/24/outline/BellAlertIcon';
import CalendarDaysIcon from '@heroicons/react/24/outline/CalendarDaysIcon';
import ChartPieIcon from '@heroicons/react/24/outline/ChartPieIcon';
import ClipboardDocumentCheckIcon from '@heroicons/react/24/outline/ClipboardDocumentCheckIcon';
import DocumentChartBarIcon from '@heroicons/react/24/outline/DocumentChartBarIcon';
import MapIcon from '@heroicons/react/24/outline/MapIcon';
import ReceiptPercentIcon from '@heroicons/react/24/outline/ReceiptPercentIcon';
import ShoppingCartIcon from '@heroicons/react/24/outline/ShoppingCartIcon';
import TruckIcon from '@heroicons/react/24/outline/TruckIcon';
import UserGroupIcon from '@heroicons/react/24/outline/UserGroupIcon';
import UsersIcon from '@heroicons/react/24/outline/UsersIcon';
import type { SaasContent } from '@/types/content';

// Contenido de respaldo si la central no responde: nombres, rubros y módulos de ejemplo. Sin
// capturas: la portada muestra la ilustración genérica (las reales se suben a R2 desde la consola).
export const saas: SaasContent = {
  eyebrow: 'Soluciones SaaS',
  title: 'Plataformas listas para operar desde el primer día',
  description:
    'Soluciones en la nube listas para usar, sin largos procesos de implementación. Elige la que mejor se adapte a tu negocio y comienza a trabajar.',
  modulesTitle: 'Módulos destacados',
  allModulesTitle: 'Módulos incluidos',
  solutions: [
    {
      id: 'beyt-retail',
      name: 'Beyt Retail',
      description:
        'Controla inventario, ventas y reposición de todas tus tiendas desde un solo panel.',
      sector: { tags: ['Retail', 'Comercio'], tone: 'amber' },
      screenshots: [],
      modules: [
        {
          title: 'Inventario',
          description: 'Stock en tiempo real por tienda y almacén.',
          icon: ArchiveBoxIcon,
        },
        {
          title: 'Punto de venta',
          description: 'Ventas y cierres de caja sincronizados.',
          icon: ShoppingCartIcon,
        },
        {
          title: 'Reposición',
          description: 'Sugerencias de compra según rotación.',
          icon: BellAlertIcon,
        },
        {
          title: 'Tablero comercial',
          description: 'Ventas, márgenes y productos más vendidos.',
          icon: ChartPieIcon,
        },
      ],
    },
    {
      id: 'beyt-salud',
      name: 'Beyt Salud',
      description:
        'Organiza la agenda, los pacientes y la facturación de tu clínica o consultorio.',
      sector: { tags: ['Clínicas', 'Salud'], tone: 'emerald' },
      screenshots: [],
      modules: [
        {
          title: 'Agenda',
          description: 'Citas, recordatorios y disponibilidad por profesional.',
          icon: CalendarDaysIcon,
        },
        {
          title: 'Pacientes',
          description: 'Historial y documentos en un solo lugar.',
          icon: UsersIcon,
        },
        {
          title: 'Facturación',
          description: 'Comprobantes y pagos vinculados a cada atención.',
          icon: ReceiptPercentIcon,
        },
        {
          title: 'Indicadores',
          description: 'Ocupación, ausentismo e ingresos por periodo.',
          icon: DocumentChartBarIcon,
        },
      ],
    },
    {
      id: 'beyt-logistica',
      name: 'Beyt Logística',
      description: 'Planifica rutas, sigue tus entregas y mide el desempeño de tu flota.',
      sector: { tags: ['Transporte', 'Logística'], tone: 'cyan' },
      screenshots: [],
      modules: [
        {
          title: 'Flota',
          description: 'Estado y ubicación de cada unidad.',
          icon: TruckIcon,
        },
        {
          title: 'Rutas',
          description: 'Planificación de recorridos y paradas.',
          icon: MapIcon,
        },
        {
          title: 'Entregas',
          description: 'Confirmación y evidencia de cada pedido.',
          icon: ClipboardDocumentCheckIcon,
        },
        {
          title: 'Conductores',
          description: 'Turnos, asignaciones y desempeño.',
          icon: UserGroupIcon,
        },
      ],
    },
  ],
};

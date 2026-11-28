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
import { SECTION_IDS } from '@/lib/constants';
import type { SaasContent } from '@/types/content';

// Nombres, rubros, capturas y módulos de ejemplo: reemplazar por los productos reales.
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
      screenshots: [
        {
          src: '/images/saas/beyt-retail/screenshot-01.webp',
          alt: 'Captura de Beyt Retail: panel comercial',
          caption: 'Panel comercial',
        },
        {
          src: '/images/saas/beyt-retail/screenshot-02.webp',
          alt: 'Captura de Beyt Retail: inventario por tienda',
          caption: 'Inventario por tienda',
        },
        {
          src: '/images/saas/beyt-retail/screenshot-03.webp',
          alt: 'Captura de Beyt Retail: reposición automática',
          caption: 'Reposición automática',
        },
      ],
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
      screenshots: [
        {
          src: '/images/saas/beyt-salud/screenshot-01.webp',
          alt: 'Captura de Beyt Salud: agenda de citas',
          caption: 'Agenda de citas',
        },
        {
          src: '/images/saas/beyt-salud/screenshot-02.webp',
          alt: 'Captura de Beyt Salud: ficha del paciente',
          caption: 'Ficha del paciente',
        },
        {
          src: '/images/saas/beyt-salud/screenshot-03.webp',
          alt: 'Captura de Beyt Salud: indicadores de atención',
          caption: 'Indicadores de atención',
        },
      ],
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
      screenshots: [
        {
          src: '/images/saas/beyt-logistica/screenshot-01.webp',
          alt: 'Captura de Beyt Logística: seguimiento de flota',
          caption: 'Seguimiento de flota',
        },
        {
          src: '/images/saas/beyt-logistica/screenshot-02.webp',
          alt: 'Captura de Beyt Logística: planificación de rutas',
          caption: 'Planificación de rutas',
        },
        {
          src: '/images/saas/beyt-logistica/screenshot-03.webp',
          alt: 'Captura de Beyt Logística: gestión de conductores',
          caption: 'Gestión de conductores',
        },
      ],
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
  contactHref: `/#${SECTION_IDS.contact}`,
};

import ArchiveBoxIcon from '@heroicons/react/24/outline/ArchiveBoxIcon';
import BellAlertIcon from '@heroicons/react/24/outline/BellAlertIcon';
import CalendarDaysIcon from '@heroicons/react/24/outline/CalendarDaysIcon';
import ChartPieIcon from '@heroicons/react/24/outline/ChartPieIcon';
import ClipboardDocumentCheckIcon from '@heroicons/react/24/outline/ClipboardDocumentCheckIcon';
import CubeIcon from '@heroicons/react/24/outline/CubeIcon';
import DocumentChartBarIcon from '@heroicons/react/24/outline/DocumentChartBarIcon';
import MapIcon from '@heroicons/react/24/outline/MapIcon';
import ReceiptPercentIcon from '@heroicons/react/24/outline/ReceiptPercentIcon';
import ShoppingCartIcon from '@heroicons/react/24/outline/ShoppingCartIcon';
import TruckIcon from '@heroicons/react/24/outline/TruckIcon';
import UserGroupIcon from '@heroicons/react/24/outline/UserGroupIcon';
import UsersIcon from '@heroicons/react/24/outline/UsersIcon';
import type { HeroIconComponent } from '@/types/hero-icon';

/**
 * Íconos que el catálogo de la central puede pedir por nombre (Heroicons en kebab-case). Lista
 * blanca: un nombre desconocido usa `CubeIcon`. Para agregar uno, impórtalo aquí.
 */
const ICONS: Record<string, HeroIconComponent> = {
  'archive-box': ArchiveBoxIcon,
  'bell-alert': BellAlertIcon,
  'calendar-days': CalendarDaysIcon,
  'chart-pie': ChartPieIcon,
  'clipboard-document-check': ClipboardDocumentCheckIcon,
  'document-chart-bar': DocumentChartBarIcon,
  map: MapIcon,
  'receipt-percent': ReceiptPercentIcon,
  'shopping-cart': ShoppingCartIcon,
  truck: TruckIcon,
  'user-group': UserGroupIcon,
  users: UsersIcon,
};

export function iconByName(name: string): HeroIconComponent {
  return ICONS[name] ?? CubeIcon;
}

/** Nombres disponibles, para elegir el ícono de un módulo en la consola. */
export const ICON_NAMES = Object.keys(ICONS).sort();

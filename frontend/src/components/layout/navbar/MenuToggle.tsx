import Bars3Icon from '@heroicons/react/24/outline/Bars3Icon';
import XMarkIcon from '@heroicons/react/24/outline/XMarkIcon';
import { Button } from '@/components/ui/button/Button';

export interface MenuToggleProps {
  readonly isOpen: boolean;
  readonly controlsId: string;
  readonly onToggle: () => void;
}

/** Botón hamburguesa del menú móvil con estado accesible. */
export function MenuToggle({ isOpen, controlsId, onToggle }: MenuToggleProps) {
  const Icon = isOpen ? XMarkIcon : Bars3Icon;
  return (
    <Button
      variant="ghost"
      size="icon"
      className="lg:hidden"
      aria-expanded={isOpen}
      aria-controls={controlsId}
      aria-label={isOpen ? 'Cerrar menú' : 'Abrir menú'}
      onClick={onToggle}
    >
      <Icon aria-hidden="true" className="size-6" />
    </Button>
  );
}

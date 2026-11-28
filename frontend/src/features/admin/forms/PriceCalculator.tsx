'use client';

import CalculatorIcon from '@heroicons/react/24/outline/CalculatorIcon';
import { useState } from 'react';
import { useFormContext } from 'react-hook-form';
import { Button } from '@/components/ui/button/Button';
import { Input } from '@/components/ui/input/Input';
import { CYCLE_LABELS } from '@/features/app/format';
import type { BillingCycle } from '@/lib/central/types';
import { CYCLES, STANDARD_DISCOUNTS, suggestedPrice } from '../plans/pricing';

export const priceField = (cycle: BillingCycle) => `price_${cycle}` as const;

const INTRO =
  'Parte del precio mensual y aplica un descuento por pagar por adelantado. Valores habituales: ' +
  'trimestral 5 %, semestral 10 %, anual 17 % (unos 2 meses gratis). Los precios se redondean ' +
  'a soles enteros; puedes ajustarlos después.';

type Discounts = Record<BillingCycle, string>;

const LONG_CYCLES = CYCLES.filter((c) => c !== 'monthly');

function standardDiscounts(): Discounts {
  return Object.fromEntries(CYCLES.map((c) => [c, String(STANDARD_DISCOUNTS[c])])) as Discounts;
}

/** Descuento de un ciclo largo y, al crear un plan, si se vende. */
function DiscountField({
  cycle,
  value,
  onChange,
  selected,
  onToggle,
}: {
  cycle: BillingCycle;
  value: string;
  onChange: (value: string) => void;
  selected: boolean;
  onToggle?: (checked: boolean) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Input
        id={`calc-${cycle}`}
        label={`Dto. ${CYCLE_LABELS[cycle].toLowerCase()} (%)`}
        inputMode="numeric"
        value={value}
        disabled={!selected}
        onChange={(event) => onChange(event.target.value)}
      />
      {onToggle ? (
        <label className="flex items-center gap-1.5 text-xs text-body">
          <input
            type="checkbox"
            checked={selected}
            onChange={(event) => onToggle(event.target.checked)}
          />
          Vender este ciclo
        </label>
      ) : null}
    </div>
  );
}

/** Estado de la calculadora y cómo escribe los precios sugeridos en el formulario. */
function useCalculator(cycles?: readonly BillingCycle[]) {
  const { setValue } = useFormContext();
  const [base, setBase] = useState('');
  const [discounts, setDiscounts] = useState<Discounts>(standardDiscounts);
  const [selected, setSelected] = useState<readonly BillingCycle[]>(cycles ?? CYCLES);
  const monthly = Number(base);
  const valid = /^\d+(\.\d{1,2})?$/.test(base.trim()) && monthly > 0;
  const toggle = (cycle: BillingCycle, checked: boolean) =>
    setSelected(
      checked
        ? CYCLES.filter((c) => c === cycle || selected.includes(c))
        : selected.filter((c) => c !== cycle),
    );
  const apply = () => {
    for (const cycle of CYCLES) {
      const offered = selected.includes(cycle);
      if (cycles && !offered) continue; // edición: los ciclos del plan no cambian
      const price = offered ? suggestedPrice(monthly, cycle, Number(discounts[cycle]) || 0) : null;
      setValue(priceField(cycle), price === null ? '' : String(price), {
        shouldValidate: true,
        shouldTouch: true,
        shouldDirty: true,
      });
    }
  };
  return { base, setBase, discounts, setDiscounts, selected, toggle, valid, apply };
}

type CalculatorProps = { cycles?: readonly BillingCycle[]; currency: string };

/** Calcula los precios de cada ciclo a partir de un mensual base y sus descuentos. */
export function PriceCalculator({ cycles, currency }: CalculatorProps) {
  const calc = useCalculator(cycles);
  return (
    <fieldset className="rounded-xl border border-line p-4">
      <legend className="px-1 text-sm font-medium text-ink">Calculadora de precios</legend>
      <p className="mb-3 text-xs text-muted">{INTRO}</p>
      <div className="grid gap-4 sm:grid-cols-4">
        <Input
          id="calc-base"
          label={`Mensual base (${currency})`}
          inputMode="decimal"
          placeholder="149"
          value={calc.base}
          onChange={(event) => calc.setBase(event.target.value)}
        />
        {LONG_CYCLES.filter((c) => !cycles || cycles.includes(c)).map((cycle) => (
          <DiscountField
            key={cycle}
            cycle={cycle}
            value={calc.discounts[cycle]}
            onChange={(value) => calc.setDiscounts({ ...calc.discounts, [cycle]: value })}
            selected={calc.selected.includes(cycle)}
            onToggle={cycles ? undefined : (checked) => calc.toggle(cycle, checked)}
          />
        ))}
      </div>
      <Button
        variant="secondary"
        size="sm"
        className="mt-4"
        disabled={!calc.valid}
        onClick={calc.apply}
      >
        <CalculatorIcon aria-hidden="true" className="size-4" />
        Aplicar precios sugeridos
      </Button>
    </fieldset>
  );
}

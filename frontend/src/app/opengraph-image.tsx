import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { CSSProperties } from 'react';
import { ImageResponse } from 'next/og';
import { site } from '@/content/site';
import { BRAND_COLORS as C } from '@/lib/constants';

export const alt = site.title;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

// El isotipo es vertical: se respeta su proporción original.
const ICON_HEIGHT = 104;
const ICON_RATIO = site.logo.width / site.logo.height;

// ImageResponse solo admite estilos en línea: los colores salen de BRAND_COLORS.
const styles = {
  root: {
    width: '100%',
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    padding: 72,
    color: C.white,
    backgroundColor: C.carbon900,
    backgroundImage: `radial-gradient(ellipse 60% 70% at 50% -10%, ${C.primary500}77, transparent 70%), linear-gradient(180deg, ${C.carbon900}, ${C.carbon950})`,
  },
  brand: { display: 'flex', alignItems: 'center', gap: 24, fontSize: 48, fontWeight: 700 },
  body: { display: 'flex', flexDirection: 'column', gap: 24 },
  title: { fontSize: 64, fontWeight: 700, lineHeight: 1.1, maxWidth: 1000 },
  tagline: { fontSize: 30, color: C.body, maxWidth: 950 },
  line: {
    height: 6,
    width: 360,
    borderRadius: 999,
    backgroundImage: `linear-gradient(90deg, ${C.primary500}, ${C.accentSky})`,
  },
} satisfies Record<string, CSSProperties>;

export default async function OpengraphImage() {
  const icon = await readFile(join(process.cwd(), 'public', site.iconSrc));
  const iconSrc = `data:image/png;base64,${icon.toString('base64')}`;

  return new ImageResponse(
    <div style={styles.root}>
      <div style={styles.brand}>
        <img src={iconSrc} width={ICON_HEIGHT * ICON_RATIO} height={ICON_HEIGHT} alt="" />
        {site.name}
      </div>
      <div style={styles.body}>
        <span style={styles.title}>Software a medida y soluciones SaaS listas para operar</span>
        <span style={styles.tagline}>{site.tagline}</span>
      </div>
      <div style={styles.line} />
    </div>,
    size,
  );
}

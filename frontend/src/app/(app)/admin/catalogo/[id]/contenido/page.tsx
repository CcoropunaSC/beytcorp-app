import { Panel } from '@/components/app/Panel';
import { getProduct } from '@/features/admin/catalog/get-product';
import { ContentEditor } from '@/features/admin/content/ContentEditor';

export default async function ProductContentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = await getProduct(id);
  return (
    <Panel title="Contenido de la web">
      <p className="mb-6 text-sm text-body">
        Lo que muestra la landing de este SaaS además de sus datos y planes. Nombre, frase y
        descripción se editan en Datos.
      </p>
      <ContentEditor product={product} />
    </Panel>
  );
}

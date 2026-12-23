import { IoPencilOutline, IoTrashOutline } from 'react-icons/io5';
import type { Faq } from '../types';
import { DataTable } from '../../../components/ui';
import type { DataTableColumn } from '../../../components/ui';

interface FaqTableProps {
  faqs: Faq[];
  loading: boolean;
  onEdit: (faq: Faq) => void;
  onDelete: (id: string) => void;
}

function preview(text: string, maxLen = 90): string {
  const trimmed = (text || '').trim();
  if (trimmed.length <= maxLen) return trimmed;
  return trimmed.slice(0, maxLen) + '…';
}

const columns: DataTableColumn<Faq>[] = [
  {
    key: 'category',
    header: 'Categoría',
    bone: 'Escaneo y análisis',
    render: (faq) => <span className="td-category">{faq.category}</span>,
  },
  {
    key: 'question',
    header: 'Pregunta',
    bone: '¿Cómo puedo modificar la información de un producto?',
    render: (faq) => <span className="td-question">{preview(faq.question, 110)}</span>,
  },
  {
    key: 'answer',
    header: 'Respuesta',
    bone: 'Si encontraste información incorrecta o desactualizada, podés reportarla de dos maneras desde la ficha…',
    hideOnMobile: true,
    render: (faq) => <span className="td-answer">{preview(faq.answer, 120)}</span>,
  },
];

export function FaqTable({ faqs, loading, onEdit, onDelete }: FaqTableProps) {
  return (
    <DataTable<Faq>
      actionsBone={{ icons: 2 }}
      columns={columns}
      data={faqs}
      loading={loading}
      loadingMessage="Cargando FAQs..."
      emptyMessage="No se encontraron FAQs"
      keyExtractor={(faq) => faq.id}
      className="faq-table-container"
      actionsHeader="Acciones"
      renderActions={(faq) => (
        <>
          <button
            className="action-btn edit-btn"
            onClick={() => onEdit(faq)}
            title="Editar"
          >
            <IoPencilOutline aria-hidden />
          </button>
          <button
            className="action-btn delete-btn"
            onClick={() => onDelete(faq.id)}
            title="Eliminar"
          >
            <IoTrashOutline aria-hidden />
          </button>
        </>
      )}
    />
  );
}

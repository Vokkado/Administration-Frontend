/**
 * Inicio del panel: los mosaicos de la pestaña activa, por grupo. Las pestañas están en el header (Navbar) y las
 * secciones en config/panelSections.ts.
 */
import { useEffect } from 'react';
import { DashboardTile } from '../../components/ui';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { usePanelNavigation } from '../../hooks/usePanelNavigation';
import { isAdminOnly, rememberSection } from '../../config/panelSections';
import { AgenticCard } from '../agentic/AgenticCard';
import './DashboardPage.css';

export function DashboardPage() {
  const { active } = usePanelNavigation();
  const activeKey = active?.key;

  // Recuerda la pestaña para volver a ella al entrar al inicio sin parámetro.
  useEffect(() => {
    if (activeKey) rememberSection(activeKey);
  }, [activeKey]);

  return (
    <AdminLayout className="page-dashboard">
      <div className="dashboard-groups" key={activeKey}>
        {active?.groups.map((group) => (
          <section key={group.name} className="dashboard-group">
            <h2 className="dashboard-group-title">{group.name}</h2>

            <div className="dashboard-grid">
              {group.cards.map((card) =>
                card.special === 'agentic' ? (
                  <AgenticCard key={card.path} card={card} adminOnly={isAdminOnly(card.roles ?? group.roles)} />
                ) : (
                  <DashboardTile
                    key={card.path}
                    title={card.title}
                    description={card.description}
                    to={card.path}
                    icon={card.icon}
                    iconActive={card.iconActive}
                    adminOnly={isAdminOnly(card.roles ?? group.roles)}
                  />
                ),
              )}
            </div>
          </section>
        ))}
      </div>
    </AdminLayout>
  );
}

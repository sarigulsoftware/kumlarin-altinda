import React from 'react';
import { COLOR_LABELS_TR, SYMBOL_SHORT_TR } from '../../config/gameConfig';
import type { PapyrusRule } from '../../types/puzzles';
import { SymbolIcon } from '../icons/EgyptianIcons';

interface PapyrusViewerProps {
  title: string;
  subtitle: string;
  rules: PapyrusRule[];
}

export const PapyrusViewer: React.FC<PapyrusViewerProps> = ({
  title,
  subtitle,
  rules,
}) => {
  return (
    <section className="papyrus-screen" aria-label="Rehber Dinamik Papirüs Ekranı">
      <div className="papyrus-header-banner">
        <div className="papyrus-role-chip">📜 REHBER — DİNAMİK PAPİRÜS</div>
        <h1 className="papyrus-main-title">{title}</h1>
        <p className="papyrus-main-subtitle">{subtitle}</p>
      </div>

      <div className="papyrus-scroll-list">
        {rules.map((rule) => (
          <article key={rule.id} className="papyrus-card">
            <div className="papyrus-card-top">
              <span className="papyrus-badge">{rule.badge}</span>
              {(rule.symbols || rule.colors) && (
                <div className="papyrus-inline-tokens">
                  {rule.colors?.map((col, idx) => (
                    <span
                      key={`${rule.id}-col-${col}-${idx}`}
                      className={`papyrus-color-dot stone-dot-${col.toLowerCase()}`}
                      title={COLOR_LABELS_TR[col]}
                    >
                      {COLOR_LABELS_TR[col]}
                    </span>
                  ))}
                  {rule.symbols?.map((sym, idx) => (
                    <span
                      key={`${rule.id}-sym-${sym}-${idx}`}
                      className="papyrus-sym-chip"
                      title={SYMBOL_SHORT_TR[sym]}
                    >
                      <SymbolIcon symbol={sym} size={17} color="#2B1D0E" />
                      <span>{SYMBOL_SHORT_TR[sym]}</span>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <h3 className="papyrus-card-title">{rule.title}</h3>
            <p className="papyrus-card-body">{rule.body}</p>

            {rule.emphasis && (
              <div className="papyrus-card-emphasis">{rule.emphasis}</div>
            )}
          </article>
        ))}
      </div>
    </section>
  );
};


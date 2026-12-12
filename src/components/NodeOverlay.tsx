import { memo, useMemo } from 'react';
import { useMind } from '../store';
import { useAnimation } from '../animationStore';
import type { LayoutResult } from '../lib/layout';
import { filterView } from '../lib/filter';
import { hiddenNodeIds } from '../lib/visibility';
import { nodeAnchors } from '../lib/nodeLayer';
import { NodeCard } from './NodeCard';

interface Props {
  layout: LayoutResult;
}

/**
 * One React tree for every node card, projected over the WebGL canvas.
 * Keeping the cards out of separate react-three-fiber `Html` roots avoids
 * root churn, keeps text crisp and makes scale/occlusion fully controllable.
 */
export const NodeOverlay = memo(function NodeOverlay({ layout }: Props) {
  const doc = useMind((s) => s.doc);
  const query = useMind((s) => s.ui.search).trim().toLowerCase();
  const tagFilter = useMind((s) => s.ui.tagFilter);
  const filterFocusId = useMind((s) => s.ui.filterFocusId);
  const picking = useAnimation((s) => s.pick);

  const matches = useMemo(() => {
    if (!query) return null;
    const hidden = hiddenNodeIds(doc);
    const set = new Set<string>();
    for (const [id, node] of Object.entries(doc.nodes)) {
      if (hidden.has(id)) continue;
      if (node.title.toLowerCase().includes(query) || (node.note ?? '').toLowerCase().includes(query)) {
        set.add(id);
      }
    }
    return set;
  }, [query, doc]);

  const view = useMemo(
    () => filterView(doc, tagFilter, filterFocusId),
    [doc, tagFilter, filterFocusId],
  );

  return (
    <div className={`node-layer ${picking ? 'is-picking' : ''}`}>
      {layout.list.map((node) => (
        <div
          key={node.id}
          className="node-anchor"
          data-anchor-id={node.id}
          ref={(el) => {
            if (el) nodeAnchors.set(node.id, el);
            else nodeAnchors.delete(node.id);
          }}
        >
          <div className="node-center">
            <NodeCard
              placed={node}
              dimmed={Boolean(matches && !matches.has(node.id))}
              related={view.active && view.related.has(node.id)}
              filterFocused={view.focusId === node.id}
            />
          </div>
        </div>
      ))}
    </div>
  );
});

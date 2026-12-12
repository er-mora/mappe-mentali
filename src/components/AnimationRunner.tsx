import { useEffect } from 'react';
import { useMind } from '../store';
import { useAnimation } from '../animationStore';

/**
 * Drives the animation sequence. At every step it selects and focuses the next
 * element, exactly like clicking the Inspector's Focus button, so the selected
 * card also reveals its note.
 */
export function AnimationRunner() {
  const playing = useAnimation((s) => s.playing);
  const cursor = useAnimation((s) => s.cursor);
  const items = useAnimation((s) => s.items);
  const speed = useAnimation((s) => s.speed);

  useEffect(() => {
    if (!playing) return;

    const state = useAnimation.getState();
    const id = state.items[state.cursor];
    if (!id || !useMind.getState().doc.nodes[id]) {
      state.stop();
      return;
    }

    const mind = useMind.getState();
    mind.select(id);
    mind.focusNode(id);

    const timer = window.setTimeout(() => {
      const next = useAnimation.getState();
      if (!next.playing) return;
      if (next.cursor + 1 < next.items.length) {
        useAnimation.setState({ cursor: next.cursor + 1 });
      } else {
        next.stop();
      }
    }, speed * 1000);

    return () => window.clearTimeout(timer);
  }, [playing, cursor, items, speed]);

  return null;
}

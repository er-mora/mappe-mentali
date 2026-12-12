/**
 * Shared registry between the WebGL scene (which knows the camera) and the
 * DOM overlay (which owns the node cards). The projector writes transforms
 * straight to these anchors every frame, so no React re-render is needed.
 */
export const nodeAnchors = new Map<string, HTMLElement>();

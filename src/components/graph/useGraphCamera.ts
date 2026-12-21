import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { select } from 'd3-selection';
import { zoom, zoomIdentity, type ZoomBehavior, type ZoomTransform } from 'd3-zoom';
import { dossierCoversPoint, isStaleRequest, pickFitNodes } from './camera';
import type { PosCache, SimNode } from './types';

interface Options {
  containerRef: RefObject<HTMLDivElement | null>;
  svgRef: RefObject<SVGSVGElement | null>;
  posCacheRef: RefObject<PosCache>;
  // Truthy while a portrait is being dragged, so the pan gesture stays out of the way.
  dragStateRef: RefObject<unknown>;
}

// Keep the normal overview when exiting focus, even if the dossier stays open.
// In focus mode measure the overlays after React has committed the new view.
function fitArea(canvas: HTMLDivElement) {
  const { width, height, left, top } = canvas.getBoundingClientRect();
  const atlas = canvas.parentElement;
  const banner = atlas?.querySelector('[data-focus-banner]')?.getBoundingClientRect();
  const narrow = width < 640;
  const inset = narrow ? 16 : 48;
  let right = width - inset;
  let bottom = height - (narrow ? 64 : 88);
  let y = narrow ? 112 : 124;
  if (banner) {
    y = banner.bottom - top + 10;
    const panel = atlas?.querySelector('aside')?.getBoundingClientRect();
    if (panel) {
      if (panel.width >= width - 1) bottom = panel.top - top - 12;
      else right = panel.left - left - 68; // leave room for the zoom controls
    }
  }
  return { x: inset, y, width: right - inset, height: bottom - y };
}

export function useGraphCamera({ containerRef, svgRef, posCacheRef, dragStateRef }: Options) {
  const zoomRef = useRef<ZoomBehavior<SVGSVGElement, unknown> | null>(null);
  const lastTransformRef = useRef<ZoomTransform>(zoomIdentity);
  const animFrameRef = useRef<number | null>(null);
  const epochRef = useRef(0);
  const [transformStr, setTransformStr] = useState('translate(0,0) scale(1)');
  const [zoomK, setZoomK] = useState(1);

  const cancelAnimation = useCallback(() => {
    if (animFrameRef.current !== null) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
  }, []);
  useEffect(() => cancelAnimation, [cancelAnimation]);

  // Invalidate queued fits and stop a transform that has already started, even
  // when the new selection is visible and doesn't need a replacement animation.
  const interrupt = useCallback(() => {
    cancelAnimation();
    return ++epochRef.current;
  }, [cancelAnimation]);

  const applyTransform = useCallback(
    (target: ZoomTransform, duration = 0) => {
      if (!svgRef.current || !zoomRef.current) return;
      cancelAnimation();
      const svgSel = select(svgRef.current);
      const z = zoomRef.current;
      if (duration <= 0) {
        svgSel.call(z.transform, target);
        return;
      }
      const from = lastTransformRef.current;
      const startTime = performance.now();
      const step = (now: number) => {
        const raw = Math.min(1, (now - startTime) / duration);
        const eased = 1 - Math.pow(1 - raw, 3);
        const x = from.x + (target.x - from.x) * eased;
        const y = from.y + (target.y - from.y) * eased;
        const k = from.k + (target.k - from.k) * eased;
        svgSel.call(z.transform, zoomIdentity.translate(x, y).scale(k));
        animFrameRef.current = raw < 1 ? requestAnimationFrame(step) : null;
      };
      animFrameRef.current = requestAnimationFrame(step);
    },
    [svgRef, cancelAnimation]
  );

  useEffect(() => {
    if (!svgRef.current) return;
    const svgSel = select(svgRef.current);
    const z = zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.06, 3.2])
      .filter((event) => {
        if (dragStateRef.current) return false;
        if (
          event.type === 'mousedown' &&
          (event.target as Element)?.closest?.('[data-node="true"]')
        ) {
          return false;
        }
        if (event.type === 'wheel') return true;
        return !event.ctrlKey && !event.button;
      })
      .on('zoom', (event) => {
        // Programmatic transforms have no sourceEvent; only a real pan/zoom is "manual".
        if (event.sourceEvent) interrupt();
        lastTransformRef.current = event.transform;
        setTransformStr(event.transform.toString());
        setZoomK(event.transform.k);
      });

    svgSel.call(z);
    svgSel.on('dblclick.zoom', null);
    zoomRef.current = z;
    return () => {
      svgSel.on('.zoom', null);
    };
  }, [svgRef, dragStateRef, interrupt]);

  const zoomBy = useCallback(
    (factor: number, duration = 220) => {
      if (!containerRef.current) return;
      const { width, height } = containerRef.current.getBoundingClientRect();
      const from = lastTransformRef.current;
      const nextK = Math.min(3.2, Math.max(0.06, from.k * factor));
      const cx = width / 2;
      const cy = height / 2;
      const worldX = (cx - from.x) / from.k;
      const worldY = (cy - from.y) / from.k;
      applyTransform(zoomIdentity.translate(cx - worldX * nextK, cy - worldY * nextK).scale(nextK), duration);
    },
    [containerRef, applyTransform]
  );

  const fitNodes = useCallback(
    (nodes: SimNode[], duration = 450) => {
      if (!svgRef.current || !containerRef.current || !zoomRef.current || nodes.length === 0) {
        return;
      }
      const area = fitArea(containerRef.current);
      if (area.width <= 0 || area.height <= 0) return;

      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      for (const n of nodes) {
        const pad = n.radius + 54;
        minX = Math.min(minX, n.x - pad);
        maxX = Math.max(maxX, n.x + pad);
        minY = Math.min(minY, n.y - pad);
        maxY = Math.max(maxY, n.y + pad);
      }

      const graphW = Math.max(maxX - minX, 160);
      const graphH = Math.max(maxY - minY, 160);
      const scale = Math.min(1.2, Math.max(0.06, Math.min(area.width / graphW, area.height / graphH)));
      const centerX = (minX + maxX) / 2;
      const centerY = (minY + maxY) / 2;
      const tx = area.x + area.width / 2 - centerX * scale;
      const ty = area.y + area.height / 2 - centerY * scale;
      applyTransform(zoomIdentity.translate(tx, ty).scale(scale), duration);
    },
    [svgRef, containerRef, applyTransform]
  );

  // Fit on the next frame unless something explicit (or manual) happened meanwhile.
  const scheduleFit = useCallback(
    (nodes: SimNode[], viewIds: ReadonlySet<string>, duration: number) => {
      const epoch = interrupt();
      requestAnimationFrame(() => {
        if (!isStaleRequest(epoch, epochRef.current)) fitNodes(pickFitNodes(nodes, viewIds), duration);
      });
    },
    [fitNodes, interrupt]
  );

  const centreOnNode = useCallback(
    (nodeId: string) => {
      if (!svgRef.current || !containerRef.current || !zoomRef.current) return;
      const pos = posCacheRef.current.get(nodeId);
      if (!pos) return;
      const { width, height } = containerRef.current.getBoundingClientRect();
      const scale = Math.max(lastTransformRef.current.k, 0.92);
      const mobile = width < 640;
      const tx = (mobile ? width : width - 380) / 2 - pos.x * scale;
      const ty = (mobile ? (height * 0.33 + 62) / 2 : height / 2 + 12) - pos.y * scale;
      applyTransform(zoomIdentity.translate(tx, ty).scale(scale), 480);
    },
    [svgRef, containerRef, posCacheRef, applyTransform]
  );

  // Selecting a visible portrait keeps the view unless the dossier would cover it.
  const revealNode = useCallback(
    (id: string) => {
      const pos = posCacheRef.current.get(id);
      const canvas = containerRef.current;
      if (!pos || !canvas) return;
      const { width, height } = canvas.getBoundingClientRect();
      const t = lastTransformRef.current;
      if (dossierCoversPoint(t.x + pos.x * t.k, t.y + pos.y * t.k, width, height)) centreOnNode(id);
    },
    [posCacheRef, containerRef, centreOnNode]
  );

  return {
    transformStr, zoomK, lastTransformRef, epochRef, interrupt,
    zoomBy, fitNodes, scheduleFit, centreOnNode, revealNode,
  };
}

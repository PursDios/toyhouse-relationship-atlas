import { useCallback, useState, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';
import type { ZoomTransform } from 'd3-zoom';
import { exceedsDragThreshold } from './camera';
import type { SimNode } from './types';

export interface DragState {
  nodeId: string;
  startClientX: number;
  startClientY: number;
  moved: boolean;
  offsetX: number;
  offsetY: number;
}

interface Options {
  svgRef: RefObject<SVGSVGElement | null>;
  dragStateRef: RefObject<DragState | null>;
  lastTransformRef: RefObject<ZoomTransform>;
  moveNode: (id: string, x: number, y: number) => void;
  endDrag: () => void;
  onClickNode: (id: string) => void;
}

// Click versus drag on a portrait. The pointer is captured on the portrait; past
// the threshold the node follows the pointer (and stays pinned), otherwise
// pointer-up is a click.
export function useNodeDrag({ svgRef, dragStateRef, lastTransformRef, moveNode, endDrag, onClickNode }: Options) {
  const [isDragging, setIsDragging] = useState(false);

  const onNodePointerDown = useCallback(
    (e: ReactPointerEvent<SVGGElement>, node: SimNode) => {
      e.stopPropagation();
      if (!svgRef.current || e.button !== 0) return;
      const svgRect = svgRef.current.getBoundingClientRect();
      const t = lastTransformRef.current;
      dragStateRef.current = {
        nodeId: node.id,
        startClientX: e.clientX,
        startClientY: e.clientY,
        moved: false,
        offsetX: node.x - (e.clientX - svgRect.left - t.x) / t.k,
        offsetY: node.y - (e.clientY - svgRect.top - t.y) / t.k,
      };
      (e.currentTarget as Element).setPointerCapture(e.pointerId);
      setIsDragging(true);
    },
    [svgRef, dragStateRef, lastTransformRef]
  );

  const onPointerMove = useCallback(
    (e: ReactPointerEvent<SVGSVGElement>) => {
      const drag = dragStateRef.current;
      if (!drag || !svgRef.current) return;
      if (exceedsDragThreshold(e.clientX - drag.startClientX, e.clientY - drag.startClientY)) {
        drag.moved = true;
      }
      if (!drag.moved) return;
      const svgRect = svgRef.current.getBoundingClientRect();
      const t = lastTransformRef.current;
      moveNode(
        drag.nodeId,
        (e.clientX - svgRect.left - t.x) / t.k + drag.offsetX,
        (e.clientY - svgRect.top - t.y) / t.k + drag.offsetY
      );
    },
    [svgRef, dragStateRef, lastTransformRef, moveNode]
  );

  const onPointerUp = useCallback(() => {
    const drag = dragStateRef.current;
    if (!drag) return;
    endDrag();
    if (!drag.moved) onClickNode(drag.nodeId);
    dragStateRef.current = null;
    setIsDragging(false);
  }, [dragStateRef, endDrag, onClickNode]);

  return { isDragging, onNodePointerDown, onPointerMove, onPointerUp };
}

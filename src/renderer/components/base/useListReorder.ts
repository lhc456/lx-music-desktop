import { onBeforeUnmount, ref, watch, type Ref } from '@common/utils/vueTools'

type Point = Pick<PointerEvent, 'clientX' | 'clientY'>
type Item = Record<string, unknown>

interface ListDrag {
  viewport: HTMLElement
  pointerId: number
  originY: number
  point: Point
  items: Item[]
  key: PropertyKey
  index: number
}

const getPointerOffset = ({ clientX, clientY }: Point, bounds: DOMRect) => {
  if (clientX < bounds.left || clientX >= bounds.right || clientY < bounds.top || clientY >= bounds.bottom) return null
  return clientY - bounds.top
}

export default ({ props, scrollContainer, onReorder }: {
  props: Readonly<{ list: Item[], keyName: string, itemHeight: number, reorderable: boolean }>
  scrollContainer: Ref<HTMLElement | null>
  onReorder: (move: { key: PropertyKey, position: number }) => void
}) => {
  const draggedKey = ref<PropertyKey | null>(null)
  const dropIndicatorTop = ref<number | null>(null)
  let drag: ListDrag | null = null
  let animationFrame = 0

  const getDropIndex = (viewport: HTMLElement, offset: number) => {
    return Math.min(props.list.length, Math.round((viewport.scrollTop + offset) / props.itemHeight))
  }

  const updateDrag = () => {
    if (!drag) return
    const { viewport, point } = drag
    const bounds = viewport.getBoundingClientRect()
    const offset = getPointerOffset(point, bounds)
    if (offset == null) {
      dropIndicatorTop.value = null
    } else {
      const scrollEdge = Math.min(36, bounds.height / 3)
      const scrollDistance = Math.max(0, offset - bounds.height + scrollEdge) - Math.max(0, scrollEdge - offset)
      if (scrollDistance) viewport.scrollTop += scrollDistance / 3
      const top = getDropIndex(viewport, offset) * props.itemHeight
      dropIndicatorTop.value = Math.max(viewport.scrollTop + 1, Math.min(viewport.scrollTop + viewport.clientHeight - 1, top))
    }
    animationFrame = window.requestAnimationFrame(updateDrag)
  }

  const startReorder = (event: PointerEvent, index: number, key: PropertyKey) => {
    if (event.button !== 0 || !event.isPrimary || drag !== null || !props.reorderable || props.list[index]?.[props.keyName] !== key) return
    const viewport = scrollContainer.value
    if (!viewport) return
    event.preventDefault()
    viewport.focus({ preventScroll: true })
    // Capture on the viewport so the drag survives the source row scrolling out of view.
    viewport.setPointerCapture(event.pointerId)
    drag = {
      viewport,
      pointerId: event.pointerId,
      originY: event.clientY,
      point: event,
      items: props.list,
      key,
      index,
    }
  }

  const moveDrag = (event: PointerEvent) => {
    if (!drag || drag.pointerId !== event.pointerId) return
    drag.point = event
    if (draggedKey.value !== null || Math.abs(event.clientY - drag.originY) < 4) return
    draggedKey.value = drag.key
    window.app_event.dragStart()
    updateDrag()
  }

  const cancelDrag = () => {
    if (!drag) return
    const { viewport, pointerId } = drag
    drag = null
    window.cancelAnimationFrame(animationFrame)
    if (viewport.hasPointerCapture(pointerId)) viewport.releasePointerCapture(pointerId)
    if (draggedKey.value !== null) window.app_event.dragEnd()
    draggedKey.value = null
    dropIndicatorTop.value = null
  }

  const cancelPointerDrag = (event: PointerEvent) => {
    if (event.pointerId === drag?.pointerId) cancelDrag()
  }

  const finishDrag = (event: PointerEvent) => {
    if (!drag || drag.pointerId !== event.pointerId) return
    const { viewport, items, index } = drag
    const key = draggedKey.value
    cancelDrag()
    if (key == null || !props.reorderable || items !== props.list) return
    const offset = getPointerOffset(event, viewport.getBoundingClientRect())
    if (offset == null) return
    const dropIndex = getDropIndex(viewport, offset)
    const position = dropIndex > index ? dropIndex - 1 : dropIndex
    if (position !== index) onReorder({ key, position })
  }

  watch(() => props.list, cancelDrag)
  watch(() => props.reorderable, cancelDrag)
  window.addEventListener('blur', cancelDrag)
  onBeforeUnmount(() => {
    window.removeEventListener('blur', cancelDrag)
    cancelDrag()
  })

  return { draggedKey, dropIndicatorTop, startReorder, moveDrag, finishDrag, cancelDrag, cancelPointerDrag }
}

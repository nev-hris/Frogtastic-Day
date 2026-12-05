// Makes any Pixi object draggable with finger or mouse.
//
// makeDraggable(app, sprite, {
//   canDrag: () => true,   // return false to block dragging right now
//   onMove:  () => {},     // called while dragging
//   onDrop:  () => {},     // called when you let go
//   axis: 'x',             // optional: only slide left/right
//   minX: 0, maxX: 720,    // optional: limits for sliding
// });
export function makeDraggable(app, target, { canDrag, onMove, onDrop, axis, minX = -Infinity, maxX = Infinity } = {}) {
  const stage = app.stage;
  let dragging = false;
  let offsetX = 0;
  let offsetY = 0;

  target.eventMode = 'static';
  target.cursor = 'grab';

  target.on('pointerdown', (event) => {
    if (canDrag && !canDrag()) return;
    const p = event.getLocalPosition(target.parent);
    offsetX = target.x - p.x;
    offsetY = target.y - p.y;
    dragging = true;
    stage.on('globalpointermove', move);
    stage.on('pointerup', end);
    target.on('pointerupoutside', end);
  });

  function move(event) {
    // If something else took over (e.g. an animation started), let go.
    if (canDrag && !canDrag()) return end();
    const p = event.getLocalPosition(target.parent);
    target.x = Math.max(minX, Math.min(maxX, p.x + offsetX));
    if (axis !== 'x') target.y = p.y + offsetY;
    if (onMove) onMove();
  }

  function end() {
    if (!dragging) return;
    dragging = false;
    stage.off('globalpointermove', move);
    stage.off('pointerup', end);
    target.off('pointerupoutside', end);
    if (onDrop) onDrop();
  }
}

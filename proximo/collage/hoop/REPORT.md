# Hoop and ball implementation report

## Best and weakest captures

- Best visible motion: [hoop-lab-swish.png](PROJECT/captures/hoop/hoop-lab-swish.png). The twelve rope strands fan, cross into diamonds and settle without exploding.
- Rattle capture: [hoop-lab-rattle.png](PROJECT/captures/hoop/hoop-lab-rattle.png).
- Weakest capture: [hoop-lab-rest.png](PROJECT/captures/hoop/hoop-lab-rest.png), because the shared paper shader currently fails before its meshes render.
- Motion strips are not yet available. The browser harness captured representative stills only, so the report does not claim unseen strips.

## Measured cost

The queued headless GPU run at 390x844 reported 12 draw calls, 5,736 triangles, 59.1 fps and 18.6 ms worst frame after the lab settled. The part itself uses one dynamic net geometry, two line draws for the cord/ink pair and a small number of paper pieces.

## Working

The hoop is positioned against `RIM_HEIGHT`, `RIM_RADIUS` and `BOARD_Z`. `dress`, `rise`, `swish`, `rattle` and `pull` all update in place. Net motion uses a bounded 120 Hz fixed-step accumulator and segment-length projection. The ball keeps one sphere mesh, applies every supplied quaternion, and toggles pooled streak lines without rebuilding geometry. Focused Vitest coverage passes in `tests/collage/hoop.test.ts`.

## Written but not seen

Paper thickness, stock, layered rim, board pad, stand cards, ball print and cast-shadow flags are wired through the paper contract. The current browser evidence cannot show those meshes until the paper shader's GLSL reserved-word error is repaired by the paper stream.

# Paper hoop

`createHoop(stage)` builds the complete paper hoop at the contract court coordinates. The board, painted square, pad, stand and layered torus rim use the shared `PaperKit`, while the net is one fixed-step, constraint-corrected line mesh with twelve strands. `swish`, `rattle`, `pull` and `rise` are safe to call every frame or from a choreography beat.

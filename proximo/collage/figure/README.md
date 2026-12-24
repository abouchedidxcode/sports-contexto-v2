# Figure: the plain mannequin

`createFigureFactory` draws any rig as shaded cones with jersey, shorts, socks and shoes. It stands in until the figure contest is decided and is the honest picture of what the solver made:
nothing is hidden and nothing is flattered.

- `flats`: colours as print values ("#rrggbb" as they are, no colour space). Alpha 1 is skin, alpha 0 spot ink.
- `ink`: red line, green shade, alpha the figure without its border. Both plates are the square targets of one render target, `picture.width` and `picture.height` give the true size.
- `shape`: the scissor cut 0.07 m around the body, 40 to 90 corners, with holes where an arm or leg leaves a real gap.
- `anchors`: `neck` is the chin (pin the photo head here), `angle` runs clockwise from straight up along the bone that ends there, so a hanging hand has an angle of pi.

`cones.ts` puts flesh on the rig, `cut.ts` is the scissors, `shaders.ts` the two print passes.

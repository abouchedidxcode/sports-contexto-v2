"""Make a continuous row, then cut through a quiet part of a fan to tile."""
import numpy as np
from press import cuts, print_webps, separate

# Overlap the two outer shoulders. Shape the side seam with the outer sleeve,
# where the edge of the raw drawing runs off the canvas.
ROWS = {
    "crowd-a": (52, 1081, [(300,50),(390,30),(460,13),(575,7),(650,26),(723,32)]),
    "crowd-b": (58, 1072, [(300,58),(347,48),(410,14),(537,24),(630,11),(723,8)]),
    "crowd-c": (28, 1046, [(395,27),(498,14),(660,8),(723,17)]),
}


def strip(name):
    overlap, split, knots = ROWS[name]
    mask, ink, label = separate(name)
    h, w = mask.shape
    n = w - overlap
    y, x = np.indices((h, overlap))
    boundary = np.interp(y, *zip(*knots))
    start = mask[:, :overlap] > 0
    end = mask[:, n:] > 0
    front = start & (~end | (x >= boundary))
    line = start & end & (np.abs(x - boundary) <= 3)
    processed = []
    for a, fill in zip((mask, ink, label), (0, 255, 0)):
        both = np.where(front, a[:,:overlap], a[:,n:])
        if a is ink:
            both[line] = 0
        a = np.concatenate((a[:,split:n], both, a[:,overlap:split]), axis=1)
        processed.append(np.pad(a,((32,0),(0,0)),constant_values=fill))
    mask, ink, label = processed
    H, W = mask.shape
    path, holes = cuts(mask,h,crowd=True)
    def poly(p):
        return np.round(p / [W-1,H-1],6).tolist()
    # The vertical edge positions of the paper must agree at the join.
    left, right = path[:,0]==0, path[:,0]==W-1
    y0 = min(path[left | right,1])
    for edge in (left,right):
        path[edge & (path[:,1]<H-1),1] = y0
    width, height = print_webps(name, mask, ink, label)
    return dict(w=width, h=height, outline=poly(path), holes=list(map(poly,holes)))


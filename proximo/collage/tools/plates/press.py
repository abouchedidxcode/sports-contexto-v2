"""Separate generated opaque colour masters into printable ink and material plates."""
from pathlib import Path
import cv2
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt
from shapely.geometry import Polygon

APP = Path(__file__).resolve().parents[3]
SRC = APP.parents[1] / "art-src/bodies"
OUT = APP / "public/collage/art/bodies"
OUT.mkdir(parents=True, exist_ok=True)
# Index order is (G * 2 + B) in the material plate, then the yellow background.
BASE = np.float32([[255,255,255], [0,71,255], [0,177,64], [255,45,45], [255,230,0]])


def separate(name):
    rgb = np.asarray(Image.open(SRC / (name + ".png")).convert("RGB"), dtype=np.float32)
    # Recognise ink over the same pigment by the direction of the RGB vector,
    # then calibrate each flat using its actual unprinted highlights.
    rgb = np.maximum(rgb - 8, 0)
    rays = BASE / np.linalg.norm(BASE, axis=1, keepdims=True)
    scores = rgb @ rays.T
    label = scores.argmax(axis=2)
    strength = scores.max(axis=2)
    fg = ~((label == 4) & (strength > 154))
    mask = (fg * 255).astype(np.uint8)
    # A dark pixel is usually an outline shared by two flats. Extend the nearest
    # reliable material through the line so texture filtering cannot invent trim.
    confident = fg & (label < 4) & (strength > 94)
    nearest = distance_transform_edt(~confident, return_distances=False, return_indices=True)
    label = label[tuple(nearest)]
    density = np.zeros(mask.shape, np.float32)
    for i, ray in enumerate(rays[:4]):
        interior = confident & (label == i)
        level = np.percentile(scores[:,:,i][interior], 72) if interior.any() else np.linalg.norm(BASE[i])
        region = label == i
        density[region] = scores[:,:,i][region] / level
    # Mixed background / black edge pixels should carry black ink, not paper.
    density[scores.argmax(axis=2) == 4] = 0
    ink = np.clip((density - .036) * 272, 0, 255).astype(np.uint8)
    ink[~fg] = 255
    return mask, ink, label.astype(np.uint8)


def ellipse(r):
    return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2*r+1, 2*r+1))


def cuts(mask, height, crowd=False):
    """Cut the paper around the print, folding narrow crevices into one cut."""
    margin = round(height * (.022 if crowd else .032))
    cut = cv2.dilate(mask, ellipse(margin))
    cut = cv2.morphologyEx(cut, cv2.MORPH_CLOSE, ellipse(max(2, margin//2)))
    if crowd:
        cut[-margin:, :] = 255
    contours, tree = cv2.findContours(cut, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_SIMPLE)
    outside = max(range(len(contours)), key=lambda i: cv2.contourArea(contours[i]))
    contour = contours[outside]
    low, high = 0, height * .08
    for _ in range(16):
        epsilon = (low+high)/2
        path = cv2.approxPolyDP(contour, epsilon, True)[:,0]
        if len(path) > 78:
            low = epsilon
        else:
            high = epsilon
    assert 40 <= len(path) <= 90
    holes = []
    for loop, metadata in zip(contours, tree[0]):
        if metadata[3] != outside:
            continue
        # Only cut through paper if a 6%-diameter opening fits after offset.
        x,y,w,h = cv2.boundingRect(loop)
        if min(w,h) <= height * .06:
            continue
        region = np.zeros((h,w), np.uint8)
        cv2.drawContours(region,[loop],0,255,-1,offset=(-x,-y))
        if cv2.distanceTransform(region, cv2.DIST_L2, 5).max() > height*.03:
            holes.append(cv2.approxPolyDP(loop,max(1, height*.006),True)[:,0])
    assert Polygon(path, holes).is_valid
    return path, holes


def print_webps(name, mask, ink, label):
    h, w = mask.shape
    scale = 768 / max(h,w)
    dims = (round(w*scale/2)*2, round(h*scale/2)*2)
    half = tuple(d//2 for d in dims)
    # Filter a premultiplied coverage field to keep yellow and white fringes
    # out of the contour when the mask is sampled at half resolution.
    size = lambda a, d: cv2.resize(a, d, interpolation=cv2.INTER_AREA)
    edge = cv2.dilate(mask, ellipse(3))
    ink = size(np.where(edge == mask, ink, 0).astype(np.uint8), dims)
    key = np.zeros((*half[::-1],3), dtype=np.uint8)
    key[:,:,0] = size(mask,half)
    regions = np.stack([size((label == i).astype(np.float32),half) for i in range(4)])
    code = regions.argmax(axis=0)
    key[:,:,1] = (code >> 1)*255
    key[:,:,2] = (code & 1)*255
    key[key[:,:,0] == 0] = 0
    if name.startswith("crowd"):
        for a in (ink, key):
            a[:, -1] = a[:, 0]
    Image.fromarray(ink).save(OUT / (name + "-ink.webp"), quality=92, method=6)
    Image.fromarray(key).save(OUT / (name + "-key.webp"), lossless=True, method=6)
    return dims


def plate(name, anchors):
    mask, ink, label = separate(name)
    neck, hand_l, hand_r, ball, feet, chest = anchors
    x,y,w,h = cv2.boundingRect(mask)
    pad = round(.058*h)
    left, top, right, bottom = x-pad, y-pad, x+w+pad, y+h+pad
    if ball:
        bx,by,br = ball
        left, top = min(left, bx-br-8), min(top, by-br-8)
        right, bottom = max(right,bx+br+8), max(bottom,by+br+8)
    def place(a, fill):
        result = np.full((bottom-top, right-left), fill, dtype=a.dtype)
        result[y-top:y+h-top,x-left:x+w-left] = a[y:y+h,x:x+w]
        return result
    mask, ink, label = place(mask,0), place(ink,255), place(label,0)
    path, holes = cuts(mask, h)
    width, height = print_webps(name, mask, ink, label)
    H, W = mask.shape
    def point(a):
        return dict(x=round((a[0]-left)/W,6), y=round((a[1]-top)/H,6))
    def pin(a):
        return dict(**point(a), angle=round(float(np.deg2rad(a[2])),6), width=round(a[3]/W,6))
    def poly(coords):
        return np.round(coords/[W,H],6).tolist()
    return dict(w=width, h=height, outline=poly(path), holes=list(map(poly,holes)),
                neck=pin(neck), handL=point(hand_l), handR=point(hand_r),
                ball=dict(**point(ball),r=round(ball[2]/W,6)) if ball else None,
                feet=point(feet), chest=pin(chest))


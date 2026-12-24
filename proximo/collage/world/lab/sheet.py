"""Puts pictures side by side: sheet.py out.png columns height a.png b.png ... (labels are the file names)."""
import sys
from PIL import Image, ImageDraw

out, columns, height = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
pictures = []
for path in sys.argv[4:]:
    picture = Image.open(path).convert("RGB")
    picture = picture.resize((round(picture.width * height / picture.height), height), Image.LANCZOS)
    ImageDraw.Draw(picture).text((6, 4), path.split("/")[-1].rsplit(".", 1)[0], fill=(255, 255, 255))
    pictures.append(picture)
rows = [pictures[i:i + columns] for i in range(0, len(pictures), columns)]
wide = max(sum(p.width + 6 for p in row) for row in rows)
sheet = Image.new("RGB", (wide, (height + 6) * len(rows)), (90, 90, 90))
for j, row in enumerate(rows):
    x = 0
    for picture in row:
        sheet.paste(picture, (x, j * (height + 6)))
        x += picture.width + 6
sheet.save(out)

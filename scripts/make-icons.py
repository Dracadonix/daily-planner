# Generates the PNG app icons from simple shapes (run once: python3 scripts/make-icons.py)
from PIL import Image, ImageDraw
def icon(size, path):
    s = size / 64
    im = Image.new('RGBA', (size, size), (125, 154, 126, 255))
    d = ImageDraw.Draw(im)
    d.ellipse([20*s, 18*s, 44*s, 42*s], fill=(246, 241, 233, 255))
    d.rounded_rectangle([14*s, 44*s, 50*s, 48*s], radius=2*s, fill=(246, 241, 233, 255))
    im.save(path)
for size, name in [(192, 'icon-192.png'), (512, 'icon-512.png'), (180, 'apple-touch-icon.png')]:
    icon(size, f'public/{name}')

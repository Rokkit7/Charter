"""Regenerate original, synthetic test images. Requires: pip install pymupdf."""
import pymupdf
from html import escape
from pathlib import Path

OUT = Path(__file__).resolve().parents[1] / 'assets' / 'samples'
OUT.mkdir(parents=True, exist_ok=True)


def text(x, y, value, size=17, color='#726b85', weight='normal'):
    return f'<text x="{x}" y="{y}" font-family="Helvetica, sans-serif" font-size="{size}" fill="{color}" font-weight="{weight}">{escape(value)}</text>'


def rect(x, y, w, h, fill, rx=0):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}"/>'


def line(x1, y1, x2, y2, color='#e9e5f0'):
    return f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{color}" stroke-width="1.5"/>'


def save(name, title, subtitle, body, height=570):
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" width="640" height="{height}" viewBox="0 0 640 {height}">'
    svg += rect(0, 0, 640, height, '#ffffff') + text(44, 55, title, 27, '#241b4b', 'bold') + text(44, 86, subtitle,
                                                                                                  15) + body
    svg += text(44, height - 24, 'CHARTER / SYNTHETIC SAMPLE', 11, '#aaa2b9') + '</svg>'
    (OUT / f'{name}.svg').write_text(svg, encoding='utf-8')
    doc = pymupdf.open(stream=svg.encode(), filetype='svg')
    pdf = pymupdf.open('pdf', doc.convert_to_pdf())
    pdf[0].get_pixmap(matrix=pymupdf.Matrix(1.5, 1.5)).save(OUT / f'{name}.png')


body = ''
for i in range(6):
    y = 430 - i * 56
    body += line(94, y, 594, y) + text(48, y + 6, str(i * 50), 14)
for i, stacks in enumerate([(66, 42, 30), (85, 51, 38), (105, 60, 42), (122, 72, 54)]):
    x = 132 + i * 116;
    y = 430
    for h, c in zip(stacks, ['#39249e', '#8164e8', '#d1c3fc']):
        y -= h * 1.15;
        body += rect(x, y, 61, h * 1.15, c, 2)
    body += text(x + 8, 459, str(2020 + i), 16)
for i, (label, color) in enumerate([('North', '#39249e'), ('Europe', '#8164e8'), ('Asia', '#d1c3fc')]):
    body += rect(118 + i * 140, 493, 13, 13, color, 3) + text(141 + i * 140, 505, label, 16)
body += text(47, 126, 'Sales (k)', 14)
save('sales-by-region', 'Sales by Region', 'Annual revenue by market / 2020–2023', body)

body = rect(44, 128, 552, 350, '#f4f0e7', 12) + text(76, 185, 'A few things worth noticing.', 25, '#544a39')
for i, t in enumerate(['Morning light across the courtyard.', 'The sound of bicycles on the cobblestones.',
                       'Fresh coffee, open windows, new ideas.', 'A little room to think.']):
    body += text(76, 245 + i * 48, t, 18, '#766b58')
save('field-notes', 'Field notes', 'A collection of everyday observations', body)

body = ''
for i in range(5):
    y = 430 - i * 68;
    body += line(90, y, 590, y) + text(45, y + 6, str(i * 25), 14)
points = [(103, 404), (173, 365), (243, 379), (313, 300), (383, 276), (453, 208), (533, 154)]
body += '<polyline points="' + ' '.join(
    f'{x},{y}' for x, y in points) + '" fill="none" stroke="#5034db" stroke-width="5"/>'
for x, y in points: body += f'<circle cx="{x}" cy="{y}" r="7" fill="#5034db" stroke="white" stroke-width="3"/>'
for i, m in enumerate(['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul']): body += text(89 + i * 71, 466, m, 15)
save('monthly-growth', 'Monthly Growth', 'Active subscribers (thousands) / 2024', body)

body = ''
for i, (label, value, color) in enumerate(
        [('Product A', 42, '#5034db'), ('Product B', 28, '#8970dd'), ('Product C', 19, '#b3a0ee'),
         ('Other', 11, '#d9cef4')]):
    y = 163 + i * 80
    body += text(45, y + 22, label, 18) + rect(162, y, 430, 30, '#f5f2fa', 5) + rect(162, y, value * 9, 30, color,
                                                                                     5) + text(162 + value * 9 + 9,
                                                                                               y + 22, f'{value}%', 17,
                                                                                               '#34235c')
save('market-share', 'Market Share', 'Share of responses / n = 1,200', body)

body = rect(44, 120, 552, 370, '#e9e3fa', 8) + f'<circle cx="320" cy="270" r="112" fill="#5034db"/>' + rect(200, 290,
                                                                                                            250, 140,
                                                                                                            '#f5ab78',
                                                                                                            5) + text(
    79, 456, 'MAKE ROOM FOR IDEAS', 27, '#241b4b', 'bold')
save('studio-poster', 'Open Studio', 'Friday / 18:00 / Everyone welcome', body)

body = ''
for i, (label, val) in enumerate([('Very satisfied', 82), ('Satisfied', 61), ('Neutral', 34), ('Unsatisfied', 12)]):
    y = 151 + i * 83;
    body += text(45, y, label, 16) + rect(45, y + 13, val * 5.8, 30, ['#5034db', '#8a70e2', '#b6a4ed', '#d9cef5'][i], 4)
save('survey-results', 'How did we do?', 'Customer experience survey', body)

body = ''
for i in range(5): body += line(80, 435 - i * 63, 590, 435 - i * 63) + text(39, 441 - i * 63, str(i * 10), 15)
for i in range(30):
    x = 100 + (i * 47 % 470);
    y = 415 - (i * 37 % 245)
    body += f'<circle cx="{x}" cy="{y}" r="6" fill="#6c52d4" opacity="0.65"/>'
body += text(210, 483, 'Time outdoors (hours)', 18) + text(45, 127, 'Temperature (°C)', 16)
save('temperature', 'A Warmer Afternoon', 'Daily observations / August 2024', body)

body = ''
for i, (time, title) in enumerate(
        [('09:00', 'Welcome & introductions'), ('09:15', 'A look at the research'), ('10:00', 'Prototype walkthrough'),
         ('10:45', 'Coffee & conversation'), ('11:00', 'Next steps')]):
    y = 156 + i * 65;
    body += text(45, y, time, 18, '#5034db', 'bold') + text(133, y, title, 20, '#342b4e') + line(45, y + 23, 593,
                                                                                                 y + 23)
save('meeting-agenda', 'Team Workshop', 'Wednesday / Room 204', body)
print(f'Generated 8 samples in {OUT}')

# Code-drawn brand mark, with generous safe space for maskable home-screen icons.
root = OUT.parents[1]
public = root / 'public'
public.mkdir(exist_ok=True)
bars = ''.join(rect(144 + i * 60, 356 - h, 40, h, '#ffffff', 11) for i, h in enumerate([100, 170, 135, 210]))
icon_svg = f'<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">{rect(0, 0, 512, 512, "#5034db")}{bars}</svg>'
doc = pymupdf.open(stream=icon_svg.encode(), filetype='svg')
pdf = pymupdf.open('pdf', doc.convert_to_pdf())
for size in [192, 512, 1024]:
    target = public / f'icon-{size}.png' if size != 1024 else root / 'assets' / 'images' / 'charter-icon.png'
    pdf[0].get_pixmap(matrix=pymupdf.Matrix(size / 512, size / 512)).save(target)

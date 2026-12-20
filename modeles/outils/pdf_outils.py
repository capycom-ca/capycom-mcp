# Lecture des PDF officiels et image des pages, avec PyMuPDF et Pillow (remplace qpdf, poppler et ImageMagick quand ils sont absents).
#   python pdf_outils.py champs <pdf>          : JSON { pages, taille, champs: [{nom,type,p,i,rect}], mots: [[{x0,y0,x1,y1,s}]] }
#   python pdf_outils.py fonds <pdf> <dpi>     : JSON [ "data:image/png;base64,..." ] (une image par page, sans les boutons du formulaire)
# Aucune donnée de client : seulement des formulaires publics vierges.
import base64, io, json, sys
import pymupdf
from PIL import Image

TYPES = {'Text': 'TextField', 'CheckBox': 'CheckBox', 'RadioButton': 'RadioGroup', 'ComboBox': 'Dropdown', 'ListBox': 'OptionList', 'Signature': 'Signature'}
cmd, pdf = sys.argv[1:3]
doc = pymupdf.open(pdf)
if doc.needs_pass:
    doc.authenticate('')
if cmd == 'champs':
    out, vus = [], {}
    for page in doc:
        for w in page.widgets():
            if w.field_type_string not in TYPES:
                continue
            i = vus.get(w.field_name, 0)
            vus[w.field_name] = i + 1
            r, h = w.rect, page.rect.height
            out.append({'nom': w.field_name, 'type': TYPES[w.field_type_string], 'p': page.number, 'i': i,
                        'rect': {'x': round(r.x0, 1), 'y': round(h - r.y1, 1), 'w': round(r.width, 1), 'h': round(r.height, 1)}})
    mots = [[{'x0': m[0], 'y0': m[1], 'x1': m[2], 'y1': m[3], 's': m[4]} for m in page.get_text('words')] for page in doc]
    res = {'pages': len(doc), 'taille': [round(doc[0].rect.width, 2), round(doc[0].rect.height, 2)], 'champs': out, 'mots': mots}
else:
    res = []
    for page in doc:
        for w in [x for x in page.widgets() if x.field_type_string == 'Button']:
            page.delete_widget(w)
        px = page.get_pixmap(dpi=int(sys.argv[3]), colorspace=pymupdf.csGRAY, annots=True)
        im = Image.frombytes('L', (px.width, px.height), px.samples).quantize(16, dither=Image.Dither.NONE)
        b = io.BytesIO()
        im.save(b, 'PNG', optimize=True)
        res.append('data:image/png;base64,' + base64.b64encode(b.getvalue()).decode())
sys.stdout.buffer.write(json.dumps(res, ensure_ascii=False).encode('utf-8'))

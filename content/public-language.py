from pathlib import Path
import re
root=Path(__file__).resolve().parents[1]
for lang in ['es','ca']:
 p=root/f'dist/data-{lang}.json'
 s=p.read_text()
 for old,new in [('Fichas','Entradas'),('fichas','entradas'),('Ficha','Entrada'),('ficha','entrada'),('Fitxes','Entrades'),('fitxes','entrades'),('Fitxa','Entrada'),('fitxa','entrada')]:s=s.replace(old,new)
 s=s.replace('Entrada documental','Historia documentada' if lang=='es' else 'Història documentada')
 p.write_text(s)

# Remove only final editorial notes in the academic section of the public bibliography.
# Keep full original references in source-es.json for provenance.
import json
for lang in ['es','ca']:
 p=root/f'dist/data-{lang}.json'
 data=json.loads(p.read_text())
 start=data['references'].index('Estudios académicos' if lang=='es' else 'Estudis acadèmics')+1
 end=data['references'].index('Fuentes primarias, citadas a través de otras obras' if lang=='es' else 'Fonts primàries, citades a través d’altres obres')
 for i in range(start,end):
  data['references'][i]=re.sub(r'\s+\([^()]*\)\.?$','',data['references'][i]).rstrip()
 p.write_text(json.dumps(data,ensure_ascii=False))

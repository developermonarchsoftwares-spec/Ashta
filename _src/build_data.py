import json,os,re
from PIL import Image
raw='_src/raw'
def key(p): return re.sub(r'\.webp$','',p.replace('/compressed/','').replace('/','_'))
def make(p):
    k=key(p); src=os.path.join(raw,k+'.webp')
    try:
        im=Image.open(src).convert('RGB')
    except Exception: return None
    for w,suffix in ((640,'sm'),(1280,'lg')):
        out=f'public/media/{k}-{suffix}.webp'
        if not os.path.exists(out):
            h=round(im.height*w/im.width); im.resize((w,h),Image.LANCZOS).save(out,'WEBP',quality=78,method=6)
    return k
def co(v):
    for _ in range(3):
        if isinstance(v,str):
            try: v=json.loads(v)
            except Exception: return {}
    return v if isinstance(v,dict) else {}
det=json.load(open('_src/details.json'))
allp=json.load(open('_src/all.json'))['data']
cols={}
for cat in ('women','men'):
    for c in json.load(open(f'_src/collections_category_{cat}.json'))['data']:
        cols[c['slug']]={'slug':c['slug'],'name':c['name'],'group':cat,'tagline':c['short_description'],'hero':make(c['hero_image'])}
products=[]
for x in allp:
    d=det.get(x['slug'])
    if not d: continue
    p=d['product']
    imgs=[make(i['url']) for i in sorted(d['images'],key=lambda i:i['sort_order'])]
    imgs=[i for i in imgs if i]
    if not imgs and x.get('image'):
        m=make(x['image']); imgs=[m] if m else []
    products.append({'slug':x['slug'],'name':x['name'],'group':x['category_slug'],'collection':x['collection_slug'],
      'tagline':(p.get('short_description') or '').strip(),'description':(p.get('description') or '').strip(),
      'price':p.get('price') or None,'inStock':bool(p.get('in_stock')),'madeToOrder':not bool(p.get('is_finished')),
      'fabric':x.get('fabric_name'),'pattern':x.get('pattern_name'),'images':imgs,
      'sizeChart':make(p['size_chart']) if p.get('size_chart') else None,
      'customOptions':{k:[o['name'] for o in v] for k,v in (co(d.get('custom_options'))).items() if v}})
json.dump({'products':products},open('src/data/products.json','w'),ensure_ascii=False,indent=1)
json.dump(list(cols.values()),open('src/data/collections.json','w'),ensure_ascii=False,indent=1)
from collections import Counter
print(len(products),sum(1 for p in products if not p['images']))
print(Counter((p['group'],p['collection']) for p in products))
print([ (p['slug'],p['price']) for p in products if p['group'] in('makers','bestsellers')])

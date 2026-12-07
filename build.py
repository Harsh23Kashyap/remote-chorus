from pathlib import Path
import json,hashlib,base64,re
ROOT=Path(__file__).resolve().parent
web=ROOT/'website'
r=json.loads((ROOT/'results/study.json').read_text());i=json.loads((ROOT/'inputs/cases.json').read_text())
data={'schema':'remote-chorus-browser-v1','raw_sha256':hashlib.sha256((ROOT/'results/study.json').read_bytes()).hexdigest(),'protocol_sha256':r['protocol_sha256'],'input_sha256':r['input_sha256'],'summary':r['summary'],'cases':[{'input':a,'result':b} for a,b in zip(i['cases'],r['cases'])]}
payload=(json.dumps(data,separators=(',',':'))+'\n').encode();(web/'study.json').write_bytes(payload)
js=(ROOT/'src/app.js').read_bytes();digest=hashlib.sha256(js).hexdigest();name='app.'+digest[:16]+'.js'
for p in web.glob('app.*.js'):p.unlink()
(web/name).write_bytes(js)
sri='sha384-'+base64.b64encode(hashlib.sha384(js).digest()).decode()
index=(web/'index.html').read_text();index=re.sub(r'<meta name="study-sha256"[^>]*>','',index);index=index.replace('<title>','<meta name="study-sha256" content="'+hashlib.sha256(payload).hexdigest()+'"><title>');index=re.sub(r'<script src="app(?:\.[a-f0-9]+)?\.js"[^>]*></script>','<script src="'+name+'" integrity="'+sri+'" defer></script>',index);(web/'index.html').write_text(index)
(web/'404.html').write_text('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Remote Chorus — Page not found</title><body style="background:#17272d;color:#f4f0dc;font:18px Georgia;padding:8%"><h1>This page is outside the saved study.</h1><p><a style="color:#f3d36b" href="/remote-chorus/">Open Remote Chorus</a> to select a saved case.</p></body></html>')
print(json.dumps({'app':name,'data_bytes':len(payload),'data_sha256':hashlib.sha256(payload).hexdigest(),'raw_sha256':data['raw_sha256']},indent=2))

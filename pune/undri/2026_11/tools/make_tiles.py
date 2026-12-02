import sys, os, math, json
from PIL import Image; Image.MAX_IMAGE_PIXELS=None
src,outdir,T=sys.argv[1],sys.argv[2],256
im=Image.open(src).convert('RGB'); W,H=im.size
zmax=math.ceil(math.log2(max(W,H)/T)); n=0
for z in range(zmax,-1,-1):
    f=2**(zmax-z); lw,lh=math.ceil(W/f),math.ceil(H/f)
    lvl=im if f==1 else im.resize((lw,lh),Image.LANCZOS)
    for x in range(math.ceil(lw/T)):
        os.makedirs(f'{outdir}/{z}/{x}',exist_ok=True)
        for y in range(math.ceil(lh/T)):
            t=Image.new('RGB',(T,T),(255,255,255)); t.paste(lvl.crop((x*T,y*T,min(lw,x*T+T),min(lh,y*T+T))),(0,0))
            t.save(f'{outdir}/{z}/{x}/{y}.webp','WEBP',quality=78,method=4); n+=1
print(src,W,H,'zmax',zmax,'tiles',n)
json.dump({'w':W,'h':H,'maxZoom':zmax},open(outdir+'/meta.json','w'))

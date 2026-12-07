import sys, time
from engine import *
from PIL import Image
ts=[float(x) for x in sys.argv[1].split(',')]
ims=[]
t0=time.time()
for t in ts:
    c,l=frame(t); import io; _b=io.BytesIO(); l.write_to_png(_b); _b.seek(0); ims.append(Image.open(_b).convert('RGB').resize((270,480)))
print('per frame',(time.time()-t0)/len(ts))
cols=7; rows=(len(ims)+cols-1)//cols
sheet=Image.new('RGB',(cols*270,rows*480))
for j,im in enumerate(ims): sheet.paste(im,((j%cols)*270,(j//cols)*480))
sheet.save(sys.argv[2])

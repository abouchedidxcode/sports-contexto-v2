from pathlib import Path
import numpy as np, cv2, json
from PIL import Image, ImageFilter,ImageDraw,ImageFont,ImageOps
T=Path(__file__).resolve().parent
R=T.parents[4]
S=R/'art-src/props'
O=T.parents[2]/'public/collage/art/props'
palettes=[((252,98,24),(19,130,188)),((213,231,20),(105,58,186))]
cream=(251,241,219)
black=(24,22,21)
def u(x):return np.clip(np.rint(x),0,255).astype('uint8')
def load(name):return np.array(Image.open(S/(name+'.png')).convert('RGBA'))
def comps(a,limit=500):
 mask=u((a[:,:,0]<145)&(a[:,:,3]>130))
 _,label,stats,_=cv2.connectedComponentsWithStats(mask)
 return [(i,b) for i,b in enumerate(stats) if i and b[-1]>limit],label
def save(name,a,q=85,lossless=False):
 im=Image.fromarray(u(a))
 im.save(O/(name+'.webp'),quality=q,lossless=lossless,method=6,exact=True)
def plates(im):
 r,g,b=im[:,:,:3].astype(float).transpose(2,0,1)
 green=(g>b*.96)&(g>r+12)&(g>b+6)
 blue=(b>r+20)&(b>g+13)
 ink=np.where(green,g*1.44,np.where(blue,b*1.03,(r+g+b)/3))
 ink=np.clip((ink-13)*1.064,0,255)
 return ink,green*255.,blue*255.
def piece(im,seg,i,b,pad=.044,holes=False):
 x,y,w,h,_=b
 m=np.uint8(seg==i)[y:y+h,x:x+w]
 radius=round(pad*h)
 z=radius+6
 m=np.pad(m,z)
 pic=np.pad(im[y:y+h,x:x+w],((z,z),(z,z),(0,0)),constant_values=255)
 if not holes:
  ctr=max(cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)[0],key=cv2.contourArea)
  cv2.drawContours(m,[ctr],-1,1,-1)
 ink,g,b=plates(pic)
 sel=cv2.dilate(m,np.ones((3,3),'uint8'))>0
 ink[~sel]=255
 g[~sel]=0;b[~sel]=0
 mask=u(cv2.distanceTransform(1-m,cv2.DIST_L2,5)<=radius)*255
 contours=cv2.findContours(mask,cv2.RETR_LIST,cv2.CHAIN_APPROX_SIMPLE)[0]
 mask.fill(0)
 cv2.drawContours(mask,[cv2.approxPolyDP(c,max(1.,h*.007),True) for c in contours],-1,255,-1)
 return np.stack([ink,mask,g,b],axis=-1)
def size(a,w,h=None):
 w=round(w/2)*2;h=round((h or a.shape[0]*w/a.shape[1])/2)*2
 return cv2.resize(a,(w,h),interpolation=cv2.INTER_AREA if w<=a.shape[1] else cv2.INTER_CUBIC)
def coded(name,a):
 a=u(a)
 save(name+'-ink',a[:,:,0],89)
 save(name+'-key',cv2.resize(a[:,:,1:],(a.shape[1]//2,a.shape[0]//2),interpolation=cv2.INTER_AREA),lossless=True)
def printproof(n,p=0):
 if (O/(n+'.webp')).is_file():return Image.open(O/(n+'.webp')).convert('RGBA')
 ink=Image.open(O/(n+'-ink.webp')).convert('L')
 key=Image.open(O/(n+'-key.webp')).resize(ink.size,Image.Resampling.BILINEAR)
 a,g,b=(np.array(x,dtype='float32')[:,:,None]/255 for x in key.split())
 k=np.asarray(ink)[:,:,None]/255
 c1,c2=palettes[p]
 base=g*c1+b*c2+(1-g-b)*cream
 return Image.fromarray(u(np.concatenate((k*base+(1-k)*black,a*255),axis=2)))
def test():
 im=load('press-test')
 stats,label=comps(im)
 for n,(i,s) in zip(['board','ball-1','star','bolt','crown'],[x for x in sorted(stats,key=lambda p:(p[1][1]>300,p[1][0])) if x[1][0]!=365]):
  a=piece(im,label,i,s,.036 if n=='board' else .065 if n=='ball-1' else .05)
  if n=='board':
   t=a[364:632,364:902].copy()
   a[364:632,364:902]=[253,255,0,0]
   a[245:597,390:876]=cv2.resize(t,(486,352))
   y,x=np.indices(a.shape[:2]);corner=((y<255)|(y>487)) & (x>82)&(x<1188)&(y>80)&(y<632)&((x<320)|(x>950))
   corner&=((y<480)|((x>101)&(x<1180)))
   a[:,:,0][corner]=a[:,:,0][corner]*.53+117
   a=size(a,960)
  elif n=='ball-1':
   a=size(a,384,384)
  else:a=size(a,round(a.shape[1]*288/max(a.shape[:2])))
  coded(n,a)
if __name__=='__main__':
 test()
 canvas=Image.new('RGB',(1600,1090),black)
 for p,path in enumerate(['round4/magcollage-phone.png','round5/magcollage-b-phone.png']):
  ref=Image.open(R/'mockups'/path)
  canvas.paste(ref.crop((380,0,1180,545)),(0,545*p))
  for n,x,y,w in [('board',895,45,566),('ball-1',1440,258,125),('star',880,386,124),('bolt',1080,386,74),('crown',1250,386,144)]:
   f=printproof(n,p);f=f.resize((w,round(f.height*w/f.width)),Image.Resampling.LANCZOS)
   canvas.paste(f,(x,y+545*p),f)
 canvas.save(S/'style-test.png')

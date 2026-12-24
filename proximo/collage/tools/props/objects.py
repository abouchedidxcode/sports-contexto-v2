from press import *
stickers='star burst bolt crown flame arrow check ring medal trophy whistle sneaker megaphone eye lock bulb speaker speaker-off question heart'.split()
def sticker_sheet():
 im=load('stickers')
 # Convert stray yellow on medal to paper.
 r,g,b,a=im.astype(float).transpose(2,0,1)
 im[(r>100)&(g>b*1.22)&(r>g*.8),:3]=255
 stats,label=comps(im,850)
 names='burst flame arrow check medal trophy whistle sneaker megaphone eye lock bulb speaker speaker-off question heart'.split()
 grid=[[] for n in names]
 for i,(x,y,w,h,area) in stats:
  grid[int((y+h/2)/313.5)*4+int((x+w/2)/313.5)].append(i)
 for n,ids in zip(names,grid):
  mask=u(np.isin(label,ids))
  ct=cv2.findContours(mask,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)[0]
  cv2.drawContours(mask,ct,-1,1,-1)
  a=piece(im,mask,1,(*cv2.boundingRect(mask),0),.049,True)
  coded(n,size(a,a.shape[1]*288/max(a.shape[:2])))
 im=load('hardware'); stats,label=comps(im,2200)
 for i,b in stats:
  if b[3]>1000:
   a=piece(im,label,i,b,.037)
   a=np.concatenate([a[:148],cv2.resize(a[148:960],(a.shape[1],507)),a[960:]])
   coded('stand',size(a,348,756))
 ring=u(np.isin(label,[i for i,b in stats if b[3]<200]))
 a=piece(im,ring,1,(*cv2.boundingRect(ring),0),.027,True)
 coded('ring',size(a,288,288))
 # Derive poses from a single print. Close tips, leaving room for both finger loops.
 scissor=im[620:1528,416:1000]
 yy,xx=np.indices(scissor.shape[:2]); x=xx-293;y=yy-454
 cut=u((scissor[:,:,0]<135)&(scissor[:,:,3]>150))
 ct=cv2.findContours(cut,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)[0]
 cv2.drawContours(cut,[max(ct,key=cv2.contourArea)],-1,1,-1)
 holes=u((scissor[:,:,0]>140)&(yy>610))
 for c in cv2.findContours(holes,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)[0]:
  if 7000<cv2.contourArea(c)<30000:cv2.drawContours(cut,[c],-1,0,-1)
 ink,g,b=plates(scissor)
 orig=np.stack([ink,cut*255.,g,b],axis=2)
 for name,t in zip(['open','half','closed'],[0,.5,1]):
  # Warp each side around the central rivet, while preserving finger openings.
  angle=np.maximum(0,np.minimum(1,(-y-24)/90))*t*.488
  local=np.abs(x)
  dx=local*np.cos(angle)-y*np.sin(angle)
  dy=local*np.sin(angle)+y*np.cos(angle)
  dx+=t*30*np.clip((y-66)/130,0,1)
  a=cv2.remap(orig,(293+np.sign(x)*dx).astype('float32'),(454+dy).astype('float32'),cv2.INTER_CUBIC,borderValue=(255,0,0,0))
  if t:
   # Close the empty space between the blades with the edge of the front blade.
   r=np.hypot(x,y)
   gap=(a[:,:,1]<120)&(y<-40)&(r<407)&(local<(-y)*(.08 if t==1 else .01))
   if t==1:
    a[gap]=[18,255,0,0]
    a[(abs(x)<4)&(y<-40)&(r<405)]=[12,255,0,0]
  binary=u(a[:,:,1]>140)
  a[binary==0]=[255,0,0,0]
  a[:,:,1]=u(cv2.distanceTransform(1-binary,cv2.DIST_L2,5)<16)*255
  coded('scissors-'+name,size(a,388,604))
def balls():
 im=load('press-test');stats,label=comps(im)
 i,b=next((i,b) for i,b in stats if b[2]==397)
 a=size(piece(im,label,i,b,.065),384,384)
 # Keep the printed half-tone screen on the unlit side while rolling the seams.
 k=a[:,:,0].copy()
 dots=u(k<90)
 small,setid,st,_=cv2.connectedComponentsWithStats(dots)
 specks=np.isin(setid,np.where(st[:,4]<110)[0]); specks=cv2.dilate(u(specks),np.ones((3,3),'uint8'))>0
 dots=np.where(specks,k,255)
 a[:,:,0][specks]=251
 y,x=np.indices(k.shape);rad=np.hypot(x-191.5,y-191.5)
 for i,angle in enumerate([-24,28,83],1):
  m=cv2.getRotationMatrix2D((191.5,191.5),angle,1)
  f=cv2.warpAffine(a,m,(384,384),flags=cv2.INTER_CUBIC,borderValue=(255,0,0,0))
  f[:,:,3]=0
  f[:,:,2]=255.*(rad<163)
  f[:,:,0]=np.minimum(f[:,:,0],np.where(rad<160,dots,255))
  coded('ball-'+str(i),f)
  save('ball-orange-'+str(i),np.asarray(printproof('ball-'+str(i))),89)
def hardware():
 im=load('fixings')
 stats=[b for b in cv2.connectedComponentsWithStats(u(im[:,:,3]>50))[2][1:] if b[-1]>2000]
 stats.sort(key=lambda el:(el[1]//50,el[0]))
 for n,(x,y,w,h,_) in zip(['tape-'+str(i) for i in range(1,7)]+['staple-1','staple-2','staple-3','pin-1','pin-2','pin-3','clip-1'],stats):
  a=im[y-4:y+h+4,x-4:x+w+4].astype(float)
  a[:,:,3]=(a[:,:,3]-12)*1.07
  if n.startswith('tape'):
   lum=a[:,:,1]-208
   a[:,:,:3]=np.array([230,218,191])+lum[:,:,None]*1.37
   a[:,:,3]*=np.clip(.49+lum*.004,.29,.8)
   a[:,:,3]=np.round(a[:,:,3]/6)*6
   a=size(a,[536,428,470,542,486,392][int(n[-1])-1])
  else:
   if n.startswith('pin'):
    yy,xx=np.indices(a.shape[:2])
    # Suppress the white hot spot on the round head while retaining print dots.
    dx,dy=xx-w*.55,yy-h*.22
    sel=np.exp(-((dx/20)**2+(dy/16)**2))[:,:,None]
    a[:,:,:3]=a[:,:,:3]*(1-sel)+np.roll(a[:,:,:3],-25,axis=1)*sel
   else:
    grey=np.mean(a[:,:,:3],axis=2)
    a[:,:,:3]=u((grey[:,:,None]-34)*.92+np.array([23,22,21]))
   a=size(a,276 if 'clip' in n else 192 if 'staple' in n else 156)
  save(n,a,85)
 im=load('strokes')
 for i,(y,y2) in enumerate(zip([0,195,433,648,862],[195,433,648,862,1024])):
  for j in range(2):
   alpha=u((247.-im[y:y2,j*768:(j+1)*768,0])*1.07)
   x,t,w,h=cv2.boundingRect(u(alpha>15))
   alpha=np.pad(alpha[t:t+h,x:x+w],4)
   a=np.zeros((*alpha.shape,4));a[:,:,3]=alpha
   save('scribble-'+str(2*i+j+1),size(a,512))
def hoop():
 im=load('mesh')
 a=im[:555,61:1149].copy()
 a[:,:,3]=u((a[:,:,3].astype(float)-15)*1.09)
 # Crop through one repeated knot at each end and conjugate the two edges.
 for k in range(5):
  wt=.5*(1-k/5)
  l,r=a[:,k].copy(),a[:,-1-k].copy()
  a[:,k]=u(l*(1-wt)+r*wt);a[:,-1-k]=u(l*wt+r*(1-wt))
 save('net',size(a,768),83)
 im=im[568:714,20:-20]
 k,g,b=plates(im)
 a=np.stack([k,np.full_like(k,255),g,np.zeros_like(g)],axis=2)
 a[:9]=a[-10:]=[12,255,0,0]
 a[:,:12]=a[:,-12:]=a[:,24:36]
 coded('rim-strip',size(a,1024,72))
if __name__=='__main__':
 test();sticker_sheet();balls();hardware();hoop()

from objects import *
def view(names,cols,cell,filename):
 sheet=Image.new('RGB',(cols*cell[0],((len(names)+cols-1)//cols)*cell[1]),(77,71,67))
 for i,n in enumerate(names):
  c=printproof(n)
  c.thumbnail((cell[0]-6,cell[1]-6),Image.Resampling.LANCZOS)
  sheet.paste(c,(i%cols*cell[0]+(cell[0]-c.width)//2,i//cols*cell[1]+(cell[1]-c.height)//2),c)
 sheet.save(S/filename)
view(stickers,5,(230,210),'icons.png')
view(['scissors-open','scissors-half','scissors-closed','ball-1','ball-2','ball-3'],3,(400,610),'action.png')
view(['net','rim-strip','stand'],1,(795,405),'hoop.png')

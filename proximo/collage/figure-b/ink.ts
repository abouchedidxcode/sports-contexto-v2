/** Brush cuts through the dot field. Coordinates live on each surface, so a crease
 * turns away with the knee and never stamps a straight line across a silhouette. */
export const details=`
float pen(float d, float u, float pressure){
  float taper=max(0.,1.-u*u);
  float width=pressure*taper*(1.+.37*u);
  float aa=max(.0001,.5*fwidth(d));
  return (1.-smoothstep(width-aa,width+aa,abs(d)))*min(1.,width/aa);
}
float garmentInk(int part,float a,float t,float pull){
  float x=sin(a), z=cos(a), side=abs(a);
  float line=0.;
  if(part==1 && t>=0.){
    float s=t+x*pull;
    float f=pen(s-.738+.19*x+.14*x*x,(x+.41)*1.49,.013);
    f=max(f,pen(s-.891+.19*x*x-.082*x,(x-.31)*1.69,.021));
    f=max(f,pen(s-.914-.13*x+.05*x*x,(x+.49)*1.95,.017));
    f=max(f,pen(s-.935+.223*x*x-.078*x,(x-.51)*3.37,.006));
    f=max(f,pen(s-.546+.17*x,(x+.85)*4.31,.014));
    f=max(f,pen(x-.703-.27*(t-.51),(t-.51)*6.2,.02));
    f=max(f,pen(x+.68+.314*(t-.35),(t-.42)*8.3,.022));
    line=f;
  }
  if(part==2){
    float diagonal=t-.25-.212*x;
    float f=pen(t+.246*x+.068*x*x-.478,(x+.38)*1.62,.017);
    f=max(f,pen(diagonal,(x-.587)*2.47,.012));
    f=max(f,pen(t-.607+.256*x,(x+.541)*2.31,.018));
    f=max(f,pen(t-.77+.031*x-.17*x*x,(x+.633)*3.43,.011));
    f=max(f,pen(x-.58+.126*t,(t-.776)*6.29,.017));
    f=max(f,pen(t-.295-.161*x,(x-.521)*3.86,.008));
    line=f;
  }
  return line;
}
float contour(int part,float a,float t){
  float x=sin(a), z=cos(a), side=abs(a), line=0.;
  if(part==14){
    line=pen(t-.293-.13*x-.057*x*x,(side-.85)*1.61,.018);
    line=max(line,pen(t-.991+.059*x,(a-.28)*1.34,.014));
    line=max(line,pen(side-.71-.59*(t-.74),(t-.65)*4.32,.049));
    line=max(line,pen(a-.52+.7*(t-1.36),(t-1.423)*3.32,.047));
    line=max(line,pen(a+.57-.81*(t-1.38),(t-1.324)*5.13,.039));
    line=max(line,pen(t-1.929+.053*x,(a+.4)*1.55,.008));
    line=max(line,pen(a-2.173+.68*t,(t-.548)*3.88,.061));
  }
  if(part==15){
    line=pen(t-1.068+.129*x*x-.04*x,(a+.046)*1.325,.016);
    line=max(line,pen(t-.911-.112*x*x,(a+.461)*2.42,.009));
    line=max(line,pen(side-.772-.31*(t-.94),(t-.988)*6.69,.058));
    line=max(line,pen(a-.315+.378*(t-1.29),(t-1.361)*3.996,.043));
    line=max(line,pen(a+1.108-.39*(t-1.4),(t-1.437)*5.622,.048));
    line=max(line,pen(a-.657-.83*(t-.667),(t-.621)*4.103,.036));
  }
  if(part==10){
    line=pen(t-.462-.065*z,(side-1.701)*.765,.038);
    line=max(line,pen(t-.764-.042*z,(side-1.432)*.852,.031));
  }
  if(part==0){
    line=pen(t-.271+.182*x+.046*z,(a-.343)*1.63,.012);
    line=max(line,pen(t-.422-.073*x,(a+.47)*1.22,.009));
  }
  return line;
}`;

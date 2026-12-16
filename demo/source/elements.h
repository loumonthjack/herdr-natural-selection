void helix(D t,D Y,D radius,D speed=1){
 save();xy(960,Y);rot(-.085);
 auto phase=[&](D x){return .0058*x+1.35*t*speed;};
 auto y=[&](D x){return radius*sin(phase(x));};
 for(int j=-19;j<20;j++){
  D x=64*j+fmod(t*16.,64.),z=sin(phase(x));
  C c[]={mint,amber,sky,lilac};
  line(x,-y(x),x,0,c[(j+20)%4],.6*abs(z),9);line(x,0,x,y(x),c[(j+23)%4],.63*abs(z),9);
 }
 for(int near:{-1,1})for(int j:{1,-1}){
  for(int i=-235;i<235;i++){
   D x=5*i,z=cos(phase(x))*j;if(z*near<0)continue;
   D d=(z+1)/2; C c=j>0?mint:lilac;
   line(x,j*y(x),x+5,j*y(x+5),mix(0x17394d,c,d),1,12+13*d);
  }
  for(int i=-19;i<=19;i++){
   D x=i*64+fmod(t*16.,64.),z=cos(phase(x))*j;if(z*near<0)continue;
   D d=(z+1)/2;C c=j>0?mint:lilac;D yy=y(x)*j;
   glow(x,yy,53,c,.4*d);dot(x,yy,7+10*d,mix(0x29435a,c,d));dot(x-3,yy-5,5,ivory,.66*d);
  }
 }pop();
}
void cursor(D x,D y,D k,D p=1){
 save();xy(x,y);sc(k);
 mv(0,0);ln(10,54);ln(20,40);ln(32,61);ln(42,55);ln(30,35);ln(49,34);CGContextClosePath(g);
 paint(ivory);stroke(night,1,3);CGContextDrawPath(g,kCGPathFillStroke);
 if(p<1)ring(0,0,11+64*E(p),11+64*E(p),ivory,1-p,4*(1-p)+1);
 pop();
}
void receipt(D x,D y,D k,int order,C c,D reveal=1){
 if(reveal<=0)return;
 save();xy(x,y+100*(1-E(reveal)));sc(k*(.95+.05*E(reveal)));rot((order-1)*.04);opacity(S(reveal));xy(-220,-76);
 rect(0,0,440,152,17,0x1c3442,1,c,2);
 for(int j=0;j<9;j++)line(324,7+16*j,324,15+16*j,c,.42,2);
 for(int j=0;j<18;j++){D a=2+r(j+413)*5;line(345+4*j,78-a*7,345+4*j,78+a*7,c,.85,2.25);}
 cap("ORDER",30,50,c,1,0,19);
 text(order==1?"#1041":"#1042",30,114,54,ivory,mono);
 pop();
}
void buy(D x,D y,D p,D fade,bool locked=false){
 save();xy(x,y);sc((.9+.1*E(fade))*(1-.07*sin(sat(p)*pi)));opacity(S(fade));
 glow(0,0,340,mint,.18);rect(-240,-66,480,132,66,locked?0x294356:mint);
 text(locked?"Processing…":"Buy",0,19,53,locked?mist:ink,sans,.5);pop();
}
void atom(D x,D y,D radius,D t,D a=1){
 save();xy(x,y);sc(radius/200);rot(-.18+t*.14);
 glow(0,0,298,0x2599c4,.21*a);C cc[]={mint,sky,lilac};
 for(int i=0;i<3;i++){
  save();rot(pi*i/3);
  ring(0,0,198,73,cc[i],.20*a,11);ring(0,0,198,73,cc[i],.95*a,4.5);
  D z=t*(1.32+i*.085)+2*i;
  glow(198*cos(z),73*sin(z),40,cc[i],.8*a);dot(198*cos(z),73*sin(z),13,cc[i],a);pop();
 }
 glow(0,0,90,amber,.68*a);dot(0,0,27,amber,a);glow(-6,-9,25,ivory,a);pop();
}
void check(D x,D y,D rad,C c,bool pass,D t=1){
 if(t<=0)return;
 save();xy(x,y);sc(rad/27);D p=E(t);dot(0,0,27,c,.13*p);ring(0,0,27,27,c,p,2);
 if(pass){mv(-12,0);ln(-4,9);ln(14,-10);draw(c,p,5);}else{line(-9,-9,9,9,c,p,4);line(9,-9,-9,9,c,p,4);}pop();
}
void wire(D x0,D y0,D x1,D y1,D t,C c,D pulseFade=1){
 if(t<0)return;
 D p=S(t/.65),d=hypot(x1-x0,y1-y0);
 for(D j=0;j<d;j+=16)dot(lerp(x0,x1,j/d),lerp(y0,y1,j/d),2.2,c,.35);
 D x=lerp(x0,x1,p),y=lerp(y0,y1,p);
 line(x0,y0,x,y,c,.74*(1-ramp(t,.64,1.35)),3);D a=(1-ramp(t,.66,1.05))*pulseFade;
 glow(x,y,48,c,a*.78);dot(x,y,9,c,a);
}

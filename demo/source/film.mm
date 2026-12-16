#include "results.h"
#include <array>
#import <Foundation/Foundation.h>
#import <CoreGraphics/CoreGraphics.h>
#import <CoreText/CoreText.h>
#import <ImageIO/ImageIO.h>
#include <vector>
#include <string>
#include <cmath>
#include <algorithm>
#include <functional>
#include <thread>
#include <map>
#include <mutex>
using namespace std;
using C=unsigned; using D=double;
using P=CGPoint;
const D pi=M_PI,tau=2*pi; const C night=0x081421,ink=0x0c1927, mist=0xbad1dc,ivory=0xf8f4e9,mint=0x79efcf,amber=0xffc882,rose=0xff897e,sky=0x83caff,lilac=0xc1aeff;
constexpr int W=1920,H=1080,FPS=30,seconds=88;
thread_local CGContextRef g;
CGColorSpaceRef rgb=CGColorSpaceCreateWithName(kCGColorSpaceSRGB);
const auto flags=kCGImageAlphaPremultipliedFirst | kCGBitmapByteOrder32Little;
D sat(D t){return clamp(t,0.,1.);}
D lerp(D a,D b,D t){return a+(b-a)*t;}
D S(D t){t=sat(t);return t*t*(3-2*t);}
D E(D t){return 1-pow(1-sat(t),4);}
D ramp(D t,D a,D b){return S((t-a)/(b-a));}
D gate(D t,D a,D b,D edge=.46){return ramp(t,a,a+edge)*(1-ramp(t,b-edge,b));}
D r(C i){i=(i^61)^(i>>16);i*=9;i^=i>>4;i*=0x27d4eb2d;i^=i>>15;return double(i)/4294967296.;}
C mix(C a,C b,D t){C c=0; for(int i:{0,8,16})c|=int(lerp((a>>i)&255,(b>>i)&255,sat(t)))<<i;return c;}
D red(C c){return ((c>>16)&255)/255.;} D green(C c){return ((c>>8)&255)/255.;} D blue(C c){return (c&255)/255.;}
void paint(C c,D a=1){CGContextSetRGBFillColor(g,red(c),green(c),blue(c),sat(a));}
void stroke(C c,D a,D w){CGContextSetRGBStrokeColor(g,red(c),green(c),blue(c),sat(a));CGContextSetLineWidth(g,w);}
void save(){CGContextSaveGState(g);}void pop(){CGContextRestoreGState(g);}
void xy(D x,D y){CGContextTranslateCTM(g,x,y);}void rot(D x){CGContextRotateCTM(g,x);}
void sc(D x,D y){CGContextScaleCTM(g,x,y);}void sc(D s){sc(s,s);}
void opacity(D a){CGContextSetAlpha(g,sat(a));}
void layer(D a){save();opacity(a);CGContextBeginTransparencyLayer(g,nullptr);}
void endLayer(){CGContextEndTransparencyLayer(g);pop();}
void mv(D x,D y){CGContextMoveToPoint(g,x,y);}void ln(D x,D y){CGContextAddLineToPoint(g,x,y);}
void bez(D x,D y,D a,D b,D u,D v){CGContextAddCurveToPoint(g,x,y,a,b,u,v);}
void fill(C c,D a=1){paint(c,a);CGContextFillPath(g);}
void draw(C c,D a=1,D w=1){stroke(c,a,w);CGContextStrokePath(g);}
void line(D x,D y,D X,D Y,C c,D a=1,D w=1){mv(x,y);ln(X,Y);draw(c,a,w);}
void box(D x,D y,D w,D h,C c,D a=1){paint(c,a);CGContextFillRect(g,CGRectMake(x,y,w,h));}
void oval(D x,D y,D w,D h,C c,D a=1){paint(c,a);CGContextFillEllipseInRect(g,CGRectMake(x-w,y-h,w*2,h*2));}
void dot(D x,D y,D rad,C c,D a=1){oval(x,y,rad,rad,c,a);}
void ring(D x,D y,D w,D h,C c,D a=1,D lw=1){stroke(c,a,lw);CGContextStrokeEllipseInRect(g,CGRectMake(x-w,y-h,w*2,h*2));}
void rectPath(D x,D y,D w,D h,D cr){auto p=CGPathCreateWithRoundedRect(CGRectMake(x,y,w,h),cr,cr,NULL);CGContextAddPath(g,p);CGPathRelease(p);}
void rect(D x,D y,D w,D h,D cr,C c,D a=1,C border=0,D lw=1.5){rectPath(x,y,w,h,cr);fill(c,a);if(border){rectPath(x,y,w,h,cr);draw(border,1,lw);}}
void grad(D x,D y,D X,D Y,C a,C b,D alpha=1,D end=1){
  CGFloat cols[]={red(a),green(a),blue(a),alpha,red(b),green(b),blue(b),end};
  auto q=CGGradientCreateWithColorComponents(rgb,cols,NULL,2);
  CGContextDrawLinearGradient(g,q,{x,y},{X,Y},3);CGGradientRelease(q);
}
void glow(D x,D y,D radius,C c,D a){
 if(a<=.001||radius<1)return;
 CGFloat cols[]={red(c),green(c),blue(c),a,red(c),green(c),blue(c),.32*a,red(c),green(c),blue(c),0};
 CGFloat loc[]={0,.37,1};
 auto q=CGGradientCreateWithColorComponents(rgb,cols,loc,3);
 CGContextDrawRadialGradient(g,q,{x,y},0,{x,y},radius,0);CGGradientRelease(q);
}
const char* sans="AvenirNext-DemiBold"; const char* bookFont="AvenirNext-Medium"; const char* ital="Baskerville-Italic";const char* serif="Baskerville";const char* mono="Menlo-Bold";
void text(string s,D x,D y,D size,C c=ivory,const char* face="AvenirNext-DemiBold",D align=0,D a=1,D space=0){
 if(a<=.001||s.empty())return;
 save();xy(x,y);sc(1,-1);
 NSString *str=[NSString stringWithUTF8String:s.c_str()];
 CTFontRef font=CTFontCreateWithName((__bridge CFStringRef)[NSString stringWithUTF8String:face],size,NULL);
 auto color=CGColorCreateSRGB(red(c),green(c),blue(c),sat(a));
 NSDictionary *attribs=@{(__bridge NSString*)kCTFontAttributeName:(__bridge id)font,(__bridge NSString*)kCTForegroundColorAttributeName:(__bridge id)color,(__bridge NSString*)kCTKernAttributeName:@(space)};
 NSAttributedString *label=[[NSAttributedString alloc] initWithString:str attributes:attribs];
 CTLineRef l=CTLineCreateWithAttributedString((__bridge CFAttributedStringRef)label);
 CGContextSetTextMatrix(g,CGAffineTransformIdentity);
 CGContextSetTextPosition(g,-CTLineGetTypographicBounds(l,NULL,NULL,NULL)*align,0);CTLineDraw(l,g);
 CFRelease(l);CFRelease(font);CGColorRelease(color);[label release];pop();
}
void cap(string s,D x,D y,C c=mint,D a=1,D align=0,D size=22){text(s,x,y,size,c,sans,align,a,1.1);}
void center(string s,D y,D size,C c=ivory,const char* font="AvenirNext-DemiBold",D a=1){text(s,960,y,size,c,font,.5,a);}
void caption(D t,string s,D x,D y,D size,C c=ivory,const char* f="Baskerville",D anchor=0){text(s,x,y+15*(1-E(t/.42)),size,c,f,anchor,S(t/.31));}
CGImageRef img(const char* f){
 NSURL* url=[NSURL fileURLWithPath:[NSString stringWithUTF8String:f]];
 auto src=CGImageSourceCreateWithURL((__bridge CFURLRef)url,NULL);if(!src)abort();
 auto im=CGImageSourceCreateImageAtIndex(src,0,NULL);CFRelease(src);return im;
}
void put(CGImageRef im,D x,D y,D w,D h,D a=1){
 save();xy(x,y+h);sc(1,-1);if(a!=1)opacity(a);CGContextDrawImage(g,CGRectMake(0,0,w,h),im);pop();
}
CGContextRef context(void* mem,int w,int h){
 auto ctx=CGBitmapContextCreate(mem,w,h,8,w*4,rgb,flags);
 CGContextTranslateCTM(ctx,0,h);CGContextScaleCTM(ctx,1,-1);
 CGContextSetLineJoin(ctx,kCGLineJoinRound);CGContextSetLineCap(ctx,kCGLineCapRound);return ctx;
}
CGImageRef cached(int w,int h,function<void()> build,D grain=0){
 auto prev=g;g=context(NULL,w,h);build();
 if(grain>0){
  auto p=(uint8_t*)CGBitmapContextGetData(g);
  for(int i=0;i<w*h;i++){int n=int((r(i)+r(i*3)-1)*grain);for(int j=0;j<3;j++) p[i*4+j]=clamp(int(p[i*4+j])+n,0,(int)p[i*4+3]);}
 }
 auto im=CGBitmapContextCreateImage(g);CGContextRelease(g);g=prev;return im;
}
CGImageRef board,forest,stars,bark,wing[3],body[3],ferns;
void leaf(D x,D y,D angle,D len,C c,D a=1){
 save();xy(x,y);rot(angle);mv(0,0);bez(len*.35,-len*.2,len*.63,-len*.19,len,0);bez(len*.53,len*.18,len*.28,len*.15,0,0);fill(c,a);pop();
}
void branch(D x,D y,D angle,D len,C c,int seed){
 save();xy(x,y);rot(angle);mv(0,0);bez(len*.25,-len*.15,len*.72,-len*.1,len,0);draw(c,1,len*.011);
 for(int j=0;j<14;j++){
  D f=.12+.059*j,Y=-.37*len*f*(1-f);
  for(int i:{-1,1})leaf(f*len,Y,(.58+r(seed+j+i)*.71)*i+.75*(f-.55),len*(.095+r(seed*j+4)*.17)*(1.25-f),mix(c,0x35544a,.07*r(j+1)));
 }leaf(len-7,-3,.28,len*.09,c);pop();
}
void sceneAssets(){
 board=img("board.png");
 stars=cached(W,H,[]{
  grad(0,0,W,H,0x102736,0x080e1c);glow(1400,520,930,0x155b61,.39);glow(170,890,810,0x37325a,.35);
  for(int i=0;i<2700;i++)dot(r(i)*W,r(i+888)*H,r(i*5)*.87+.2,ivory,r(i*9)*.35);
  for(int i=0;i<5;i++)ring(1340,530,560+i*27,560+i*27,sky,.034,1);
 },6);
 forest=cached(2400,1400,[]{
  grad(400,0,1100,1220,0x173949,0x081824);
  glow(1550,340,915,0x75b4a9,.66);glow(1550,320,420,0xffe8ae,.38);
  dot(1550,320,184,0xf6edc9,.92);
  for(int z=0;z<4;z++)for(int i=0;i<29;i++){
   int k=z*31+i;D x=r(4+k)*2420,dx=(r(k+61)-.5)*480;
   line(x,1400,x+dx,-100,mix(0x38656a,0x0a202d,z/3.),.4+.14*z,14+z*8+r(k+67)*48);
   for(int j=0;j<4;j++){
     D q=.6*r(k*16+j)+.25;line(x+q*dx,1400-1500*q,x+q*dx+(r(k*j+65)-.5)*530,980-1500*q,0x152e37,.48,8+6*z);
   }
  }
  for(int i=0;i<250;i++){
   D x=r(i)*2400,y=r(i+432)*1400;glow(x,y,r(i+36)*85+7,i%3?mint:amber,r(i*6)*.14);
  }
  grad(0,170,0,1300,0x031629,0x05101a,.04,.94);
 },7);
 bark=cached(1260,1600,[]{
  grad(0,0,1230,20,0x0b2028,0x435555);
  for(int i=0;i<2450;i++){
   D x=r(i)*1260,y=r(i+11)*2140-560,z=r(i*2+99);C c=mix(0x0b1f2c,0x576968,r(i+375));
   D w=1+z*z*46,h=65+r(i+52)*480;
   mv(x,y);bez(x+16,y+h*.4,x-20,y+.68*h,x+22,y+h);bez(x+w-21,y+h*.7,x+w+12,y+h*.32,x,y);fill(c,.5);
   line(x+1,y+3,x+4,y+.157*h,0x0b1d25,.42,1.6);
  }
  for(int i=0;i<62000;i++){
   int k=i%140;D a=r(i)*tau,f=r(i*3)*87;
   dot(r(k*7+1)*1260+cos(a)*f,r(k*13)*1600+sin(a)*f*1.8,1+2.7*r(17+i),i%3?0xc2d1ae:0x071d27,r(i+16)*.25);
  }
  grad(0,0,570,0,0x061422,0x061422,.92,0);grad(1220,0,960,0,0x07121a,0x07121a,.76,0);
 },18);
 ferns=cached(2360,1320,[]{
  for(int i=0;i<20;i++){
    D x=r(i+385)*2350;
    branch(x,1400,-1.68+(r(i+15)-.5)*2.4,290+r(i+300)*292,mix(0x04111a,0x113b38,r(i+60)),i+34);
  }
  for(int i=0;i<8;i++)branch(i%2?-20:2365,r(i)*760,i%2?.23:pi-.54,250+226*r(97+i),0x071c25,i*32);
 },4);
}


void wings(){
 for(int v=0;v<3;v++){
  const C lit[]={0xffefc4,0x70807c,0xadffe0},shadow[]={0xcca568,0x20303a,0x219c9b},edge[]={0x52362a,0x14252b,0x57394a};
  const C a=lit[v],b=shadow[v],d=edge[v];
  wing[v]=cached(660,730,[=]{
   xy(12,311);sc(2.45,2.45);
   for(int fore=0;fore<=1;fore++){
    save();
    if(fore){
     mv(1,-12);bez(43,-87,164,-109,239,-95);bez(259,-90,241,-77,236,-66);
     bez(216,-29,230,-19,198,6);bez(186,21,191,21,164,28);bez(126,38,77,30,3,9);
    }else{
     mv(3,3);bez(110,-36,192,-22,184,40);bez(179,84,122,77,123,120);
     bez(124,138,142,146,153,155);bez(109,153,102,106,86,90);
     bez(49,93,16,58,3,3);
    }
    CGContextClosePath(g);
    auto path=CGContextCopyPath(g);CGContextClip(g);
    grad(0,-69,93,107,a,b);glow(17,-12,172,b,.72);
    for(int j=0;j<12;j++){
     D X=115+j*17;
     mv(X,-134);bez(X-74,-43,X+5,3,X-68,111);draw(j%2?d:b,.16,2+r(j+16)*5);
    }
    for(int j=0;j<15;j++){
     D Y=-132+18*j;mv(2,-5);bez(97,-21+4*j,155,Y*.64,260,Y);draw(d,.33,.6+r(j+28)*1.4);
    }
    for(int i=0;i<8500;i++){
     D x=r(i+3)*260,y=r(i*3+1)*290-120;
     oval(x,y,.28+r(i+66)*1.5,.3+r(i*9)*.56,(i%2)?ivory:d,.08+.21*r(i+320));
    }
    for(int i=0;i<38;i++){
     D f=r(i*71),X=73+f*110,Y=-70+136*r(i*3);
     for(int j=0;j<18;j++){
      int k=i*27+j;
      oval(X+r(k+3)*20,Y+r(k)*23,r(k*3)*3.2,r(k*45+7)*2.5,j%3?d:ivory,v==1?.59:.3);
     }
    }
    CGContextAddPath(g,path);draw(d,.82,13);CGContextAddPath(g,path);draw(a,.75,3.6);
    CGPathRelease(path);
    if(fore){mv(1,-12);bez(43,-87,164,-109,239,-95);draw(d,1,15);mv(5,-3);bez(65,-66,156,-104,243,-85);draw(amber,.72,2);}
    D xx=fore?141:97,yy=fore?-32:48,rad=fore?24:16;
    save();xy(xx,yy);rot(-.38);sc(1,.78);
    oval(0,0,rad+7,rad+5,d,.5);dot(0,0,rad+2,a);dot(0,0,rad,d);
    dot(0,0,rad*.76,v==1?b:amber);dot(-1,0,rad*.54,night);dot(4,-3,rad*.25,v==1?0x889890:ivory);
    pop();pop();
   }
  },12);
  body[v]=cached(370,600,[=]{
   xy(185,300);sc(2.7);
   for(int i:{-1,1}){
    save();sc(i,1);mv(2,-17);bez(8,-58,25,-74,50,-80);draw(a,.94,1.7);
    for(int j=0;j<32;j++){
     D k=j/32.,x=5+17*k+25*k*k,y=-30-82*k+34*k*k;
     line(x,y,x+11*sin(pi*k),y-4,a,.9,1.3);
    }
    for(int j=0;j<3;j++){
     mv(2,0);ln(21,-17+20*j);ln(32,-27+30*j);draw(a,1,2.7);
    }pop();
   }
   oval(0,15,11,48,d);for(int j=7;j>=0;j--)oval(0,6+6*j,12-1.15*j,8,mix(a,b,j*.085));
   oval(0,-8,17,25,d);
   for(int j=0;j<1100;j++){
    D angle=r(j+83)*tau,x=cos(angle)*15*r(j),y=sin(angle)*23*r(j)-8;
    line(x,y,x+cos(angle)*3,y+sin(angle)*4,mix(b,a,r(j*3)),.83,1.4);
   }
   oval(0,-25,11,9,a);for(int s:{-1,1})dot(8*s,-24,4,d);
  });
 }
}
void moth(int v,D x,D y,D span,D theta,D time,D flying,D turn=0){
 save();xy(x,y);rot(theta);sc(span/500.);
 D wave=sin(time*27.5+.28*sin(time*7.3));
 D lift=lerp(.09+.035*sin(time*4.5),.73+.67*wave,flying);
 for(int side:{-1,1}){
  save();sc(side,1);D fold=lift+.11*turn*side;
  CGContextConcatCTM(g,CGAffineTransformMake(max(.12,cos(fold)),.135*sin(fold)-turn*.07*side,-.09*turn,1.,0,0));
  put(wing[v],-5,-126.94,269.4,298.);
  pop();
 }
 put(body[v],-68.52,-111.1,137.04,222.2);pop();
}
void dust(D t,int n,D strength=1){
 for(int i=0;i<n;i++){
  D z=r(i+245),x=fmod(r(i+147)*2180+t*(5+29*z),2170.)-90,y=fmod(r(45+i)*1220+9200-t*(4+16*z)+13*sin(.86*t+i),1220.)-80;
  C c=i%4?mint:amber;D a=strength*(.4+.33*sin(i*34.4+1.1*t+z*t));
  if(i%6==0)glow(x,y,15+14*z,c,a*.3);
  dot(x,y,.8+2.3*z*z,c,a);
 }
}
void skyfield(D t){put(stars,0,0,W,H);dust(t,123,.64);}
void woods(D t,D offset=0){
 put(forest,-180-18*sin(t*.21),-154+offset,2320,1353);
 dust(t,191);
}
void plants(D t){put(ferns,-215-35*sin(t*.37),-93+13*cos(.36*t),2360,1320);}
void trunk(D t){
 save();xy(1360-t*5,496);rot(-.14);sc(1+.008*t);
 mv(-467,-860);bez(-347,-240,-498,167,-508,880);ln(570,880);bez(448,224,439,-24,398,-860);ln(-467,-860);
 CGContextClip(g);put(bark,-575,-801,1150,1602);pop();
}
void canopy(D t){
 woods(t);trunk(t);
 D into=ramp(t,4.3,8.2);D x=1360-t*5,y=633-80*into;
 for(int j=0;j<5;j++){
  D u=E((t-6.0-j*.32)/1.35);
  if(u>0)moth(1,lerp(x-j*15,1105+(j%3)*238,u),lerp(y,226+(j%2)*124,u),u*(150+21*(j%2)),.64*sin(j*33),t+j,1-u);
 }
 D u=1-ramp(t,-.35,1.3);
 glow(x,y,313,0x03121a,.58);
 moth(1,x+219*u,y+500*u,438-77*into,.26+.5*u,t,u);
 D fly=1-ramp(t,-.6,1.42),exit=ramp(t,4,5.05);
 if(exit<1){
  D px=1487+427*fly+790*exit,py=323-341*fly-365*exit;
  glow(px,py,270,0x06131d,.62);
  moth(0,px,py,416+120*fly+140*exit,-.29+1.3*exit,t+.19,max(fly,exit>0?1.:0.));
 }
 if(t>3.7&&t<5.3){
  save();xy(lerp(2200,420,(t-3.7)/1.6),lerp(0,790,(t-3.7)/1.6));rot(-.58);
  for(int j:{-1,1}){
   save();sc(1,j);mv(0,0);bez(110,-15,113,-130,234,-446);bez(105,-378,-55,-260,-99,-60);ln(-189,-26);ln(-229,-102);ln(-213,0);fill(0x06131a,.82);pop();
  }pop();
 }
 plants(t);grad(0,0,1110,0,0x06121c,0x06121c,.95,0);dust(t,49);

}
#include "elements.h"
#include "scenes.h"
#include "timeline.h"
#include "tail.h"

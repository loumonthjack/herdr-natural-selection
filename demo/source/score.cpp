#include <cmath>
#include <cstdio>
#include <algorithm>
#include <vector>
using namespace std;
using D=double;
constexpr int SR=48000,N=88*SR;
constexpr D pi=M_PI,tau=2*pi;
D sn(D x){return sin(tau*x);}
D clamp01(D x){return clamp(x,0.,1.);}
D ease(D x){x=clamp01(x);return x*x*(3-2*x);}
D hz(int k){return 440*pow(2.,(k-69)/12.);}
unsigned seed=47;
D noise(){seed=1664525*seed+1013904223;return (D(seed)/2147483648.-1.);}
D L[N],R[N];
void out(int i,D s,D p){if(i>=0&&i<N){L[i]+=s*sqrt(1-p);R[i]+=s*sqrt(1+p);}}
template<class F>void sound(D t,D dur,D pan,F f){
 int b=round(t*SR),m=min(N-b,int(dur*SR));
 for(int i=0;i<m;i++){D x=i/D(SR);out(i+b,f(x)*ease((dur-x)/.009),pan);}
}
void glass(D t,int note,D vol,D pan,D dec=1.2){
 D a=hz(note);
 sound(t,dec*3,pan,[=](D x){
   D ph=a*x,k=x/dec;
   D hammer=exp(-x*55)*noise()*.07;
   D tone=.72*sn(ph+.003*sn(x*4))+.26*sn(ph*1.0018)+.26*sn(2.002*ph)*exp(-5*k)+.13*sn(3.002*ph)*exp(-9*k)+.056*sn(4.13*ph)*exp(-17*k);
   return vol*ease(x/.006)*(tone*exp(-3*k)+hammer);
 });
}
void pad(D t,int note,D dur,D vol,D pan){
 D a=hz(note);
 sound(t,dur,pan,[=](D x){
  D p=a*x+.012*sn(x*.24);
  D e=ease(x/1.23)*ease((dur-x)/1.8);
  return vol*e*(.97*sn(p)+.42*sn(p*1.002)+.22*sn(p*2.002)+.16*sn(p*2.995)+.11*sn(p*3.993))*(.82+.18*sn(x*.33+pan));
 });
}
void pulse(D t,int note,D dur,D vol){
 D a=hz(note);
 sound(t,dur,0,[=](D x){D z=a*x;return vol*ease(x/.023)*ease((dur-x)/.18)*exp(-x*.84)*(sn(z)+.26*sn(2*z)+.1*sn(3*z));});
}
void kick(D t,D vol){
 sound(t,.67,0,[=](D x){return vol*ease(x/.002)*exp(-8.4*x)*sn(48*x+1.63*(1-exp(-55*x)));});
}
void brush(D t,D len,D v,D pan,D tone=1.,bool reverse=false){
 D lp=0,low=0;
 sound(t,len,pan,[&](D x){
  D u=reverse?1-x/len:x/len;lp+=(noise()-lp)*.37*tone;low+=(lp-low)*.085*tone;
  return v*(lp-low)*ease(x/.002)*exp(-u*6)*ease((len-x)/.009);
 });
}
void click(D t,D pan){brush(t,.055,.19,pan,1.7);brush(t+.047,.046,.09,pan,1.5);
 sound(t,.06,pan,[=](D x){return .14*ease(x/.0009)*exp(-141*x)*(sn(754*x)+.68*sn(1845*x)+.13*sn(3211*x));});}
void swish(D t,D v){
 D lp=0,l2=0;
 sound(t-.68,1.48,0,[&](D x){
   D e=exp(-pow((x-.64)*3.7,2));D n=noise();lp+=(n-lp)*(.007+e*.056);l2+=(lp-l2)*.004;
   return v*e*(lp-l2);
 });
}
int main(){
 // A recurring five-note figure starts in D minor and opens into F major.
 int harm[][6]={{38,50,57,60,65,76},{34,46,53,57,62,72},{29,48,53,57,60,67},{36,48,55,62,64,69},{31,43,50,57,58,65},{33,45,52,58,61,69}};
 // The five sections follow the same D-minor theme. Thin the arrangement
 // for the missing response, then return to F major for the final reveal.
 int sequence[]={
   0,0,1,1,2,    2,3,0,1,
   0,1,2,3,0,1,2,3,     4,0,1,2,3,3,
   0,1,2,3,1,     4,4,5,5,
   0,1,2,3,1,2,4,3,     1,3,2,2};
 static_assert(sizeof(sequence)/sizeof(int)==44);
 for(int bar=0;bar<44;bar++){
   D t=2*bar;int *ch=harm[sequence[bar]];
   D opening=bar<6?.83:1;
   if(bar!=43)for(int i=1;i<=5;i++)pad(t-.71+.045*i,ch[i],3.89,opening*(i<3?.032:.021),(i%2?-.17:.16)*i);
   if(bar>=4 && bar<41)pulse(t,ch[0],1.58,(bar>=28&&bar<32)?.068:.12);
   if((bar>=9&&bar<17)||(bar>=20&&bar<28)||(bar>=32&&bar<40)){
     kick(t,.205);kick(t+1.,.148);if(bar%2)kick(t+1.755,.08);
     pulse(t+1.24,ch[0]+12,.65,.082);
     brush(t+.515,.31,.117,-.18,.67);brush(t+1.51,.26,.106,.19,.67);
     for(int i=0;i<8;i++)brush(t+.25*i+.017*(i%2),.12,(i%2?.041:.022),.35*(i%2?-1:1),1.9);
     int arp[]={1,2,3,4,2,4,5,3};
     for(int j=0;j<8;j++)if(!(j==4&&bar%2)){
       int n=ch[arp[j]]+((bar>10&&j%3&&bar<28)?12:0);
       glass(t+j*.25+.012*(j%2),n,.031+(j%3==0?.018:0),.55*sn(.11*j+.04*bar),.46);
     }
   }else if(bar<9||bar>39){
     glass(t+.03,ch[1],.074,-.25,2.28);
     glass(t+.74,ch[2],.069,.17,2.2);
     glass(t+1.53,ch[4],.049,.35,1.9);
   }else{
     for(int i=0;i<4;i++)glass(t+.5*i,ch[i%2+2],.039,.3*sn(i*.3),.62);
   }
 }
 struct phrase{D t;int n;D a;};
 for(phrase m:vector<phrase>{
   {.3,81,.075},{1.5,77,.084},{2,76,.087},{3,72,.07},{5.1,69,.115},{6,74,.11},{7,77,.08},{8,81,.105},
   {10,84,.107},{10.84,81,.09},{12.52,79,.076},{14.14,74,.105},{15.5,77,.068},{16.55,81,.077},
   {18.05,74,.111},{21,77,.069},{22,81,.08},{23.01,84,.105},{24.86,81,.082},{26.1,79,.086},
   {27.52,76,.085},{28.5,74,.068},{30.84,81,.081},{33.01,76,.085},{34.05,77,.094},{35.15,74,.08},
   {36.52,72,.065},{37.5,69,.072},{38,74,.071},{39.6,77,.087},{41,81,.084},{42.3,84,.081},{43.22,79,.08},
   {44.62,76,.09},{46,74,.11},{47,81,.091},{48.58,84,.088},{50.06,89,.093},{51.52,84,.072},
   {53,81,.076},{54.5,77,.091},{56.54,74,.086},{58.3,70,.073},{60.51,69,.077},{62.54,76,.083},
   {63.8,77,.088},{65,81,.085},{67,84,.096},{68.55,81,.12},{70,79,.079},{71.53,76,.078},
   {73.14,74,.085},{74.6,77,.094},{76.42,81,.087},{77.77,84,.097},{79.07,79,.075},{80.75,77,.11},
   {81.49,81,.122},{82.04,84,.116},{83.13,86,.08},{84.01,84,.083},{85.48,81,.107},{85.83,77,.125},{86,72,.069},{86.12,65,.084}}){
   glass(m.t,m.n,m.a,.39*sn(m.t*.325),1.98);
 }
 for(D at:{4.18,10.,18.,23.,27.5,34.,39.5,46.,51.5,56.5,62.5,68.5,74.5,75.5,81.,84.65})swish(at,at==4.18?.32:.154);
 for(D at:{18.9,19.22,24.68,28.36,30.82,37.41,42.03,42.87,44.62,48.46,49.99,52.48,52.8,76.39})click(at,at==24.68||at==48.46||at==49.99?-.45:.39);
 for(D at:{53.76,65.66,71.1,77.63}){
  glass(at,81,.086,.34,.60);glass(at+.127,88,.077,.46,.65);
 }
 for(D at:{19.94,60.3}){glass(at,62,.124,.38,.55);glass(at+.18,58,.114,.23,.59);}
 for(D at:{.13,4.16,6.06,6.76,7.06,81.03,84.46}){
  for(int i=0;i<7;i++)brush(at+i*.086,.14,.091*(1-i*.07),.44-.042*i,.5);
 }
 // Stereo reflections, soft saturation and a clean tail.
 int taps[]={9331,12037,18403,24433};D dl[4]={},dr[4]={};
 for(int i=0;i<N;i++){
  D echoL=0,echoR=0;
  for(int k=0;k<4;k++)if(i>taps[k]+300){
   dl[k]+=.23*(R[i-taps[k]]-dl[k]);dr[k]+=.23*(L[i-taps[k]-287]-dr[k]);
   echoL+=dl[k]*(k==2?.187:.112);echoR+=dr[k]*(k==2?.187:.112);
  }
  L[i]+=echoL;R[i]+=echoR;
  D fade=ease(i/(.24*SR))*ease((N-i)/(1.74*SR));
  float pcm[]={float(.94*tanh(1.8*L[i])*fade),float(.94*tanh(1.8*R[i])*fade)};
  fwrite(pcm,sizeof(float),2,stdout);
 }
}

void paintFrame(D t){
 if(t<10)hero(t);
 else if(t<18)analogy(t-10);
 else if(t<23)bug(t-18);
 else if(t<27.5)boardView(t-23);
 else if(t<34)who(t-27.5);
 else if(t<39.5)permissions(t-34);
 else if(t<46)tasks(t-39.5);
 else if(t<51.5)tabs(t-46);
 else if(t<56.5)trial(t-51.5,0);
 else if(t<62.5)trial(t-56.5,1);
 else if(t<68.5)trial(t-62.5,2);
 else if(t<74.5)compareFixes(t-68.5);
 else if(t<81)reviewNew(t-74.5);
 else ending(t-81);
 D dim=max(1-S(t/.46),ramp(t,87.33,88));
 for(D at:{10.,18.,23.,27.5,34.,39.5,46.,51.5,56.5,62.5,68.5,74.5,81.}){
   D offset=t-at;
   if(abs(offset)<.31){
    D a=1-S(abs(offset)/(offset<0?.18:.28));dim=max(dim,a*((at==10||at==23||at==81)?.96:.74));
   }
 }
 if(dim>0)box(0,0,W,H,0x040d17,dim);
 head(t);
}

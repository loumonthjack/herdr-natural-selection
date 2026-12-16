// Natural Selection, second cut. Coordinates are in a 1920 × 1080 master.
constexpr C panel=0x182633,raised=0x203340,edge=0x465e70,sel=0x20484e;
constexpr int X=108;
D widthOf(string s,D sz,const char* face=sans){
 NSString *str=[NSString stringWithUTF8String:s.c_str()];
 CTFontRef font=CTFontCreateWithName((__bridge CFStringRef)[NSString stringWithUTF8String:face],sz,NULL);
 NSAttributedString *a=[[NSAttributedString alloc] initWithString:str attributes:@{(__bridge NSString*)kCTFontAttributeName:(__bridge id)font}];
 auto l=CTLineCreateWithAttributedString((__bridge CFAttributedStringRef)a);
 D w=CTLineGetTypographicBounds(l,NULL,NULL,NULL);[a release];CFRelease(l);CFRelease(font);return w;
}
void arrow(D x,D y,C c,D a=1,D k=1,bool down=false){
 save();xy(x,y);sc(k);if(down)rot(pi/2);mv(-5,-9);ln(4,0);ln(-5,9);draw(c,a,2.8);pop();
}
void head(D t){
 const D cut[]={0,10,23,46,68.5,81};
 const string loc[]={"The forest","From moths to code","Jira board","Testing the fixes","Review"};
 int part=0;while(part<4&&t>=cut[part+1])++part;
 D alpha=ramp(t,0,.5)*(1-ramp(t,80.5,81));
 if(alpha<.001)return;
 save();opacity(alpha);
 grad(0,0,0,161,0x081420,0x081420,.76,0);
 // Every label sets its own advance. Neither font tracking nor slash spacing
 // determines the distance to the next segment.
 D a=X;
 save();xy(a+17,68);rot(-.27);for(int j=0;j<3;j++){rot(pi/3);ring(0,0,19,7,mint,1,1.95);}dot(0,0,3.6,amber);pop();
 a+=53;text("Natural Selection",a,78,31,ivory);a+=widthOf("Natural Selection",31)+23;
 arrow(a,68,mist,.9,.88);a+=22;text(loc[part],a,78,30,mint,bookFont);
 if(part>=2){
   a+=widthOf(loc[part],30,bookFont)+23;arrow(a,68,mist,.9,.88);
   text("LUNA-17",a+22,78,28,ivory,mono);
 }
 D f=sat((t-cut[part])/(cut[part+1]-cut[part]-.5));
 text("0"+to_string(part+1)+" / 05",W-X-247,76,22,mist,mono,1);
 for(int j=0;j<5;j++){
  D xx=W-X-230+j*48;rect(xx,64,38,6,3,0x516674);
  D p=j==part?max(.16,f):D(j<part);if(p)rect(xx,64,38*p,6,3,mint);
 }
 pop();
}
void lines(D t,string one,string two,string a,string b,C c=mint,D size=103,D y=427){
 caption(t,one,X-3,y,size,ivory,serif);
 caption(t-.16,two,X-5,y+size*.99,size*1.035,c,ital);
 D base=y+size*.99+83;
 caption(t-.42,a,X,base,40,ivory,bookFont);
 if(!b.empty())caption(t-.56,b,X,base+53,40,ivory,bookFont);
}
void note(D t,string one,string two,string three,string four,C c=mint,D size=103){
 if(t<0)return;
 lines(t,one,two,three,four,c,size,443);
}
void hero(D t){
 canopy(t);
 if(t<4.43){
  layer(1-ramp(t,4.03,4.43));lines(t-.1,"Two moths.","One tree.","Which moth will the bird spot?","",amber,132,425);endLayer();
 }else{
  layer(1-ramp(t,9.65,10.0));
  lines(t-4.43,"Dark wings","blend in.","Camouflage helps these moths survive.","Over time, dark wings can spread.",mint,115,419);
  endLayer();
 }
}
void analogy(D t){
 skyfield(t+10);glow(480,294,445,0x806c45,.20);glow(1420,310,485,0x146070,.31);
 // Corresponding pairs arrive together. These three colors return in the test summary.
 caption(t,"What survives the test?",960,233,90,ivory,serif,.5);
 D v=E(t/.83);
 moth(0,368-70*(1-v),384,192*v,-.2,t,.13+.5*(1-v));
 moth(1,550-40*(1-v),390,187*v,.21,t+.68,.18+.5*(1-v));
 atom(1450,382,102*v,t);
 save();xy(956,378);sc(.31,.32);rectPath(-850,-160,1700,320,20);CGContextClip(g);xy(-960,0);helix(t,0,86,.65);pop();
 text("In nature",458,541,44,amber,sans,.5,v);
 text("Coding agents in Herdr",1449,541,44,mint,sans,.5,v);
 string left[]={"Wing patterns vary.","Dark wings hide better here.","Young can inherit dark wings."};
 string mid[]={"Variation","Selection","Inheritance"};
 string right[]={"Agents try different fixes.","Tests show which fixes work.","We keep the fix and its tests."};
 C colors[]={sky,amber,mint};
 for(int j=0;j<3;j++){
  D u=t-.7-j*1.67,k=ramp(u,0,.35),y=658+j*130+12*(1-E(u/.45));
  if(k<=0)continue;
  line(135,y-67,1785,y-67,sky,.18*k,1.5);
  text(left[j],458,y+10,38,ivory,bookFont,.5,k);
  text(mid[j],960,y+10,33,colors[j],sans,.5,k);
  text(right[j],1450,y+10,38,ivory,bookFont,.5,k);
  line(808,y-2,834,y-2,colors[j],k*.72,2);
  line(1086,y-2,1112,y-2,colors[j],k*.72,2);arrow(1110,y-2,colors[j],k,.6);
 }
}
void movePointer(D t,vector<array<D,3>> way,vector<D> clicks,D k=.82){
 if(t<way[0][0])return;
 D x=way.front()[1],y=way.front()[2],p=1;
 for(int j=1;j<way.size();j++){D q=ramp(t,way[j-1][0],way[j][0]);x=lerp(x,way[j][1],q);y=lerp(y,way[j][2],q);}
 for(D m:clicks)if(t>=m)p=min(p,(t-m)/.32);
 save();opacity(ramp(t,way[0][0],way[0][0]+.24)*(1-ramp(t,way.back()[0]+.07,way.back()[0]+.35)));cursor(x,y,k*(1-.15*sin(pi*p)),p);pop();
}
void bug(D t){
 skyfield(t+18);glow(1395,522,520,0x116e72,.28);
 cap("CHECKOUT  ·  LUNA-17",X,318,rose,E(t/.44),0,26);
 caption(t-.04,"One double-click.",X-3,448,105);
 caption(t-1.44,"Two orders.",X-6,562,119,rose,ital);
 caption(t-1.87,"A customer should only pay once.",X,646,40,ivory,bookFont);
 D up=ramp(t,1.56,2.18);D p1=sat((t-.9)/.2),p2=sat((t-1.22)/.2);
 buy(1392,516-224*up,t<1.2?p1:p2,t/.46);
 receipt(1392,552,1.15,1,sky,(t-1.55)/.44);receipt(1392,776,1.15,2,rose,(t-1.93)/.44);
 movePointer(t,{{.06,1730,730},{.86,1490,523},{1.47,1490,523},{2.36,1706,353}},{.9,1.22},1.06);
}
void crop(CGImageRef im,D sx,D sy,D sw,D sh,D x,D y,D w){
 D s=w/sw;save();rectPath(x,y,w,s*sh,18);CGContextClip(g);
 CGContextSetInterpolationQuality(g,kCGInterpolationHigh);
 put(im,x-sx*s,y-sy*s,s*CGImageGetWidth(im),s*CGImageGetHeight(im));pop();
}
void boardView(D t){
 skyfield(23+t);
 caption(t,"Pick a ticket assigned to you.",960,202,74,ivory,serif,.5);
 D s=.979,xx=960-706*s,yy=245+32*(1-E(t/.49));
 save();xy(xx,yy);sc(s);
 rect(-1,-1,1414,812,18,0x152332,1,edge,2);
 crop(board,0,0,1412,810,0,0,1412);
 D show=gate(t,.54,4.55,.36);
 if(show>.001){
  save();rectPath(0,0,1412,810,18);CGContextClip(g);box(0,0,1412,810,0x06101a,.67*show);pop();
  D scale=1+.83*show;
  save();xy(16+72*show,126+45*show);sc(scale);xy(-16,-126);
  rectPath(16,126,335,183,11);CGContextClip(g);put(board,0,0,1412,810);
  rectPath(16,126,335,183,11);draw(mint,.92,2.8);pop();
  D cx=16+72*show+191*scale,cy=126+45*show+62*scale;
  movePointer(t,{{.64,874,526},{1.64,cx+38,cy+6},{2.01,cx+38,cy+6},{3.24,771,473}},{1.68});
  if(t>1.68){
   D k=ramp(t,1.68,2.06)*(1-ramp(t,4.13,4.49));
   save();opacity(k);
   rect(804,142,548,433,22,panel,1,edge,2);
   text("LUNA-17",844,213,30,mint,mono);
   text("Read brief",1310,213,29,mint,sans,1);
   text("Double-clicking Buy",842,303,44);
   text("creates two orders",842,355,44);
   line(844,396,1310,396,edge,1,1.5);
   text("Keep a single order, even on",842,465,34,ivory,bookFont);
   text("a slow connection.",842,514,34,ivory,bookFont);
   pop();
  }
 }
 pop();
}


// An enlarged vector view of the existing controls lets a pointer land on each
// target without shifting the panel or asking the viewer to read the whole board.
void windowFrame(D x,D y,D w,D h,string title,string chip="LUNA-17"){
 rect(x,y+15,w,h,29,0x020b10,.37);
 rect(x,y,w,h,27,panel,1,edge,2);
 text(title,x+39,y+67,40);text(chip,x+w-40,y+64,26,mint,mono,1);
 line(x+1,y+104,x+w-1,y+104,edge,.86,1.4);
}
void field(D x,D y,D w,string label,string val,bool active=false){
 text(label,x,y,28,mist);
 rect(x,y+20,w,82,13,raised,1,active?mint:edge,active?3:1.6);
 text(val,x+24,y+73,32,ivory);arrow(x+w-36,y+61,mist,1,1,true);
}
void who(D t){
 skyfield(27.5+t);
 cap("DELEGATION",X,323,mint,E(t/.33),0,26);
 note(t,"Choose an agent","or let Astra lead.","Set a model and effort level.","With Auto, Astra assigns each step.",mint,98);
 D x=1018,y=191,w=784;
 save();xy(0,34*(1-E(t/.5)));opacity(E(t/.45));
 windowFrame(x,y,w,726,"Delegation");
 field(x+40,y+167,w-80,"Ecosystem","Storefront");
 bool open=t>=.86&&t<3.33;
 field(x+40,y+321,w-80,"Agent","Auto · Orchestrator",open);
 field(x+40,y+475,438,"Model","GPT-6.3 Astra");
 field(x+502,y+475,242,"Effort","High",t>4.26&&t<5.58);
 line(x+40,y+615,x+w-40,y+615,edge,.86,1.4);
 text("Astra coordinates Hydrogen, Sol and Sonnet.",x+40,y+677,29,mint,bookFont);
 if(t>.86&&t<3.56){
  D k=gate(t,.86,3.56,.22);
  save();xy(x+40,y+433);
  // Reveal a solid menu. A crossfade superimposes the two sets of labels.
  rectPath(-2,-2,708,332*k,12);CGContextClip(g);
  rect(0,10,704,316,16,0x07101a,.62);
  rect(0,0,704,316,16,0x202f40,1,0x6b8290,2);
  string labels[]={"Auto · Orchestrator","Codex","Gemini","Claude Code"};
  for(int i=0;i<4;i++){
   if(i==0)rect(10,10,684,73,11,sel);
   text(labels[i],37,57+74*i,32,i==0?mint:ivory);
  }
  check(645,46,18,mint,true);pop();
 }
 if(t>=3.5){
  rectPath(x+40,y+495,438,82,13);draw(mint,gate(t,3.52,4.49,.17),3);
 }
 movePointer(t,{{.13,1699,849},{.82,1667,576},{1.22,1667,576},{1.75,1578,666},{3.48,1578,666},{3.97,1418,742},{4.63,1660,742},{5.17,1660,742},{5.86,1761,858}},{.86,3.32},.83);
 pop();
}
void permissions(D t){
 skyfield(34+t);
 cap("AGENT ACTIONS",X,323,mint,E(t/.32),0,26);
 note(t,"How much can","an agent do?","Limited allows routine edits.","Extra access can require approval.",mint,102);
 D x=995,y=186,w=811;
 save();xy(0,18*(1-E(t/.46)));opacity(E(t/.38));
 windowFrame(x,y,w,767,"Agent actions","New sessions");
 string name[]={"Full auto","Limited","Manual"};
 string a[]={"Use automatic decisions within","Allow routine edits. Ask when a","Start read-only or ask before"};
 string b[]={"the agent’s safety limits.","command needs more access.","making changes."};
 for(int i=0;i<3;i++){
  D q=y+135+i*196;bool chosen=t<3.41?i==0:i==1;
  bool hover=i==1&&t>1.11;
  rect(x+30,q,w-60,177,19,chosen?sel:raised,1,chosen||hover?mint:edge,chosen?3:1.7);
  ring(x+71,q+44,15,15,chosen?mint:mist,1,2.4);
  if(chosen)dot(x+71,q+44,8.2,mint);
  text(name[i],x+111,q+57,36,ivory);
  if(chosen)text("Selected",x+w-67,q+55,24,mint,sans,1);
  text(a[i],x+111,q+107,30,ivory,bookFont);
  text(b[i],x+111,q+146,30,ivory,bookFont);
 }
 movePointer(t,{{.37,1730,438},{1.38,x+95,y+379},{2.6,x+95,y+379},{3.32,x+74,y+380},{3.59,x+74,y+380},{4.44,976,727}},{3.41});pop();
}
void tasks(D t){
 skyfield(39.5+t);
 D x=1001,y=201,w=802;
 cap("TASKS  ·  LUNA-17",X,323,mint,E(t/.29),0,26);
 bool work=t>=2.53,rev=t>=3.37;
 if(t<2.6){layer(1-ramp(t,2.28,2.6));note(t,"Start with","a plan.","Plan alone keeps the agent","in read-only mode.",mint,108);endLayer();}
 else{note(t-2.55,"Build it.","Then review it.","Edits stay in a separate copy","of the project, a Git worktree.",mint,105);}
 windowFrame(x,y,w,717,"Delegation","Limited");
 text("Double-clicking Buy creates",x+43,y+177,40);
 text("two orders",x+43,y+227,40);
 text("Auto · GPT-6.3 Astra · High",x+44,y+298,32,mint);
 line(x+44,y+345,x+w-44,y+345,edge,1,1.5);
 D pos[]={x+62,x+284,x+529};
 for(int j=0;j<3;j++){
  D m=pos[j];bool on=j==0||(j==1?rev:work);
  rect(m-18,y+398,38,38,7,on?mint:ink,1,on?mint:mist,2);
  if(on){mv(m-10,y+417);ln(m-2,y+426);ln(m+12,y+408);draw(ink,1,4);}
  text(j==0?"Plan":j==1?"Review":"Do work",m+38,y+429,34,on?ivory:mist);
 }
 text(work?"Isolated worktree  ·  Jira stays read-only":"Read-only analysis  ·  No edits",x+43,y+520,30,mist,bookFont);
 D p=ramp(t,5.09,5.33);
 rect(x+41,y+576,w-82,98,17,mix(mint,sel,p));
 text(t>5.18?"Routing with Astra…":"Delegate · LUNA-17",x+w/2,y+639,38,t>5.18?mint:ink,sans,.5);
 movePointer(t,{{.3,1680,904},{1.8,1529,623},{2.73,1529,623},{3.28,1286,623},{3.65,1286,623},{4.61,1578,833},{5.43,1578,833},{6.03,1735,783}},{2.53,3.37,5.12});
}
void tinyStrand(D x,D y,D w,D t){
 save();xy(x,y);sc(w/2000.);rectPath(-1000,-123,2000,246,40);CGContextClip(g);
 xy(-960,0);helix(t,0,81,.24);pop();
}
void tabs(D t){
 skyfield(t+46);
 caption(t,"Astra gives each agent a tab.",960,222,83,ivory,serif,.5);
 caption(t-.24,"Click a number around the atom to switch tabs.",960,284,37,mist,bookFont,.5);
 D x=128,y=354,w=1664,h=618;
 save();xy(x,y+21*(1-E(t/.45)));
 rect(0,0,w,h,25,0x101b28,1,edge,2);
 text("Natural Selection",257,75,36,mint,sans,.5);
 line(520,1,520,h-1,edge,.91,1.5);line(520,110,w-1,110,edge,.78,1);
 text("LUNA-17 · Storefront",571,69,35,ivory);
 text("3 variants",w-56,69,28,mist,sans,1);
 D ox=258,oy=307;
 for(int j=0;j<2;j++)ring(ox,oy,188+15*j,124+13*j,sky,.39-.2*j,1.7);
 atom(ox,oy,63,t*.5);
 string labels[]={"Hydrogen","Sol","Sonnet"};
 string task[]={"Reproduce the bug","Try a fix","Test the edge case"};
 C c[]={sky,mint,amber};
 int selected=t<2.46?0:t<3.99?2:1;
 for(int j=0;j<3;j++){
  D a=tau*j/3-pi/2,qx=ox+188*cos(a),qy=oy+124*sin(a);
  bool active=selected==j;
  if(active)glow(qx,qy,72,c[j],.38);
  dot(qx,qy,36,active?c[j]:raised);ring(qx,qy,36,36,c[j],1,2);
  text(to_string(j+1),qx,qy+12,34,active?ink:ivory,mono,.5);
  D q=158+128*j;
  rect(553,q,1077,105,16,active?0x213d46:0x1a2b3b,1,active?c[j]:0x263c4e,active?2.6:1.35);
  text("0"+to_string(j+1),589,q+64,30,c[j],mono);
  text(labels[j],681,q+65,37,ivory);text(task[j],1054,q+65,33,mist,bookFont);
  if(active)arrow(1585,q+52,c[j],1,1.18);
 }
 tinyStrand(254,520,260,t*.32);
 moth(2,84+sin(t*2)*24,163+cos(t*3)*11,52,-.38,t,.42);
 text("Habitat  ·  LUNA-17",260,578,27,mist,sans,.5);
 text("A Habitat keeps the ticket’s tabs together.",581,572,30,mist,bookFont);
 movePointer(t,{{.73,590,508},{2.18,101,378},{2.71,101,378},{3.88,426,373},{4.27,426,373},{4.97,560,452}},{2.46,3.99});
 pop();
}


// The same two columns and order IDs stay in place as the test changes.
void trial(D t,int step){
 bool first=step==0, fix=step==2;
 D u=t+(first?51.5:fix?62.5:56.5);
 skyfield(u);glow(1489,556,525,fix?0x144e53:0x21475b,.28);
 string label=first?"FIX A   ·   SOL":fix?"FIX B   ·   SOL":"RETRY TEST   ·   SONNET";
 C accent=first?sky:fix?mint:amber;
 cap(label,X,309,accent,E(t/.34),0,26);
 if(first)lines(t,"Lock the button","after one click.","Hydrogen reproduced the bug.","Sol blocks the second click.",accent,97,418);
 else if(!fix)lines(t,"The button can’t","stop a retry.","Sonnet simulates a lost reply.","The app sends the order again.",accent,98,422);
 else lines(t,"One checkout.","One key.","Back in Sol’s tab, we add a unique key.","A retry returns the original order.",mint,98,420);
 D x=1036,y=191,w=771,h=729;
 windowFrame(x,y,w,h,first?"Double-click test":"Retry test",fix?"Fix B":"Fix A");
 if(first){
  D a=.98,b=1.30;
  save();xy(x+384,y+239);sc(.76);buy(0,0,sat((t-a)/.20),t/.3,t>1.13);pop();
  movePointer(t,{{.05,1726,589},{.92,1544,434},{1.45,1544,434},{2.01,1694,485}},{a,b},.86);
  wire(x+384,y+303,x+384,y+463,t-1.24,sky);
  receipt(x+384,y+534,1.09,1,sky,(t-1.84)/.4);
  text("Second click blocked",x+384,y+676,31,ivory,sans,.5,ramp(t,2,2.32));
 }else{
  // Two requests travel to two records before deduplication, then one.
  D delay=fix?1.95:2.61;
  D a=fix?360:250,b=fix?360:549;
  D srcX=x+158, dstX=x+554;
  for(int j=0;j<2;j++){
   D o=t-.22-j*delay,cy=y+236+j*307;
   if(o<0)continue;
   D k=ramp(o,0,.28);
   save();opacity(k);
   rect(srcX-117,cy-65,234,130,19,0x22394a,1,fix?mint:edge,2);
   text(j?"Retry":"Request",srcX,cy-5,32,ivory,sans,.5);
   text(fix?"8F2A-1C":(j?"AGAIN":"BUY"),srcX,cy+38,27,fix?mint:mist,mono,.5);
   pop();
   wire(srcX+119,cy,dstX-165,y+(j?b:a)+39,o-.25,j&&!fix?rose:mint);
  }
  receipt(dstX,y+a+39,.76,1,fix?mint:sky,(t-.96)/.44);
  if(!fix){
   wire(dstX-151,y+337,srcX+123,y+361,t-1.26,rose);
   check(srcX+122,y+361,19,rose,false,(t-1.85)/.28);
   text("Reply lost",srcX-7,y+371,32,rose,sans,.5,ramp(t,1.85,2.16));
   receipt(dstX,y+b+39,.76,2,rose,(t-3.62)/.44);
  }else{
   D k=ramp(t,2.98,3.44);
   if(k>0){rectPath(dstX-177,y+331,354,137,22);draw(mint,k*.86,2.5);}
   text("Same key",dstX,y+255,31,mint,sans,.5,k);
   text("Same order",dstX,y+555,31,mint,sans,.5,k);
  }
 }
 D result=first?2.26:fix?3.16:3.8;
 int n=orders[fix?2:1][first?0:1];
 bool pass=n==1;D a=ramp(t,result,result+.32);
 if(a>0){
  save();opacity(a);xy(X+27,768+10*(1-a));
  check(0,0,27,pass?mint:rose,pass,a);
  text(pass?(first?"Double-click passed · 1 order":"Retry passed · 1 order"):"Retry failed · 2 orders",52,14,38,pass?mint:rose,sans);pop();
 }
}
void compareFixes(D t){
 skyfield(68.5+t);
 caption(t,"Which fix survives both tests?",960,221,83,ivory,serif,.5);
 caption(t-.25,"Astra compares the results before you choose what to keep.",960,288,37,mist,bookFont,.5);
 D x=145,w=1630,y=373;
 string col[]={"Change","Double-click","Lost reply + retry"};
 D pos[]={207,970,1505};
 for(int j=0;j<3;j++)text(col[j],pos[j],y+28,33,mist,sans,j?.5:0);
 for(int i=0;i<3;i++){
  D k=ramp(t,.43+i*.82,.73+i*.82),yy=435+145*i;
  if(k<.001)continue;
  save();opacity(k);xy(0,10*(1-k));
  rect(x,yy,w,123,16,i==2?0x173c40:panel,1,i==2?mint:edge,i==2?2.5:1);
  string row[]={"Original checkout","A    Lock the button","B    Add a unique key"};
  text(row[i],pos[0],yy+76,40,i==2?mint:ivory,sans);
  for(int j=0;j<2;j++){
   D p=ramp(t,.61+i*.82+j*.16,.92+i*.82+j*.16);if(p<.001)continue;
   bool ok=orders[i][j]==1;C c=ok?mint:rose;
   check(pos[j+1]-93,yy+61,22,c,ok,p);
   text(ok?"1 order":"2 orders",pos[j+1]-46,yy+74,37,c,sans,0,p);
  }pop();
 }
 D e=ramp(t,3.18,3.55);
 text("Keep B. It also protects against automatic retries.",960,963,43,mint,sans,.5,e);
}
void reviewPass(D t,D day){
 // Natural Selection's Paper appearance. A short light sweep keeps the location
 // of each pane stable while the user opens Mutations.
 skyfield(t+74.5);
 caption(t,"What will the next release inherit?",960,215,79,ivory,serif,.5);
 caption(t-.22,"Open Mutations to review the fix and its regression test.",960,279,37,mist,bookFont,.5);
 D x=126,y=337,w=1668,h=634;

 C base=mix(0x101620,0xeaf1f6,day),c=mix(0xdfe8f3,0x172b3c,day),mut=mix(0xbac8d9,0x3c5266,day);
 C ac=mix(0x75ead4,0x006e69,day),bg=mix(0x1b222d,0xfcfdff,day),selected=mix(0x20424e,0xc0e8e6,day);
 C ed=mix(0x354454,0xb6c9d6,day);
 D show=ramp(t,1.89,2.21),extra=show*682;
 save();xy(x,y);rect(0,0,w,h,29,base,1,ed,2);
 text("LUNA-17 · Storefront",48,66,34,c);text("4 variants",468,65,28,mut,bookFont);
 text("Jira board",1034,64,28,ac);text("Field guide",1233,64,28,c,bookFont);
 rect(1464,24,160,64,13,selected);text("Isolate",1544,65,28,ac,sans,.5);
 rect(24,113,w-48-extra,411,17,bg,1,ed,1.6);
 text("Astra",63,181,32,mut);
 D sep=63+widthOf("Astra",32)+22;
 arrow(sep,170,mut,.98,.89);text("Final review",sep+22,181,32,c);
 line(62,205,w-68-extra,205,ed,1,2);
 check(90,266,20,ac,true);text("Double-click creates one order",136,280,37,c);
 check(90,344,20,ac,true);text("Retry returns the same order",136,358,37,c);
 text("Changes are local. Review before merging.",64,469,32,ac,bookFont);
 string names[]={"Hydrogen","Sol","Sonnet","Astra"};
 for(int j=0;j<4;j++){
   D q=45+j*225;
   if(j==3)rect(q-18,545,186,62,12,selected);
   text(to_string(j+1)+"  "+names[j],q,586,28,j==3?ac:c,sans);
 }
 text("Genome",1222,585,28,mut,sans);
 rect(1410,545,229,62,12,show>.5?selected:base,1,show>.5?ac:ed,1.5);text("Mutations",1524,586,28,ac,sans,.5);
 if(show>0){
   save();rectPath(w-extra-22,110,extra,420,12);CGContextClip(g);
   xy(990+90*(1-show),113);
   rect(0,0,654,411,17,bg,1,ed,1.7);
   text("Local changes",35,68,34,c);text("2 files",611,65,25,mut,sans,1);
   line(33,92,616,92,ed,1,1.5);
   string file[]={"orders.sql","test_checkout.py"};
   string code[]={"+ UNIQUE (checkout_key)","+ test_retry_after_timeout()"};
   for(int j=0;j<2;j++){
    D baseY=156+j*143;
    text(file[j],34,baseY,28,c,mono);
    D s=E((t-2.28-.85*j)/.45);if(s==0)continue;
    rect(29,baseY+21,592,60,8,0xdaf3e7,s);
    text(code[j],45,baseY+61,30,0x125f44,mono,0,s);
   }
   pop();
 }
 movePointer(t,{{.28,1144,403},{1.77,1566,585},{2.15,1566,585},{2.94,1621,304},{3.84,1615,435},{4.64,1670,482}},{1.89},.82);
 pop();
}
void reviewNew(D t){
 D light=ramp(t,.77,1.29);
 if(light==0||light==1){reviewPass(t,light);return;}
 reviewPass(t,0);
 save();CGContextClipToRect(g,CGRectMake(0,312,126+1668*light,712));
 reviewPass(t,1);pop();
}
void ending(D t){
 woods(t+24);grad(0,0,1670,0,0x061420,0x061420,.88,.24);
 D s=E(t/1.48),fade=1-ramp(t,3.42,4.02);
 D a=ramp(t,3.38,4.62);
 D x=lerp(1435+30*sin(t*1.65),960,a)+310*(1-s);
 D y=lerp(508+22*sin(t*2.15),329,a)-477*(1-s);
 plants(t+15);
 if(t<4.04){
  layer(fade);
  cap("INHERITANCE",X,323,mint,S(t/.36),0,26);
  lines(t,"The fix survives.","So does the test.","If the bug returns, the test will catch it.","",mint,113,454);
  endLayer();
 }
 glow(x,y,529,mint,.23);
 D size=lerp(586,306,a),flying=.15+.76*(1-s)+.59*sin(pi*a);
 moth(2,x,y,size,lerp(-.25+.14*sin(2*t),0,a),t,flying);
 if(t>3.65){
  D k=ramp(t,3.65,4.67);
  layer(k);xy(0,(1-k)*24);
  D titleSize=155;
  D ww=widthOf("Natural",titleSize,serif),w2=widthOf("Selection",titleSize,ital);
  D xx=960-(ww+w2+38)/2;
  text("Natural",xx,621,titleSize,ivory,serif);text("Selection",xx+ww+38,621,titleSize,mint,ital);
  text("A workspace for coding agents in Herdr",960,701,42,ivory,bookFont,.5);
  tinyStrand(960,793,360,t);
  endLayer();
 }
 dust(t+63,59,.7);
}

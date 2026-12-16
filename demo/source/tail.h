void frame(int f, unsigned char *pixels){
 @autoreleasepool{
 g=context(pixels,W,H);D t=f/D(FPS);paintFrame(t);CGContextRelease(g);
 }
}
int main(int argc,char**argv){@autoreleasepool{
 sceneAssets(); wings();
 if(argc>1&&string(argv[1])=="render"){
  int batch=6;
  vector<vector<unsigned char>> bufs(batch,vector<unsigned char>(W*H*4));
  for(int f=0;f<seconds*FPS;f+=batch){
   vector<thread> ts;
   for(int j=0;j<batch;j++)ts.emplace_back(frame,f+j,bufs[j].data());
   for(auto& t:ts)t.join();
   for(auto& b:bufs)fwrite(b.data(),1,b.size(),stdout);
   if(f%120==0)fprintf(stderr,"%d / %d\n",f,seconds*FPS);
  }
 }else{
  vector<unsigned char> buf(W*H*4);
  for(int i=1;i<argc;i++){
   frame(lround(atof(argv[i])*FPS),buf.data());
   auto ctx=context(buf.data(),W,H);auto im=CGBitmapContextCreateImage(ctx);
   NSURL *url=[NSURL fileURLWithPath:[NSString stringWithFormat:@"scene-%s.png",argv[i]]];
   auto d=CGImageDestinationCreateWithURL((__bridge CFURLRef)url,CFSTR("public.png"),1,NULL);
   CGImageDestinationAddImage(d,im,NULL);CGImageDestinationFinalize(d);
   CFRelease(d);CGImageRelease(im);CGContextRelease(ctx);
  }
 }
}return 0;}

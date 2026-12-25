from PIL import Image, ImageDraw
S=1024; im=Image.new('RGBA',(S,S)); d=ImageDraw.Draw(im)
d.rounded_rectangle((0,0,S-1,S-1),224,fill=(0,0,0,255))
pts=[(256,736),(256,304),(512,576),(768,304),(768,736)]
d.line(pts,fill='white',width=128,joint='curve')
for x,y in pts: d.ellipse((x-64,y-64,x+64,y+64),fill='white')
for n in (16,32): im.resize((n,n),Image.LANCZOS).save(f'public/favicon-{n}.png')
im.resize((256,256),Image.LANCZOS).save('public/favicon.ico',sizes=[(16,16),(32,32),(48,48)])
open('public/favicon.svg','w').write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><rect width="1024" height="1024" rx="224" fill="#000"/><path d="M256 736V304L512 576 768 304V736" fill="none" stroke="#fff" stroke-width="128" stroke-linecap="round" stroke-linejoin="round"/></svg>')
